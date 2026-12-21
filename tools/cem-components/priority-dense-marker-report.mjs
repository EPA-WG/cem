import assert from 'node:assert/strict';
import { markerHistory } from './priority-marker-report.mjs';

function verifyRepeat(sinceClose, keys, p) {
    const { rev, value } = p.protection;
    assert.equal(keys.length, 1);
    const [key] = keys;
    assert.ok(key.trusted && !key.modal && key.focus === 0 && key.listTarget === 0 &&
        key.value === value && key.rev === rev && key.lists[0].live === value);
    assert.equal(key.key, value === 'low' ? 'Home' : 'End');
    const tail = sinceClose.slice(sinceClose.indexOf(key) + 1);
    assert.ok(!tail.some(h => ['input', 'change', 'focusin'].includes(h.step) ||
        h.op === 'capture' || (h.op === 'snapshot' && h.host === 'original')));
    const setters = tail.filter(h => h.host === 'original' && h.op === 'slices' && !h.silent);
    const locals = tail.filter(h => h.host === 'original' && h.op === 'local-markers');
    assert.equal(setters.length, 1);
    assert.equal(locals.length, 1);
    assert.ok(tail.indexOf(setters[0]) < tail.indexOf(locals[0]));
    assert.equal(setters[0].rev, rev);
    assert.equal(setters[0].incoming, value);
    assert.equal(locals[0].value, value);
    assert.deepEqual(locals[0].writes, []);
    assert.deepEqual(locals[0].after, p.before);
}

// Replay in event order. A close can change the DOM without advancing
// the retained plan, even when no worker publication separates two closes.
export function auditDenseMarkers(row, group, trial, correct = false, protect = false, active = false, silent = false, setup = []) {
    const { denseMarkers: markers, trace } = row.reopened;
    assert.ok(markers, 'Missing original marker trace');
    const { expected, readPlan, apply, replay } = markerHistory(markers);
    // A dense snapshot can precede Home while its worker publication
    // follows Home. Only carry snapshots for those exact pending tokens.
    const pending = setup.filter(e => e.op === 'snapshot' && e.host === 'original' &&
        markers.publications.some(p => p.token === e.renderToken));
    for (const snapshot of pending) {
        assert.ok(!setup.some(e => e.op === 'publish' && e.host === 'original' && e.renderToken === snapshot.renderToken));
    }
    const history = [...pending, ...row.trace, ...trace.slice(1)];
    const edit = history.findLast(e => e.step === 'keydown');
    const counts = group.original ??= {
        snapshots: 0, publications: 0, operations: 0, noMarkerOps: 0, divergentNoOps: 0,
        firstWrites: 0, secondWrites: 0, staleStart: 0, staleAtKey: 0, latePatchAtKey: 0,
        staleAfterCurrentNoOp: 0, stalePlan: [], staleFromStart: [],
        staleFromFirstClose: [], staleFromSecondClose: [], aligned: 0,
    };
    if (correct) counts.corrections ??= { fromFirst: 0, fromSecond: 0, afterFirst: 0, afterSecond: 0, mutations: 0 };
    if (protect) {
        counts.protections ??= 0;
        counts.staleFromProtection ??= [];
    }
    assert.deepEqual(markers.outside, []);
    assert.equal(markers.closes.length, 2);
    const snapshots = new Map();
    let prior = markers.plan, dom = markers.before, published = 0, closed = 0;
    let divergence, secondClose, lastPatch, lastPublication, capture;
    const matches = () => dom[0]['aria-activedescendant'] === expected(readPlan(prior))[0]['aria-activedescendant'];
    if (!matches()) {
        divergence = 'staleFromStart';
        counts.staleStart++;
    }
    function inverse(source, receipt) {
        assert.deepEqual(dom, source.after);
        assert.deepEqual(source.before, expected(receipt.value));
        // Compare by target and attribute. Full patches also write unchanged attributes.
        const changes = source.writes.filter(w => w.from !== w.to);
        const reversed = changes.map(({ id, name, from, to }) => ({ id, name, from: to, to: from }));
        assert.equal(changes.length, 5);
        assert.equal(receipt.writes.length, 5);
        assert.deepEqual(new Set(receipt.writes), new Set(reversed));
        dom = replay(dom, receipt.writes);
        assert.deepEqual(dom, receipt.after);
        assert.deepEqual(dom, expected(receipt.value));
    }
    let admitted, protectedPatch;
    for (const e of history) {
        if (e.op === 'local-markers' && e.host === 'original') {
            assert.deepEqual(dom, e.before);
            dom = replay(dom, e.writes);
            assert.deepEqual(dom, e.after);
            if (e.writes.length) {
                counts.staleFromLocal ??= [];
                divergence = matches() ? undefined : 'staleFromLocal';
            }
        }
        if (e.op === 'capture') capture = e;
        if (e.op === 'snapshot' && e.host === 'original') {
            assert.ok(!snapshots.has(e.renderToken));
            snapshots.set(e.renderToken, e);
            counts.snapshots++;
        }
        if (e.op === 'publish' && e.host === 'original') {
            const p = markers.publications[published++];
            assert.equal(p?.token, e.renderToken, 'Missing original publication or token mismatch');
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
            // Keep the raw worker patch separate from the synchronous
            // repair. A stale no-op cannot create a new rollback.
            if (active && row.secondReturn.repeat && history.indexOf(e) > history.indexOf(edit) &&
                snapshot.rev < edit.rev && to !== edit.value && p.ops.length &&
                dom[0]['aria-activedescendant'] === expected(edit.value)[0]['aria-activedescendant']) {
                const up = history.findLast(h => h.step === 'keyup');
                const outcome = p.protection ? 'protected' : 'rollback';
                const phase = outcome + (history.indexOf(e) < history.indexOf(up) ? 'BeforeKeyup' : 'AfterKeyup');
                (counts[phase] ??= []).push(trial);
            }
            prior = p.next;
            dom = after;
            if (p.protection) {
                const { rev, value, close } = p.protection;
                assert.ok(protect && admitted && closed && !p.correction);
                const sinceClose = history.slice(history.indexOf(admitted) + 1, history.indexOf(e));
                const keys = sinceClose.filter(h => h.step === 'keydown' && h.route === 0);
                if (p.protection.afterRepeat) {
                    assert.ok(silent && active && p.protection.afterRepeat === true);
                    assert.ok(row.secondReturn.repeat && row.reopened.result.second.silent && closed === 2);
                    verifyRepeat(sinceClose, keys, p);
                    counts.afterRepeat = (counts.afterRepeat ?? 0) + 1;
                } else assert.equal(keys.length, 0);
                assert.equal(close, closed - 1);
                assert.equal(markers.closes[close].published, published - 1);
                assert.deepEqual(p.before, markers.closes[close].after);
                assert.equal(p.ops.length, 7);
                assert.equal(capture.sourceTag, 'cem-dialog');
                const previous = history.slice(0, history.indexOf(capture)).findLast(h => h.op === 'capture');
                assert.equal(previous.sourceTag, 'cem-select');
                assert.ok(history.indexOf(previous) < history.indexOf(snapshot) &&
                    history.indexOf(snapshot) < history.indexOf(capture) && history.indexOf(capture) < history.indexOf(admitted));
                assert.equal(previous.rev, rev - 1);
                assert.equal(snapshot.rev, previous.rev);
                assert.equal(previous.value, to);
                assert.equal(snapshot.value, to);
                for (const step of [capture, admitted, e]) {
                    assert.equal(step.rev, rev);
                    assert.equal(step.value, value);
                }
                inverse(p, p.protection);
                protectedPatch = p;
                divergence = 'staleFromProtection';
                counts.protections++;
            }
            if (p.correction) {
                const { rev, value, close, protection, writes } = p.correction;
                assert.ok(correct && !p.ops.length && closed);
                let source;
                if (protection !== undefined) {
                    assert.ok(protect && protectedPatch && close === undefined);
                    assert.equal(divergence, 'staleFromProtection');
                    assert.equal(protection, protectedPatch.token);
                    source = { ...protectedPatch.protection, before: protectedPatch.after };
                    counts.corrections.fromProtection = (counts.corrections.fromProtection ?? 0) + 1;
                } else {
                    assert.ok(close === 0 || close === 1);
                    assert.equal(divergence, close === 0 ? 'staleFromFirstClose' : 'staleFromSecondClose');
                    source = markers.closes[close];
                    counts.corrections[close ? 'fromSecond' : 'fromFirst']++;
                }
                assert.equal(rev, markers.closes[closed - 1].rev + 1);
                assert.ok(capture?.sourceTag === 'cem-select' && history.indexOf(capture) < history.indexOf(snapshot));
                assert.equal(to, value);
                for (const step of [capture, snapshot, e]) {
                    assert.equal(step.rev, rev);
                    assert.equal(step.value, value);
                }
                inverse(source, p.correction);
                divergence = undefined;
                counts.corrections[closed === 1 ? 'afterFirst' : 'afterSecond']++;
                counts.corrections.mutations += writes.length;
            }
        }
        if (e.step === 'closing') {
            const close = markers.closes[closed];
            assert.equal(close.published, published);
            assert.equal(close.plan, prior);
            assert.deepEqual(close.before, dom);
        }
        if (e.step === 'close-ready') {
            admitted = e;
            const close = markers.closes[closed++];
            if (correct) assert.equal(close.rev, e.rev);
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
