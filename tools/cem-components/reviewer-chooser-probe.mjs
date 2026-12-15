import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { reviewerExample, verifyReviewerKeyboard } from './reviewer-page-checks.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { verifyPointerInteractions } from './target-pointer-interactions.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';

const [output, engine, pixels, pointer, mode = 'matrix'] = process.argv.slice(2);
const width = Number(pixels), hasTouch = pointer === 'coarse';
assert.ok(output && ['chromium', 'firefox'].includes(engine) && [320, 1280].includes(width));
assert.ok(['fine', 'coarse'].includes(pointer) && ['matrix', 'text', 'forced'].includes(mode));
await mkdir(output);
const root = resolve(import.meta.dirname, '../..');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const body = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});
const save = (name, data) => writeFile(resolve(output, name + '.json'), JSON.stringify(data, null, 2) + '\n');
const themes = mode === 'matrix' ? ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']
    : mode === 'forced' ? ['light', 'dark'] : ['light'];
const fixture = 'cem-select-gallery';
const results = [], errors = [];
const browser = await ({ chromium, firefox })[engine].launch();
const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch, reducedMotion: 'reduce' });
page.on('pageerror', error => errors.push(error.message));
page.setDefaultTimeout(10000);
const content = page.locator('cem-gallery-page > [part=content]');
const settle = () => page.evaluate(async () => {
    await Promise.all([...document.querySelectorAll('template[data-cem-island=instance]')]
        .map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
});
const activate = async target => {
    await target.scrollIntoViewIfNeeded();
    await target[hasTouch ? 'tap' : 'click']();
    await settle();
};
async function load(name, control) {
    await page.goto('http://127.0.0.1:' + server.address().port + '/packages/cem-components/playgrounds/' + name + '.html');
    await control.waitFor({ timeout: 45000 });
    await page.waitForLoadState('networkidle');
    await page.locator('cem-gallery-page').evaluate(async node => {
        node.dataset.cemDensity = 'normal';
        await window.cemPlaygroundRuntime.whenRenderSettled(node);
    });
    if (mode === 'text') await page.evaluate(installTextSpacing);
    await settle();
}
async function profile({ theme, colorScheme }) {
    await page.emulateMedia({ colorScheme, forcedColors: mode === 'forced' ? 'active' : 'none', reducedMotion: 'reduce' });
    await content.evaluate((node, name) => {
        node.dataset.theme = 'cem-theme-' + name;
        node.dataset.cemDensity = 'super-compact';
    }, theme);
    await settle();
    assert.equal(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), mode === 'forced');
}

// Compare the painted text to its own list surface, including native system colors.
async function inspect(list, names) {
    const state = await list.evaluate(node => {
        const canvas = document.createElement('canvas').getContext('2d');
        function luminance(...layers) {
            canvas.clearRect(0, 0, 1, 1);
            for (const color of layers) {
                canvas.fillStyle = color;
                canvas.fillRect(0, 0, 1, 1);
            }
            const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
            if (a !== 255) throw new Error('Expected an opaque list surface: ' + layers);
            const linear = [r, g, b].map(c => c / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
            return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
        }
        const paint = n => {
            const style = getComputedStyle(n);
            // The forced Highlight mix may be translucent. Paint it over the actual list.
            const background = [getComputedStyle(node).backgroundColor, getComputedStyle(n.parentElement).backgroundColor, style.backgroundColor];
            const a = luminance(...background, style.color), b = luminance(...background);
            return { text: n.textContent, color: style.color, background, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) };
        };
        const headings = [...node.querySelectorAll('[part=group-label]')].map(paint);
        const active = node.querySelector('[role=option][data-active=true]');
        return { headings, active: active && paint(active), richColor: active?.querySelector('strong') && getComputedStyle(active.querySelector('strong')).color };
    });
    assert.deepEqual(state.headings.map(n => n.text), names);
    for (const heading of state.headings) assert.ok(heading.ratio >= 4.5, JSON.stringify(heading));
    if (names[0] === 'Engineering') {
        const ada = list.getByRole('group', { name: 'Engineering' }).getByRole('option', { name: 'Ada Lovelace', exact: true });
        assert.equal(await ada.textContent(), 'Ada Lovelace');
        assert.equal(await ada.locator('strong').textContent(), 'Ada');
        assert.ok(state.active?.ratio >= 4.5, JSON.stringify(state.active));
        if (state.active.text === 'Ada Lovelace') assert.equal(state.richColor, state.active.color);
    }
    return state;
}

async function geometry(popupId, names, density) {
    const data = await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId });
    assert.equal(data.media['pointer: coarse'], hasTouch);
    assert.ok(data.pageWidth <= width + 1);
    const targets = data.targets.filter(t => names.includes(t.name) && t.legend === 'Grouped rich choices');
    assert.deepEqual(targets.map(t => t.name), names);
    for (const target of targets) {
        assert.equal(target.densityBoundary, density);
        if (density === 'normal') {
            assert.equal(target.zone, '3rem');
            assert.equal(target.guard, '0.5rem');
            assert.ok(target.sizeCandidate);
        } else assert.equal(target.zone, '0px');
    }
    return targets;
}

async function review(row) {
    const { demo, original, trigger, dialog, list } = reviewerExample(page);
    const combo = original.getByRole('combobox');
    const groups = ['Engineering', 'Unavailable'], options = ['Ada Lovelace', 'Grace Hopper'];
    const check = async (value, source = null) => {
        await settle();
        const state = await demo.evaluate(node => {
            const { controls, events } = window.reviewerProbe;
            return { values: controls.map(c => c.value), retained: controls.every(c => node.contains(c)),
                events: events.splice(0), diagnostics: controls.flatMap(c => window.cemPlaygroundRuntime.diagnosticsFor(c)) };
        });
        row.states.push(state);
        assert.deepEqual(state, { values: [value, value], retained: true,
            events: source === null ? [] : [[source, 'input', value], [source, 'change', value]], diagnostics: [] });
    };
    await check('ada');
    row.launcher = await geometry(null, ['Larger reviewer choices'], 'normal');
    await activate(combo);
    const popup = original.getByRole('listbox');
    row.dense = await geometry(await combo.getAttribute('aria-controls'), options, 'super-compact');
    row.dropdown = await inspect(popup, groups);
    await activate(popup.getByRole('option', { name: 'Grace Hopper' }));
    await check('grace', 0);
    await activate(trigger);
    await expect(dialog).toBeVisible();
    row.large = await geometry(await dialog.getAttribute('id'), [...options, 'Done'], 'normal');
    row.chooser = await inspect(list, groups);
    const disabled = list.getByRole('group', { name: 'Unavailable' }).getByRole('option', { name: 'Former reviewer' });
    await expect(disabled).toBeDisabled();
    // A real hit on the disabled row must be inert. Locator.click would wait for it to become enabled.
    await disabled.scrollIntoViewIfNeeded();
    const { x, y } = await disabled.evaluate(n => {
        const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        if (!n.contains(document.elementFromPoint(x, y))) throw new Error('Disabled row is obscured');
        return { x, y };
    });
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await check('grace');
    await activate(list.getByRole('option', { name: 'Ada Lovelace' }).locator('strong'));
    await check('ada', 1);
    row.rich = await inspect(list, groups);
    assert.equal(row.rich.active.text, 'Ada Lovelace');
    if (mode === 'text') {
        assertSpacing(await page.evaluate(spacingSamples));
        const layout = await page.evaluate(measureTextReflow, { fixture, mode });
        assert.equal(layout.clippedTextCount, 0, JSON.stringify(layout.clippedText));
        assert.equal(layout.textEdgeCount, 0, JSON.stringify(layout.textEdges));
    }
    if (row.theme === 'light' || mode === 'forced') await page.screenshot({ path: resolve(output, row.theme + '.png') });
    await activate(dialog.getByRole('button', { name: 'Done' }));
    await expect(trigger).toBeFocused();
    await check('ada');
}

let current;
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const { demo, trigger } = reviewerExample(page);
    await load(fixture, trigger);
    await profile({ theme: 'light', colorScheme: 'light' });
    await verifyReviewerKeyboard(page);
    await settle();
    await demo.evaluate(node => {
        const controls = [...node.querySelectorAll('cem-select')], events = [];
        window.reviewerProbe = { controls, events };
        for (const type of ['input', 'change']) node.addEventListener(type, event => {
            if (controls.includes(event.target)) events.push([controls.indexOf(event.target), type, event.target.value]);
        });
    });
    for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
        current = { engine, version: browser.version(), width, hasTouch, mode, theme, colorScheme, states: [] };
        await profile(current);
        await review(current);
        assert.deepEqual(errors, []);
        results.push(current);
        await save('observations', results);
    }
    if (mode === 'text') await save('original-pointer', await verifyPointerInteractions(page, fixture, hasTouch));

    const auto = page.locator('cem-demo-element[legend="Native option adapter"] [slot=demo] cem-autocomplete');
    const field = auto.getByRole('combobox');
    await load('cem-autocomplete-gallery', field);
    for (const row of results) {
        current = row;
        await profile(row);
        await field.press('ArrowDown');
        const list = auto.getByRole('listbox');
        await expect(list).toBeVisible();
        row.autocomplete = await inspect(list, ['More', 'Unavailable']);
        await expect(list.getByRole('option', { name: 'Three' })).toBeDisabled();
        await field.press('Escape');
        await expect(list).toBeHidden();
        assert.deepEqual(errors, []);
        await save('observations', results);
    }
    console.log(engine, width, pointer, mode, results.length, 'profiles passed');
} catch (error) {
    await save('failure', { current, errors, error: error.stack });
    await page.screenshot({ path: resolve(output, 'failure.png') });
    throw error;
} finally { await browser.close(); server.close(); }
