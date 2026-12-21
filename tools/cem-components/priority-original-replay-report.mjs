// Follow only requests from the chooser to the original. The immediate
// reopening audit separately attributes the other direction.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyDenseReturn, denseSequence } from './priority-open-chooser.mjs';
import { classifyReopen, reopenIntent } from './priority-native-reopen.mjs';
import { selection } from './priority-list-state.mjs';

function audit(row, stats) {
    const { trace, reopened } = row;
    const history = reopened ? [...trace, ...reopened.trace.slice(1)] : trace;
    const index = event => history.indexOf(event);
    const prior = (event, match) => history.slice(0, index(event)).findLast(match);
    const captures = history.filter(e => e.op === 'capture');
    const source = captures.filter(e => e.sourceTag === 'cem-dialog');
    assert.deepEqual(captures.map(e => e.sourceTag), history.filter(e => e.step === 'change')
        .map(e => e.route === 0 ? 'cem-select' : 'cem-dialog'));
    assert.deepEqual(captures.map(e => e.value), [...row.choices, row.expected,
        ...(reopened && !reopened.repeat ? [reopened.requested] : [])]);
    assert.ok(row.result.emitted && (reopened?.retained ?? row.retained));
    assert.deepEqual(reopened?.diagnostics ?? row.diagnostics, []);
    const last = history.at(-1);
    assert.ok(last.step === 'settled' && !last.modal && last.rev === captures.at(-1).rev);
    assert.ok(reopened ? last.button === 'Larger priority choices' : last.focus === 0);
    const wanted = reopened?.requested ?? row.expected;
    if (selection(last, wanted, 0).aligned) stats.originalFinal++;
    if (selection(last, wanted).aligned) stats.chooserFinal++;
    if (row.result.failures.length || reopened?.result.failures.length) stats.strictFailures++;
    stats.chooserChanges += source.length;

    const attr = (e, name) => e.host === 'original' && e.op === 'attribute' && e.name === name;
    const writes = history.filter(e => attr(e, 'value-request'));
    const reads = history.filter(e => e.op === 'original-read');
    const issued = new Map();
    for (const write of writes) {
        const snapshot = prior(write, e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === write.renderToken);
        assert.ok(snapshot && snapshot.value === snapshot.rendered && write.source === 'owner' && write.to === write.attempted);
        const capture = prior(snapshot, e => e.op === 'capture');
        assert.ok(source.includes(capture) && String(capture.rev) === write.to &&
            capture.rev === snapshot.rev && capture.value === snapshot.rendered && !issued.has(write.to));
        issued.set(write.to, capture);
    }
    stats.writes += issued.size;
    stats.withoutWrite += source.length - issued.size;
    const consumed = new Set();
    for (const read of reads) {
        const write = prior(read, e => attr(e, 'value-request'));
        const capture = issued.get(read.request);
        assert.ok(read.eligible && capture && write?.to === read.request &&
            read.origin === capture.rev && read.raw === capture.value);
        assert.equal(read.fresh ?? true, !consumed.has(read.request));
        consumed.add(read.request);
        const latest = prior(read, e => e.op === 'capture');
        assert.ok(latest.rev === read.rev && latest.value === read.value);
        const stale = capture.rev < latest.rev && read.raw !== latest.value;
        assert.equal(read.stale, stale);
        assert.equal(read.skip, stale && stats.originalReplay === 'guard');
        if (stale) {
            assert.ok(latest.sourceTag === 'cem-select' && latest.value === read.live);
            stats.stale++;
            if (index(write) < index(latest)) stats.writtenBeforeEdit++;
        }
        const before = history[index(read) + 1];
        if (read.skip) {
            assert.ok(before.op === 'slices' && before.host === 'original' &&
                before.incoming === read.live && before.silent);
            stats.skipped++;
            continue;
        }
        const after = history[index(read) + 2];
        assert.ok(before.op === 'model-before' && before.host === 'original' &&
            before.valueRequest === read.request && before.raw === read.raw && before.local === read.live &&
            before.authoredValueChanged === (read.previous !== read.raw));
        assert.ok(after.op === 'model-after' && after.host === 'original' &&
            after.token === before.token && after.local === read.raw && after.rev === read.rev);
        if (stale) stats.rollbacks++;
        if (!stale && read.live !== read.raw && read.raw === read.previous) {
            stats.equalScalarRepairs++;
            if (!history.slice(index(capture), index(read)).some(e => attr(e, 'value')))
                stats.withoutValueWrite++;
        }
    }
    assert.deepEqual(consumed, new Set(issued.keys()), 'Unconsumed original request');
    stats.consumed += consumed.size;
    assert.equal(history.filter(e => e.op === 'model-before' && e.host === 'original' && e.valueRequested).length,
        reads.filter(e => !e.skip && (e.fresh ?? true)).length);
    // Catch any later scalar assignment that could undo a skipped request.
    for (const [i, e] of history.entries()) {
        if (e.op === 'model-before' && e.host === 'original' && e.local === e.value &&
            history[i + 1].local !== e.value) stats.allOriginalReversals++;
    }
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass original replay profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, revision, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, newerFrame, freshReopen, denseReturn,
        immediateReopen, candidate, traceWrites, pace, rows } = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(['observe', 'guard'].includes(originalReplay) && candidate === 'dense-replay' && traceWrites && rows.length === 24, path);
    assert.ok(denseReturn === 'newer' ? !immediateReopen && pace === 'rapid' :
        denseReturn === 'single' && !newerFrame && immediateReopen && pace === 'page', path);
    const stats = { engine, width, revision, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, newerFrame, freshReopen, denseReturn,
        attempts: rows.length, chooserChanges: 0, writes: 0, withoutWrite: 0, consumed: 0, stale: 0,
        writtenBeforeEdit: 0, skipped: 0, rollbacks: 0, allOriginalReversals: 0, equalScalarRepairs: 0,
        withoutValueWrite: 0, originalFinal: 0, chooserFinal: 0, strictFailures: 0 };
    for (const [i, row] of rows.entries()) {
        for (const [key, value] of Object.entries(denseSequence(i % 2, denseReturn)))
            assert.deepEqual(row[key], value, path);
        assert.deepEqual(classifyDenseReturn(row), row.result);
        if (immediateReopen) {
            for (const [key, value] of Object.entries(reopenIntent(i))) assert.equal(row.reopened[key], value, path);
            assert.deepEqual(classifyReopen(row), row.reopened.result);
            assert.ok(row.reopened.result.ready && (row.reopened.repeat ? row.reopened.result.silent : row.reopened.result.emitted));
        }
        audit(row, stats);
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
