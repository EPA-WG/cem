// Read-only companion to priority-second-return-report. Keep the recorded
// strict verdicts and count observations at specific interaction boundaries.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { selection } from './priority-list-state.mjs';

const counts = {};
function observe(label, event, route, modal, previous) {
    assert.equal(event.modal, modal, label);
    if (event.step === 'keydown') assert.ok(event.trusted, label);
    const row = counts[label] ??= { samples: 0, liveLag: 0, ariaLag: 0, previousAria: 0,
        markersLag: 0, geometrySamples: 0, outlineLag: 0, previousOutline: 0, clipped: 0 };
    const { live, markers } = selection(event, event.value, route);
    const selected = event.lists[route].selected;
    row.samples++;
    if (!live) row.liveLag++;
    if (!markers) row.markersLag++;
    if (selected.length !== 1 || selected[0] !== event.value) {
        row.ariaLag++;
        if (selected.length === 1 && selected[0] === previous) row.previousAria++;
    }
    const paint = route ? event.paint : event.densePaint;
    if (!paint) return;
    row.geometrySamples++;
    const outlined = paint.filter(p => p.outlined);
    if (outlined.length !== 1 || outlined[0].name !== event.value) {
        row.outlineLag++;
        if (outlined.length === 1 && outlined[0].name === previous) row.previousOutline++;
    }
    const target = paint.find(p => p.name === event.value);
    if (!target.visible) {
        row.clipped++;
        const key = target.name + ' bottom ' + target.clip.bottom;
        row.clipDetails ??= {};
        row.clipDetails[key] = (row.clipDetails[key] ?? 0) + 1;
    }
}

const profiles = new Set();
const includeKeyup = process.argv[2] === '--keyup';
for (const file of process.argv.slice(includeKeyup ? 3 : 2)) {
    const p = JSON.parse(await readFile(file, 'utf8'));
    assert.ok(p.correctRepeatMarkers && p.secondReturn && p.rows.length === 24, file);
    const id = [p.engine, p.width, p.closeReconcile, !!p.freshReopen].join('/');
    assert.ok(!profiles.has(id), id);
    profiles.add(id);
    for (const row of p.rows) {
        const { trace, repeat, result } = row.reopened;
        const sample = step => trace.find(e => e.step === step);
        const keys = trace.filter(e => e.step === 'keydown');
        const chooser = keys.filter(e => e.route === 1);
        const arm = repeat ? 'repeat' : 'change';
        const prior = row.expected;
        assert.equal(trace[0].value, prior);
        assert.equal(trace[0].focus, 0);
        assert.equal(keys[0].key, 'Tab');
        assert.equal(keys[0].listTarget, 0);
        assert.equal(keys[1].key, 'Enter');
        for (const key of keys.slice(0, 2)) {
            assert.equal(key.rev, trace[0].rev);
            assert.equal(key.value, prior);
        }
        for (const key of chooser.slice(1)) {
            assert.equal(key.focus, 1);
            assert.equal(key.listTarget, 1);
            assert.equal(key.rev, trace[0].rev + Number(!repeat));
            assert.equal(key.value, row.reopened.requested);
        }
        observe('Initial chooser key', row.trace.find(e => e.step === 'keydown'), 1, true);
        if (p.rapidEndpoints) {
            const burst = row.trace.filter(e => e.step === 'keydown' && e.route === 1 && e.key !== 'Escape');
            assert.equal(burst.length, 3);
            for (const [i, key] of burst.entries()) {
                assert.equal(key.value, i ? row.choices[i - 1] : row.first);
                if (i) observe('Consecutive chooser key ' + (i + 1), key, 1, true, i === 1 ? row.first : row.choices[0]);
            }
        }
        if (includeKeyup) {
            const up = trace.findLast(e => e.step === 'keyup' && !e.modal);
            assert.ok(up.trusted && up.listTarget === 0 && up.value === row.secondReturn.expected);
            observe('Original at final keyup after ' + (row.secondReturn.repeat ? 'repeat' : 'change'), up, 0, false);
        }
        observe('Closed chooser at dense keyup', trace[0], 1, false);
        observe('Original at Tab', keys[0], 0, false, row.choices.at(-1));
        observe('Original at launcher Enter', keys[1], 0, false, row.choices.at(-1));
        observe('Chooser at admission', sample('admission'), 1, false);
        observe('Chooser at first focus', sample('focus'), 1, true);
        observe('Chooser at first edit', chooser[0], 1, true);
        assert.equal(chooser.length, row.cancelClose ? 4 : 2);
        assert.equal(chooser[1].key, 'Escape');
        observe('First Escape after ' + arm, chooser[1], 1, true, prior);
        if (row.cancelClose) {
            assert.ok(trace.indexOf(sample('veto')) > trace.indexOf(chooser[1]) &&
                trace.indexOf(sample('veto')) < trace.indexOf(chooser[2]));
            assert.equal(chooser[2].key, chooser[0].key);
            assert.equal(chooser[3].key, 'Escape');
            observe('Post-veto key after ' + arm, chooser[2], 1, true, prior);
            observe('Second Escape after ' + arm, chooser[3], 1, true, prior);
        }
        for (const route of [row.trace, trace]) {
            observe('Original at admitted close', route.find(e => e.step === 'close-ready'), 0, true);
            observe('Original at reverse edit', route.find(e => e.step === 'keydown' && e.listTarget === 0 &&
                ['Home', 'End'].includes(e.key)), 0, false);
        }
        for (const step of ['page-return', 'settled']) {
            const event = sample(step);
            assert.equal(event.focus, 0);
            observe('Original at ' + step, event, 0, false);
            observe('Closed chooser at ' + step, event, 1, false);
            const aligned = [0, 1].every(i => selection(event, row.secondReturn.expected, i).aligned);
            assert.equal(aligned, step === 'settled' ? result.final : result.pageFinal);
        }
    }
}
assert.ok(profiles.size, 'Pass second-return.json profiles');
console.log(JSON.stringify(counts, null, 2));
