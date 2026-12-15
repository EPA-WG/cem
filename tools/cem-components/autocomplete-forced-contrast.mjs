// Verify the compiled autocomplete declaration. An optional pre-repair revision
// supplies a separate comparison page without intercepting production requests.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { PNG } from 'pngjs';

const [output, engine, baselineRef] = process.argv.slice(2);
assert.ok(output && ['chromium', 'firefox'].includes(engine));
await mkdir(output);
const root = resolve(import.meta.dirname, '../..');
const gallery = '/packages/cem-components/playgrounds/cem-autocomplete-gallery.html';
const declaration = '/packages/cem-components/src/components/cem-autocomplete/cem-autocomplete.xhtml';
const html = execFileSync('git', ['show', 'HEAD:' + gallery.slice(1)], { cwd: root });
const baselineSource = baselineRef && execFileSync('git', ['show', baselineRef + ':' + declaration.slice(1)], { cwd: root });
const types = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = resolve(root, '.' + path);
    if (!file.startsWith(root + '/')) return res.writeHead(403).end();
    try {
        const data = path === gallery ? html : await readFile(file);
        res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(data);
    } catch { res.writeHead(404).end(); }
});
const save = (name, obj) => writeFile(resolve(output, name + '.json'), JSON.stringify(obj, null, 2) + '\n');
const browser = await ({ chromium, firefox })[engine].launch();
const results = [], errors = [];
const viewport = { width: 960, height: 820 };

function luminance(rgb) {
    const [r, g, b] = rgb.map(v => v / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
}

// Read the interior fill from the screenshot. System highlights can be translucent.
// Use the opaque foreground before font antialiasing, not a glyph edge pixel.
function measure(png, row) {
    const { x, y, width, height } = row.rect;
    assert.ok(x >= 0 && y >= 0 && x + width <= png.width && y + height <= png.height);
    const offset = (Math.floor(y + height / 2) * png.width + Math.floor(x + width * .75)) * 4;
    row.fill = [...png.data.subarray(offset, offset + 3)];
    const a = luminance(row.foreground), b = luminance(row.fill);
    row.ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    // A forced-color text backplate can conceal glyphs despite a high row ratio.
    // Count colors inside each separate text run, excluding run boundaries.
    row.ink = row.runs.map(rect => {
        let ink = 0, fill = 0, total = 0;
        const colors = new Set();
        for (let y = Math.ceil(rect.top) + 2; y < Math.floor(rect.bottom) - 2; y++) {
            for (let x = Math.ceil(rect.left) + 2; x < Math.floor(rect.right) - 2; x++) {
                const i = (y * png.width + x) * 4;
                const rgb = png.data.subarray(i, i + 3);
                colors.add(rgb.readUIntBE(0, 3));
                if (rgb.every((v, j) => v === row.foreground[j])) ink++;
                if (rgb.every((v, j) => v === row.fill[j])) fill++;
                total++;
            }
        }
        assert.ok(total > 0);
        return { ink, fill, total, colors: colors.size };
    });
    assert.ok(row.ink.length);
}

function describe(node) {
    const style = getComputedStyle(node), rect = node.getBoundingClientRect();
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = style.color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    if (a !== 255 && !node.matches('[aria-disabled=true]')) throw new Error('Translucent foreground: ' + style.color);
    // A clipping ancestor can otherwise turn a background sample into a page pixel.
    const hit = document.elementFromPoint(Math.floor(rect.x + rect.width * .75), Math.floor(rect.y + rect.height / 2));

    const strong = node.querySelector('strong'), runs = [];
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        runs.push(range.getBoundingClientRect().toJSON());
    }
    return {
        runs,
        hit: node.contains(hit), name: node.textContent.trim(), foreground: [r, g, b], alpha: a, background: style.backgroundColor,
        adjustment: style.forcedColorAdjust, font: style.fontSize, zone: style.getPropertyValue('--cem-coupling-zone-min').trim(),
        rich: strong && { color: getComputedStyle(strong).color, weight: getComputedStyle(strong).fontWeight },
        color: style.color, outline: [style.outlineStyle, style.outlineWidth, style.outlineColor],
        active: node.dataset.active === 'true', hover: node.matches(':hover'),
        selected: node.getAttribute('aria-selected') === 'true', disabled: node.getAttribute('aria-disabled') === 'true',
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    };
}

async function reference(media) {
    const sample = await browser.newPage({ viewport, ...media });
    try {
        await sample.setContent(`<!doctype html><style>
            body { color: CanvasText; background: Canvas; font: 1rem system-ui; }
            div { color: HighlightText; background: Highlight; padding: 1rem; }
            div + div { forced-color-adjust: none; }
        </style><div>Two</div><div>Two</div>`);
        const [automatic, unadjusted] = await Promise.all((await sample.locator('div').all()).map(n => n.evaluate(describe)));
        const image = await sample.screenshot({ path: resolve(output, 'reference-' + media.colorScheme + '.png') });
        const png = PNG.sync.read(image);
        measure(png, automatic);
        measure(png, unadjusted);
        return { automatic, unadjusted };
    } finally { await sample.close(); }
}

const settle = page => page.evaluate(async () => {
    await Promise.all([...document.querySelectorAll('template[data-cem-island=instance]')]
        .map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
});

// Exercise author paint on an actual formatted label without changing the gallery.
function richPaint(label) {
    const saved = label.getAttribute('style');
    const read = () => {
        const style = getComputedStyle(label);
        return { color: style.color, background: style.backgroundColor, image: style.backgroundImage };
    };
    try {
        const rowColor = getComputedStyle(label.closest('[role=option]')).color;
        label.style.cssText = 'color:red;background-color:yellow;background-image:linear-gradient(red,yellow)';
        const ordinary = read();
        label.style.cssText = 'color:red!important;background-color:yellow!important;background-image:linear-gradient(red,yellow)!important';
        return { rowColor, ordinary, explicit: read() };
    } finally {
        if (saved === null) label.removeAttribute('style');
        else label.setAttribute('style', saved);
    }
}

async function exercise(page, run) {
    const { density, colorScheme, forcedColors, variant } = run;
    const example = legend => page.locator('cem-demo-element[legend="' + legend + '"] [slot=demo] cem-autocomplete');
    const host = example('Native option adapter');
    const input = host.getByRole('combobox');
    const list = host.getByRole('listbox');
    const option = name => list.getByRole('option', { name, exact: true });
    const leave = () => page.mouse.move(2, 2);
    // Move within the already centered popup. Locator.hover can scroll the demo's
    // clipping ancestor to the hovered row and hide the separate keyboard target.
    const hover = async target => {
        const box = await target.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    };
    const capture = async (label, owner, active, hovered) => {
        await settle(page);
        const field = owner.getByRole('combobox');
        await expect(field).toBeFocused();
        const popup = owner.getByRole('listbox');
        await expect(popup).toBeVisible();
        if (!hovered) await popup.evaluate(n => n.scrollIntoView({ block: 'center' }));
        const state = await field.evaluate(n => ({
            value: n.value, selection: [n.selectionStart, n.selectionEnd, n.selectionDirection],
            active: document.getElementById(n.getAttribute('aria-activedescendant'))?.textContent.trim(),
        }));
        const pixels = await page.screenshot({ path: resolve(output, [variant, forcedColors, colorScheme, density, label].join('-') + '.png') });
        const png = PNG.sync.read(pixels);
        const rows = [];
        for (const element of await popup.getByRole('option').all()) {
            const row = await element.evaluate(describe);
            if (row.active || row.hover) assert.ok(row.hit, 'Occluded sample: ' + row.name + ' during ' + label);
            if (row.hit && !row.disabled) measure(png, row);
            rows.push(row);
        }
        run.states[label] = { ...state, rows };
        assert.equal(state.active, active);
        assert.deepEqual(rows.filter(r => r.active).map(r => r.name), [active]);
        assert.deepEqual(rows.filter(r => r.hover).map(r => r.name), hovered ? [hovered] : []);
        for (const row of rows) {
            assert.equal(row.zone, density === 'normal' ? '3rem' : '0px');
            const treated = variant === 'production' && forcedColors === 'active' && !row.disabled && (row.active || row.hover);
            assert.equal(row.adjustment, treated ? 'none' : 'auto');
            if (forcedColors === 'active' && row.selected) {
                assert.equal(row.outline[0], 'solid');
                assert.ok(parseFloat(row.outline[1]) > 0);
            }
            if (treated) {
                assert.ok(row.ratio >= 4.5, JSON.stringify(row));
                assert.ok(row.ink.every(run => run.fill && run.ink && run.colors > 2), JSON.stringify(row.ink));
                if (row.rich) assert.equal(row.rich.color, row.color);
            }
        }
        return state;
    };
    await page.emulateMedia({ colorScheme, forcedColors, reducedMotion: 'reduce' });
    await page.locator('cem-gallery-page > [part=content]').evaluate((node, data) => {
        node.dataset.theme = 'cem-theme-' + data.colorScheme;
        node.dataset.cemDensity = data.density;
    }, { colorScheme, density });
    await settle(page);
    run.media = await page.evaluate(() => ({ forced: matchMedia('(forced-colors: active)').matches, dark: matchMedia('(prefers-color-scheme: dark)').matches }));
    assert.equal(run.media.forced, forcedColors === 'active');
    await leave();
    await input.evaluate(n => n.scrollIntoView({ block: 'center' }));
    await input.focus();
    await expect(input).toHaveValue('Two');
    const retained = await input.elementHandle();
    await page.keyboard.press('End');
    await page.keyboard.press('Shift+Home');
    await page.keyboard.press('ArrowDown');
    const initial = await capture('selected', host, 'Two');
    assert.deepEqual(initial.selection.slice(0, 2), [0, 3]);
    await hover(option('One'));
    await capture('hover', host, 'Two', 'One');
    await hover(option('Three'));
    await expect(option('Three')).toBeDisabled();
    await capture('disabled', host, 'Two', 'Three');
    await leave();
    await page.keyboard.press('ArrowUp');
    const changed = await capture('keyboard', host, 'One');
    assert.deepEqual(changed.selection, initial.selection);
    assert.equal(changed.value, 'Two');
    await expect(option('Two')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Enter');
    await expect(list).toBeHidden();
    await expect(input).toHaveValue('One');
    await page.keyboard.press('Alt+ArrowDown');
    await option('Two').click();
    await expect(list).toBeHidden();
    await expect(input).toHaveValue('Two');
    await expect(input).toBeFocused();
    assert.ok(await input.evaluate((node, old) => node === old, retained));
    await retained.dispose();

    await leave();
    const rich = example('Declarative value binding');
    const editor = rich.getByRole('combobox');
    await editor.evaluate(n => n.scrollIntoView({ block: 'center' }));
    await editor.press('ArrowDown');
    const ada = rich.getByRole('option').filter({ has: page.locator('strong') });
    const name = (await ada.textContent()).trim();
    assert.match(name, /^Ada\s*Lovelace$/);
    const checkOverrides = async state => {
        if (variant !== 'production') return;
        const paint = await ada.locator('strong').evaluate(richPaint);
        run.overrides[state] = paint;
        assert.equal(paint.explicit.color, 'rgb(255, 0, 0)');
        assert.equal(paint.explicit.background, 'rgb(255, 255, 0)');
        assert.match(paint.explicit.image, /^linear-gradient/);
        if (forcedColors === 'active') {
            assert.deepEqual(paint.ordinary, { color: paint.rowColor, background: 'rgba(0, 0, 0, 0)', image: 'none' });
        } else {
            assert.deepEqual(paint.ordinary, paint.explicit);
        }
    };
    await capture('rich-active', rich, name);
    await checkOverrides('active');
    await page.keyboard.press('ArrowDown');
    await settle(page);
    await hover(ada);
    await capture('rich-hover', rich, 'Grace Hopper', name);
    await checkOverrides('hover');
    await page.keyboard.press('Escape');
    await expect(rich.getByRole('listbox')).toBeHidden();
    await expect(editor).toBeFocused();
    await expect(editor).toHaveValue('');
    await leave();
}

let current;
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const refs = {};
    for (const colorScheme of ['light', 'dark']) refs[colorScheme] = await reference({ forcedColors: 'active', colorScheme });
    await save('system', refs);
    for (const variant of baselineSource ? ['baseline', 'production'] : ['production']) {
        const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
        page.setDefaultTimeout(12000);
        page.on('pageerror', error => errors.push(error.message));
        try {
            if (variant === 'baseline') await page.route('**' + declaration, route =>
                route.fulfill({ body: baselineSource, contentType: types['.xhtml'] }));
            await page.goto('http://127.0.0.1:' + server.address().port + gallery);
            await page.getByRole('combobox', { name: 'Native choices', exact: true }).waitFor({ timeout: 45000 });
            await page.waitForLoadState('networkidle');
            await page.locator('cem-gallery-page').evaluate(async n => {
                n.dataset.cemDensity = 'normal';
                await window.cemPlaygroundRuntime.whenRenderSettled(n);
            });
            if (variant === 'production') {
                const css = await page.locator('style').evaluateAll(styles =>
                    styles.map(node => node.textContent).find(text => text.startsWith('@scope (cem-autocomplete)')));
                assert.ok(css, 'Missing compiled autocomplete scope');
                await writeFile(resolve(output, 'compiled.css'), css);
                assert.equal(css.match(/!important/g)?.length, 3);
                for (const declaration of ['color:inherit', 'background-color:transparent', 'background-image:none'])
                    assert.ok(css.includes(declaration + ' !important;'), declaration);
            }
            for (const forcedColors of ['active', 'none']) for (const colorScheme of ['light', 'dark']) for (const density of ['super-compact', 'normal']) {
                current = { engine, version: browser.version(), variant, forcedColors, colorScheme, density, states: {}, overrides: {} };
                await exercise(page, current);
                assert.deepEqual(errors, []);
                if (variant === 'production' && baselineSource) {
                    const baseline = results.find(r => r.variant === 'baseline' && r.forcedColors === forcedColors
                        && r.density === density && r.colorScheme === colorScheme);
                    for (const [state, sample] of Object.entries(current.states)) {
                        const before = baseline.states[state];
                        assert.equal(sample.rows.length, before.rows.length);
                        for (const [index, row] of sample.rows.entries()) {
                            const original = before.rows[index];
                            for (const key of ['rect', 'runs', 'name', 'active', 'hover', 'disabled', 'selected', 'outline'])
                                assert.deepEqual(row[key], original[key], state + ' ' + key);
                            if (forcedColors === 'none' || row.disabled || !(row.active || row.hover))
                                assert.deepEqual(row, original);
                        }
                    }
                }
                results.push(current);
                await save('observations', results);
                console.log(variant, forcedColors, colorScheme, density);
            }
        } catch (error) {
            await save('failure', { current, errors, error: error.stack });
            await page.screenshot({ path: resolve(output, 'failure.png') });
            throw error;
        } finally { await page.close(); }
    }
} finally { await browser.close(); server.close(); }
