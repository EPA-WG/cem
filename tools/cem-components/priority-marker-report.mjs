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

export function markerHistory({ ids, plans, plan }) {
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
    function apply(p, prior, dom) {
        assert.equal(p.status, 'applied');
        assert.equal(p.previous, prior);
        assert.equal(p.committed, prior);
        assert.deepEqual(p.structural, []);
        assert.deepEqual(p.before, dom);
        const from = readPlan(prior), to = readPlan(p.next);
        assert.deepEqual(p.ops, p.writes.map(({ id, name, to }) => ({ id, name, to })));
        // Apply planned writes to the old plan and observed mutations to
        // the actual DOM, which may also have changed during entry or close.
        const next = expected(from);
        for (const op of p.ops) next[ids.indexOf(op.id)][op.name] = op.to;
        assert.deepEqual(next, expected(to));
        dom = replay(ids, dom, p.writes);
        assert.deepEqual(dom, p.after);
        return { from, to, after: dom };
    }
    return { expected, readPlan, apply, replay: (dom, writes) => replay(ids, dom, writes) };
}

// Verify local writes independently of later publication. Both lists
// retain their row IDs across the two openings, including the first
// chooser edit that precedes the chooser's worker-plan trace.
export function auditActiveMarkers(row, stats) {
    const { markers, denseMarkers, trace } = row.reopened;
    const history = [...row.trace, ...trace.slice(1)];
    const local = history.filter(e => e.op === 'local-markers');
    if (!stats.activeMarkers) return assert.equal(local.length, 0);
    const keys = history.filter(e => e.step === 'keydown' && ['Home', 'End'].includes(e.key));
    assert.equal(local.length, keys.length);
    const totals = stats.active ??= { changes: 0, repeats: 0, writes: 0 };
    for (const [i, key] of keys.entries()) {
        const event = local[i], route = key.route;
        assert.ok(key.trusted && route === key.focus && route === key.listTarget && key.modal === (route === 1));
        const end = history.indexOf(event);
        const preceding = history.slice(0, end);
        assert.equal(preceding.findLast(e => e.step === 'keydown'), key);
        const set = preceding.findLast(e => e.op === 'slices');
        assert.ok(history.indexOf(set) > history.indexOf(key) && !set.silent && set.host === event.host);
        assert.equal(event.host, route ? 'chooser' : 'original');
        assert.equal(event.value, key.key === 'Home' ? 'low' : 'high');
        assert.equal(event.value, set.incoming);
        const m = route ? markers : denseMarkers;
        const { expected, replay } = markerHistory(m);
        assert.deepEqual(event.ids, m.ids);
        assert.deepEqual(event.rowIds, m.plans[m.plan].slice(1).map(n => n.id));
        assert.deepEqual(event.before, expected(key.lists[route].descendant));
        assert.deepEqual(replay(event.before, event.writes), event.after);
        assert.deepEqual(event.after, expected(event.value));
        const changed = key.value !== event.value;
        assert.equal(event.writes.length, key.lists[route].descendant === event.value ? 0 : 5);
        const [next, change] = history.slice(end + 1).filter(e => e.lists);
        assert.ok(next);
        if (changed) {
            assert.equal(next.step, 'input');
            assert.equal(change?.step, 'change');
            for (const sample of [next, change]) {
                assert.equal(sample.route, route);
                assert.equal(sample.rev, key.rev);
                const list = sample.lists[route];
                assert.equal(list.live, event.value);
                assert.equal(list.descendant, event.value);
                assert.deepEqual(list.selected, [event.value]);
                assert.deepEqual(list.active, [event.value]);
            }
        } else assert.ok(!event.writes.length && !['input', 'change'].includes(next.step));
        totals[changed ? 'changes' : 'repeats']++;
        totals.writes += event.writes.length;
    }
}

// Independently establish the silent route and the new edit from the
// recorded keyboard events. The chooser can still be behind at capture.
function repeatCapture(row, commit) {
    const { trace, repeat, result, requested, markers } = row.reopened;
    assert.ok(repeat && result.silent && result.second.emitted && !row.secondReturn.repeat);
    const admission = trace.findIndex(e => e.step === 'admission');
    assert.ok(admission >= 0 && trace.indexOf(commit) > admission);
    const history = trace.slice(admission, trace.indexOf(commit));
    const close = history.findIndex(e => e.step === 'close-ready');
    const veto = history.findLastIndex(e => e.step === 'veto');
    const endpoint = e => e.key === 'Home' ? 'low' : 'high';
    const keys = history.filter(e => e.step === 'keydown' && ['Home', 'End'].includes(e.key));
    const edit = keys.pop();
    assert.equal(keys.length, row.cancelClose ? 2 : 1);
    assert.equal(veto >= 0, !!row.cancelClose);
    if (row.cancelClose) assert.ok(history.indexOf(keys[0]) < veto);
    assert.ok(close > veto && history.indexOf(keys.at(-1)) > veto);
    assert.ok(history[close].trusted && history[close].modal && history[close].lists[1].live === requested);
    for (const key of keys) {
        assert.ok(history.indexOf(key) < close && key.trusted && key.modal && key.listTarget === 1 &&
            key.route === 1 && key.lists[1].live === requested && endpoint(key) === requested);
    }
    assert.ok(!history.some(e => e.route === 1 && ['input', 'change'].includes(e.step)));
    assert.ok(history.indexOf(edit) > close && edit.trusted && !edit.modal && edit.listTarget === 0 &&
        edit.route === 0 && edit.lists[0].live === requested && endpoint(edit) === row.secondReturn.expected);
    for (const e of [history[0], ...keys, history[close], edit]) {
        assert.equal(e.rev, markers.entryRevision);
        assert.equal(e.value, requested);
    }
    const latest = history.findLast(e => e.op === 'snapshot' && e.host === 'chooser');
    assert.equal(latest?.renderToken, commit.renderToken);
    const captures = history.filter(e => e.op === 'capture');
    assert.equal(captures.length, 1);
    const [capture] = captures;
    assert.ok(history.indexOf(capture) > history.indexOf(edit) && capture.sourceTag === 'cem-select');
    return capture;
}

export function auditMarkers(row, groups, correctMarkers = false, correctRepeat = false) {
    const { markers, trace, repeat, requested, result } = row.reopened;
    const { ids, plan, before, entry, admitted, publications, finalPlan, final } = markers;
    const original = row.expected;
    const { expected, readPlan, apply } = markerHistory(markers);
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
    if (correctMarkers) assert.equal(markers.entryRevision, trace[start].rev);
    let corrected = false, beforeEscape = false;
    let prior = plan, dom = admitted, dense = false, ops = 0, same = 0;
    let published = 0;
    for (const step of trace.slice(start)) {
        if (step.host !== 'chooser') continue;
        if (step.op === 'local-markers') {
            assert.deepEqual(dom, step.before);
            dom = replay(ids, dom, step.writes);
            assert.deepEqual(dom, step.after);
        }
        if (step.op !== 'publish') continue;
        const p = publications[published++];
        const { from, to, after } = apply(p, prior, dom);
        dom = after;
        if (to === original) dense = true;
        if (from === to) same++;
        ops += p.ops.length;
        if (p.correction) {
            // Preserve the worker's zero-operation patch as recorded. Verify
            // the separate fixture writes against both the entry and the
            // current owner capture, snapshot, publication and retained plan.
            const { rev, value, writes, after } = p.correction;
            assert.ok(correctMarkers && !corrected && !dense && !ops);
            if (repeat) assert.ok(correctRepeat && p.correction.afterRepeat === true);
            else assert.ok(result.emitted && p.correction.afterRepeat === undefined);
            const commit = commits.find(e => e.renderToken === p.token);
            const snapshot = trace.find(e => e.op === 'snapshot' && e.host === 'chooser' && e.renderToken === p.token);
            const capture = repeat ? repeatCapture(row, commit) :
                trace.find(e => e.op === 'capture' && e.sourceTag === 'cem-dialog');
            assert.ok(capture && snapshot && trace.indexOf(capture) < trace.indexOf(snapshot) &&
                trace.indexOf(snapshot) < trace.indexOf(commit));
            assert.equal(rev, markers.entryRevision + 1);
            assert.equal(value, repeat ? row.secondReturn.expected : requested);
            assert.equal(to, value);
            assert.equal(snapshot.rendered, value);
            for (const e of [capture, snapshot, commit]) assert.ok(e.rev === rev && e.value === value);
            assert.ok(snapshot.live === value && commit.live === value && (repeat || capture.live === value));
            assert.deepEqual(dom, admitted);
            assert.deepEqual(writes, entry.map(({ id, name, from, to }) => ({ id, name, from: to, to: from })));
            dom = replay(ids, dom, writes);
            assert.deepEqual(dom, after);
            assert.deepEqual(dom, expected(to));
            corrected = true;
            beforeEscape = trace.indexOf(commit) < trace.findIndex(e => e.step === 'keydown' && e.key === 'Escape');
        }
        prior = p.next;
    }
    assert.equal(finalPlan, prior);
    assert.deepEqual(final, dom);
    const last = trace.at(-1).lists[1];
    assert.deepEqual(final, expected(last.descendant));
    assert.deepEqual(last.selected, [last.descendant]);
    assert.deepEqual(last.active, [last.descendant]);
    const written = trace.some(e => e.op === 'attribute' && e.host === 'chooser' && e.name === 'value-request');
    const conflict = trace.some(e => e.op === 'model-before' && e.host === 'chooser' && e.valueRequested && e.raw !== e.value);
    const guarded = trace.some(e => e.op === 'chooser-read' && e.skip);
    const group = repeat ? 'repeat' : guarded ? 'guardedReplay' : conflict ? 'lateReplay' : !written ? 'noRequest' :
        dense ? 'densePublication' : 'requestWithoutDensePublication';
    const count = groups[group] ??= { attempts: 0, publications: 0, same: 0, operations: 0, mutations: 0,
        dense: 0, planCurrent: 0, liveCurrent: 0, staleMarkers: 0, correctFinal: 0 };
    if (correctMarkers) {
        if (correctRepeat && repeat) count.afterRepeat = (count.afterRepeat ?? 0) + Number(corrected);
        count.beforeEscape = (count.beforeEscape ?? 0) + Number(beforeEscape);
        count.corrections = (count.corrections ?? 0) + Number(corrected);
        count.correctionWrites = (count.correctionWrites ?? 0) + (corrected ? entry.length : 0);
    }
    count.attempts++;
    count.publications += publications.length;
    count.same += same;
    count.operations += ops;
    count.mutations += publications.reduce((sum, p) => sum + p.writes.length, 0);
    if (dense) count.dense++;
    const wanted = row.secondReturn?.expected ?? requested;
    if (readPlan(finalPlan) === wanted) count.planCurrent++;
    if (last.live === wanted) count.liveCurrent++;
    if (last.descendant !== wanted) count.staleMarkers++;
    if (result.final) count.correctFinal++;
}
