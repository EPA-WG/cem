// Independent audit. Never replace a raw observation with a later successful route.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PNG } from 'pngjs';

const directory = resolve(process.argv[2]);
// Supplying the original report directory requires matching profiles and
// retains its failed attempts as a distinct comparison group.
const baseline = process.argv[3];
const delivery = process.argv[4];
const priceSwitch = process.argv.includes('--price-switch');
if (priceSwitch) assert.ok(delivery && baseline);
if (delivery) assert.ok(baseline && ['source', 'package'].includes(delivery));
const comparison = baseline && { heights: {}, crossing: 0, matchedFailures: 0, recovered: 0, equalValueTaps: 0 };
const summary = { profiles: 0, versions: {}, geometry: {}, pointer: {}, keyboard: 0, incomplete: [], failures: [] };
if (delivery) Object.assign(summary, { delivery, later: [], thumbPaint: [] });
if (priceSwitch) summary.switches = { count: 0, minimumClearance: Infinity };
const states = [
    ['separated', [25, 75]], ['close', [45, 50]], ['equal', [50, 50]],
    ['minimum', [0, 0]], ['maximum', [100, 100]],
];
const slots = ['start', 'end'];
const valid = values => values.length === 2 && values[0] <= values[1] &&
    values.every(value => value >= 0 && value <= 100 && value % 5 === 0);

function checkResult(result) {
    assert.ok(result.attached && valid(result.values));
    assert.deepEqual(result.form, [['minimum', String(result.values[0])], ['maximum', String(result.values[1])]]);
    assert.ok(result.events.every(event => event.trusted && valid(event.values)));
    return result.events.filter(event => ['input', 'change'].includes(event.type));
}

// The center of a solid native thumb should occlude the rail and tick marks.
// Read the reset screenshot using its 25/75 geometry, away from curved edges.
async function auditThumbPaint(row) {
    const file = [row.engine, 'mouse', row.density].join('-') + '.png';
    const image = PNG.sync.read(await readFile(resolve(directory, file)));
    const g = row.states[0].geometry;
    assert.ok(Math.abs(image.width - g.width) <= 1);
    for (const [i, box] of g.boxes.entries()) {
        const x = Math.round(g.centers[i] - g.host.left);
        const y = Math.round((box.top + box.bottom) / 2 - g.host.top);
        assert.ok(x >= 5 && y >= 5 && x + 5 < image.width && y + 5 < image.height);
        const colors = new Set();
        for (let dx = -5; dx <= 5; dx++) for (let dy = -5; dy <= 5; dy++) {
            colors.add(image.data.readUInt32BE(4 * ((y + dy) * image.width + x + dx)));
        }
        summary.thumbPaint.push({ file, slot: slots[i], colors: colors.size });
    }
}

function verifyCanonicalRails(g, [start, end]) {
    assert.deepEqual(g.captions.map(([label]) => label), ['Minimum price', 'Maximum price']);
    assert.equal(g.rails.length, 2);
    assert.deepEqual(g.ticks, g.rails);
    assert.equal(g.active.length, 2);
    const near = (a, b) => assert.ok(Math.abs(a - b) < .1, `${a} vs ${b}`);
    for (const [i, input] of g.boxes.entries()) {
        const [, caption] = g.captions[i], value = g.labels[i], rail = g.rails[i], segment = g.active[i];
        assert.ok(caption.left >= input.left && caption.right > caption.left && caption.right < value.left);
        assert.ok(caption.top >= (i ? g.boxes[0].bottom : g.host.top) && caption.bottom > caption.top && caption.bottom < input.top);
        near(caption.top, value.top);
        assert.ok(rail.bottom > rail.top);
        near(rail.left, input.left);
        near(rail.right, input.right);
        near((rail.top + rail.bottom) / 2, (input.top + input.bottom) / 2);
        near(segment.top, rail.top);
        near(segment.bottom, rail.bottom);
        near(segment.left, input.left + g.width * start / 100);
        near(segment.right, input.left + g.width * end / 100);
    }
}

function verifyLayout(row, prior) {
    assert.equal(row.delivery, delivery);
    const { original, split } = row.layout;
    const { width, size } = prior.states[0].geometry;
    for (const key of ['version', 'engine', 'touch', 'width', 'theme', 'scheme', 'density']) {
        assert.equal(row[key], prior[key]);
    }
    assert.deepEqual(original.inputs, [['minimum', 'Minimum price', width, size], ['maximum', 'Maximum price', width, size]]);
    assert.deepEqual(split.inputs, original.inputs);
    // Canonical captions wrap with available width and browser font metrics.
    const key = [...(delivery ? [row.engine, row.width] : []), row.density, row.touch ? 'touch' : 'mouse'].join('/');
    const heights = [original.height, split.height].map(value => Number(value.toFixed(1)));
    comparison.heights[key] ??= heights;
    assert.deepEqual(heights, comparison.heights[key]);
    checkResult(row.reset);
    assert.deepEqual(row.reset.values, [25, 75]);

    for (const state of row.states) {
        const g = state.geometry;
        const shared = prior.states.find(item => item.name === state.name).geometry;
        assert.deepEqual([g.centers, g.width, g.size], [shared.centers, shared.width, shared.size]);
        const [top, bottom] = g.boxes;
        const [first, second] = g.labels;
        assert.ok(top.bottom < second.top && second.bottom < bottom.top && first.bottom < top.top);
        // Firefox can sum a fractional label origin and width to 1239.000046
        // for a flush 1239px edge. Keep the original fixture comparison exact.
        const epsilon = delivery ? .001 : 0;
        for (const box of [...g.boxes, ...g.labels]) {
            assert.ok(box.left >= g.host.left - epsilon && box.right <= g.host.right + epsilon && box.right > box.left);
            assert.ok(box.top >= g.host.top - .1 && box.bottom <= g.host.bottom + .1 && box.bottom > box.top);
        }
        const middle = box => (box.top + box.bottom) / 2;
        assert.equal(g.y, Math.floor(middle(top)));
        assert.equal(g.endY, Math.floor(middle(bottom)));
        for (const box of g.boxes) {
            assert.ok(Math.abs(box.bottom - box.top - size) < .1 && box.right - box.left === width);
        }
        assert.ok(Math.abs(g.host.bottom - g.host.top - split.height) < .1);
        if (delivery) verifyCanonicalRails(g, state.values);
        else {
            const offset = Number.parseFloat(g.upperRailOffset.split(' ')[1]);
            assert.ok(Math.abs(middle(g.rail) + offset - middle(top)) < .1);
            assert.ok(Math.abs(middle(g.rail) - middle(bottom)) < .1);
        }
        for (const [i, runs] of [g.runs, g.endRuns].entries()) {
            const x = Math.round(g.centers[i]);
            assert.equal(runs.find(run => run.first <= x && x <= run.last)?.target, slots[i]);
            assert.ok(runs.every(run => !run.target || run.target === slots[i]));
        }
        if (state.name !== 'equal') continue;
        assert.equal(state.crossing.length, 2);
        for (const [i, result] of state.crossing.entries()) {
            const changes = checkResult(result);
            assert.equal(result.focus, slots[i]);
            assert.equal(result.events[0].key, i ? 'Home' : 'End');
            assert.equal(changes[0]?.type, 'input');
            assert.ok(result.events.every(event => event.target === slots[i]));
            for (const item of [...changes, result]) assert.deepEqual(item.values, [50, 50]);
            comparison.crossing++;
        }
    }
}

function auditPriceSwitches(row) {
    assert.equal(row.switches.length, 2);
    for (const [i, result] of row.switches.entries()) {
        const expected = i ? [0, 0] : [100, 100];
        assert.deepEqual(result.values, expected);
        assert.deepEqual([result.checked, result.layout, result.tracks, result.outside],
            i ? [false, null, 1, true] : [true, 'split', 2, true]);
        assert.deepEqual(result.events.map(e => e.type), ['pointerdown', 'pointerup', 'input', 'change']);
        for (const event of result.events) {
            assert.equal(event.target, 'input'); // The two native ranges are recorded as start and end.
            assert.deepEqual(event.values, expected);
            if (event.type.startsWith('pointer')) assert.equal(event.pointer, row.touch ? 'touch' : 'mouse');
        }
        checkResult(result);
        assert.equal(result.overflow, 0);
        assert.ok(Number.isFinite(result.clearance) && result.clearance > 0);
        summary.switches.minimumClearance = Math.min(summary.switches.minimumClearance, result.clearance);
        summary.switches.count++;
    }
}

function audit(row, file, failed) {
    assert.equal(Boolean(row.switches), priceSwitch, file + ' must match --price-switch mode');
    if (priceSwitch) auditPriceSwitches(row);
    const { engine, touch, width, density, version } = row;
    assert.deepEqual(row.errors, []);
    summary.versions[engine] ??= version;
    assert.equal(version, summary.versions[engine]);
    summary.profiles++;
    assert.deepEqual(row.states.map(state => [state.name, state.values]), states);
    for (const { name, values, geometry, trials, keys } of row.states) {
        const { size, centers, runs, coarse } = geometry;
        assert.equal(size, density === 'super-compact' ? 20 : density === 'compact' && !touch ? 24 : 48);
        assert.equal(coarse, touch);
        assert.ok(geometry.aligned && geometry.direction === 'ltr' && geometry.width > size);
        const spacing = Number((centers[1] - centers[0]).toFixed(2));
        const band = [width, size, name].join('/');
        const map = summary.geometry[band] ??= { spacing, profiles: 0, startSamples: [] };
        assert.equal(map.spacing, spacing);
        map.profiles++;
        const startSamples = runs.filter(run => run.target === 'start').reduce((n, run) => n + run.last - run.first + 1, 0);
        if (!map.startSamples.includes(startSamples)) map.startSamples.push(startSamples);

        const available = slots.filter((slot, i) => values[i] !== (i ? 100 : 0));
        assert.deepEqual(keys.map(key => key.intended), available);
        for (const key of keys) {
            const changes = checkResult(key);
            const i = slots.indexOf(key.intended);
            const expected = [...values];
            expected[i] += i ? 5 : -5;
            assert.equal(key.focus, key.intended);
            if (baseline) assert.ok(key.focusVisible);
            assert.deepEqual(key.values, expected);
            assert.ok(key.events.some(event => event.key === 'Tab'));
            assert.ok(key.events.some(event => event.key === (i ? 'ArrowRight' : 'ArrowLeft') && event.target === key.intended));
            assert.deepEqual(changes.map(event => event.type), ['input', 'change']);
            assert.ok(changes.every(event => event.target === key.intended));
            summary.keyboard++;
        }

        const aims = touch && !spacing ? (baseline ? [...slots] : ['shared']) : [...available];
        if (name === 'close' && spacing < size) aims.push('start-edge');
        assert.deepEqual(trials.map(trial => trial.aim), aims);
        for (const trial of trials) {
            const { aim, intended, events } = trial;
            assert.equal(intended, aim === 'shared' ? null : aim === 'start-edge' ? 'start' : aim);
            const changes = checkResult(trial);
            if (delivery && trial.later) {
                checkResult(trial.later);
                const all = [...events, ...trial.later.events];
                const complete = all.every(e => e.target === intended && e.type !== 'pointercancel') &&
                    all.some(e => e.type === 'pointerup') && all.some(e => e.type === 'pointerdown') &&
                    (touch || all.at(-1)?.type === 'change');
                summary.later.push({ file, name, aim, complete, values: trial.later.values });
            }
            const presses = events.filter(event => event.type === 'pointerdown');
            const group = [touch ? 'touch' : 'mouse', width, name, aim].join('/');
            const counts = summary.pointer[group] ??= { trials: 0, start: 0, end: 0, other: 0, changed: 0, failures: 0 };
            counts.trials++;
            const matched = failed?.has([file, name, aim].join('/'));
            if (matched) comparison.matchedFailures++;
            if (baseline && touch && !spacing) comparison.equalValueTaps++;
            if (baseline && !events.length) {
                counts.other++;
                counts.failures++;
                summary.incomplete.push({ file, name, aim, missingPress: true });
                summary.failures.push({ file, name, aim, actual: null, focus: trial.focus, values: trial.values });
                continue;
            }
            assert.equal(presses.length, 1);
            const [down] = presses;
            const pointer = touch ? 'touch' : 'mouse';
            assert.equal(down.pointer, pointer);
            const x = aim === 'start-edge' ? (centers[0] + centers[1] - size) / 2 : centers[aim === 'end' ? 1 : 0];
            assert.equal(trial.x, Math.round(x));
            const y = baseline && aim === 'end' ? geometry.endY : geometry.y;
            assert.ok(Math.abs(down.x - trial.x) < 1 && Math.abs(down.y - y) < 1);
            assert.deepEqual(down.values, values);
            const released = events.some(event => event.type === 'pointerup');
            const committed = trial.values.every((value, i) => value === values[i]) || changes.at(-1)?.type === 'change';
            const complete = released && committed && !events.some(event => event.type === 'pointercancel');
            if (!complete) {
                summary.incomplete.push({ file, name, aim, released, committed });
            }
            const actual = down.target;
            assert.ok(changes.every(event => event.target === actual));
            const changed = slots.filter((_, i) => trial.values[i] !== values[i]);
            if (changed.length) {
                assert.deepEqual(changed, [actual]);
                assert.equal(changes[0]?.type, 'input');
            }
            counts[slots.includes(actual) ? actual : 'other']++;
            if (changed.length) counts.changed++;
            // A shared tap has no directional intent. Record ownership only.
            const i = slots.indexOf(intended);
            const outward = i === 0 ? trial.values[0] < values[0] : trial.values[1] > values[1];
            if (!slots.includes(actual) || (intended && actual !== intended) || (!touch && (!outward || trial.focus !== intended)) ||
                (baseline && touch && aim !== 'start-edge' && changed.length)) {
                counts.failures++;
                summary.failures.push({ file, name, aim, actual, focus: trial.focus, values: trial.values });
            } else if (matched && complete) comparison.recovered++;
        }
    }
}

const failed = baseline && new Set(JSON.parse(await readFile(resolve(baseline, 'audit.json'), 'utf8')).failures
    .map(({ file, name, aim }) => [file, name, aim].join('/')));
for (const engine of ['chromium', 'firefox']) for (const touch of [false, true]) {
    for (const width of [320, 1280]) for (const density of ['normal', 'compact', 'super-compact']) {
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']) {
            for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                const file = [engine, touch ? 'touch' : 'mouse', width, theme, scheme, density].join('-') + '.json';
                const row = JSON.parse(await readFile(resolve(directory, file), 'utf8'));
                assert.deepEqual([row.engine, row.touch, row.width, row.theme, row.scheme, row.density],
                    [engine, touch, width, theme, scheme, density]);
                if (baseline) verifyLayout(row, JSON.parse(await readFile(resolve(baseline, file), 'utf8')));
                if (delivery && !touch && width === 320 && theme === 'light') await auditThumbPaint(row);
                audit(row, file, failed);
            }
        }
    }
}
if (baseline) {
    assert.equal(comparison.matchedFailures, failed.size);
    summary.comparison = comparison;
}
console.log(JSON.stringify(summary, null, 2));
if (summary.failures.length || summary.incomplete.length || summary.thumbPaint?.some(sample => sample.colors !== 1)) process.exitCode = 1;
