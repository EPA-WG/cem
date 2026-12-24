// Keep an accepted stale assignment separate from the resulting click.
// A queued current publication can still intervene between the two.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selection } from './priority-list-state.mjs';

const profiles = new Set(), counts = {}, failures = [], missed = [];
const ordered = (events, ...items) => items.every((e, i) => e && (!i || events.indexOf(items[i - 1]) < events.indexOf(e)));
const launcher = 'Larger priority choices';
function audit(p, row, i, id) {
    const on = !!p.handoffScalar;
    const choice = i < 2 ? 'High' : 'Low', value = choice.toLowerCase();
    assert.equal(row.choice, choice);
    assert.equal(row.dismiss, i % 2 ? 'done' : 'escape');
    const { setup: { events }, trace, launch } = row;
    const edit = events.find(e => e.op === 'capture');
    const attrs = events.filter(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value');
    assert.equal(attrs.length, 1);
    const [attr] = attrs;
    const plan = events.find(e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === attr.renderToken);
    assert.ok(ordered(events, edit, plan, attr) && edit.rev === 1 && edit.sourceTag === 'cem-select' &&
        edit.value === 'high' && plan.rev === 1 && plan.rendered === 'high' &&
        attr.source === 'owner' && attr.attempted === 'high' && attr.to === 'high', id);
    const receipts = trace.filter(e => e.op === 'scalar-handoff');
    assert.equal(receipts.length, Number(on));
    if (on) assert.ok(receipts[0].setupScalar && receipts[0].origin === 1 &&
        receipts[0].scalar === 'high' && receipts[0].ownerToken === plan.renderToken, id);
    const targets = ['original:High', 'original:High', launcher, 'chooser:Low', 'chooser:Low', 'chooser:Normal'];
    if (i % 2) targets.push('Done');
    targets.push('original:' + choice);
    for (const step of ['pointerdown', 'pointerup', 'click']) {
        const hits = launch.filter(e => e.step === step);
        assert.deepEqual(hits.map(e => e.target), targets, id);
        assert.ok(hits.every((e, j) => e.trusted && e.modal === (j >= 3 && j < targets.length - 1)), id);
    }
    const ready = trace.find(e => e.step === 'close-ready');
    const restored = trace.find(e => e.step === 'focus' && !e.modal && e.button === launcher);
    const tab = trace.find(e => e.step === 'keydown' && e.shift && e.key === 'Tab');
    const focus = trace.find(e => e.step === 'focus' && e.focus === 0 && !e.modal);
    const start = trace.find(e => e.op === 'scalar-before'), end = trace.find(e => e.op === 'scalar-after');
    const down = trace.find(e => e.step === 'return-down'), settled = trace.at(-1);
    assert.ok(ordered(trace, ready, restored, tab, focus, start, end, down, settled) &&
        tab.trusted && focus.trusted && down.trusted && down.focus === 0 && start.held > 0, id);
    for (const sample of [ready, restored, focus])
        assert.ok(sample.rev === 3 && selection(sample, 'normal', 0).aligned, id);
    const before = launch.find(e => e.step === 'scalar-before'), after = launch.find(e => e.step === 'scalar-after');
    const pointer = launch.findLast(e => e.step === 'pointerdown'), click = launch.findLast(e => e.step === 'click');
    assert.ok(ordered(launch, before, after, pointer, click) && before.trusted && before.focus === 'original' &&
        before.original.value === 'normal' && pointer.pointer === (p.pointer === 'fine' ? 'mouse' : 'touch'), id);
    const prior = trace.slice(0, trace.indexOf(start)).filter(e => e.op === 'attribute' &&
        e.host === 'original' && ['value', 'value-request'].includes(e.name));
    const writes = trace.slice(trace.indexOf(start) + 1, trace.indexOf(end));
    let result;
    if (start.value !== 'high' || start.request !== null) {
        assert.deepEqual(writes, []);
        const scalar = prior.findLast(e => e.name === 'value'), stamp = prior.findLast(e => e.name === 'value-request');
        assert.ok(scalar && stamp && scalar.source === 'owner' && stamp.source === 'owner' &&
            scalar.renderToken === stamp.renderToken && scalar.to === start.value && stamp.to === start.request &&
            (start.value === 'low' && start.request === '2' || start.value === 'normal' && start.request === '3'), id);
        result = 'superseded';
    } else if (!writes.length) {
        result = 'unchanged';
    } else {
        assert.deepEqual(prior, []);
        const [read, input, output] = writes;
        assert.ok(read.op === 'dense-scalar' && read.raw === 'high' && read.previous === 'normal' &&
            read.rev === 3 && read.live === 'normal' && read.value === 'normal' && read.skip === on, id);
        if (on) {
            assert.ok(writes.length === 1 && read.setupScalar && read.origin === 1 &&
                read.ownerToken === plan.renderToken && read.eligible && read.stale, id);
            result = 'rejected';
        } else {
            assert.ok(!read.eligible && read.origin === undefined && writes.length === 3 &&
                input.op === 'model-before' && input.valueRequest === null && input.local === 'normal' &&
                output.op === 'model-after' && output.local === 'high', id);
            result = 'applied';
        }
    }
    assert.deepEqual(after.original, { ...before.original, value: result === 'applied' ? 'high' : 'normal' });
    assert.deepEqual(before.original, { value: 'normal', selected: ['Normal'], active: ['Normal'], descendant: 'Normal' });
    assert.deepEqual(pointer.original, click.original, id);
    assert.deepEqual(click.original, { ...before.original, value: click.original.value }, id);
    const publications = launch.slice(launch.indexOf(click) + 1).filter(e => ['input', 'change'].includes(e.step));
    const lost = click.original.value === value;
    assert.deepEqual(publications.map(e => e.step), lost ? [] : ['input', 'change'], id);
    assert.ok(publications.every(e => e.target === 'original' && e.original.value === value));
    const local = trace.slice(trace.indexOf(down)).find(e => e.op === 'local-markers' && e.host === 'original');
    assert.ok(local?.value === value && local.writes.length === (lost ? 0 : 5), id);
    const captures = [[2, 'low', 'cem-dialog'], [3, 'normal', 'cem-dialog']];
    if (!lost) captures.push([4, value, 'cem-select']);
    assert.deepEqual(trace.filter(e => e.op === 'capture').map(e => [e.rev, e.value, e.sourceTag]), captures, id);
    assert.equal(row.pass, !lost, id);
    assert.ok(row.retained && !row.diagnostics.length && settled.step === 'settled' &&
        settled.rev === captures.at(-1)[0] && settled.value === captures.at(-1)[1] &&
        [0, 1].every(route => selection(settled, settled.value, route).aligned), id);
    const key = [on ? 'on' : 'off', choice, result, click.original.value, lost ? 'silent' : 'published'].join('/');
    counts[key] = (counts[key] ?? 0) + 1;
    if (lost) failures.push(id);
    if (result === 'superseded' || result === 'unchanged') missed.push(id);
}

for (const path of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(path));
    assert.ok(p.scalarClick && p.guardDialogCapture && p.guardOriginalCapture && p.guardDenseEdits &&
        p.originalReplay === 'guard' && p.lateChooser === 'guard' && p.denseScalar === 'guard' &&
        p.width === 320 && ['chromium', 'firefox'].includes(p.engine) && ['fine', 'coarse'].includes(p.pointer));
    const profile = [p.handoffScalar ? 'on' : 'off', p.engine, p.pointer].join('/');
    assert.ok(!profiles.has(profile));
    profiles.add(profile);
    assert.equal(p.rows.length, 4);
    p.rows.forEach((row, i) => audit(p, row, i, profile + '#' + i));
}
assert.equal(profiles.size, 8);
console.log(JSON.stringify({ counts, failures, missed }, null, 2));
if (failures.length || missed.length) process.exitCode = 1;
