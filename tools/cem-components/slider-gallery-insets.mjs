// Browser-only comparison on the unmodified slider gallery. Keep observations
// from both sides, including unsuccessful focus and hit tests.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox } from 'playwright';
import { runSliderBrowsers } from './slider-browser-runs.mjs';
import { installTextSpacing } from './text-spacing-interactions.mjs';

const scope = 'cem-demo-element[legend="Native form and reset"] > [slot=demo]';
const destinations = ['index.html', 'cem-field-gallery.html', 'cem-timepicker-gallery.html',
    'cem-slider-gallery.html', 'cem-slider.html', 'cem-slider.stories.ts'];

function inspect({ scope, theme, density, style, reduced, demoDensity }) {
    const page = document.querySelector('cem-gallery-page');
    const content = page.querySelector(':scope > [part=content]');
    const demo = content.querySelector(scope);
    content.dataset.theme = 'cem-theme-' + theme;
    // Keep the gallery's authored normal boundary between the super-compact
    // header and the demo. Compact only overrides that boundary on fine input.
    (demoDensity ? demo : content).dataset.cemDensity = density;
    style.sheet.disabled = !reduced;
    const box = node => node.getBoundingClientRect().toJSON();
    const nav = page.querySelector('nav[aria-label="Gallery navigation"]');
    const header = ['title', 'index', 'theme-label', 'theme'].map(part => box(nav.querySelector('[part~=' + part + ']')));
    const title = nav.querySelector('h1');
    const form = demo.querySelector('form');
    const links = [...page.querySelectorAll('a[href]')].filter(a => a.checkVisibility()).map(a => {
        a.scrollIntoView({ block: 'center', behavior: 'instant' });
        const pieces = [...a.getClientRects()].filter(r => r.width && r.height);
        return { href: a.href, text: a.innerText, pieces: pieces.map(r => ({
            box: r.toJSON(), hit: a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)),
        })) };
    });
    const controls = [...demo.querySelectorAll('input,button')].map(node => {
        const css = getComputedStyle(node);
        return { type: node.type, box: box(node), metrics: [css.minHeight, css.padding, css.fontSize, css.borderWidth] };
    });
    const coupling = node => {
        const css = getComputedStyle(node);
        return ['--cem-coupling-zone-min', '--cem-coupling-guard-min'].map(key => css.getPropertyValue(key).trim());
    };
    const boundary = demoDensity && {
        densities: [page, content, demo].map(node => node.dataset.cemDensity),
        precise: matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))').matches,
        coarse: matchMedia('(pointer: coarse)').matches,
        header: coupling(nav), content: coupling(content),
        targets: [demo.querySelector('label'), ...form.querySelectorAll('input[type=range],button[type=reset]')].map(coupling),
    };
    return { ...(demoDensity && { boundary }),
        width: innerWidth, documentWidth: document.documentElement.scrollWidth, root: parseFloat(getComputedStyle(document.documentElement).fontSize),
        page: box(page), padding: getComputedStyle(page).paddingInline, slot: getComputedStyle(demo).paddingInline,
        header, title: title.innerText, titleExcess: title.scrollWidth - title.clientWidth, links, controls,
        form: box(form), label: box(demo.querySelector('label')), values: [...new FormData(form)],
        tracks: form.querySelectorAll('[part~=track]').length,
        zone: getComputedStyle(form.querySelector('button[type=reset]')).getPropertyValue('--cem-coupling-zone-min').trim() };
}

async function focusSample(node) {
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const box = node.getBoundingClientRect();
    return { active: document.activeElement === node, box: box.toJSON(),
        visible: box.left >= -1 && box.right <= document.documentElement.clientWidth + 1 &&
            box.top >= -1 && box.bottom <= innerHeight + 1 };
}

async function exercise(page, target, row, pointer) {
    const focus = row.focus = [];
    const check = async (node, name) => {
        const sample = await node.evaluate(focusSample);
        focus.push({ name, ...sample });
        if (!sample.active || !sample.visible) row.issues.push('focus ' + name);
    };
    const press = key => page.keyboard.press(key);
    const demo = target.locator(scope);
    const toggle = demo.getByRole('checkbox', { name: 'Use separate tracks' });
    const form = demo.locator('form');
    const low = form.getByRole('slider', { name: 'Minimum price' });
    const high = form.getByRole('slider', { name: 'Maximum price' });
    const reset = form.getByRole('button', { name: 'Reset', exact: true });
    if (row.density === 'normal') {
        const links = target.locator('cem-gallery-page a[href]:visible');
        const trigger = target.getByRole('button', { name: 'Change theme' });
        // Observe native activations without navigating away or contacting GitHub.
        const events = await target.evaluateHandle(() => {
            const clicks = [];
            const listen = event => {
                const a = event.target.closest('a[href]');
                if (a) {
                    clicks.push([a.href, event.isTrusted]);
                    event.preventDefault();
                }
            };
            document.addEventListener('click', listen);
            return () => { document.removeEventListener('click', listen); return clicks; };
        });
        try {
            await links.first().focus();
            for (let i = 0; i < destinations.length; i++) {
                if (i === 1) {
                    await press('Tab');
                    await check(trigger, 'theme');
                    await press('Enter');
                    const popup = target.locator('cem-theme-switch :popover-open');
                    await popup.waitFor({ timeout: 3000 });
                    row.menu = await popup.evaluate(async node => {
                        const initial = node.getBoundingClientRect().toJSON();
                        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                        return { initial, box: node.getBoundingClientRect().toJSON(),
                            options: node.querySelectorAll('[role=menuitemradio]').length, width: innerWidth, height: innerHeight };
                    });
                    await press('Escape');
                    await popup.waitFor({ state: 'hidden', timeout: 3000 });
                    await check(trigger, 'Escape');
                }
                if (i) await press('Tab');
                await check(links.nth(i), destinations[i]);
                await press('Enter');
            }
            await press('Shift+Tab');
            await check(links.nth(4), 'reverse link');
            if (pointer) {
                for (let i = 0; i < destinations.length; i++) {
                    const { x, y } = await links.nth(i).evaluate(a => {
                        a.scrollIntoView({ block: 'center', behavior: 'instant' });
                        const r = [...a.getClientRects()].find(r => r.width && r.height);
                        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
                    });
                    if (pointer === 'touch') await page.touchscreen.tap(x, y);
                    else await page.mouse.click(x, y);
                }
            }
        } finally {
            row.clicks = await events.evaluate(finish => finish());
            await events.dispose();
        }
    }
    const original = await form.evaluateHandle(form => [...form.querySelectorAll('input[type=range]')]);
    const state = async () => form.evaluate((form, inputs) => ({
        retained: inputs.every((input, i) => input.form === form && input === form.querySelectorAll('input')[i]),
        values: [...new FormData(form)], tracks: form.querySelectorAll('[part~=track]').length,
        captions: [...form.querySelectorAll('[part~=caption]')].map(n => [n.textContent, n.scrollWidth - n.clientWidth]),
        controls: inputs.map(n => n.getBoundingClientRect().toJSON()),
    }), original);
    try {
        await high.press('End');
        await low.press('End');
        await press('Shift+Tab');
        await check(toggle, 'reverse to separate tracks');
        await press('Space');
        await form.locator('[data-layout=split]').waitFor({ timeout: 3000 });
        row.split = await state();
        await check(toggle, 'separate tracks');
        await press('Tab');
        await check(low, 'minimum');
        await press('ArrowLeft');
        await press('Tab');
        await check(high, 'maximum');
        await press('ArrowLeft');
        await press('Tab');
        await check(reset, 'Reset');
        row.edited = await state();
        await press('Enter');
        row.reset = await state();
        if (pointer === 'touch') await demo.locator('cem-checkbox label').tap();
        else if (pointer === 'mouse') await demo.locator('cem-checkbox label').click();
        else await toggle.press('Space');
        await form.locator('cem-slider:not([layout]) [part~=root]:not([data-layout])').waitFor({ timeout: 3000 });
        row.shared = await state();
    } finally {
        await original.dispose();
    }
}

function validate(row) {
    const { header: [title, index, label, theme], root, width, form, page, links, controls, reduced } = row;
    const expect = (ok, name) => { if (!ok) row.issues.push(name); };
    const fits = rect => rect.width > 0 && rect.height > 0 && rect.left >= -1 && rect.right <= page.width + 1;
    const pad = root * (reduced ? .5 : 1.5);
    expect(row.padding === pad + 'px' && row.slot === root + 'px' && form.width === page.width - 2 * (pad + root + 1), 'insets');
    expect(row.documentWidth <= width && row.titleExcess <= 1, 'overflow');
    expect(row.header.every(fits) && title.bottom <= index.top + 1 && index.bottom <= Math.min(label.top, theme.top) + 1 &&
        label.right <= theme.left + 1 && row.title === 'cem-slider: Full examples and variation matrix', 'header');
    expect(links.length === destinations.length && links.every(({ href, pieces }, i) =>
        href.endsWith('/' + destinations[i]) && pieces.length && pieces.every(p => p.hit && fits(p.box))), 'links');
    if (row.clicks) {
        const expected = row.pointer ? [...links, ...links] : links;
        expect(row.clicks.length === expected.length && row.clicks.every(([href, trusted], i) => trusted && href === expected[i]?.href), 'activation');
        const menu = row.menu;
        expect(menu && menu.options === 6 && menu.box.left >= -1 && menu.box.right <= menu.width + 1 &&
            menu.box.top >= -1 && menu.box.bottom <= menu.height + 1, 'theme menu');
    }
    expect(controls.length === 4 && controls.every(c => fits(c.box)) && fits(row.label), 'price controls');
    if (row.density === 'super-compact') {
        expect(row.zone === '0px' && controls[3].metrics[0] === '0px', 'super-compact floor');
    } else expect(row.zone === (row.density === 'compact' && row.pointer !== 'touch' ? '1.5rem' : '3rem'), 'density floor');
    const values = (state, tracks, min, max) => state.tracks === tracks &&
        JSON.stringify(state.values) === JSON.stringify([['minimum', String(min)], ['maximum', String(max)]]);
    expect(values(row, 1, 25, 75), 'initial');
    if (row.theme === 'light') {
        expect([row.split, row.edited, row.reset, row.shared].every(s => s?.retained), 'input identity');
        expect(values(row.split, 2, 100, 100) && values(row.edited, 2, 95, 95), 'edit');
        expect(values(row.reset, 2, 25, 75) && values(row.shared, 1, 25, 75), 'reset and return');
        expect(row.split.controls.every(fits) && row.split.controls[0].bottom <= row.split.controls[1].top &&
            row.split.captions.length === 2 && row.split.captions.every(([, excess]) => excess <= 1), 'split layout');
    }
}

export async function measureGalleryInsets({ page, target = page, themes, kind, pointer, output, demoDensity = false }) {
    await target.locator(scope + ' form button[type=reset]').waitFor();
    await target.locator(scope + ' input[type=checkbox]').waitFor();
    await target.evaluate(() => document.fonts.ready);
    const demo = target.locator(scope);
    if (demoDensity) assert.equal(await demo.getAttribute('data-cem-density'), null);
    const style = await target.addStyleTag({ content: 'body > cem-gallery-page:has(' + scope + ') { padding-inline: var(--cem-dim-x-small); }' });
    const rows = [];
    try {
        for (const theme of themes) for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
            await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
            for (const density of ['normal', 'compact', 'super-compact']) {
                const read = reduced => target.evaluate(inspect, { scope, theme, density, style, reduced, demoDensity });
                const baseline = await read(false);
                for (const reduced of [false, true]) {
                    const row = { kind, theme, scheme, density, reduced, pointer, issues: [], ...(reduced ? await read(true) : baseline) };
                    rows.push(row);
                    try {
                        if (theme === 'light') await exercise(page, target, row, pointer);
                        validate(row);
                        assert.deepEqual(row.controls.map(c => c.metrics), baseline.controls.map(c => c.metrics));
                    } catch (error) {
                        row.issues.push(error.message);
                        if (await target.locator(':popover-open').count()) await page.keyboard.press('Escape');
                        const toggle = target.locator(scope + ' input[type=checkbox]');
                        if (await toggle.isChecked()) await toggle.press('Space');
                    }
                }
                const restored = await read(false);
                if (restored.form.width !== baseline.form.width || restored.padding !== baseline.padding) rows.at(-1).issues.push('restore');
            }
        }
    } finally {
        await style.evaluate(node => node.remove());
        if (demoDensity) await demo.evaluate(node => node.removeAttribute('data-cem-density'));
        await writeFile(resolve(output, kind + '.json'), JSON.stringify(rows) + '\n', { flag: 'wx' });
    }
    const failed = rows.filter(row => row.issues.length);
    console.log(kind, rows.length, 'observations,', failed.length, 'with findings');
    if (failed.length) process.exitCode = 1;
    return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const root = resolve(import.meta.dirname, '../..');
    const output = resolve(process.argv[2]);
    const demoDensity = process.argv.includes('--demo-density');
    await mkdir(output);
    const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
    await runSliderBrowsers({ chromium, firefox }, async (engine, browser, touch) => {
        const pointer = touch ? 'touch' : 'mouse';
        const context = await browser.newContext({ hasTouch: touch });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            const path = resolve(root, '.' + url.pathname);
            if (url.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
            return route.fulfill({ path }).catch(() => route.abort());
        });
        await page.goto('http://127.0.0.1/packages/cem-components/playgrounds/cem-slider-gallery.html');
        await page.waitForLoadState('networkidle');
        for (const width of [320, 390]) {
            await page.setViewportSize({ width, height: 900 });
            const run = mode => measureGalleryInsets({ page, themes, pointer, output, demoDensity,
                kind: [engine, pointer, width, mode].join('-') });
            await run('default');
            await page.evaluate(installTextSpacing);
            await run('spacing');
            await page.evaluate(() => { window.reflowProbeRestore(); delete window.reflowProbeRestore; });
            const style = await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
            await run('double');
            await style.evaluate(node => node.remove());
        }
        assert.deepEqual(errors, []);
        await context.close();
    });
}
