import assert from 'node:assert/strict';
import { markerHistory } from './priority-marker-report.mjs';

// Replay in event order. A close can change the DOM without advancing
// the retained plan, even when no worker publication separates two closes.
export function auditDenseMarkers(row, group, trial) {
    const { denseMarkers: markers, trace } = row.reopened;
    assert.ok(markers, 'Missing original marker trace');
    const { expected, readPlan, apply, replay } = markerHistory(markers);
    const history = [...row.trace, ...trace.slice(1)];
    const edit = history.findLast(e => e.step === 'keydown');
    const counts = group.original ??= {
        snapshots: 0, publications: 0, operations: 0, noMarkerOps: 0, divergentNoOps: 0,
        firstWrites: 0, secondWrites: 0, staleStart: 0, staleAtKey: 0, latePatchAtKey: 0,
        staleAfterCurrentNoOp: 0, stalePlan: [], staleFromStart: [],
        staleFromFirstClose: [], staleFromSecondClose: [], aligned: 0,
    };
    assert.deepEqual(markers.outside, []);
    assert.equal(markers.closes.length, 2);
    const snapshots = new Map();
    let prior = markers.plan, dom = markers.before, published = 0, closed = 0;
    let divergence, secondClose, lastPatch, lastPublication;
    const matches = () => dom[0]['aria-activedescendant'] === expected(readPlan(prior))[0]['aria-activedescendant'];
    if (!matches()) {
        divergence = 'staleFromStart';
        counts.staleStart++;
    }
    for (const e of history) {
        if (e.op === 'snapshot' && e.host === 'original') {
            assert.ok(!snapshots.has(e.renderToken));
            snapshots.set(e.renderToken, e);
            counts.snapshots++;
        }
        if (e.op === 'publish' && e.host === 'original') {
            const p = markers.publications[published++];
            assert.equal(p?.token, e.renderToken, 'Missing original publication or token mismatch');
            assert.equal(p.correction, undefined);
            const snapshot = snapshots.get(p.token);
            const { from, to, after } = apply(p, prior, dom);
            assert.equal(snapshot?.rendered, to, 'Original snapshot and worker plan disagree');
            lastPublication = { snapshot, operations: p.ops.length };
            counts.publications++;
            counts.operations += p.ops.length;
            if (!p.ops.length) {
                assert.equal(from, to);
                counts.noMarkerOps++;
                if (!matches()) counts.divergentNoOps++;
            } else {
                // A full marker patch replaces any stale close-time writes.
                assert.deepEqual(after, expected(to));
                divergence = undefined;
                if (closed === 2) lastPatch = snapshot;
            }
            prior = p.next;
            dom = after;
        }
        if (e.step === 'closing') {
            const close = markers.closes[closed];
            assert.equal(close.published, published);
            assert.equal(close.plan, prior);
            assert.deepEqual(close.before, dom);
        }
        if (e.step === 'close-ready') {
            const close = markers.closes[closed++];
            if (closed === 2) secondClose = e;
            assert.equal(close.retained, prior);
            const changed = dom[0]['aria-activedescendant'] !== expected(e.value)[0]['aria-activedescendant'];
            assert.equal(close.writes.length, changed ? 5 : 0);
            dom = replay(dom, close.writes);
            assert.deepEqual(dom, close.after);
            assert.deepEqual(dom, expected(e.value));
            if (changed) {
                counts[closed === 1 ? 'firstWrites' : 'secondWrites'] += close.writes.length;
                divergence = closed === 1 ? 'staleFromFirstClose' : 'staleFromSecondClose';
                if (matches()) divergence = undefined;
            }
        }
        // Cross-check the replay against independently sampled list state
        // at both native returns, every key, the page sample and settlement.
        if (e.lists) {
            const list = e.lists[0];
            assert.deepEqual(dom, expected(list.descendant));
            assert.deepEqual(list.selected, [list.descendant]);
            assert.deepEqual(list.active, [list.descendant]);
            if (e === edit && list.descendant !== row.reopened.requested) {
                counts.staleAtKey++;
                if (lastPatch && history.indexOf(lastPatch) < history.indexOf(secondClose) &&
                    lastPatch.rev < e.rev && lastPatch.rendered === list.descendant) counts.latePatchAtKey++;
            }
        }
    }
    assert.equal(closed, 2);
    assert.equal(published, markers.publications.length);
    assert.equal(markers.finalPlan, prior);
    assert.deepEqual(markers.final, dom);
    assert.equal(!!divergence, !matches());
    if (readPlan(prior) !== row.secondReturn.expected) counts.stalePlan.push(trial);
    else if (divergence) {
        counts[divergence].push(trial);
        // A current worker result can still omit every marker operation.
        // Distinguish this from never receiving the final render.
        if (lastPublication?.operations === 0 && history.indexOf(lastPublication.snapshot) > history.indexOf(edit) &&
            lastPublication.snapshot.rev === history.at(-1).rev) counts.staleAfterCurrentNoOp++;
    } else counts.aligned++;
}
