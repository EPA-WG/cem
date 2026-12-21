import assert from 'node:assert/strict';

// Accepted requests reach the assignment. A skipped request ends at
// the read. Count the first consumption once in either case.
export function isChooserConsumption(event) {
    return event.host === 'chooser' && (event.op === 'model-before' && event.valueRequested ||
        event.op === 'chooser-read' && event.fresh && event.skip);
}

// Compare the fixture receipt with independently recorded owner and
// dialog publications. Also catch a later scalar write after a skip.
export function auditLateChooser(history, stats, capture, write, payload, dialog) {
    const { late, lateChooser } = stats;
    const index = event => history.indexOf(event);
    const reads = history.filter(e => e.op === 'chooser-read');
    const assignments = history.filter(e => e.host === 'chooser' && e.op === 'model-before');
    for (const before of assignments) {
        const after = history[index(before) + 1];
        assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.token === before.token);
        if (before.local === before.value && after.local !== before.value) {
            if (before.valueRequested) late.requestReversals++;
            else late.scalarReversals++;
        }
    }
    assert.equal(assignments.filter(e => e.valueRequested).length, Number(!!reads.length && !reads[0].skip));
    if (!write) {
        assert.equal(reads.length, 0);
        late.noWrite++;
        return;
    }
    assert.equal(payload.attempted, payload.to);
    for (const event of [payload, write]) {
        const publish = history.slice(0, index(event)).findLast(e => e.op === 'publish' && e.host === event.source);
        assert.equal(publish?.renderToken, event.renderToken);
    }
    if (!reads.length) late.unread++;
    for (const [i, read] of reads.entries()) {
        assert.ok(read.eligible && index(read) > index(write) && read.fresh === (i === 0));
        assert.deepEqual([read.origin, read.ownerToken, read.dataRevision, read.dialogToken, read.request, read.scalar, read.raw],
            [capture.rev, payload.renderToken, dialog.dataRevision, write.renderToken, write.to, capture.value, capture.value]);
        const latest = history.slice(0, index(read)).findLast(e => e.op === 'capture');
        assert.equal(read.rev, latest.rev);
        assert.equal(read.value, latest.value);
        const conflict = latest.rev > capture.rev && latest.value !== capture.value;
        assert.equal(read.stale, conflict);
        assert.equal(read.skip, conflict && lateChooser === 'guard');
        if (!i) {
            if (conflict) {
                assert.ok(latest.sourceTag === 'cem-dialog' && read.live === latest.value);
                if (index(write) < index(latest)) late.writtenBeforeEdit++;
                else late.writtenAfterEdit++;
                if (read.previous === read.raw) late.unchanged++;
            } else late.current++;
        } else late.rechecks++;
        const next = history[index(read) + 1];
        if (read.skip) {
            if (!i) late.skipped++;
            assert.ok(next.op === 'slices' && next.host === 'chooser' && next.silent &&
                next.rev === read.rev && next.incoming === read.value && next.live === read.value);
        } else {
            assert.ok(next.op === 'model-before' && next.host === 'chooser' && next.valueRequested === read.fresh &&
                next.valueRequest === read.request && next.raw === read.raw && next.local === read.live &&
                next.rev === read.rev && next.authoredValueChanged === (read.previous !== read.raw));
        }
    }
}
