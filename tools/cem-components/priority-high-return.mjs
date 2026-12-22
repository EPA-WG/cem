import assert from 'node:assert/strict';
import { selection } from './priority-list-state.mjs';

const names = ['low', 'normal', 'high'];
export function markers(plan, value) {
    const index = names.indexOf(value);
    assert.ok(index >= 0);
    return [{ 'aria-activedescendant': plan[index + 1].id }, ...names.map(name => ({
        'aria-selected': String(name === value), 'data-active': String(name === value)
    }))];
}

export function planValue(plan, ids) {
    assert.deepEqual(plan.map(node => node.key), ids);
    assert.deepEqual(plan.map(node => node.role), ['listbox', 'option', 'option', 'option']);
    const value = names[plan.slice(1).findIndex(n => n.selected === 'true')];
    const actual = plan.map((node, i) => i ? { 'aria-selected': node.selected, 'data-active': node.active } :
        { 'aria-activedescendant': node.descendant });
    assert.deepEqual(actual, markers(plan, value));
    return value;
}

export function verifyWrites(event, ids) {
    const state = event.before.map(node => ({ ...node }));
    for (const { id, name, from, to } of event.writes) {
        const node = state[ids.indexOf(id)];
        assert.ok(node && Object.hasOwn(node, name));
        assert.equal(node[name], from);
        node[name] = to;
    }
    assert.deepEqual(state, event.after);
}

// The historical reports also contain token and mutation evidence, but
// only the new reports carry worker marker values and the second close.
export function hiddenLowSource(row) {
    const { denseMarkers: m, trace } = row;
    const local = trace.find(e => e.op === 'local-markers' && e.host === 'original' && e.value === 'low');
    const prior = m.publications[local.published - 1], patch = m.publications[local.published];
    const first = m.closes[0];
    assert.ok(prior.status === 'applied' && patch.status === 'applied' && prior.next === patch.previous &&
        patch.committed === prior.next && !m.outside.length && !patch.ops.length && !patch.writes.length);
    assert.deepEqual(local.ids, m.ids);
    const plan = [null, ...local.rowIds.map(id => ({ id }))];
    assert.deepEqual(prior.after, markers(plan, 'high'));
    assert.deepEqual(local.before, markers(plan, 'normal'));
    assert.deepEqual(local.after, markers(plan, 'low'));
    assert.deepEqual(patch.before, local.after);
    assert.deepEqual(patch.after, local.after);
    verifyWrites(local, m.ids);
    const restored = prior.protection ? { before: prior.after, ...prior.protection } : first;
    assert.deepEqual(restored.before, prior.after);
    assert.deepEqual(restored.after, local.before);
    verifyWrites(restored, m.ids);
    const original = trace.filter(e => e.host === 'original');
    const low = original.filter(e => e.op === 'snapshot' && e.rev === 4 && e.rendered === 'low');
    assert.ok(low.length && low.every(e => !m.publications.some(p => p.token === e.renderToken)));
    assert.ok(original.some(e => e.op === 'snapshot' && e.renderToken === patch.token && e.rev === 5 && e.rendered === 'high'));
    return prior.protection ? 'late patch protection' : 'first close reconciliation';
}

export function auditHighReturn({ row, end, count, check, correctHighReturn }) {
    const { trace, denseMarkers: m } = row;
    const capture = trace.find(e => e.op === 'capture' && e.rev === 5);
    assert.ok(capture?.sourceTag === 'cem-dialog' && capture.value === 'high');
    const hidden = trace.slice(trace.indexOf(capture), trace.indexOf(end));
    const publish = hidden.findLast(e => e.op === 'publish' && e.host === 'original');
    const snapshot = hidden.find(e => e.op === 'snapshot' && e.host === 'original' && e.renderToken === publish?.renderToken);
    assert.ok(publish && snapshot?.rendered === 'high' && snapshot.rev === 5 && hidden.indexOf(snapshot) < hidden.indexOf(publish));
    assert.deepEqual(m.closes.map(c => c.rev), [3, 5]);
    const close = m.closes[1], patch = m.publications[close.published - 1];
    assert.ok(patch.token === publish.renderToken && patch.status === 'applied' && !patch.structural.length &&
        patch.previous === patch.committed && patch.next === close.plan && close.plan === close.retained);
    const previous = planValue(patch.priorMarkers, m.ids);
    assert.equal(planValue(patch.nextMarkers, m.ids), 'high');
    assert.deepEqual(patch.priorMarkers.map(node => node.id), patch.nextMarkers.map(node => node.id));
    assert.deepEqual(patch.ops, patch.writes.map(({ id, name, to }) => ({ id, name, to })));
    verifyWrites(patch, m.ids);
    verifyWrites(close, m.ids);
    count(previous + ' to high, ' + patch.writes.length + ' marker writes');
    assert.ok(!patch.protection);
    if (patch.correction) {
        const fix = patch.correction;
        assert.ok(correctHighReturn && fix.localLow && fix.rev === 5 && fix.value === 'high' &&
            fix.token === patch.token && previous === 'high' && !patch.ops.length && !close.writes.length);
        assert.equal(fix.writes.length, 5);
        assert.deepEqual(patch.after, markers(patch.nextMarkers, 'low'));
        verifyWrites({ ...fix, before: patch.after }, m.ids);
        assert.deepEqual(fix.after, markers(patch.nextMarkers, 'high'));
        assert.deepEqual(fix.after, close.before);
        count('corrected at publication from ' + hiddenLowSource(row));
    } else assert.deepEqual(patch.after, close.before);
    const value = end.lists[0].selected.join();
    assert.deepEqual(close.before, markers(patch.nextMarkers, value));
    if (value === 'low') {
        assert.equal(previous, 'high');
        assert.deepEqual(patch.ops, []);
        assert.equal(close.writes.length, 5);
        count('hidden Low with unchanged High plan');
        count('Normal from ' + hiddenLowSource(row));
        count('hidden Low before ' + row.finalDismiss);
    }
    assert.deepEqual(close.after, markers(patch.nextMarkers, 'high'));
    assert.deepEqual(m.final, close.after);
    assert.equal(m.outside.length, 0);
    const tail = trace.slice(trace.indexOf(end) + 1);
    const closing = tail.find(e => e.step === 'closing');
    const ready = tail.find(e => e.step === 'close-ready');
    const launcher = tail.find(e => e.step === 'focus' && !e.modal);
    const tab = tail.find(e => e.step === 'keydown' && e.key === 'Tab');
    const focus = tail.find(e => e.step === 'focus' && e.route === 0);
    const order = [closing, ready, launcher, tab, focus];
    assert.ok(order.every((e, i) => e?.trusted && e.rev === 5 && (i === 0 || tail.indexOf(order[i - 1]) < tail.indexOf(e))));
    assert.equal(tail.some(e => e.step === 'keydown' && e.key === 'Escape' && e.trusted), row.finalDismiss === 'escape');
    assert.equal(tail.filter(e => e.step === 'closing').length, 1);
    assert.equal(tail.filter(e => e.step === 'keydown' && e.key === 'Tab').length, 1);
    assert.ok(closing.modal && ready.modal && !tab.modal && tab.shift && tab.button === 'Larger priority choices');
    assert.deepEqual(closing.lists[0], end.lists[0]);
    count('final ' + row.finalDismiss);
    check(selection(ready, 'high', 0).aligned, 'High before native focus return');
    check(launcher.button === tab.button && selection(launcher, 'high', 0).aligned, 'launcher return');
    check(selection(tab, 'high', 0).aligned, 'High before reverse Tab');
    for (const e of [focus, tail.at(-1)]) {
        check(!e.modal && e.focus === 0 && selection(e, 'high', 0).aligned &&
            e.densePaint.filter(p => p.outlined).map(p => p.name).join() === 'high' &&
            e.densePaint.some(p => p.name === 'high' && p.visible), 'visible High at ' + e.step);
    }
    check(tail.filter(e => e.lists && !e.modal).every(e => selection(e, 'high', 0).aligned), 'all exposed samples High');
}
