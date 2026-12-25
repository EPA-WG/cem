// MW-10 evidence only. Drive the gallery's two projected native inputs without
// assigning values or dispatching events. Only --split adds fixture CSS.
import assert from 'node:assert/strict';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { unpackPlaygroundPackages } from './playground-packages.mjs';
import { runSliderBrowsers } from './slider-browser-runs.mjs';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // Never replace a previous attempt.
const releaseCheck = process.argv.includes('--release-check');
const canonical = process.argv.includes('--canonical');
const packaged = process.argv.includes('--packaged');
const fixture = process.argv.includes('--split');
assert.ok(!(canonical && fixture) && (!packaged || canonical), 'Use --canonical [--packaged] or --split');
const split = canonical || fixture;
const midpoint = process.argv.includes('--midpoint');
assert.ok(!midpoint || (!split && !releaseCheck));
const priceSwitch = process.argv.includes('--price-switch');
const trace = process.argv.includes('--trace-firefox');
if (priceSwitch) assert.ok(canonical && !trace && !releaseCheck, 'Use --price-switch with a full --canonical run');
if (trace) assert.ok(packaged && !releaseCheck && !process.argv.includes('--continue-from'));
const followUp = trace ? resolve(process.argv[process.argv.indexOf('--trace-firefox') + 1])
    : split && releaseCheck && resolve(process.argv[process.argv.indexOf('--release-check') + 1]);
const saved = process.argv.includes('--packages-from') && resolve(process.argv[process.argv.indexOf('--packages-from') + 1]);
if (saved) assert.ok(packaged && !followUp, '--packages-from requires a full --canonical --packaged run');
// Repeat exact packaged traces against the original unpacked archives.
const serveRoot = !packaged ? root : followUp ? resolve(followUp, 'installed') : await unpackPlaygroundPackages(root, output, saved);
const pages = packaged ? '/node_modules/@epa-wg/cem-components/dist/' : '/packages/cem-components/playgrounds/';
if (canonical) {
    const declaration = resolve(serveRoot, '.' + pages, '../src/components/cem-slider/cem-slider.xhtml');
    await writeFile(resolve(output, 'cem-slider.xhtml'), await readFile(declaration), { flag: 'wx' });
}
// Resume an interrupted matrix into a fresh directory. Copy completed
// profiles byte for byte so a repeat cannot replace an observed failure.
const prior = process.argv.includes('--continue-from') && resolve(process.argv[process.argv.indexOf('--continue-from') + 1]);
const retained = new Set();
if (prior) {
    assert.ok(canonical && !releaseCheck);
    assert.deepEqual(await readFile(resolve(prior, 'cem-slider.xhtml')), await readFile(resolve(output, 'cem-slider.xhtml')));
    if (saved) {
        for (const file of (await readdir(output)).filter(name => name.endsWith('.tgz'))) {
            const archive = await readFile(resolve(output, file));
            assert.ok(archive.equals(await readFile(resolve(prior, file))), 'Changed package on resume: ' + file);
        }
    }
    for (const file of await readdir(prior)) {
        if (!/^(chromium|firefox)-(touch|mouse)-.*\.json$/.test(file)) continue;
        const row = JSON.parse(await readFile(resolve(prior, file), 'utf8'));
        assert.equal(Boolean(row.switches), priceSwitch);
        assert.equal(row.delivery, packaged ? 'package' : 'source');
        assert.equal(file, [row.engine, row.touch ? 'touch' : 'mouse', row.width, row.theme, row.scheme, row.density].join('-') + '.json');
        if (!row.touch && row.width === 320 && row.theme === 'light') {
            const image = row.engine + '-mouse-' + row.density + '.png';
            await copyFile(resolve(prior, image), resolve(output, image));
        }
        await copyFile(resolve(prior, file), resolve(output, file));
        retained.add(file);
    }
    console.log('Retained profiles', retained.size, prior);
}
const cases = [
    ['separated', 25, 75], ['close', 45, 50], ['equal', 50, 50],
    ['minimum', 0, 0], ['maximum', 100, 100],
];
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const slots = ['start', 'end'];

function observe(form, { split, canonical }) {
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
                ...(split && { focusVisible: document.activeElement.matches(':focus-visible') }),
                values: values(), focus: document.activeElement.slot, events: keep ? [...events] : events.splice(0),
                form: [...new FormData(form)], attached: inputs.every(node => node.isConnected && node.form === form),
            };
        },
        layout(target = form) {
            const host = target.querySelector('cem-slider');
            return { height: host.getBoundingClientRect().height, inputs: [...host.querySelectorAll('input[type=range]')].map(node => {
                const { width, height } = node.getBoundingClientRect();
                return [node.name, node.getAttribute('aria-label'), width, height];
            }) };
        },
        geometry() {
            const [a, b] = inputs.map(node => node.getBoundingClientRect());
            const radius = a.height / 2;
            const y = Math.floor(a.top + radius);
            const centers = values().map(value => a.left + radius + (a.width - a.height) * value / 100);
            // Compare predicted centers to the native hit map. No locator clicks,
            // which can retry intercepted actions and obscure the actual recipient.
            function scan(y) {
                const runs = [];
                for (let x = Math.floor(centers[0] - radius); x <= Math.ceil(centers[1] + radius); x++) {
                    const hit = document.elementFromPoint(x, y);
                    const target = inputs.includes(hit) ? hit.slot : null;
                    if (runs.at(-1)?.target === target) runs.at(-1).last = x;
                    else runs.push({ first: x, last: x, target });
                }
                return runs;
            }
            const runs = scan(y);
            const endY = Math.floor(b.top + radius);
            const host = form.querySelector('cem-slider');
            const rail = host.querySelector('[part~=track]');
            const labels = [...host.querySelectorAll('[part~=start-value], [part~=end-value]')];
            const box = node => {
                const { top, bottom, left, right } = node.getBoundingClientRect();
                return { top, bottom, left, right };
            };
            return { ...(split && { endY, endRuns: scan(endY), boxes: inputs.map(box),
                host: box(host), labels: labels.map(box), rail: box(rail),
                ...(canonical ? {
                    captions: [...host.querySelectorAll('[part~=caption]')].map(node => [node.textContent, box(node)]),
                    rails: [...host.querySelectorAll('[part~=track]')].map(box),
                    active: [...host.querySelectorAll('[part~=active-track]')].map(box),
                    ticks: [...host.querySelectorAll('[part~=ticks]')].map(box),
                } : { upperRailOffset: getComputedStyle(rail, '::before').translate }) }),
                centers, y, size: a.height, width: a.width, runs,
                aligned: a.left === b.left && (split ? a.bottom < b.top : a.top === b.top) && a.width === b.width && a.height === b.height,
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
        window.sliderTrace?.prepared();
        return probe.values();
    });
    assert.deepEqual(current, values);
}

function routes(name, { centers: [start, end], size }, touch) {
    // At equality the center is a boundary, so aim inside each movable half.
    if (midpoint && start === end) {
        if (name === 'minimum') return [['end', end]];
        if (name === 'maximum') return [['start', start]];
        return [['start', start - size / 4], ['end', end + size / 4]];
    }
    if (split && start === end && touch) return [['start', start], ['end', end]];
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
    const result = { aim, intended, x, immediate, ...await page.evaluate(() => window.sliderProbe.snapshot()) };
    // Preserve the immediate result even when Firefox delivers release later.
    if ((canonical || midpoint) && !releaseCheck && (!result.events.some(e => e.type === 'pointerup') ||
        (!touch && !result.events.some(e => e.type === 'change')))) {
        await page.waitForFunction(touch => window.sliderProbe.events.some(e => e.type === (touch ? 'pointerup' : 'change')),
            touch, { timeout: 2000 }).catch(error => { if (error.name !== 'TimeoutError') throw error; });
        result.later = await page.evaluate(() => window.sliderProbe.snapshot());
    }
    return result;
}

async function measure(page, touch, name, ...values) {
    await prepare(page, values);
    const geometry = await page.evaluate(() => window.sliderProbe.geometry());
    assert.ok(geometry.aligned && geometry.direction === 'ltr' && geometry.size > 0 && geometry.width > geometry.size);
    assert.equal(geometry.coarse, touch);
    const trials = [];
    for (const [aim, center] of routes(name, geometry, touch)) {
        if (trials.length) await prepare(page, values);
        const y = split && aim === 'end' ? geometry.endY : geometry.y;
        trials.push(await pointerTrial(page, touch, { ...geometry, y }, aim, center));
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
    const state = { name, values, geometry, trials, keys };
    if (split && name === 'equal') {
        // Attempt crossing in both directions through native key handling.
        state.crossing = [];
        for (const [i, key] of ['End', 'Home'].entries()) {
            await prepare(page, values);
            await page.evaluate(index => window.sliderProbe.inputs[index].focus({ preventScroll: true }), i);
            await page.keyboard.press(key);
            state.crossing.push(await page.evaluate(() => window.sliderProbe.snapshot()));
        }
    }
    return state;
}

// Original follow-up checks two profiles. In split mode select exactly the
// incomplete Firefox mouse observations from the supplied audit.
async function checkReleases(page, errors) {
    const targets = followUp ? JSON.parse(await readFile(resolve(followUp, 'audit.json'), 'utf8')).incomplete
        : ['normal', 'super-compact'].map(density => ({ density, name: 'close', aim: 'start-edge' }));
    assert.ok(targets.length);
    for (const [index, target] of targets.entries()) {
        const profile = followUp ? JSON.parse(await readFile(resolve(followUp, target.file), 'utf8'))
            : { engine: 'firefox', touch: false, width: 320, scheme: 'light', theme: 'contrast-light', density: target.density };
        const { name, aim } = target;
        const { engine, touch, width, scheme, theme, density } = profile;
        assert.ok(engine === 'firefox' && !touch);
        if (canonical) assert.equal(profile.delivery, packaged ? 'package' : 'source');
        const [, ...values] = cases.find(([state]) => state === name);
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
        await page.locator('cem-gallery-page > [part=content]').evaluate((node, state) => {
            node.dataset.theme = 'cem-theme-' + state.theme;
            node.dataset.cemDensity = state.density;
        }, { theme, density });
        for (let i = 0; i < 10; i++) {
            await prepare(page, values);
            const geometry = await page.evaluate(() => window.sliderProbe.geometry());
            const [, center] = routes(name, geometry, false).find(([route]) => route === aim);
            const y = split && aim === 'end' ? geometry.endY : geometry.y;
            const trial = await pointerTrial(page, false, { ...geometry, y }, aim, center);
            const prefix = followUp ? index : density;
            await writeFile(resolve(output, prefix + '-' + i + '.json'),
                JSON.stringify({ target, geometry, trial, errors }) + '\n', { flag: 'wx' });
            assert.deepEqual(errors, []);
            assert.equal(geometry.size, density === 'normal' ? 48 : density === 'compact' ? 24 : 20);
            assert.ok(trial.attached && trial.focus === trial.intended);
            assert.deepEqual(trial.form, [['minimum', String(trial.values[0])], ['maximum', String(trial.values[1])]]);
            assert.equal(trial.events[0]?.type, 'pointerdown');
            assert.ok(trial.events.every(event => event.trusted && event.target === trial.intended));
            assert.ok(trial.events.some(event => event.type === 'pointerup'));
            assert.equal(trial.events.at(-1)?.type, 'change');
            const [start, end] = trial.values;
            assert.ok(aim === 'end' ? start === values[0] && end > values[1] : start < values[0] && end === values[1]);
        }
    }
}

async function openGallery(engine, browser, touch) {
    const id = engine + (touch ? '-touch' : '-mouse');
    const context = await browser.newContext({ hasTouch: touch });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        const path = resolve(serveRoot, '.' + url.pathname);
        if (url.origin !== 'http://127.0.0.1' || !path.startsWith(serveRoot + '/')) return route.abort();
        await route.fulfill({ path }).catch(() => route.abort());
    });
    const shared = page.locator('cem-demo-element[legend="Native form and reset"] [slot=demo] form');
    const form = canonical && !priceSwitch ? page.locator('cem-demo-element[legend="Split tracks and reset"] [slot=demo] form') : shared;
    await withLoadDiagnostics(page, resolve(output, id), { engine, touch }, async () => {
        await page.goto('http://127.0.0.1' + pages + 'cem-slider-gallery.html');
        await form.locator('cem-slider [part~=inputs] input[slot=end]').waitFor();
        await page.waitForLoadState('networkidle');
        // Match the existing pointer matrix. Coarse compact inherits its
        // coupling minimum, so do not inherit the toolbar's super-compact value.
        await page.locator('cem-gallery-page').evaluate(async node => {
            node.dataset.cemDensity = 'normal';
            await window.cemPlaygroundRuntime.whenRenderSettled(node);
        });
        await page.evaluate(() => document.fonts.ready);
        if (canonical) {
            if (!priceSwitch) await form.locator('cem-slider[layout=split] [part~=root][data-layout=split]').waitFor();
            await shared.locator('cem-slider:not([layout]) input[slot=end]').waitFor();
        }
        await form.evaluate(observe, { split, canonical });
        assert.deepEqual(await page.evaluate(() => window.sliderProbe.inputs.map(node =>
            [node.slot, node.name, node.min, node.max, node.step, node.defaultValue])),
        [['start', 'minimum', '0', '100', '5', '25'], ['end', 'maximum', '0', '100', '5', '75']]);
    });
    return { page, context, errors, shared, form, id };
}

// Change only the presentation of the edited original pair. Capture the
// checkbox events separately so they cannot satisfy a native thumb trial.
async function changePriceLayout(page, form, touch, separate) {
    await prepare(page, separate ? [100, 100] : [0, 0]);
    const box = page.locator('cem-demo-element[legend="Native form and reset"] [slot=demo]')
        .getByRole('checkbox', { name: 'Use separate tracks' });
    if (touch) await box.tap();
    else await box.click();
    await form.locator(separate ? 'cem-slider[layout=split] [data-layout=split]'
        : 'cem-slider:not([layout]) [part~=root]:not([data-layout=split])').waitFor();
    return box.evaluate(input => {
        const probe = window.sliderProbe;
        const host = probe.form.querySelector('cem-slider');
        const values = [...host.querySelectorAll('[part~=start-value], [part~=end-value]')];
        const label = input.closest('label');
        return {
            ...probe.snapshot(), checked: input.checked, outside: !input.form,
            layout: host.getAttribute('layout'), tracks: host.querySelectorAll('[part~=track]').length,
            clearance: Math.min(...values.map(el => el.getBoundingClientRect().top)) - label.getBoundingClientRect().bottom,
            overflow: document.documentElement.scrollWidth - innerWidth,
        };
    });
}

async function run(engine, browser, touch) {
    const { page, context, errors, shared, form, id } = await openGallery(engine, browser, touch);
    if (trace) {
        const { installTrace } = await import('./slider-firefox-trace.mjs');
        await page.evaluate(installTrace, true);
    }
    const sheet = fixture && await page.addStyleTag({ path: resolve(import.meta.dirname, 'fixtures/slider-split-tracks.css') });
    if (releaseCheck) {
        await checkReleases(page, errors);
        await context.close();
        return;
    }
    for (const width of trace ? [320] : [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of themes) {
            for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
                for (const density of ['normal', 'compact', 'super-compact']) {
                    const file = [id, width, theme, scheme, density].join('-') + '.json';
                    if (retained.has(file)) continue;
                    await page.locator('cem-gallery-page > [part=content]').evaluate((node, state) => {
                        node.dataset.theme = 'cem-theme-' + state.theme;
                        node.dataset.cemDensity = state.density;
                    }, { theme, density });
                    const row = { engine, version: browser.version(), touch, width, theme, scheme, density, states: [] };
                    if (canonical) row.delivery = packaged ? 'package' : 'source';
                    if (priceSwitch) {
                        const original = await shared.evaluate(node => window.sliderProbe.layout(node));
                        row.switches = [await changePriceLayout(page, form, touch, true)];
                        row.layout = { original, split: await page.evaluate(() => window.sliderProbe.layout()) };
                    } else if (canonical) {
                        row.layout = await shared.evaluate(node => ({
                            original: window.sliderProbe.layout(node), split: window.sliderProbe.layout(),
                        }));
                    } else if (fixture) {
                        row.layout = await sheet.evaluate(style => {
                            style.sheet.disabled = true;
                            const original = window.sliderProbe.layout();
                            style.sheet.disabled = false;
                            return { original, split: window.sliderProbe.layout() };
                        });
                    }
                    for (const spec of cases) row.states.push(await measure(page, touch, ...spec));
                    if (split) {
                        await prepare(page, [25, 75]);
                        row.reset = await page.evaluate(() => window.sliderProbe.snapshot());
                        if (!touch && theme === 'light' && width === 320) {
                            await form.locator('cem-slider').screenshot({ path: resolve(output, id + '-' + density + '.png') });
                        }
                    }
                    if (priceSwitch) row.switches.push(await changePriceLayout(page, form, touch, false));
                    await writeFile(resolve(output, file),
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

if (trace) {
    const { traceFirefox } = await import('./slider-firefox-trace.mjs');
    await traceFirefox({ firefox, output, followUp, openGallery, prepare, pointerTrial, run });
} else await runSliderBrowsers({ chromium, firefox }, run, releaseCheck);
