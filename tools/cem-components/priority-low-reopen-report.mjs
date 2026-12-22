import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selection } from './priority-list-state.mjs';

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
    const next = i < (observed ? 2 : 4) ? 'High' : 'Low';
    const mode = observed ? 'observed' : settled ? 'settled' : 'rapid';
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
    assert.deepEqual(captures(trace.slice(0, trace.indexOf(launch))), history);
    check(selection(launch, 'low', 0).aligned && launch.rev === 4, 'original Low');
    count('before reconciliation ' + before.lists[1].live);
    check(!admission.modal && low(admission) && row.markers.entryRevision === 4, 'admission');
    check(focus.trusted && focus.route === 1 && focus.focus === 1 && visibleLow(focus), 'first focus');
    check(shown.modal && visibleLow(shown), 'shown');
    check(click.modal === down.modal && (!delivered || [down, click].every(e =>
        e.chooser.value === 'low' && e.chooser.selected.join() === 'Low' &&
        e.chooser.active.join() === 'Low' && e.chooser.descendant === 'Low')), 'click state');
    const returned = trace.findIndex(e => e.op === 'capture' && e.rev === 4);
    for (const e of trace.slice(returned)) {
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
    check(actual.length === history.length && actual.every((entry, j) => entry.every((v, k) => v === history[j][k])) &&
        events.map(e => e.step).join() === (changed ? 'input,change' : '') &&
        events.every(e => ordered(edit, e) && e.modal && e.route === 1 && e.lists[1].live === 'high' && selection(e, 'high').markers),
        changed ? 'High published once' : delivered ? 'silent Low' : 'silent miss');
    const end = trace.at(-1);
    const value = history.at(-1)[1];
    check(end.modal && end.rev === history.at(-1)[0] && selection(end, value).aligned &&
        row.retained && !row.diagnostics.length, 'settled chooser');
    check(selection(end, value, 0).live, 'settled original value');
    check(selection(end, value, 0).markers, 'settled original markers');
    check(row.pass, 'runner');
}

for (const path of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(path, 'utf8'));
    assert.ok(p.lowReopen && p.protectInitialHigh && p.originalReplay === 'guard' && p.lateChooser === 'guard' &&
        p.guardDenseEdits && p.denseScalar === 'guard' && p.reconcileEntry && p.reopenScroll === 'reveal');
    assert.ok(['chromium', 'firefox'].includes(p.engine) && [320, 1280].includes(p.width) && ['fine', 'coarse'].includes(p.pointer));
    profiles.add([p.engine, p.width, p.pointer, !!p.observeOpen].join());
    assert.equal(p.rows.length, p.observeOpen ? 4 : 8);
    p.rows.forEach((row, i) => audit(p, row, i));
}
assert.equal(profiles.size, 16);
assert.equal(process.argv.length - 2, profiles.size);
console.log(JSON.stringify({ counts, failures }, null, 2));
if (failures.length) process.exitCode = 1;
