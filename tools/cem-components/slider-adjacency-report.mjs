// Independent audit. Never replace a raw observation with a later successful route.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve(process.argv[2]);
// Supplying the original report directory requires matching profiles and
// retains its failed attempts as a distinct comparison group.
const baseline = process.argv[3];
const comparison = baseline && { heights: {}, crossing: 0, matchedFailures: 0, recovered: 0, equalValueTaps: 0 };
const summary = { profiles: 0, versions: {}, geometry: {}, pointer: {}, keyboard: 0, incomplete: [], failures: [] };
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

function verifyLayout(row, prior) {
    const { original, split } = row.layout;
    const { width, size } = prior.states[0].geometry;
    for (const key of ['version', 'engine', 'touch', 'width', 'theme', 'scheme', 'density']) {
        assert.equal(row[key], prior[key]);
    }
    assert.deepEqual(original.inputs, [['minimum', 'Minimum price', width, size], ['maximum', 'Maximum price', width, size]]);
    assert.deepEqual(split.inputs, original.inputs);
    const key = [row.density, row.touch ? 'touch' : 'mouse'].join('/');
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
        for (const box of [...g.boxes, ...g.labels]) {
            assert.ok(box.left >= g.host.left && box.right <= g.host.right && box.right > box.left);
            assert.ok(box.top >= g.host.top - .1 && box.bottom <= g.host.bottom + .1 && box.bottom > box.top);
        }
        const middle = box => (box.top + box.bottom) / 2;
        assert.equal(g.y, Math.floor(middle(top)));
        assert.equal(g.endY, Math.floor(middle(bottom)));
        for (const box of g.boxes) {
            assert.ok(Math.abs(box.bottom - box.top - size) < .1 && box.right - box.left === width);
        }
        assert.ok(Math.abs(g.host.bottom - g.host.top - split.height) < .1);
        const offset = Number.parseFloat(g.upperRailOffset.split(' ')[1]);
        assert.ok(Math.abs(middle(g.rail) + offset - middle(top)) < .1);
        assert.ok(Math.abs(middle(g.rail) - middle(bottom)) < .1);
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

function audit(row, file, failed) {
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
if (summary.failures.length || summary.incomplete.length) process.exitCode = 1;
