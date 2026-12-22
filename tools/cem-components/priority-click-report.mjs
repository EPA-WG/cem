// Check the actual DOM at dispatch separately from owner capture and settlement.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditReturnEdit } from './priority-return-edit.mjs';
import { auditClickReturn } from './priority-click-return.mjs';
import { selection } from './priority-list-state.mjs';
import { verifyLocalReceipt } from './priority-local-receipt.mjs';

function aligned(state, label) {
    assert.equal(state.value, label.toLowerCase());
    assert.deepEqual(state.selected, [label]);
    assert.deepEqual(state.active, [label]);
    assert.equal(state.descendant, label);
}

function audit(row, profile, stats) {
    const { launch, trace, setup, points } = row;
    const repeat = row.route === 'repeat';
    const targets = repeat ?
        ['original:High', 'original:High', 'Larger priority choices', 'chooser:Low', 'chooser:Low', 'chooser:Normal'] :
        ['original:High', 'Larger priority choices', 'chooser:Low'];
    const count = key => { stats[key] = (stats[key] ?? 0) + 1; };
    assert.ok(row.retained && row.pass);
    assert.deepEqual(row.diagnostics, []);
    assert.equal(points.length, targets.length);
    assert.deepEqual(points[repeat ? 3 : 2], profile.low);
    if (repeat) {
        assert.deepEqual(points[1], points[0]);
        assert.deepEqual(points[4], profile.low);
        assert.deepEqual(points[5], profile.normal);
    }
    const events = launch.filter(e => e.step !== 'focusin');
    let cursor = 0;
    function take(step) {
        const event = events[cursor++];
        assert.equal(event?.step, step);
        return event;
    }
    let previous = 'Normal';
    for (const [i, target] of targets.entries()) {
        const [host, label] = target.split(':');
        const chooser = host === 'chooser';
        for (const step of ['pointerdown', 'pointerup', 'click']) {
            const e = take(step);
            assert.ok(e.trusted && e.target === target && e.modal === chooser);
            if (step !== 'click') {
                assert.equal(e.pointer, profile.pointer === 'coarse' ? 'touch' : 'mouse');
                assert.ok(Math.abs(e.x - points[i][0]) <= 1 && Math.abs(e.y - points[i][1]) <= 1);
            } else assert.equal(e.focus, host);
            aligned(chooser ? e.chooser : e.original, previous);
        }
        if (!label) {
            const show = take('show'), shown = take('shown');
            assert.ok(!show.modal && shown.modal);
            for (const e of [show, shown]) aligned(e.chooser, 'High');
            count('alignedLaunches');
            continue;
        }
        const sample = take('local');
        assert.equal(sample.focus, host);
        assert.equal(sample.previous, previous.toLowerCase());
        verifyLocalReceipt(sample.local, host, chooser ? setup.ids : row.denseMarkers.ids,
            sample.previous, label.toLowerCase());
        aligned(sample[host], label);
        if (previous === label) {
            count(host + 'Repeats');
            continue;
        }
        for (const step of ['input', 'change']) {
            const e = take(step);
            assert.ok(e.target === host && e.focus === host && e.modal === chooser);
            aligned(e[host], label);
        }
        count(host + 'Changes');
        previous = label;
    }
    if (row.dismiss === 'done') {
        for (const step of ['pointerdown', 'pointerup', 'click']) {
            const e = take(step);
            assert.ok(e.trusted && e.target === 'Done' && e.modal);
            assert.ok(Math.abs(e.x - profile.done[0]) <= 1 && Math.abs(e.y - profile.done[1]) <= 1);
            if (step !== 'click') assert.equal(e.pointer, profile.pointer === 'coarse' ? 'touch' : 'mouse');
        }
    }
    if (profile.returnEdit) auditReturnEdit(row, profile.pointer, take, count, profile.protectInitialHigh);
    assert.equal(cursor, events.length);
    const captures = history => history.filter(e => e.op === 'capture').map(e => [e.sourceTag, e.value, e.rev]);
    assert.deepEqual(captures(setup.events), [['cem-select', 'high', 1]]);
    assert.equal(trace[0].value, 'high');
    assert.equal(trace[0].rev, 1);
    const expected = [['cem-dialog', 'low', 2]];
    if (repeat) expected.push(['cem-dialog', 'normal', 3]);
    if (row.choice && row.choice !== 'Normal') expected.push(['cem-select', row.choice.toLowerCase(), 4]);
    assert.deepEqual(captures(trace), expected);
    for (const read of trace.filter(e => e.op === 'chooser-read' && e.origin < e.rev && e.raw !== e.value)) {
        if (row.choice && read.rev === 4) {
            // Revision four comes from the original. The chooser guard only
            // rejects reversals of a current local chooser selection.
            assert.ok(read.eligible && !read.stale && !read.skip && read.value === row.choice.toLowerCase());
            const after = trace[trace.indexOf(read) + 2];
            assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.local === read.raw);
            count('hiddenOldRequestApplied');
            continue;
        }
        assert.ok(read.stale && read.skip && read.live === read.value);
        count('staleReadsRejected');
    }
    const final = trace.at(-1);
    assert.equal(final.step, 'settled');
    assert.equal(final.rev, expected.at(-1)[2]);
    const value = expected.at(-1)[1];
    if (profile.returnEdit && !selection(final, value, 1).aligned) count('hiddenChooserLag');
    else assert.ok(selection(final, value, 1).aligned);
    if (profile.done) return auditClickReturn(row, count);
    const original = selection(final, value, 0);
    assert.ok(original.live);
    if (original.markers) count('bothAligned');
    else {
        // Keep the strict failure while identifying a hidden, stale peer.
        assert.ok(repeat && final.modal);
        const list = final.lists[0];
        assert.deepEqual(list.selected, ['high']);
        assert.deepEqual(list.active, ['high']);
        assert.equal(list.descendant, 'high');
        count('hiddenHighAtSettlement');
        const last = row.denseMarkers.publications.at(-1);
        if (last?.status === 'applied' && !last.ops.length && !last.writes.length &&
            !last.structural.length && last.next === row.denseMarkers.finalPlan) {
            assert.deepEqual(last.before, last.after);
            assert.deepEqual(last.after, row.denseMarkers.final);
            count('lastPublicationWithoutMarkerWrites');
        }
    }
}

const results = {};
let protection;
for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    protection ??= !!p.protectInitialHigh;
    assert.equal(!!p.protectInitialHigh, protection);
    if (protection) assert.ok(p.returnEdit && p.protectLateMarkers);
    assert.ok(p.clickMarkers && p.initialLocalMarkers && p.activeMarkers && p.freshReopen &&
        p.initialAdmission && p.ownerMarkers && p.guardDenseEdits && p.originalReplay === 'guard' &&
        p.lateChooser === 'guard' && p.denseScalar === 'guard' && p.revealChooser && p.protectSilentRepeat);
    const name = [p.engine, p.width, p.pointer].join('-');
    assert.ok(!results[name]);
    const stats = results[name] = p.done ? {} : { rapid: {}, observed: {}, repeat: {} };
    assert.equal(p.rows.length, p.returnEdit ? 12 : p.done ? 8 : 16);
    for (const [i, row] of p.rows.entries()) {
        if (p.done) {
            assert.equal(p.closeReconcile, 'apply');
            assert.equal(row.route, 'repeat');
            assert.equal(row.dismiss, i % 2 ? 'done' : 'escape');
            assert.equal(row.settleBeforeClose, i % 4 >= 2);
            const choice = p.returnEdit ? ['Normal', 'Low', 'High'][Math.floor(i / 4)] : undefined;
            assert.equal(row.choice, choice);
            const mode = row.dismiss + (row.settleBeforeClose ? 'Settled' : 'Immediate') + (choice ?? '');
            audit(row, p, stats[mode] ??= {});
            continue;
        }
        assert.equal(row.route, i >= 12 ? 'repeat' : ['rapid', 'observed', 'observed', 'rapid'][i % 4]);
        audit(row, p, stats[row.route]);
    }
}
for (const engine of ['chromium', 'firefox']) for (const width of [320, 1280])
    for (const pointer of ['fine', 'coarse']) assert.ok(results[[engine, width, pointer].join('-')]);
assert.equal(Object.keys(results).length, 8);
console.log(JSON.stringify(results, null, 2));
const profiles = Object.values(results);
assert.ok(profiles.every(p => !!p.repeat === !!profiles[0].repeat));
if (profiles.some(p => p.repeat?.hiddenHighAtSettlement || Object.values(p).some(s => s.hiddenAfterSettlement ||
    s.exposedLag || s.clipped || s.hiddenChooserLag || s.hiddenOldRequestApplied || s.liveRollback ||
    s.beforeCommitRollback || s.markerRollback || s.staleAtClick || s.finalMismatch)))
    process.exitCode = 1;
