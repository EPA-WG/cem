// Check the retained plans, patch frames and MutationRecords independently.
// The marker values here are strings. A frame may also rewrite an attribute
// whose serialized value did not change, so retain those operations too.
import assert from 'node:assert/strict';

const values = ['low', 'normal', 'high'];
const attributes = i => i ? ['aria-selected', 'data-active'] : ['aria-activedescendant'];

function replay(ids, initial, records) {
    const current = initial.map(node => ({ ...node }));
    for (const { id, name, from, to } of records) {
        const i = ids.indexOf(id);
        assert.ok(i >= 0 && attributes(i).includes(name));
        assert.equal(current[i][name], from);
        current[i][name] = to;
    }
    return current;
}

export function auditMarkers(row, groups) {
    const { markers, trace, repeat, requested, result } = row.reopened;
    const { ids, plans, plan, before, entry, admitted, publications, finalPlan, final } = markers;
    const original = row.expected;
    const nodes = plans[plan];
    assert.equal(new Set(ids).size, 4);
    assert.deepEqual(nodes.map(n => n.role), ['listbox', 'option', 'option', 'option']);
    const expected = value => [{ 'aria-activedescendant': nodes[values.indexOf(value) + 1].id },
        ...values.map(v => ({ 'aria-selected': String(v === value), 'data-active': String(v === value) }))];
    const readPlan = id => {
        const items = plans[id];
        assert.deepEqual(items.map(n => [n.role, n.id]), nodes.map(n => [n.role, n.id]));
        const state = items.map((node, i) => Object.fromEntries(attributes(i).map(name => [name, node[name]])));
        const value = values[items.slice(1).findIndex(n => n['aria-selected'] === 'true')];
        assert.ok(value);
        assert.deepEqual(state, expected(value));
        return value;
    };
    const initial = readPlan(plan);
    assert.notEqual(initial, original);
    assert.deepEqual(markers.outside, []);
    assert.deepEqual(before, expected(initial));
    assert.deepEqual(replay(ids, before, entry), admitted);
    assert.deepEqual(admitted, expected(original));
    assert.equal(entry.length, 5);

    const start = trace.findIndex(e => e.step === 'before-reconcile');
    assert.ok(start >= 0);
    const commits = trace.slice(start).filter(e => e.op === 'publish' && e.host === 'chooser');
    assert.deepEqual(publications.map(p => p.token), commits.map(e => e.renderToken));
    let prior = plan, dom = admitted, dense = false, ops = 0, same = 0;
    for (const p of publications) {
        assert.equal(p.status, 'applied');
        assert.equal(p.previous, prior);
        assert.equal(p.committed, prior);
        assert.deepEqual(p.structural, []);
        assert.deepEqual(p.before, dom);
        const from = readPlan(prior), to = readPlan(p.next);
        if (to === original) dense = true;
        if (from === to) same++;
        assert.deepEqual(p.ops, p.writes.map(({ id, name, to }) => ({ id, name, to })));
        // Apply planned writes to the old plan and observed mutations to
        // the actual DOM. Only the latter includes the entry-time patch.
        const next = expected(from);
        for (const op of p.ops) next[ids.indexOf(op.id)][op.name] = op.to;
        assert.deepEqual(next, expected(to));
        ops += p.ops.length;
        dom = replay(ids, dom, p.writes);
        assert.deepEqual(dom, p.after);
        prior = p.next;
    }
    assert.equal(finalPlan, prior);
    assert.deepEqual(final, dom);
    const last = trace.at(-1).lists[1];
    assert.deepEqual(final, expected(last.descendant));
    assert.deepEqual(last.selected, [last.descendant]);
    assert.deepEqual(last.active, [last.descendant]);
    const written = trace.some(e => e.op === 'attribute' && e.name === 'value-request');
    const conflict = trace.some(e => e.op === 'model-before' && e.valueRequested && e.raw !== e.value);
    const group = repeat ? 'repeat' : conflict ? 'lateReplay' : !written ? 'noRequest' :
        dense ? 'densePublication' : 'requestWithoutDensePublication';
    const count = groups[group] ??= { attempts: 0, publications: 0, same: 0, operations: 0, mutations: 0,
        dense: 0, planCurrent: 0, liveCurrent: 0, staleMarkers: 0, correctFinal: 0 };
    count.attempts++;
    count.publications += publications.length;
    count.same += same;
    count.operations += ops;
    count.mutations += publications.reduce((sum, p) => sum + p.writes.length, 0);
    if (dense) count.dense++;
    if (readPlan(finalPlan) === requested) count.planCurrent++;
    if (last.live === requested) count.liveCurrent++;
    if (last.descendant !== requested) count.staleMarkers++;
    if (result.final) count.correctFinal++;
}
