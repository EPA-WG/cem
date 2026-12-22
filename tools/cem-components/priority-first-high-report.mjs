// Offline only. Compare the original list's model, worker mutations and
// sampled focus state without inserting waits into the pointer sequence.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { markers, planValue, verifyWrites } from './priority-high-return.mjs';
import { selection } from './priority-list-state.mjs';

const profiles = new Set(), findings = [], protectedPatches = [];
const original = op => e => e.host === 'original' && e.op === op;
const ordered = (events, ...items) => items.every((e, i) => e && (!i || events.indexOf(items[i - 1]) < events.indexOf(e)));
function state(e) {
    const list = e.lists[0];
    const outline = e.densePaint.filter(p => p.outlined);
    assert.equal(outline.length, 1);
    const marker = outline[0].name;
    assert.ok(outline[0].visible && selection(e, marker, 0).markers);
    assert.deepEqual(list.values, [list.live]);
    assert.equal(['low', 'normal', 'high'][list.index], list.live);
    return [list.live, marker];
}

function inspect(row, id) {
    const { trace, launch, denseMarkers: m } = row;
    const first = step => trace.find(e => e.step === step);
    const close = first('close-ready'), tab = trace.find(e => e.key === 'Tab' && e.shift && e.step === 'keydown');
    const launcher = trace.find(e => e.step === 'focus' && !e.modal && e.button === 'Larger priority choices');
    const focus = trace.find(e => e.step === 'focus' && !e.modal && e.focus === 0);
    const down = first('return-down'), next = first('relaunch-down');
    assert.ok(ordered(trace, first('closing'), close, launcher, tab, focus, down, next) &&
        tab.trusted && focus.trusted && down.trusted && down.focus === 0 && !down.modal, id);
    assert.deepEqual(state(close), ['normal', 'normal']);
    assert.deepEqual(state(launcher), ['normal', 'normal']);
    const window = trace.slice(trace.indexOf(close), trace.indexOf(down) + 1);
    const hits = launch.filter(e => e.target === 'original:Low');
    assert.deepEqual(hits.map(e => e.step), ['pointerdown', 'pointerup', 'click']);
    assert.ok(hits.every(e => e.trusted && !e.modal));
    const high = window.some(e => e.lists && (e.lists[0].live === 'high' || e.lists[0].selected.includes('high'))) ||
        hits.some(e => e.original.value === 'high' || e.original.selected.includes('High'));
    const publication = window.find(original('publish'));
    if (!high && !publication) return;

    const setup = row.setup.events, capture = setup.find(e => e.op === 'capture');
    const attr = setup.find(e => original('attribute')(e) && e.name === 'value');
    const plan = setup.find(e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === attr.renderToken);
    assert.ok(ordered(setup, capture, plan, attr) && capture.rev === 1 && capture.sourceTag === 'cem-select' &&
        capture.value === 'high' && plan.rev === 1 && plan.rendered === 'high' &&
        attr.source === 'owner' && attr.to === 'high' && attr.attempted === attr.to);
    assert.deepEqual(trace.slice(0, trace.indexOf(down)).filter(e => e.op === 'capture')
        .map(e => [e.rev, e.value, e.sourceTag]), [[2, 'low', 'cem-dialog'], [3, 'normal', 'cem-dialog']]);
    assert.ok(window.filter(e => e.lists).every(e => e.rev === 3 && e.value === 'normal'));
    const [live, marker] = state(down);
    const local = trace.find(original('local-markers'));
    const events = trace.slice(trace.indexOf(down), trace.indexOf(next))
        .filter(e => e.step === 'input' || e.step === 'change');
    assert.deepEqual(events.map(e => e.step), next.rev === 4 ? ['input', 'change'] : []);
    assert.ok(events.every(e => e.route === 0 && e.lists[0].live === 'low'));
    for (const e of hits) {
        assert.equal(e.original.value, live);
        assert.deepEqual(e.original.selected, [e.original.descendant]);
        assert.deepEqual(e.original.active, e.original.selected);
        assert.equal(e.original.descendant.toLowerCase(), marker);
    }
    const receipt = m.closes[0], patch = m.publications[0];
    assert.ok(!m.outside.length && receipt.rev === 3 && receipt.published === 0 && receipt.writes.length === 5);
    assert.deepEqual(receipt.before, markers(patch.nextMarkers, 'high'));
    assert.deepEqual(receipt.after, markers(patch.nextMarkers, 'normal'));
    verifyWrites(receipt, m.ids);
    verifyWrites(local, m.ids);
    assert.ok(ordered(trace, down, local, next) && local.at >= hits[2].at && local.value === 'low');
    if (publication) {
        const snapshot = setup.find(e => original('snapshot')(e) && e.renderToken === patch.token);
        assert.ok(ordered(setup, attr, snapshot) && snapshot.rev === 1 && snapshot.rendered === 'high');
        assert.ok(publication.renderToken === patch.token && publication.rev === 3 && publication.value === 'normal');
        assert.ok(patch.status === 'applied' && patch.previous === receipt.plan && patch.previous === patch.committed &&
            patch.writes.length === 7 && !patch.structural.length && !patch.correction);
        assert.equal(planValue(patch.priorMarkers, m.ids), 'normal');
        assert.equal(planValue(patch.nextMarkers, m.ids), 'high');
        assert.deepEqual(patch.ops, patch.writes.map(({ id, name, to }) => ({ id, name, to })));
        verifyWrites(patch, m.ids);
        assert.deepEqual(patch.before, receipt.after);
        assert.deepEqual(patch.after, receipt.before);
        if (!high) {
            const fix = patch.protection;
            assert.ok(fix?.highSnapshotRev === 1 && fix.rev === 3 && fix.close === 0 &&
                fix.value === 'normal' && fix.writes.length === 5);
            verifyWrites({ ...fix, before: patch.after }, m.ids);
            assert.deepEqual(fix.after, receipt.after);
            protectedPatches.push(id);
            return;
        }
    }
    const scalar = trace.find(original('dense-scalar'));
    const i = trace.indexOf(scalar), before = trace[i + 1], after = trace[i + 2];
    assert.ok(scalar.raw === 'high' && scalar.rev === 3 && !scalar.eligible && scalar.origin == null &&
        !scalar.skip && original('model-before')(before) && before.valueRequest === null &&
        before.authoredValueChanged && !before.valueRequested && before.normalized.join() === 'high' &&
        original('model-after')(after) && after.token === before.token && after.local === 'high');
    assert.ok(!trace.slice(0, i).some(e => original('attribute')(e) && e.name === 'value'));
    if (live === 'high') {
        const snapshot = window.find(original('snapshot'));
        assert.ok(ordered(trace, focus, scalar, after, snapshot, down) && scalar.live === 'normal' &&
            snapshot.rendered === 'high' && snapshot.rev === 3 && !publication &&
            !m.publications.some(p => p.token === snapshot.renderToken));
        assert.deepEqual(local.before, receipt.after);
        assert.deepEqual(local.after, markers(patch.nextMarkers, 'low'));
        assert.ok(local.writes.length === 5 && next.value === 'low' && next.rev === 4);
    } else {
        assert.ok(publication && !patch.protection);
        const read = window.find(original('original-read'));
        const applied = window[window.indexOf(read) + 2];
        assert.ok(ordered(trace, read, applied, publication, down, local, scalar, next) &&
            read.origin === 2 && read.raw === 'low' && !read.skip && applied.local === 'low' &&
            !window.slice(window.indexOf(applied) + 1, window.indexOf(publication)).some(e =>
                original('model-after')(e) || original('slices')(e)));
        assert.deepEqual(local.before, patch.after);
        assert.ok(!local.writes.length && next.rev === 3 && next.value === 'normal');
        assert.ok(marker === 'high' && live === 'low' && scalar.live === 'low');
        const shift = window.find(e => e.step === 'keydown' && e.key === 'Shift');
        assert.ok(state(focus)[1] === 'high' ? ordered(trace, read, shift, publication, tab, focus) :
            ordered(trace, focus, read, publication));
    }
    findings.push({ id, focus: state(focus), click: [live, marker], captured: next.rev === 4 });
}

for (const path of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(path));
    assert.ok(p.width === 320 && p.returnLow && p.correctHighReturn && p.guardOriginalCapture &&
        p.protectInitialHigh && p.denseScalar === 'guard' && p.rows.length === 8);
    const profile = [p.guardDialogCapture ? 'on' : 'off', p.engine, p.pointer].join('/');
    assert.ok(!profiles.has(profile) && ['chromium', 'firefox'].includes(p.engine) && ['fine', 'coarse'].includes(p.pointer));
    profiles.add(profile);
    p.rows.forEach((row, i) => inspect(row, profile + '#' + i));
}
assert.equal(profiles.size, 8);
console.log(JSON.stringify({ trials: profiles.size * 8, protectedPatches, findings }, null, 2));
if (findings.length) process.exitCode = 1;
