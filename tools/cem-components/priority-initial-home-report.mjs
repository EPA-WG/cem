// Diagnose the first chooser edit independently of the strict return
// audit, which requires that edit to have published successfully.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectKey, selection } from './priority-list-state.mjs';
import { classifyDenseReturn } from './priority-open-chooser.mjs';
import { classifyReopen } from './priority-native-reopen.mjs';

function one(events, match) {
    const found = events.filter(match);
    assert.equal(found.length, 1);
    return found[0];
}

function auditAdmission(row, stats) {
    const t = row.reopened.setup.events;
    const before = one(t, e => e.step === 'before-admission');
    const admission = one(t, e => e.step === 'admission');
    const start = t.indexOf(before), end = t.indexOf(admission);
    const enter = one(t, e => e.key === 'Enter');
    const focus = t.slice(t.indexOf(enter)).find(e => e.step === 'focus');
    assert.ok(start > t.indexOf(enter) && end > start && end < t.indexOf(focus));
    const value = row.first, index = value === 'high' ? 2 : 0;
    const flags = [0, 1, 2].map(i => String(i === index));
    for (const event of [enter, before, admission, focus, t.at(-1)]) {
        assert.equal(event.owner, value);
        assert.equal(event.revision, admission.revision);
    }
    assert.equal(before.plan, admission.plan);
    const writes = t.slice(start + 1, end);
    assert.equal(writes.length, Number(before.live !== value));
    if (writes.length) {
        const [set] = writes;
        assert.ok(set.op === 'slices' && set.host === 'chooser' && set.silent && set.incoming === value);
        stats.silentAdmissions++;
    }
    for (const event of [admission, focus, t.at(-1)]) {
        assert.equal(event.live, value);
        assert.equal(event.descendant, index);
        assert.deepEqual(event.selected, flags);
        assert.deepEqual(event.active, flags);
    }
    const key = row.trace[1];
    assert.ok(selection(key, value).aligned);
    if (!selection(key, value, 0).aligned) {
        assert.ok(key.modal && key.lists[0].live === value && row.result.failures.includes('open selection'));
        stats.backgroundLag++;
    }
}

function audit(row, mode, stats, reconcile) {
    const { trace, reopened: { setup, geometry } } = row;
    const t = setup.events;
    const opening = geometry.filter(e => e.opening === 1);
    const keys = opening.filter(e => ['keydown', 'keyup'].includes(e.step) && e.key !== 'Enter');
    assert.deepEqual(keys.slice(0, 6).map(e => [e.step, e.key]), [
        ['keydown', 'Shift'], ['keydown', 'Tab'], ['keyup', 'Tab'], ['keyup', 'Shift'],
        ['keydown', 'Home'], ['keyup', 'Home'],
    ]);
    assert.ok(keys.slice(0, 6).every(e => e.modal && e.trusted));
    assert.ok(keys.slice(2, 6).every(e => e.list));
    const enter = one(t, e => e.key === 'Enter');
    const tab = one(t, e => e.key === 'Tab' && t.indexOf(e) > t.indexOf(enter));
    const first = t.slice(0, t.indexOf(enter)), second = t.slice(t.indexOf(tab) + 1);
    const waits = events => events.filter(e => ['wait', 'promises', 'frames'].includes(e.step)).map(e => e.step);
    const normal = ['wait', 'promises', 'frames'];
    assert.deepEqual(waits(first), mode.startsWith('rapid-') ? [] : normal);
    assert.deepEqual(waits(second), mode.endsWith('wait') ? normal : []);
    const setupKey = t.at(-1);
    assert.ok(t.at(-2).step === 'ready' && setupKey.key === 'Home' && setupKey.list);
    const key = trace[1], escape = one(trace, e => e.step === 'keydown' && e.key === 'Escape');
    assert.ok(trace[0].step === 'ready' && key.step === 'keydown' && key.key === 'Home' && key.trusted);
    assert.ok(key.value === 'high' && setupKey.owner === key.value && setupKey.revision === key.rev);
    const live = setupKey.live;
    assert.ok(['low', 'high'].includes(live));
    const state = inspectKey(key, live);
    assert.ok(state.delivered && state.markers && state.outline && state.visible);
    assert.equal(key.lists[1].live, live);
    assert.equal(keys[4].live, live);
    const index = live === 'high' ? 2 : 0;
    assert.equal(setupKey.descendant, index);
    assert.deepEqual(setupKey.selected, [0, 1, 2].map(i => String(i === index)));
    assert.deepEqual(setupKey.active, setupKey.selected);

    const changed = t[0].live === 'low';
    const prior = t.filter(e => e.op === 'capture' && e.host === 'owner');
    assert.equal(prior.length, Number(changed));
    if (changed) {
        assert.equal(prior[0].sourceTag, 'cem-select');
        assert.equal(prior[0].revision, key.rev);
        assert.equal(prior[0].value, 'high');
    } else assert.equal(t[0].live, 'high');
    const edit = trace.slice(2, trace.indexOf(escape));
    const setter = one(edit, e => e.op === 'slices' && e.host === 'chooser' && !e.silent);
    const local = one(edit, e => e.op === 'local-markers' && e.host === 'chooser');
    assert.ok(setter.incoming === 'low' && local.value === 'low' && edit.indexOf(setter) < edit.indexOf(local));
    const events = edit.filter(e => ['input', 'change'].includes(e.step) || e.op === 'capture');
    if (changed && reconcile) {
        assert.equal(live, 'high');
        const late = edit.filter(e => e.op === 'chooser-read');
        const consumed = t.filter(e => e.op === 'model-before' && e.host === 'chooser' &&
            e.valueRequest === String(key.rev));
        assert.ok(late.length + consumed.length <= 1);
        if (late.length) {
            const [read] = late;
            const history = [...t, ...edit.slice(0, edit.indexOf(read))];
            const owner = one(history, e => e.op === 'snapshot' && e.host === 'owner' &&
                e.renderToken === read.ownerToken);
            const payload = one(history, e => e.op === 'attribute' && e.host === 'dialog' &&
                e.name === 'data-cem-data-revision' && e.renderToken === owner.renderToken);
            const dialog = one(history, e => e.op === 'snapshot' && e.host === 'dialog' &&
                e.renderToken === read.dialogToken);
            const stamp = one(history, e => e.op === 'attribute' && e.host === 'chooser' &&
                e.name === 'value-request' && e.renderToken === dialog.renderToken);
            assert.equal(owner.rendered, 'high');
            assert.equal(owner.rev, key.rev);
            assert.equal(payload.to, dialog.dataRevision);
            assert.equal(dialog.rendered, 'high');
            assert.equal(dialog.request, String(key.rev));
            assert.equal(stamp.to, read.request);
            assert.equal(read.request, String(key.rev));
            assert.ok(read.origin === key.rev && read.eligible && read.stale && read.skip && read.raw === 'high' &&
                read.rev === key.rev + 1 && read.value === 'low' && read.live === 'low');
            stats.skipped++;
        } else if (consumed.length) stats.consumed++;
        else stats.noRead++;
        assert.ok(!edit.some(e => e.host === 'chooser' && e.op === 'model-after' && e.live === 'high'));
        assert.ok(selection(escape, 'low').aligned);
    } else if (changed) {
        const model = one([...t, ...edit], e => e.host === 'chooser' && e.op === 'model-before' &&
            e.valueRequest === String(key.rev));
        assert.ok(model.valueRequested && model.raw === 'high');
        assert.deepEqual(model.normalized, ['high']);
        assert.equal(t.includes(model), live === 'high');
    }
    if (live === 'low') {
        assert.ok(changed);
        const focus = t.slice(t.indexOf(enter)).find(e => e.step === 'focus');
        for (const e of [enter, focus, tab]) {
            assert.equal(e.owner, 'high');
            assert.equal(e.revision, key.rev);
            assert.equal(e.live, 'low');
        }
        assert.ok(keys[5].live === 'low' && keys[5].selected === 0);
        assert.deepEqual(events, []);
        assert.equal(local.writes.length, 0);
        assert.equal(escape.rev, key.rev);
        assert.equal(escape.value, 'high');
        assert.ok(row.result.failures.includes('chooser publication or delivery'));
        const after = one(edit, e => e.op === 'model-after' && e.host === 'chooser' && e.live === 'high');
        assert.ok(edit.indexOf(after) > edit.indexOf(local));
        const stamp = one([...t, ...edit], e => e.op === 'attribute' && e.host === 'chooser' &&
            e.name === 'value-request' && e.to === String(key.rev));
        assert.equal(stamp.source, 'dialog');
        assert.equal(t.includes(stamp), setupKey.scalar === 'high');
        if (setupKey.scalar === 'high') stats.beforeModel++;
        else {
            assert.equal(setupKey.scalar, 'low');
            stats.beforeDialog++;
        }
    } else {
        assert.deepEqual(events.map(e => e.op ?? e.step), ['input', 'change', 'capture']);
        assert.ok(events.slice(0, 2).every(e => e.route === 1 && e.lists[1].live === 'low'));
        assert.equal(local.writes.length, 5);
        assert.ok(events[2].sourceTag === 'cem-dialog' && events[2].value === 'low' && events[2].rev === key.rev + 1);
        assert.equal(escape.rev, key.rev + 1);
        assert.equal(escape.value, 'low');
        if (!changed) stats.alreadyHigh++;
        else if (!reconcile) stats.consumed++;
    }
    if (!selection(escape, escape.value).aligned) stats.escapeLag++;
}

const results = {};
for (const file of process.argv.slice(2)) {
    const p = JSON.parse(readFileSync(file, 'utf8'));
    assert.ok(p.ownerMarkers && p.traceSetup && p.revealChooser && p.activeMarkers && p.protectSilentRepeat &&
        p.guardDenseEdits && p.originalReplay === 'guard' && p.lateChooser === 'guard' && p.denseScalar === 'guard' &&
        p.reopenScroll === 'reveal' && p.closeReconcile === 'apply' && !p.homeResponse && p.width === 320);
    assert.equal(p.rows.length, 24);
    const profiles = results[p.engine] ??= {};
    assert.ok(!profiles[p.initialHome]);
    const stats = profiles[p.initialHome] = { beforeDialog: 0, beforeModel: 0, consumed: 0, alreadyHigh: 0, escapeLag: 0 };
    if (p.initialAdmission) Object.assign(stats, { silentAdmissions: 0, backgroundLag: 0, skipped: 0, noRead: 0 });
    for (const [i, row] of p.rows.entries()) {
        assert.deepEqual(classifyDenseReturn(row), row.result);
        assert.deepEqual(classifyReopen(row), row.reopened.result);
        assert.equal(row.first, i % 2 ? 'high' : 'low');
        if (p.initialAdmission) auditAdmission(row, stats);
        if (row.first === 'high') audit(row, p.initialHome, stats, p.initialAdmission);
    }
    assert.equal(stats.alreadyHigh, 6);
}
assert.ok(Object.keys(results).length);
for (const profiles of Object.values(results))
    assert.deepEqual(Object.keys(profiles).sort(), ['immediate', 'rapid-immediate', 'rapid-wait', 'wait']);
console.log(JSON.stringify(results, null, 2));
