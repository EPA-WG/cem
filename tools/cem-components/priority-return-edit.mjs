import assert from 'node:assert/strict';
import { selection } from './priority-list-state.mjs';
import { verifyLocalReceipt } from './priority-local-receipt.mjs';

function checkState(event, choice, marker = choice) {
    assert.equal(event.focus, 'original');
    assert.equal(event.modal, false);
    assert.equal(event.original.value, choice.toLowerCase());
    assert.deepEqual(event.original.selected, [marker]);
    assert.deepEqual(event.original.active, [marker]);
    assert.equal(event.original.descendant, marker);
}

function verifyProtection(p, local, source, close, afterCommit) {
    const proof = p.protection;
    assert.equal(proof.highSnapshotRev, source.rev);
    assert.ok(source.rev === 1 && source.value === 'high' || source.rev === 2 && source.value === 'low');
    assert.equal(source.token, p.token);
    assert.equal(p.previous, p.committed);
    assert.deepEqual(p.structural, []);
    assert.equal(p.writes.length, 7);
    assert.deepEqual(p.ops, p.writes.map(({ id, name, to }) => ({ id, name, to })));
    for (const [i, attrs] of p.after.entries()) {
        for (const [name, to] of Object.entries(attrs)) {
            assert.equal(to, i ? String(i === 3) : local.rowIds[2]);
            assert.ok(p.writes.some(w => w.id === local.ids[i] && w.name === name &&
                w.from === p.before[i][name] && w.to === to));
        }
    }
    assert.equal(proof.rev, 3);
    assert.equal(proof.value, 'normal');
    assert.equal(proof.close, 0);
    assert.equal(!!proof.afterRepeat, afterCommit);
    if (afterCommit) assert.ok(local.value === 'normal' && !local.writes.length);
    assert.deepEqual(p.before, close.after);
    assert.deepEqual(proof.after, p.before);
    // Preserve the raw High patch and check all five inverse mutations.
    const inverse = p.writes.filter(w => w.from !== w.to).map(({ id, name, from, to }) =>
        ({ id, name, from: to, to: from }));
    assert.equal(inverse.length, 5);
    assert.deepEqual(proof.writes, inverse);
}

export function auditReturnEdit(row, pointer, take, count, protectInitialHigh) {
    const { trace, denseMarkers, choice, returnPoint } = row;
    const value = choice.toLowerCase(), repeat = value === 'normal';
    let before, firstLag;
    for (const step of ['pointerdown', 'pointerup', 'click']) {
        const e = take(step);
        assert.ok(e.trusted && e.target === 'original:' + choice);
        if (step !== 'click') {
            assert.equal(e.pointer, pointer === 'coarse' ? 'touch' : 'mouse');
            assert.ok(Math.abs(e.x - returnPoint[0]) <= 1 && Math.abs(e.y - returnPoint[1]) <= 1);
        }
        before = e.original.descendant;
        assert.ok(['Normal', 'High', 'Low'].includes(before));
        checkState(e, 'Normal', before);
        if (before !== 'Normal') firstLag ??= step;
    }
    const sample = take('local'), local = sample.local;
    assert.equal(sample.previous, 'normal');
    if (firstLag) {
        count('firstLag-' + firstLag);
        if (protectInitialHigh) count('staleAtClick');
    }
    // Same-choice setters preserve the actual DOM, including any stale
    // marker. Validate the observed diff without treating lag as a pass.
    const marker = repeat ? before : choice;
    assert.equal(local.value, value);
    verifyLocalReceipt(local, 'original', denseMarkers.ids, before.toLowerCase(), value, marker.toLowerCase());
    checkState(sample, choice, marker);
    if (marker !== choice) count('silentStale');
    if (!repeat) for (const step of ['input', 'change']) {
        const e = take(step);
        assert.equal(e.target, 'original');
        checkState(e, choice);
    }
    count(repeat ? 'silentReturn' : 'changedReturn');

    const down = trace.findIndex(e => e.step === 'return-down');
    assert.ok(down >= 0);
    const tail = trace.slice(down + 1);
    const commits = tail.filter(e => e.op === 'local-markers');
    assert.equal(commits.length, 1);
    const commit = commits[0];
    for (const key of Object.keys(local)) assert.deepEqual(commit[key], local[key]);
    assert.deepEqual(tail.filter(e => ['input', 'change'].includes(e.step) ||
        ['local-markers', 'capture'].includes(e.op)).map(e => e.op ?? e.step),
        repeat ? ['local-markers'] : ['local-markers', 'input', 'change', 'capture']);

    // A later render can restore the requested result after a bad write.
    // Check the model assignments and every retained marker publication.
    const later = tail.slice(tail.indexOf(commit) + 1);
    const writes = later.filter(e => e.host === 'original' && e.op === 'model-after');
    if (writes.length) count('laterModelWrites');
    if (writes.some(e => e.local !== value)) count('liveRollback');
    for (const e of later.filter(e => e.host === 'original' && e.skip)) {
        assert.ok(e.stale && e.live === value && e.raw !== value);
        count('lateOriginalSkipped');
    }
    const publications = denseMarkers.publications;
    assert.ok(Number.isInteger(local.published) && local.published >= denseMarkers.closes[0].published &&
        local.published <= publications.length);
    assert.equal(local.published, trace.slice(0, trace.indexOf(commit))
        .filter(e => e.op === 'publish' && e.host === 'original').length);
    assert.deepEqual(denseMarkers.outside, []);
    const close = denseMarkers.closes[0];
    const earlier = publications.slice(close.published, local.published);
    let current = close.after;
    for (const p of earlier) {
        assert.deepEqual(p.before, current);
        current = p.protection?.after ?? p.correction?.after ?? p.after;
    }
    assert.deepEqual(current, local.before);
    if (earlier.some(p => (p.protection?.after ?? p.after)[0]['aria-activedescendant'] !== close.after[0]['aria-activedescendant']))
        count('beforeCommitRollback');
    const updates = publications.slice(local.published);
    if (updates.length) count('laterPublications');
    current = local.after;
    for (const p of updates) {
        assert.deepEqual(p.before, current);
        current = p.protection?.after ?? p.correction?.after ?? p.after;
    }
    assert.deepEqual(current, denseMarkers.final);
    const desired = local.rowIds[['low', 'normal', 'high'].indexOf(value)];
    if (updates.some(p => (p.protection?.after ?? p.after)[0]['aria-activedescendant'] !== desired)) count('markerRollback');
    for (const p of publications.slice(close.published)) {
        const wanted = publications.indexOf(p) < local.published ? close.after[0]['aria-activedescendant'] : desired;
        if (p.after[0]['aria-activedescendant'] === wanted) {
            assert.ok(!p.protection);
            continue;
        }
        const sources = [...row.setup.events, ...trace].filter(e => e.op === 'snapshot' &&
            e.host === 'original' && e.renderToken === p.token);
        assert.equal(sources.length, 1);
        const [source] = sources;
        assert.ok(p.status === 'applied' && source.rendered === 'high' && p.writes.length === 7);
        assert.equal(p.after[0]['aria-activedescendant'], local.rowIds[2]);
        count('highSnapshotRev' + source.rev);
        if (p.protection) {
            assert.ok(protectInitialHigh);
            const afterCommit = publications.indexOf(p) >= local.published;
            verifyProtection(p, local, source, close, afterCommit);
            count(afterCommit ? 'restoredAfterRepeat' : 'restoredBeforeCommit');
        }
    }
    if (updates.some(p => p.protection)) count('protected');
    const final = trace.at(-1);
    if (!selection(final, value, 0).aligned) count('finalMismatch');
    assert.deepEqual(final.densePaint.filter(x => x.outlined).map(x => x.name), final.lists[0].selected);
    if (!final.densePaint.find(x => x.name === value).visible) count('clipped');
}
