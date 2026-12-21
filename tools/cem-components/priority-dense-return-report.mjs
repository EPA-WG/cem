// Separate missed key delivery, suppressed edits and repeated publications
// from a successful dense publication whose closed peer is still behind.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyDenseReturn, denseSequence } from './priority-open-chooser.mjs';

function peerEvidence(row) {
    const { trace, expected } = row;
    const edit = trace.findLastIndex(e => e.step === 'keydown' && e.trusted);
    const tail = trace.slice(edit + 1);
    const capture = tail.find(e => e.op === 'capture');
    const dialog = tail.findLast(e => e.op === 'snapshot' && e.host === 'dialog');
    const commit = tail.findLast(e => e.op === 'publish' && e.host === 'dialog');
    const index = e => trace.indexOf(e);
    assert.ok(capture?.value === expected && capture.rev === trace.at(-1).rev);
    assert.ok(dialog?.rendered === expected && dialog.rev === capture.rev && commit?.renderToken === dialog.renderToken);
    assert.ok(index(capture) < index(dialog) && index(dialog) < index(commit));
    const events = tail.slice(tail.indexOf(commit) + 1).filter(e => e.host === 'chooser');
    const write = events.find(e => e.op === 'attribute' && e.name === 'value');
    const indices = [capture, dialog, commit].map(index);
    if (!write) {
        assert.equal(commit.attribute, expected);
        assert.ok(!events.some(e => e.op === 'perform'));
        return { kind: 'unchangedAttribute', indices };
    }
    assert.ok(write.to === expected && write.source === 'dialog' && write.renderToken === commit.renderToken);
    const read = events.find(e => e.op === 'consume');
    if (read && read.raw === expected && read.previous === expected && !read.skip && read.origin === capture.rev) {
        assert.ok(!events.some(e => e.op === 'model-before'));
        return { kind: 'unchangedAccepted', indices: [...indices, index(write), index(read)] };
    }
    return { kind: 'otherWrite', indices: [...indices, index(write)] };
}

// The owner can already have started work when the original still
// exposes its old live value. Distinguish that case from a delayed task.
function stalePhase(row) {
    const { trace } = row;
    const edit = trace.findLastIndex(e => e.step === 'keydown' && e.trusted);
    const capture = trace.findIndex(e => e.op === 'capture' && e.rev === trace[edit].rev);
    assert.ok(capture >= 0 && capture < edit);
    const before = trace.slice(capture + 1, edit);
    if (before.some(e => e.op === 'attribute' && e.host === 'original' && e.name === 'value')) return 'afterWrite';
    return before.some(e => e.op === 'perform' && e.host === 'owner') ? 'duringOwnerWork' : 'beforeOwnerWork';
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass complete dense-return.json profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, revision, pace, denseReturn, traceWrites, consumption, rows } =
        JSON.parse(await readFile(path, 'utf8'));
    assert.ok(['rapid', 'page', 'ordered'].includes(pace) && rows.length === 24, path);
    assert.ok(denseReturn === 'single' ? !consumption :
        denseReturn === 'burst' && traceWrites && consumption === 'guard', path);
    const stats = { engine, width, revision, pace, denseReturn, traceWrites: !!traceWrites, consumption,
        groups: {}, failures: {}, stalePhases: {}, witnesses: [] };
    for (const [i, row] of rows.entries()) {
        for (const [name, value] of Object.entries(denseSequence(i, denseReturn))) assert.deepEqual(row[name], value, path);
        const result = classifyDenseReturn(row);
        assert.deepEqual(result, row.result, path);
        const id = (row.repeat ? 'repeat/' : 'edit/') + result.state;
        const group = stats.groups[id] ??= { attempts: 0, silent: 0, emitted: 0, lost: 0, duplicate: 0,
            peerBehind: 0, pageFinal: 0, final: 0, passed: 0 };
        group.attempts++;
        for (const flag of ['silent', 'emitted', 'lost', 'duplicate', 'pageFinal', 'final'])
            if (result[flag]) group[flag]++;
        if (!result.failures.length) group.passed++;
        for (const reason of result.failures) stats.failures[reason] = (stats.failures[reason] ?? 0) + 1;
        if (traceWrites && result.state === 'stale') {
            const phase = stalePhase(row);
            stats.stalePhases[phase] = (stats.stalePhases[phase] ?? 0) + 1;
        }
        const last = row.trace.at(-1);
        if (result.emitted && last.value === row.expected && last.lists[0].live === row.expected &&
            last.lists[1].live !== row.expected) {
            group.peerBehind++;
            if (traceWrites) stats.witnesses.push({ row: i, ...peerEvidence(row) });
        }
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
