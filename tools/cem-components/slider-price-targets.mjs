// Review the original price form without changing its markup, values or styles.
// Text overrides are separate profiles. Keep every completed observation.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { withLoadDiagnostics } from './load-diagnostics.mjs';
import { runSliderBrowsers } from './slider-browser-runs.mjs';
import { installTextSpacing } from './text-spacing-interactions.mjs';

const output = resolve(process.argv[2]);
await mkdir(output);
const installed = process.argv[3];
const root = installed ? resolve(installed, 'installed') : resolve(import.meta.dirname, '../..');
const pages = installed ? '/node_modules/@epa-wg/cem-components/dist/' : '/packages/cem-components/playgrounds/';
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const densities = ['normal', 'compact', 'super-compact'];

function install(input) {
    const demo = input.closest('[slot=demo]');
    const form = demo.querySelector('form');
    const prices = [...form.querySelectorAll('input[type=range]')];
    const label = input.labels[0];
    const events = [];
    for (const type of ['pointerdown', 'pointerup', 'input', 'change']) {
        document.addEventListener(type, event => events.push({
            type, trusted: event.isTrusted, pointer: event.pointerType,
            target: event.target === input ? 'checkbox' : event.target === label ? 'label'
                : label.contains(event.target) ? 'text' : event.target.slot || event.target.localName,
        }), true);
    }
    window.priceReview = { input, form, prices, label, events };
}

function measure({ theme, density, split }) {
    const { input, label, form, prices, events } = window.priceReview;
    const content = input.closest('cem-gallery-page > [part=content]');
    content.dataset.theme = 'cem-theme-' + theme;
    content.dataset.cemDensity = density;
    label.scrollIntoView({ block: 'center', behavior: 'instant' });
    const rect = node => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, width, height };
    };
    const box = rect(label);
    const control = rect(input);
    const range = document.createRange();
    range.selectNodeContents(label.querySelector('[part~=label]'));
    const lines = [...range.getClientRects()].filter(r => r.width && r.height)
        .map(({ x, y, width, height }) => ({ x, y, width, height }));
    // Include all four edges, corners, the control, text and intervening space.
    const samples = { label: 0, text: 0, checkbox: 0, misses: [] };
    const steps = size => Math.ceil((size - 2) / 6);
    const nx = steps(box.width), ny = steps(box.height);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
        const x = box.x + 1 + i * (box.width - 2) / nx;
        const y = box.y + 1 + j * (box.height - 2) / ny;
        const hit = document.elementFromPoint(x, y);
        if (hit === label) samples.label++;
        else if (hit === input) samples.checkbox++;
        else if (label.contains(hit)) samples.text++;
        else samples.misses.push({ x, y, hit: hit?.localName });
    }
    // Include the entire travel envelope even though only a native thumb
    // receives presses. A gap to that envelope holds for every price.
    const controls = [...document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button],[tabindex]')];
    const neighbors = [];
    for (const node of controls) {
        if (node === input || node.contains(input) || node.closest('[inert]') ||
            node.matches(':disabled,[aria-disabled=true]') || !node.checkVisibility({ checkVisibilityCSS: true })) continue;
        if (node.type !== 'range' && getComputedStyle(node).pointerEvents === 'none') continue;
        for (const area of [node, ...node.labels ?? []]) {
            const r = rect(area);
            if (!r.width || !r.height) continue;
            const dx = Math.max(0, r.x - box.x - box.width, box.x - r.x - r.width);
            const dy = Math.max(0, r.y - box.y - box.height, box.y - r.y - r.height);
            const name = prices.includes(node) ? node.slot : node.form === form ? 'reset'
                : node.closest('cem-demo-element')?.getAttribute('legend') || node.localName;
            neighbors.push({ name, tag: node.localName, box: r, gap: Math.hypot(dx, dy) });
        }
    }
    neighbors.sort((a, b) => a.gap - b.gap);
    const last = lines.at(-1);
    const point = split
        ? { x: Math.round((control.x + control.width + lines[0].x) / 2), y: Math.round(box.y + box.height / 2) }
        : { x: Math.round(last.x + last.width / 2), y: Math.round(last.y + last.height / 2) };
    const hit = document.elementFromPoint(point.x, point.y);
    events.length = 0;
    return {
        split, checked: input.checked, box, control, lines, samples, point,
        intended: hit === label ? 'label' : label.contains(hit) && hit !== input ? 'text' : 'other',
        coarse: matchMedia('(pointer: coarse)').matches, rootSize: getComputedStyle(document.documentElement).fontSize,
        zone: getComputedStyle(label).minBlockSize, pageWidth: document.documentElement.scrollWidth,
        above: neighbors.find(n => n.box.y + n.box.height <= box.y),
        nearest: neighbors[0], nearby: neighbors.filter(n => n.gap < 24 || ['start', 'end', 'reset'].includes(n.name)),
    };
}

async function collect(engine, browser, touch) {
    const id = engine + '-' + (touch ? 'touch' : 'mouse');
    const context = await browser.newContext({ hasTouch: touch });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        const path = resolve(root, '.' + url.pathname);
        if (url.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
        return route.fulfill({ path }).catch(() => route.abort());
    });
    const demo = page.locator('cem-demo-element[legend="Native form and reset"] [slot=demo]');
    await withLoadDiagnostics(page, resolve(output, id), { engine, touch }, async () => {
        await page.goto('http://127.0.0.1' + pages + 'cem-slider-gallery.html');
        await demo.locator('cem-slider:not([layout]) input[slot=end]').waitFor();
        await demo.locator('cem-action button').waitFor();
        await page.waitForLoadState('networkidle');
        await page.locator('cem-gallery-page').evaluate(async node => {
            node.dataset.cemDensity = 'normal';
            await window.cemPlaygroundRuntime.whenRenderSettled(node);
        });
        await page.evaluate(() => document.fonts.ready);
        await demo.getByRole('checkbox', { name: 'Use separate tracks' }).evaluate(install);
    });
    for (const override of ['default', 'spacing', 'double']) {
        if (override === 'spacing') await page.evaluate(installTextSpacing);
        if (override === 'double') {
            await page.evaluate(() => window.reflowProbeRestore());
            await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
        }
        for (const width of [320, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            for (const theme of themes) for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
                for (const density of densities) {
                    const tag = [id, override, width, theme, scheme, density].join('-');
                    const profile = { engine, version: browser.version(), touch, override, width, theme, scheme, density,
                        delivery: installed ? 'package' : 'source', observations: [], errors };
                    try {
                        for (const split of [false, true]) {
                            const sample = await page.evaluate(measure, { theme, density, split });
                            profile.observations.push(sample);
                            const { x, y } = sample.point;
                            if (touch) await page.touchscreen.tap(x, y);
                            else await page.mouse.click(x, y);
                            await demo.locator(split ? 'cem-slider:not([layout]) [part~=root]:not([data-layout])'
                                : 'cem-slider[layout=split] [data-layout=split]').waitFor({ timeout: 5000 });
                            sample.after = await page.evaluate(() => {
                                const { input, label, form, prices, events } = window.priceReview;
                                return { checked: input.checked, events, entries: [...new FormData(form)],
                                    retained: label.control === input && input.isConnected && !input.form &&
                                        prices.length === 2 && prices.every(node => node.isConnected && node.form === form) };
                            });
                        }
                    } catch (error) {
                        profile.failure = error.message;
                        profile.events = await page.evaluate(() => window.priceReview.events).catch(() => []);
                    }
                    await writeFile(resolve(output, tag + '.json'), JSON.stringify(profile) + '\n', { flag: 'wx' });
                    assert.ok(!profile.failure, tag + ' ' + profile.failure);
                    assert.deepEqual(errors, []);
                }
            }
            console.log(id, override, width);
        }
    }
    await context.close();
}

await runSliderBrowsers({ chromium, firefox }, collect);
