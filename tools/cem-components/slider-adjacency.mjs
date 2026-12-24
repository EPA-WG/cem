// MW-10 evidence only. Drive the gallery's two projected native inputs without
// changing their markup, styles, values or hit routing from script.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // Never replace a previous attempt.
const releaseCheck = process.argv.includes('--release-check');
const cases = [
    ['separated', 25, 75], ['close', 45, 50], ['equal', 50, 50],
    ['minimum', 0, 0], ['maximum', 100, 100],
];
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const slots = ['start', 'end'];

function observe(form) {
    const inputs = [...form.querySelectorAll('cem-slider input[type=range]')];
    const values = () => inputs.map(node => node.valueAsNumber);
    const events = [];
    for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'keydown', 'input', 'change']) {
        document.addEventListener(type, event => events.push({
            type, trusted: event.isTrusted, target: inputs.includes(event.target) ? event.target.slot : event.target.localName,
            pointer: event.pointerType, x: event.clientX, y: event.clientY, key: event.key, values: values(),
        }));
    }
    window.sliderProbe = {
        inputs, form, values, events,
        snapshot(keep = false) {
            return {
                values: values(), focus: document.activeElement.slot, events: keep ? [...events] : events.splice(0),
                form: [...new FormData(form)], attached: inputs.every(node => node.isConnected && node.form === form),
            };
        },
        geometry() {
            const [a, b] = inputs.map(node => node.getBoundingClientRect());
            const radius = a.height / 2;
            const y = Math.floor(a.top + radius);
            const centers = values().map(value => a.left + radius + (a.width - a.height) * value / 100);
            // Compare predicted centers to the native hit map. No locator clicks,
            // which can retry intercepted actions and obscure the actual recipient.
            const runs = [];
            for (let x = Math.floor(centers[0] - radius); x <= Math.ceil(centers[1] + radius); x++) {
                const hit = document.elementFromPoint(x, y);
                const target = inputs.includes(hit) ? hit.slot : null;
                if (runs.at(-1)?.target === target) runs.at(-1).last = x;
                else runs.push({ first: x, last: x, target });
            }
            return { centers, y, size: a.height, width: a.width, runs,
                aligned: a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height,
                direction: getComputedStyle(inputs[0]).direction, coarse: matchMedia('(pointer: coarse)').matches };
        },
    };
}

async function prepare(page, values) {
    // Use the gallery defaults and native keyboard steps to reach every state.
    await page.evaluate(() => {
        const { form } = window.sliderProbe;
        form.reset();
        form.querySelector('button').focus({ preventScroll: true });
    });
    const order = values[0] === 100 ? [1, 0] : [0, 1];
    for (const index of order) {
        const delta = values[index] - [25, 75][index];
        if (!delta) continue;
        await page.evaluate(i => window.sliderProbe.inputs[i].focus({ preventScroll: true }), index);
        if (values[index] === 0 || values[index] === 100) await page.keyboard.press(values[index] ? 'End' : 'Home');
        else for (let n = 0; n < Math.abs(delta) / 5; n++) await page.keyboard.press(delta < 0 ? 'ArrowLeft' : 'ArrowRight');
    }
    const current = await page.evaluate(async () => {
        const probe = window.sliderProbe;
        probe.form.querySelector('button').focus({ preventScroll: true });
        probe.inputs[0].scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        probe.events.length = 0;
        return probe.values();
    });
    assert.deepEqual(current, values);
}

function routes(name, { centers: [start, end], size }, touch) {
    if (start === end && touch) return [['shared', start]];
    const points = [];
    if (name !== 'minimum') points.push(['start', start]);
    if (name !== 'maximum') points.push(['end', end]);
    if (name === 'close' && end - start < size) {
        // Midpoint of the predicted exposed start segment when the end overlaps.
        points.push(['start-edge', start - size / 2 + (end - start) / 2]);
    }
    return points;
}

async function pointerTrial(page, touch, { width, y, size }, aim, center) {
    const x = Math.round(center);
    const intended = aim === 'shared' ? null : aim.startsWith('start') ? 'start' : 'end';
    if (touch) await page.touchscreen.tap(x, y);
    else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + (intended === 'start' ? -1 : 1) * (width - size) * .15, y, { steps: 3 });
        await page.mouse.up();
    }
    let immediate;
    if (releaseCheck) {
        immediate = await page.evaluate(() => window.sliderProbe.snapshot(true));
        await page.waitForFunction(() => ['pointerup', 'change'].every(type =>
            window.sliderProbe.events.some(event => event.type === type)), null, { timeout: 2000 }).catch(error => {
            if (error.name !== 'TimeoutError') throw error;
        });
    }
    return { aim, intended, x, immediate, ...await page.evaluate(() => window.sliderProbe.snapshot()) };
}

async function measure(page, touch, name, ...values) {
    await prepare(page, values);
    const geometry = await page.evaluate(() => window.sliderProbe.geometry());
    assert.ok(geometry.aligned && geometry.direction === 'ltr' && geometry.size > 0 && geometry.width > geometry.size);
    assert.equal(geometry.coarse, touch);
    const trials = [];
    for (const [aim, center] of routes(name, geometry, touch)) {
        if (trials.length) await prepare(page, values);
        trials.push(await pointerTrial(page, touch, geometry, aim, center));
    }

    // Keyboard access is independent of hit testing. Approach each input via
    // Tab or reverse Tab, then move the available endpoints apart by one step.
    const keys = [];
    for (const [i, slot] of slots.entries()) {
        if (values[i] === (i ? 100 : 0)) continue;
        await prepare(page, values);
        await page.evaluate(index => window.sliderProbe.inputs[1 - index].focus({ preventScroll: true }), i);
        await page.keyboard.press(i ? 'Tab' : 'Shift+Tab');
        await page.keyboard.press(i ? 'ArrowRight' : 'ArrowLeft');
        keys.push({ intended: slot, ...await page.evaluate(() => window.sliderProbe.snapshot()) });
    }
    return { name, values, geometry, trials, keys };
}

async function run(engine, browser, touch) {
    const id = engine + (touch ? '-touch' : '-mouse');
    const context = await browser.newContext({ hasTouch: touch });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        const path = resolve(root, '.' + url.pathname);
        if (url.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
        await route.fulfill({ path }).catch(() => route.abort());
    });
    const form = page.locator('cem-demo-element[legend="Native form and reset"] [slot=demo] form');
    await withLoadDiagnostics(page, resolve(output, id), { engine, touch }, async () => {
        await page.goto('http://127.0.0.1/packages/cem-components/playgrounds/cem-slider-gallery.html');
        await form.locator('cem-slider [part~=inputs] input[slot=end]').waitFor();
        await page.waitForLoadState('networkidle');
        // Match the existing pointer matrix. Coarse compact inherits its
        // coupling minimum, so do not inherit the toolbar's super-compact value.
        await page.locator('cem-gallery-page').evaluate(async node => {
            node.dataset.cemDensity = 'normal';
            await window.cemPlaygroundRuntime.whenRenderSettled(node);
        });
        await page.evaluate(() => document.fonts.ready);
        await form.evaluate(observe);
        assert.deepEqual(await page.evaluate(() => window.sliderProbe.inputs.map(node =>
            [node.slot, node.name, node.min, node.max, node.step, node.defaultValue])),
        [['start', 'minimum', '0', '100', '5', '25'], ['end', 'maximum', '0', '100', '5', '75']]);
    });
    if (releaseCheck) {
        // Follow up only the two incomplete immediate Firefox observations.
        // Save the first snapshot before allowing more time for release.
        await page.setViewportSize({ width: 320, height: 900 });
        await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
        for (const density of ['normal', 'super-compact']) {
            await page.locator('cem-gallery-page > [part=content]').evaluate((node, value) => {
                node.dataset.theme = 'cem-theme-contrast-light';
                node.dataset.cemDensity = value;
            }, density);
            for (let i = 0; i < 10; i++) {
                await prepare(page, [45, 50]);
                const geometry = await page.evaluate(() => window.sliderProbe.geometry());
                const [, center] = routes('close', geometry, false).find(([aim]) => aim === 'start-edge');
                const trial = await pointerTrial(page, false, geometry, 'start-edge', center);
                await writeFile(resolve(output, density + '-' + i + '.json'),
                    JSON.stringify({ geometry, trial, errors }) + '\n', { flag: 'wx' });
                assert.deepEqual(errors, []);
                assert.equal(geometry.size, density === 'normal' ? 48 : 20);
                assert.equal(trial.events[0].type, 'pointerdown');
                assert.ok(trial.events.every(event => event.trusted && event.target === 'start'));
                assert.ok(trial.events.some(event => event.type === 'pointerup'));
                assert.equal(trial.events.at(-1).type, 'change');
                assert.ok(trial.values[0] < 45 && trial.values[1] === 50);
            }
        }
        await context.close();
        return;
    }
    for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of themes) {
            for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
                for (const density of ['normal', 'compact', 'super-compact']) {
                    await page.locator('cem-gallery-page > [part=content]').evaluate((node, state) => {
                        node.dataset.theme = 'cem-theme-' + state.theme;
                        node.dataset.cemDensity = state.density;
                    }, { theme, density });
                    const row = { engine, version: browser.version(), touch, width, theme, scheme, density, states: [] };
                    for (const spec of cases) row.states.push(await measure(page, touch, ...spec));
                    await writeFile(resolve(output, [id, width, theme, scheme, density].join('-') + '.json'),
                        JSON.stringify({ ...row, errors }) + '\n', { flag: 'wx' });
                    assert.deepEqual(errors, []);
                    const expectedSize = density === 'super-compact' ? 20 : density === 'compact' && !touch ? 24 : 48;
                    for (const state of row.states) assert.equal(state.geometry.size, expectedSize, id + ' ' + density);
                }
                console.log(id, width, theme, scheme);
            }
        }
    }
    await context.close();
}

await Promise.all(Object.entries(releaseCheck ? { firefox } : { chromium, firefox }).map(async ([engine, type]) => {
    const browser = await type.launch();
    try { await Promise.all((releaseCheck ? [false] : [false, true]).map(touch => run(engine, browser, touch))); }
    finally { await browser.close(); }
}));
