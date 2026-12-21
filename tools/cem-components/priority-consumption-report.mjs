// Independently reconstruct provenance from the recorded owner and dialog
// snapshots. Count actual assignments separately from keydown observations.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chooserProjection, explainChooserWrite } from './priority-chooser-writes.mjs';
import { checkCurrent, classifyDenseReturn, classifyOpenChooser } from './priority-open-chooser.mjs';

function audit(row, mode, current, stats) {
    const { trace } = row;
    const reads = trace.filter(e => e.op === 'consume');
    assert.ok(reads.length && reads.length === trace.filter(e => e.op === 'consumed').length);
    let assignments = 0, changes = 0;
    for (const read of reads) {
        const i = trace.indexOf(read);
        const latest = trace.slice(0, i).findLast(e => e.op === 'capture') ?? trace[0];
        assert.equal(read.rev, latest.rev);
        assert.equal(read.value, latest.value);
        // The scalar guard deliberately excludes an explicit request. Its
        // source is the request write, which can be newer than the retained
        // value attribute. Audit the assignment separately from that receipt.
        if (stats.candidate === 'dense-replay' && !read.ordinary) {
            assert.ok(!read.retained && !read.eligible && !read.skip && !read.stale);
            const before = trace[i + 1];
            const request = trace.slice(0, i).findLast(e => e.op === 'attribute' && e.name === 'value-request');
            if (!request) {
                assert.ok(trace[0].lists[1].request && read.raw === read.previous);
                assert.ok(before.op === 'consumed' && before.accepted === read.previous && before.live === read.live);
                continue;
            }
            assert.ok(latest.sourceTag === 'cem-select' && request.to === String(latest.rev));
            assert.ok(before.op === 'model-before' && before.valueRequested && before.valueRequest === request.to);
            const after = trace[i + 2], result = trace[i + 3];
            assert.ok(after.op === 'model-after' && after.live === latest.value && after.token === before.token);
            assert.ok(result.op === 'consumed' && result.accepted === latest.value && result.live === latest.value);
            assignments++;
            if (read.live !== after.live) changes++;
            continue;
        }
        assert.ok(read.ordinary && read.retained);
        const changed = read.raw !== read.previous;
        assert.equal(read.eligible, changed);
        if (changed || read.origin !== undefined) {
            const [capture, , , , write] = chooserProjection(trace, read);
            assert.equal(read.origin, capture.rev);
            assert.ok(read.origin <= read.rev);
            const stale = changed && capture.rev < read.rev && read.raw !== read.value;
            assert.equal(read.stale, stale);
            if (stale) {
                if (write.rev === capture.rev) stats.staleAtReadOnly++;
                else stats.staleAtWrite++;
            } else if (changed) {
                assert.equal(read.raw, read.value);
                if (capture.rev === read.rev) stats.current++;
                else stats.olderMatching++;
            }
        } else assert.ok(!read.stale);
        assert.equal(read.skip, mode === 'guard' && read.stale);
        if (read.skip) stats.skipped++;
        const apply = changed && !read.skip;
        if (apply) {
            const before = trace[i + 1];
            assert.equal(before.op, 'model-before');
            assert.equal(before.host, 'chooser');
            assert.equal(before.live, read.live);
            const link = explainChooserWrite(trace, before, () => 'consume');
            assert.equal(link.sourceRevision, read.origin);
            assert.equal(link.consumedRevision, read.rev);
            assignments++;
            if (link.from !== link.to) changes++;
        }
        const after = trace[i + (apply ? 3 : 1)];
        assert.equal(after.op, 'consumed');
        assert.equal(after.rev, read.rev);
        assert.equal(after.accepted, apply ? read.raw : read.previous);
        assert.equal(after.live, apply ? read.raw : read.live);
    }
    assert.equal(assignments, trace.filter(e => e.host === 'chooser' && e.op === 'model-before').length);
    stats.assignments += assignments;
    stats.liveChanges += changes;
    if (current) {
        checkCurrent(row);
        assert.ok(changes === 1 && assignments === 1 && trace.at(-1).lists[1].live === row.expected);
    } else {
        const result = stats.denseReturn ? classifyDenseReturn(row) : classifyOpenChooser(row);
        assert.deepEqual(result, row.result);
        const outcome = result.outcome ?? result;
        if (outcome.lost) stats.lost++;
        if (outcome.duplicate) stats.duplicate++;
        if (result.final) stats.final++;
        if (!result.failures.length) stats.passed++;
    }
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass complete --consumption fourth-edit.json, dense-return.json or current.json profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, pace, revision, candidate, consumption, traceWrites, fourthEdit, denseReturn, rows } = JSON.parse(await readFile(path, 'utf8'));
    const current = pace === 'current';
    assert.ok(traceWrites && ['guard', 'observe'].includes(consumption), path);
    assert.equal([denseReturn, fourthEdit, current].filter(Boolean).length, 1, path);
    if (denseReturn) assert.ok(denseReturn === 'burst' && consumption === 'guard', path);
    assert.ok(['rapid', 'page', 'ordered', 'current'].includes(pace), path);
    assert.equal(rows.length, current ? 4 : 24, path);
    if (current) {
        assert.deepEqual(rows.map(row => row.expected), ['low', 'high', 'low', 'high']);
        assert.deepEqual(rows.map(row => row.key), ['Home', 'End', 'Home', 'End']);
    }
    const stats = { engine, width, pace, revision, candidate, consumption, denseReturn, rows: rows.length,
        current: 0, olderMatching: 0, staleAtWrite: 0, staleAtReadOnly: 0, skipped: 0, assignments: 0, liveChanges: 0,
        ...(current ? {} : { lost: 0, duplicate: 0, final: 0, passed: 0 }) };
    for (const row of rows) audit(row, consumption, current, stats);
    if (current) assert.equal(stats.current, rows.length);
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
