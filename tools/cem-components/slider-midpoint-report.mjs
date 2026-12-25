// Audit only the shared-rail --midpoint route. Keep earlier center-only trials
// intact, including the intrinsically ambiguous exact center at equality.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { schemes, densities } from './mw-profile-review.mjs';

const totals = { profiles: 0, mouse: 0, touch: 0, keys: 0 };
const routes = { separated: ['start', 'end'], close: ['start', 'end', 'start-edge'],
    equal: ['start', 'end'], minimum: ['end'], maximum: ['start'] };

function verifyMove(state, result, slot) {
    const [a, b] = state.values;
    const [start, end] = result.values;
    assert.ok(slot === 'start' ? start < a && end === b : end > b && start === a);
    assert.equal(result.focus, slot);
    for (const type of ['input', 'change']) assert.ok(result.events.some(e => e.trusted && e.type === type && e.target === slot));
}

function verifyState(state, touch, size) {
    assert.equal(state.geometry.size, size);
    assert.equal(state.geometry.coarse, touch);
    const [a, b] = state.geometry.centers;
    const aims = state.name === 'close' && b - a >= size ? ['start', 'end'] : routes[state.name];
    assert.deepEqual(state.trials.map(t => t.aim), aims);
    for (const trial of state.trials) {
        const slot = trial.aim === 'end' ? 'end' : 'start';
        assert.equal(trial.intended, slot);
        assert.ok(trial.attached);
        assert.deepEqual(trial.form, [['minimum', String(trial.values[0])], ['maximum', String(trial.values[1])]]);
        assert.equal(trial.events[0]?.type, 'pointerdown');
        assert.ok(trial.events.some(e => e.type === 'pointerup'));
        assert.ok(trial.events.every(e => e.trusted && e.target === slot));
        if (!touch) verifyMove(state, trial, slot);
        totals[touch ? 'touch' : 'mouse']++;
    }
    assert.deepEqual(state.keys.map(k => k.intended), routes[state.name].slice(0, 2));
    for (const key of state.keys) {
        verifyMove(state, key, key.intended);
        totals.keys++;
    }
}

for (const engine of ['chromium', 'firefox']) for (const touch of [false, true]) {
    for (const width of [320, 1280]) for (const choice of schemes) for (const density of densities) {
        const [theme, scheme = theme.includes('dark') ? 'dark' : 'light'] = choice.split('/');
        const file = [engine, touch ? 'touch' : 'mouse', width, theme, scheme, density].join('-') + '.json';
        const r = JSON.parse(await readFile(join(process.argv[2], file)));
        assert.deepEqual([r.engine, r.touch, r.width, r.theme, r.scheme, r.density], [engine, touch, width, theme, scheme, density]);
        assert.deepEqual(r.errors, []);
        assert.deepEqual(r.states.map(s => s.name), Object.keys(routes));
        for (const state of r.states) verifyState(state, touch, density === 'super-compact' ? 20 : density === 'compact' && !touch ? 24 : 48);
        totals.profiles++;
    }
}
console.log(totals);
