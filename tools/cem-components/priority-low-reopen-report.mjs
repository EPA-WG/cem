import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selection } from './priority-list-state.mjs';
import { auditHighReturn } from './priority-high-return.mjs';
import { auditHighQueue } from './priority-high-queue.mjs';
import { recordedHigh } from './priority-high-entry.mjs';

const paths = process.argv.slice(2);
const handoff = paths[0] === '--handoff-scalar-320';
if (handoff) paths.shift();
const correctHighReturn = paths[0] === '--correct-high-return';
if (correctHighReturn) paths.shift();
const traceHighReturn = paths[0] === '--trace-high-return';
if (traceHighReturn) paths.shift();
const guardOriginalCapture = paths[0] === '--guard-original-capture';
if (guardOriginalCapture) paths.shift();
const queueHigh = paths[0] === '--queue-high';
if (queueHigh) paths.shift();
const replay = paths[0]?.startsWith('--replay-high=') ? await recordedHigh(paths.shift().slice('--replay-high='.length)) : undefined;
const counts = {};
const profiles = new Set();
const failures = [];
const launcher = 'Larger priority choices';
const captures = events => events.filter(e => e.op === 'capture').map(e => [e.rev, e.value, e.sourceTag]);
const low = e => e.rev === 4 && selection(e, 'low').aligned;
const visibleLow = e => low(e) && e.paint.filter(p => p.outlined).map(p => p.name).join() === 'low' &&
    e.paint.some(p => p.name === 'low' && p.visible);

function audit(p, row, i) {
    const observed = !!p.observeOpen;
    const settled = !observed && i % 4 >= 2;
    if (traceHighReturn) assert.equal(row.finalDismiss, i % 4 < 2 ? 'escape' : 'done');
    const next = traceHighReturn || (replay ? i % 4 : i) < (observed ? 2 : 4) ? 'High' : 'Low';
    if (queueHigh) assert.equal(row.phase, i < 4 ? 'natural' : 'queued');
    else if (replay) assert.equal(row.phase, i < 4 ? 'before' : 'after');
    const mode = replay ? row.phase : observed ? 'observed' : settled ? 'settled' : 'rapid';
    const stats = counts[mode] ??= {};
    const count = key => stats[key] = (stats[key] ?? 0) + 1;
    const check = (ok, phase) => {
        if (ok) count(phase);
        else failures.push([p.engine, p.width, p.pointer, mode, i, phase]);
    };
    count('trials');
    assert.ok(row.choice === 'Low' && row.next === next && !row.settleBeforeClose &&
        row.settleBeforeReopen === settled && row.dismiss === (i % 2 ? 'done' : 'escape'));
    assert.deepEqual(captures(row.setup.events), [[1, 'high', 'cem-select']]);
    const prefix = ['original:High', 'original:High', launcher, 'chooser:Low', 'chooser:Low', 'chooser:Normal'];
    if (i % 2) prefix.push('Done');
    prefix.push('original:Low', launcher);
    const [down, click] = ['pointerdown', 'click'].map(step => {
        const events = row.launch.filter(e => e.step === step);
        assert.ok(events.every(e => e.trusted));
        if (traceHighReturn && row.finalDismiss === 'done') {
            const done = events.pop();
            assert.ok(done.modal && done.target === 'Done');
        }
        assert.deepEqual(events.slice(0, -1).map(e => e.target), prefix);
        assert.ok(events.slice(0, -1).every((e, j) => e.modal === (j >= 3 && j < prefix.length - 2)));
        return events.at(-1);
    });
    assert.equal(down.pointer, p.pointer === 'fine' ? 'mouse' : 'touch');
    const [x, y] = p[next.toLowerCase()];
    assert.ok(Math.abs(down.x - x) < 1 && Math.abs(down.y - y) < 1);
    const delivered = [down, click].every(e => e.modal && e.target === 'chooser:' + next);
    count('hit ' + down.target + ' / ' + click.target);
    check(delivered, 'delivered');

    const trace = row.trace;
    const one = step => {
        const matches = trace.filter(e => e.step === step);
        assert.equal(matches.length, 1, step);
        return matches[0];
    };
    const launch = one('relaunch-down'), edit = one('edit-down');
    const before = one('before-reconcile'), admission = one('admission'), shown = one('shown');
    const focus = trace.slice(trace.indexOf(admission)).find(e => e.step === 'focus' && e.modal);
    const ordered = (...events) => events.every((e, j) => e && (!j || trace.indexOf(events[j - 1]) < trace.indexOf(e)));
    assert.ok(ordered(one('return-down'), launch, before, admission, focus, shown, one('settled')));
    assert.ok(launch.trusted && !launch.modal && edit.trusted && edit.modal === down.modal && ordered(launch, edit));
    assert.equal(trace.some(e => e.step === 'before-reopen'), settled);
    const history = [[2, 'low', 'cem-dialog'], [3, 'normal', 'cem-dialog'], [4, 'low', 'cem-select']];
    const prefixCaptures = captures(trace.slice(0, trace.indexOf(launch)));
    if (correctHighReturn && prefixCaptures.length === 2) {
        // Keep an earlier lost Low click as a delivery failure. There is
        // no revision 5 publication in this route to score as a correction.
        assert.deepEqual(prefixCaptures, history.slice(0, 2));
        const ready = trace.find(e => e.step === 'close-ready');
        const attempt = one('return-down');
        const read = trace.find(e => e.op === 'original-read' && e.origin === 2 && e.rev === 3);
        const applied = trace[trace.indexOf(read) + 2];
        assert.ok(ordered(ready, read, applied, attempt, launch) && selection(ready, 'normal', 0).aligned &&
            read.raw === 'low' && read.eligible && !read.skip && applied.op === 'model-after' &&
            applied.host === 'original' && applied.local === 'low' && attempt.lists[0].live === 'low' &&
            selection(attempt, 'normal', 0).markers && launch.rev === 3 && launch.value === 'normal');
        assert.ok(row.pass === false && !row.denseMarkers.publications.some(e => e.correction?.localLow));
        check(false, 'lost original Low before revision 5');
        return;
    }
    assert.deepEqual(prefixCaptures, history);
    check(selection(launch, 'low', 0).aligned && launch.rev === 4, 'original Low');
    count('before reconciliation ' + before.lists[1].live);
    check(!admission.modal && low(admission) && row.markers.entryRevision === 4, 'admission');
    check(focus.trusted && focus.route === 1 && focus.focus === 1 && visibleLow(focus), 'first focus');
    check(shown.modal && visibleLow(shown), 'shown');
    check(click.modal === down.modal && (!delivered || [down, click].every(e =>
        e.chooser.value === 'low' && e.chooser.selected.join() === 'Low' &&
        e.chooser.active.join() === 'Low' && e.chooser.descendant === 'Low')), 'click state');
    const returned = trace.findIndex(e => e.op === 'capture' && e.rev === 4);
    let injected;
    if (queueHigh) {
        injected = auditHighQueue({ guardOriginalCapture, trace, mode, replay, shown, edit, click, one, ordered, count, check });
    } else if (replay) {
        const start = one('replay-start'), end = one('replay-end');
        assert.ok(mode === 'before' ? ordered(before, start, end, admission) :
            ordered(admission, start, end, one('opening'), focus));
        assert.ok([start, end].every(e => !e.modal && e.rev === 4 && e.value === 'low'));
        const writes = trace.slice(trace.indexOf(start) + 1, trace.indexOf(end));
        assert.deepEqual(writes.map(e => e.op), ['chooser-read', 'model-before', 'model-after']);
        const [read, assignment, result] = writes;
        injected = read;
        const [, owner, data, dialog] = replay.chain;
        assert.ok(read.eligible && read.origin === 1 && read.request === replay.request && read.raw === replay.value &&
            read.ownerToken === 'recorded-' + owner.renderToken && read.dialogToken === 'recorded-' + dialog.renderToken &&
            read.dataRevision === data.to && read.live === start.lists[1].live && !read.skip && !read.stale);
        assert.ok(writes.every(e => e.host === 'chooser' && e.rev === 4 && e.value === 'low' && e.raw === 'high'));
        assert.ok(assignment.initialized && !assignment.typed && !assignment.modeChanged && !assignment.payloadChanged &&
            assignment.valueRequested === read.fresh && assignment.valueRequest === '1' &&
            assignment.normalized.join() === 'high' && assignment.local === read.live &&
            result.local === 'high' && end.lists[1].live === 'high');
        const kind = read.fresh ? 'fresh' : 'echo';
        if (!read.fresh) assert.ok(assignment.authoredValueChanged);
        count(kind + ' consumed');
        if (mode === 'after' && delivered && low(edit)) {
            const pending = trace.slice(trace.indexOf(focus), trace.indexOf(edit));
            const at = pending.findIndex(e => e.op === 'chooser-read' && e.origin === 4 &&
                e.raw === 'low' && e.request === '4' && !e.skip);
            const applied = pending[at + 2];
            check(at >= 0 && applied?.host === 'chooser' && applied.op === 'model-after' &&
                applied.local === 'low', 'revision 4 restored Low before edit');
        }
        for (const [phase, event] of [['focus', focus], ['edit', edit]]) {
            count(kind + ' ' + phase + ' live ' + event.lists[1].live);
            check(selection(event, 'low').markers && event.paint?.filter(p => p.outlined).map(p => p.name).join() === 'low' &&
                event.paint.some(p => p.name === 'low' && p.visible), phase + ' Low markers and outline');
        }
    }
    for (const e of trace.slice(returned)) {
        if (e === injected) continue;
        if (e.op !== 'chooser-read' || e.raw !== 'high' || e.request !== '1') continue;
        assert.equal(e.origin, 1);
        const phase = ordered(e, admission) ? 'hidden' : ordered(e, edit) ? 'before edit' : 'after attempt';
        count(phase + (e.skip ? ' rejected High' : ' accepted High'));
        check(e.skip, 'stale High refused');
    }
    if (delivered) {
        check(ordered(shown, edit) && edit.route === 1 && visibleLow(edit), 'Low at edit');
    } else if (ordered(edit, before) && !click.modal && click.at <= before.at) count('miss before reconciliation');
    const changed = delivered && next === 'High';
    if (changed) history.push([5, 'high', 'cem-dialog']);
    const events = trace.slice(returned).filter(e => ['input', 'change'].includes(e.step));
    const actual = captures(trace);
    if (injected && delivered) {
        const kind = injected.fresh ? 'fresh' : 'echo';
        const edits = actual.slice(3).map(entry => entry[1]).join() || 'none';
        count(kind + ' click ' + next + ' captures ' + edits + ' events ' + events.length);
    }
    check(actual.length === history.length && actual.every((entry, j) => entry.every((v, k) => v === history[j][k])) &&
        events.map(e => e.step).join() === (changed ? 'input,change' : '') &&
        events.every(e => ordered(edit, e) && e.modal && e.route === 1 && e.lists[1].live === 'high' && selection(e, 'high').markers),
        changed ? 'High published once' : delivered ? 'silent Low' : 'silent miss');
    const end = traceHighReturn ? one('open-settled') : trace.at(-1);
    if (traceHighReturn) auditHighReturn({ row, end, count, check, correctHighReturn });
    if (injected || queueHigh) {
        const [, finalValue] = actual.at(-1);
        check(end.value === finalValue && end.rev === actual.at(-1)[0] &&
            [0, 1].every(j => selection(end, finalValue, j).aligned), 'both lists match actual owner');
    }
    const value = history.at(-1)[1];
    check(end.modal && end.rev === history.at(-1)[0] && selection(end, value).aligned &&
        row.retained && !row.diagnostics.length, 'settled chooser');
    check(selection(end, value, 0).live, 'settled original value');
    check(selection(end, value, 0).markers, 'settled original markers');
    check(row.pass, 'runner');
}

for (const path of paths) {
    const p = JSON.parse(readFileSync(path, 'utf8'));
    assert.equal(!!p.handoffScalar, handoff);
    if (handoff) assert.ok(p.width === 320 && p.guardDialogCapture && p.returnLow && p.correctHighReturn);
    assert.ok(p.lowReopen && p.protectInitialHigh && p.originalReplay === 'guard' && p.lateChooser === 'guard' &&
        p.guardDenseEdits && p.denseScalar === 'guard' && p.reconcileEntry && p.reopenScroll === 'reveal');
    assert.ok(['chromium', 'firefox'].includes(p.engine) && [320, 1280].includes(p.width) && ['fine', 'coarse'].includes(p.pointer));
    assert.equal(!!p.correctHighReturn, correctHighReturn);
    assert.equal(!!p.traceHighReturn, traceHighReturn);
    assert.equal(!!p.guardOriginalCapture, guardOriginalCapture);
    assert.equal(!!p.queueHigh, queueHigh);
    assert.deepEqual(p.highEntry, replay);
    if (replay) assert.ok(p.observeOpen);
    profiles.add([p.engine, p.width, p.pointer, !!p.observeOpen].join());
    assert.equal(p.rows.length, p.observeOpen && !replay ? 4 : 8);
    p.rows.forEach((row, i) => audit(p, row, i));
}
assert.equal(profiles.size, handoff ? 4 : replay ? 8 : 16);
assert.equal(paths.length, profiles.size);
console.log(JSON.stringify({ counts, failures }, null, 2));
if (failures.length) process.exitCode = 1;
