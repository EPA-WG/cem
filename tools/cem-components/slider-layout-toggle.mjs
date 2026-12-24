// Exercise the canonical gallery declaration and runtime without response overrides.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
const auditOnly = process.argv.includes('--audit');
const declaration = '/packages/cem-components/src/components/cem-slider/cem-slider.xhtml';
const original = await readFile(root + declaration, 'utf8');
const declarationFile = resolve(output, 'cem-slider.xhtml');
const historical = auditOnly && process.argv.includes('--historical');
if (historical) {
    // The original isolated declaration in slider-layout-toggle-02.
    const saved = await readFile(resolve(output, 'candidate.xhtml'));
    assert.equal(createHash('sha256').update(saved).digest('hex'), '22a9aa4590631b3bfbc589c001b4413fd6e1d2beb6a14593924ff9a0e0c65d89');
} else if (auditOnly) assert.equal(await readFile(declarationFile, 'utf8'), original);
else {
    await mkdir(dirname(output), { recursive: true });
    await mkdir(output);
    await writeFile(declarationFile, original);
}
const fallbackIssues = { missing: 'missing', duplicate: 'duplicate', blank: 'missing', external: 'reference' };
const variants = [
    { id: 'named', discrete: true },
    { id: 'legacy', legacy: ['start', 'end'] },
    { id: 'reversed', reverse: true, discrete: true },
    { id: 'mixed', legacy: ['start'], reverse: true },
    { id: 'legacy-reversed', legacy: ['start', 'end'], reverse: true, discrete: true,
        labels: ['  Début ', ' Fin  '] },
    { id: 'missing', fallback: true, labels: [null, 'Upper'] },
    { id: 'duplicate', fallback: true, labels: ['Lower', '  Lower '] },
    { id: 'blank', fallback: true, labels: ['Lower', '  '] },
    { id: 'external', fallback: true, external: true },
    { id: 'single', fallback: true, single: true },
];
const layouts = ['split', 'shared', 'split', null];

async function mount({ variant, density }) {
    const runtime = window.cemPlaygroundRuntime;
    const form = document.createElement('form');
    form.dataset.cemDensity = density;
    form.dataset.theme = 'cem-theme-light';
    const before = document.createElement('button');
    before.type = 'button';
    before.textContent = 'Before';
    const host = document.createElement('cem-slider');
    host.setAttribute('step', '5');
    host.toggleAttribute('discrete', !!variant.discrete);
    host.toggleAttribute('show-tick-marks', !!variant.equal);
    if (variant.external) {
        const label = document.createElement('span');
        label.id = 'upper-bound';
        label.textContent = 'Upper bound';
        form.append(label);
    }
    form.append(before, host);
    const roles = variant.single ? ['single'] : variant.reverse ? ['end', 'start'] : ['start', 'end'];
    for (const role of roles) {
        const input = document.createElement('input');
        input.type = 'range';
        input.name = role;
        input.setAttribute('value', variant.equal ? '50' : role === 'end' ? '75' : '25');
        input.setAttribute(variant.legacy?.includes(role) ? 'data-cem-slider-thumb' : 'slot', role);
        const labels = variant.labels ?? ['Floor <A> & B', 'Upper limit'];
        const label = labels[role === 'end' ? 1 : 0];
        if (label !== null) input.setAttribute('aria-label', label);
        else {
            input.id = 'lower-bound';
            const external = document.createElement('label');
            external.htmlFor = input.id;
            external.textContent = 'Lower bound';
            form.insertBefore(external, before);
        }
        if (variant.external && role === 'end') input.setAttribute('aria-labelledby', 'upper-bound');
        host.append(input);
    }
    document.body.prepend(form);
    await runtime.whenRenderSettled(host);
    const selector = ':scope > [part~=root] > [part~=inputs] > input[type=range]';
    const inputs = [...host.querySelectorAll(selector)];
    const events = [];
    for (const input of inputs) {
        for (const type of ['focus', 'blur', 'input', 'change']) {
            input.addEventListener(type, event => events.push([type, input.name, event.isTrusted, input.value]));
        }
    }
    const removed = [];
    const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.removedNodes) {
            for (const input of inputs) if (node.contains(input)) removed.push(input.name);
        }
    });
    observer.observe(form, { childList: true, subtree: true });
    const describe = node => [node.name, node.defaultValue, node.min, node.max, node.step,
        node.getAttribute('aria-label'), node.getAttribute('aria-labelledby')];
    function snapshot() {
        const current = [...host.querySelectorAll(selector)];
        const root = host.querySelector('[part~=root]');
        const boxes = nodes => [...nodes].map(node => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return { x, y, width, height };
        });
        const captions = root.querySelectorAll('[part~=caption]');
        return {
            issue: root.getAttribute('data-layout-issue'),
            request: host.getAttribute('layout'), split: root.dataset.layout === 'split',
            same: current.length === inputs.length && inputs.every((node, i) =>
                current[i] === node && node.isConnected && node.form === form),
            metadata: current.map(describe), focus: inputs.indexOf(document.activeElement),
            visible: document.activeElement.matches(':focus-visible'),
            values: current.map(node => node.value), form: [...new FormData(form)],
            rendered: current.map(node => root.querySelector('[part~="' + node.name + '-value"]').textContent),
            first: root.dataset.first ?? null,
            captions: [...captions].map(node => node.textContent), captionBoxes: boxes(captions),
            hidden: [...captions].every(node => !!node.closest('[aria-hidden=true]') && !node.children.length),
            inputs: boxes(current), removed: [...removed], events: events.splice(0),
            diagnostics: runtime.diagnosticsFor(host).map(item => item.code),
        };
    }
    window.toggleProbe = {
        host, snapshot, cleanup() { observer.disconnect(); form.remove(); },
        async toggle(layout) {
            if (layout === null) host.removeAttribute('layout');
            else host.setAttribute('layout', layout);
            const immediate = snapshot();
            await runtime.whenRenderSettled(host);
            const settled = snapshot();
            await new Promise(requestAnimationFrame);
            return { immediate, settled, frame: snapshot() };
        },
        async reset() {
            form.reset();
            await new Promise(resolve => setTimeout(resolve, 0));
            return snapshot();
        },
    };
    before.focus();
    return snapshot();
}

async function exercise(page, row) {
    row.initial = await page.evaluate(mount, row);
    row.steps = [];
    const snapshot = () => page.evaluate(() => window.toggleProbe.snapshot());
    for (let index = 0; index < (row.variant.single ? 1 : 2); index++) {
        await page.keyboard.press('Tab');
        const entry = await snapshot();
        const step = { entry, edits: [], transitions: [] };
        row.steps.push(step);
        const key = entry.metadata[index][0] === 'end' ? 'ArrowLeft' : 'ArrowRight';
        await page.keyboard.press(key);
        step.edits.push(await snapshot());
        for (const layout of layouts) {
            step.transitions.push(await page.evaluate(value => window.toggleProbe.toggle(value), layout));
            await page.keyboard.press(key);
            step.edits.push(await snapshot());
        }
    }
    if (!row.variant.single) {
        await page.keyboard.press('Shift+Tab');
        row.returned = await snapshot();
    }
    row.reset = await page.evaluate(() => window.toggleProbe.reset());
    await page.evaluate(() => window.toggleProbe.cleanup());
}

function verify(row) {
    const { variant, density, initial, steps } = row;
    const issue = fallbackIssues[variant.id] ?? null;
    if (!historical) {
        assert.equal(row.warnings.length, issue ? 1 : 0);
        if (issue) assert.match(row.warnings[0], /^\[range-input\] Using shared layout\. /);
        assert.equal(initial.issue, null);
    }
    const roles = variant.single ? ['single'] : variant.reverse ? ['end', 'start'] : ['start', 'end'];
    const defaults = roles.map(role => role === 'end' ? '75' : '25');
    const values = [...defaults];
    const labels = variant.labels ?? ['Floor <A> & B', 'Upper limit'];
    assert.equal(steps.length, roles.length);
    assert.deepEqual(initial.metadata, roles.map((role, i) => [
        role, defaults[i], '0', '100', '5', labels[role === 'end' ? 1 : 0],
        variant.external && role === 'end' ? 'upper-bound' : null,
    ]));
    const size = { normal: 48, compact: 24, 'super-compact': 20 }[density];
    function check(state, index, split, events = []) {
        assert.ok(state.same && state.hidden);
        assert.deepEqual(state.removed, []);
        assert.deepEqual(state.diagnostics, []);
        assert.deepEqual(state.metadata, initial.metadata);
        assert.equal(state.focus, index);
        if (index >= 0) assert.ok(state.visible);
        assert.deepEqual(state.values, values);
        assert.deepEqual(state.rendered, values);
        assert.equal(state.first, split ? roles[0] : null);
        assert.deepEqual(state.form, roles.map((role, i) => [role, values[i]]));
        assert.deepEqual(state.events, events);
        assert.equal(state.split, split);
        assert.deepEqual(state.captions, split ? initial.metadata.map(item => item[5].trim()) : []);
        assert.equal(state.inputs.length, roles.length);
        for (const box of state.inputs) {
            assert.equal(box.height, size);
            assert.equal(box.width, initial.inputs[0].width);
        }
        if (split) {
            const [a, b] = state.inputs;
            const [first, last] = state.captionBoxes;
            assert.ok(first.height > 0 && last.height > 0 && first.y + first.height <= a.y &&
                a.y + a.height <= last.y && last.y + last.height <= b.y, 'separate native rows with captions');
        } else if (!variant.single) assert.deepEqual(state.inputs[0], state.inputs[1]);
    }
    assert.equal(initial.request, null);
    check(initial, -1, false);
    for (const [index, step] of steps.entries()) {
        assert.equal(step.edits.length, layouts.length + 1);
        assert.equal(step.transitions.length, layouts.length);
        const role = roles[index];
        const tab = [['focus', role, true, values[index]]];
        if (index) tab.unshift(['blur', roles[0], true, values[0]]);
        check(step.entry, index, false, tab);
        let split = false;
        for (const [i, edit] of step.edits.entries()) {
            values[index] = String(Number(values[index]) + (role === 'end' ? -5 : 5));
            check(edit, index, split, ['input', 'change'].map(type => [type, role, true, values[index]]));
            if (i === layouts.length) continue;
            const { immediate, settled, frame } = step.transitions[i];
            for (const state of [immediate, settled, frame]) assert.equal(state.request, layouts[i]);
            check(immediate, index, split);
            split = !variant.fallback && layouts[i] === 'split';
            if (!historical) {
                const expected = layouts[i] === 'split' ? issue : null;
                assert.equal(settled.issue, expected);
                assert.equal(frame.issue, expected);
            }
            check(settled, index, split);
            check(frame, index, split);
        }
    }
    if (!variant.single) check(row.returned, 0, false, [
        ['blur', roles[1], true, values[1]], ['focus', roles[0], true, values[0]],
    ]);
    values.splice(0, values.length, ...defaults);
    check(row.reset, 0, false);
}

const widths = [320, 1280];
const densities = ['normal', 'compact', 'super-compact'];
const filename = (engine, width, density, variant) => [engine, width, density, variant.id].join('-') + '.json';

async function replay(engine) {
    let cases = 0, requests = 0, switches = 0, edits = 0;
    for (const width of widths) for (const density of densities) for (const variant of variants) {
        const file = filename(engine, width, density, variant);
        const row = JSON.parse(await readFile(resolve(output, file), 'utf8'));
        assert.deepEqual([row.engine, row.width, row.density, row.variant], [engine, width, density, variant], file);
        assert.deepEqual(row.errors, [], file);
        verify(row);
        cases++;
        for (const step of row.steps) {
            edits += step.edits.length;
            requests += step.transitions.length;
            switches += step.transitions.filter(({ immediate, frame }) => immediate.split !== frame.split).length;
        }
    }
    console.log({ engine, cases, requests, switches, edits });
}

// Exercise both native thumbs from equality on the compiled declaration.
async function forcedPair(page) {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ forcedColors: 'active' });
    await page.evaluate(mount, { variant: { discrete: true, equal: true }, density: 'super-compact' });
    await page.evaluate(() => window.toggleProbe.toggle('split'));
    const paint = disabled => page.evaluate(async disabled => {
        const { host } = window.toggleProbe;
        host.toggleAttribute('disabled', disabled);
        await window.cemPlaygroundRuntime.whenRenderSettled(host);
        const swatch = document.createElement('span');
        host.parentNode.append(swatch);
        const colors = ['GrayText', 'Highlight', 'CanvasText'].map(name => {
            swatch.style.color = name;
            return getComputedStyle(swatch).color;
        });
        swatch.remove();
        const styles = part => [...host.querySelectorAll('[part~="' + part + '"]')].map(node => getComputedStyle(node));
        return {
            forced: matchMedia('(forced-colors: active)').matches, colors,
            tracks: styles('track').map(style => style.backgroundColor),
            active: styles('active-track').map(style => style.backgroundColor),
            ticks: styles('ticks').map(style => style.backgroundImage),
            inputs: [...host.querySelectorAll('input')].map(node => [node.disabled, getComputedStyle(node).forcedColorAdjust]),
            state: window.toggleProbe.snapshot(),
        };
    }, disabled);
    const enabled = await paint(false);
    const drags = [];
    for (const [index, box] of enabled.state.inputs.entries()) {
        const before = await page.evaluate(() => window.toggleProbe.reset());
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.name, [x, y]);
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + (index ? 1 : -1) * box.width / 4, y, { steps: 5 });
        await page.mouse.up();
        drags.push({ hit, before, state: await page.evaluate(() => window.toggleProbe.snapshot()) });
    }
    const disabled = await paint(true);
    await page.evaluate(() => window.toggleProbe.cleanup());
    return { enabled, drags, disabled };
}

function verifyForcedPair({ enabled, disabled, drags, errors, warnings }) {
    assert.deepEqual(errors, []);
    assert.deepEqual(warnings, []);
    for (const sample of [enabled, disabled]) {
        const [gray, highlight, text] = sample.colors;
        const active = sample === disabled ? gray : highlight;
        assert.ok(sample.forced && sample.state.split && sample.state.same);
        assert.deepEqual(sample.tracks, [gray, gray]);
        assert.deepEqual(sample.active, [active, active]);
        assert.equal(sample.ticks.length, 2);
        assert.ok(sample.ticks.every(image => image.includes(text)));
        assert.deepEqual(sample.inputs, Array(2).fill([sample === disabled, 'auto']));
        assert.deepEqual(sample.state.inputs.map(box => box.height), [20, 20]);
    }
    assert.deepEqual(enabled.state.values, ['50', '50']);
    assert.deepEqual(drags.map(drag => drag.hit), ['start', 'end']);
    const [low, high] = drags.map(drag => drag.state.values);
    assert.ok(+low[0] < 50 && low[1] === '50' && high[0] === '50' && +high[1] > 50);
    for (const { hit, before, state } of drags) {
        assert.deepEqual(before.values, ['50', '50']);
        assert.ok(state.same && !state.removed.length);
        assert.deepEqual(state.form, [['start', state.values[0]], ['end', state.values[1]]]);
        const edits = state.events.filter(([type]) => type === 'input' || type === 'change');
        assert.ok(edits.every(([, role, trusted]) => role === hit && trusted));
        assert.ok(edits.some(([type]) => type === 'input'));
        assert.equal(edits.filter(([type]) => type === 'change').length, 1);
    }
}

async function run(engine, browserType) {
    const forcedFile = resolve(output, engine + '-forced.json');
    if (auditOnly) {
        if (!historical) verifyForcedPair(JSON.parse(await readFile(forcedFile, 'utf8')));
        return replay(engine);
    }
    const browser = await browserType.launch();
    const errors = [];
    try {
        const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
        page.on('pageerror', error => errors.push(error.message));
        const warnings = [];
        page.on('console', message => {
            if (message.type() === 'warning' && message.text().startsWith('[range-input]')) warnings.push(message.text());
        });
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            const path = resolve(root, '.' + url.pathname);
            if (url.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
            await route.fulfill({ path }).catch(() => route.abort());
        });
        await withLoadDiagnostics(page, resolve(output, engine), { engine }, async () => {
            await page.goto('http://127.0.0.1/packages/cem-components/playgrounds/cem-slider-gallery.html');
            await page.locator('cem-slider [part~=inputs] input[slot=end]').first().waitFor();
            await page.waitForLoadState('networkidle');
        });
        const failures = [];
        for (const width of widths) {
            await page.setViewportSize({ width, height: 900 });
            for (const density of densities) for (const variant of variants) {
                const row = { engine, version: browser.version(), variant, width, density };
                const file = filename(engine, width, density, variant);
                await exercise(page, row);
                row.warnings = warnings.splice(0);
                try { verify(row); assert.deepEqual(errors, []); }
                catch (error) { failures.push({ file, error: error.stack }); }
                await writeFile(resolve(output, file), JSON.stringify({ ...row, errors }) + '\n', { flag: 'wx' });
            }
        }
        const forced = { ...await forcedPair(page), errors, warnings };
        await writeFile(forcedFile, JSON.stringify(forced, null, 2) + '\n');
        try { verifyForcedPair(forced); }
        catch (error) { failures.push({ file: forcedFile, error: error.stack }); }
        await writeFile(resolve(output, engine + '-failures.json'), JSON.stringify(failures, null, 2) + '\n');
        console.log(engine, failures.length, 'failures', failures[0] ?? '');
        if (failures.length) process.exitCode = 1;
    } finally { await browser.close(); }
}
await Promise.all([run('chromium', chromium), run('firefox', firefox)]);
