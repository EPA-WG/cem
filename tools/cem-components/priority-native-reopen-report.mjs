// Replay the dense edit and native reopening independently. Group by the
// observed closed chooser, never by the intended outcome of an earlier key.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyDenseReturn, denseSequence } from './priority-open-chooser.mjs';
import { classifyReopen, reopenIntent } from './priority-native-reopen.mjs';

function count(table, key) {
    table[key] = (table[key] ?? 0) + 1;
}

function beforeEdit(row, stats) {
    const { trace, key } = row.reopened;
    const edit = trace.findIndex(e => e.step === 'keydown' && e.trusted && e.key === key);
    const prior = trace.slice(0, edit);
    const admission = prior.findIndex(e => e.step === 'admission');
    const request = prior.slice(0, admission).findLast(e => e.op === 'request' && e.host === 'dialog');
    const commit = prior.findLast(e => e.op === 'publish' && e.host === 'dialog');
    if (request?.attribute === row.expected && request.live !== row.expected) stats.attributeAhead++;
    if (commit) {
        const snapshot = prior.find(e => e.op === 'snapshot' && e.host === 'dialog' && e.renderToken === commit.renderToken);
        if (snapshot?.rendered === row.expected && commit.attribute === row.expected) stats.currentDialogCommit++;
    }
    if (prior.some(e => e.host === 'chooser' && e.op === 'attribute' && e.name === 'value')) stats.valueWrite++;
    if (prior.some(e => e.host === 'chooser' && e.op === 'perform')) stats.chooserRender++;
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass complete reopen.json profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, pace, revision, candidate, denseReturn, traceWrites, consumption, reopen, immediateReopen, reconcileEntry, freshReopen, traceMarkers, correctMarkers, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, rows } =
        JSON.parse(await readFile(path, 'utf8'));
    assert.ok(reopen && ['page', 'ordered'].includes(pace) && rows.length === 24, path);
    assert.ok(denseReturn === 'single' ? !consumption :
        denseReturn === 'burst' && traceWrites && consumption === 'guard', path);
    const stats = { engine, width, pace, revision, candidate, denseReturn, immediateReopen, reconcileEntry, freshReopen, traceMarkers, correctMarkers, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, traceWrites: !!traceWrites,
        groups: {}, denseFailures: {}, reopenFailures: {}, passed: 0 };
    for (const [i, row] of rows.entries()) {
        assert.equal(row.immediateReopen, immediateReopen, path);
        assert.equal(row.reopened.inspectOpen, inspectOpen, path);
        for (const [name, value] of Object.entries(denseSequence(i % 2, denseReturn)))
            assert.deepEqual(row[name], value, path);
        for (const [name, value] of Object.entries(reopenIntent(i))) assert.equal(row.reopened[name], value, path);
        assert.deepEqual(classifyDenseReturn(row), row.result, path);
        const result = classifyReopen(row);
        assert.deepEqual(result, row.reopened.result, path);
        const { trace, repeat } = row.reopened;
        const closed = trace[0];
        assert.deepEqual(closed.lists, row.trace.at(-1).lists, path);
        const id = result.ready ? result.states.closed : 'incomplete';
        const group = stats.groups[id] ??= { attempts: 0, edits: 0, repeats: 0, lost: 0, duplicate: 0, emitted: 0,
            silent: 0, pageFinal: 0, final: 0, phases: {}, firstTarget: {}, nextKey: {}, passed: 0,
            writes: traceWrites ? { attributeAhead: 0, currentDialogCommit: 0, valueWrite: 0, chooserRender: 0 } : undefined };
        group.attempts++;
        if (repeat) group.repeats++;
        else group.edits++;
        for (const flag of ['lost', 'duplicate', 'emitted', 'silent', 'pageFinal', 'final']) if (result[flag]) group[flag]++;
        for (const [phase, state] of Object.entries(result.states)) count(group.phases[phase] ??= {}, state);
        const focus = trace.find(e => e.step === 'focus');
        count(group.firstTarget, focus?.listTarget === 1 ? 'chooser' : focus?.label ?? 'other');
        count(group.nextKey, trace.filter(e => e.step === 'keydown' && e.trusted)[2]?.key ?? 'missing');
        if (traceWrites && result.ready) beforeEdit(row, group.writes);
        for (const reason of row.result.failures) count(stats.denseFailures, reason);
        for (const reason of result.failures) count(stats.reopenFailures, reason);
        if (!result.failures.length) group.passed++;
        if (!result.failures.length && !row.result.failures.length) stats.passed++;
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
