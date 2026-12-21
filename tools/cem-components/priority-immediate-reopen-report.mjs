// Compare continuous and settled reopenings. A dense request can still
// be in flight, or superseded by a chooser event before reaching the DOM.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { auditLateChooser, isChooserConsumption } from './priority-late-chooser-audit.mjs';
import { auditDenseScalar } from './priority-dense-scalar-audit.mjs';
import { auditCloseReconcile } from './priority-close-reconcile.mjs';
import { auditReopenScroll } from './priority-reopen-scroll.mjs';
import { auditMarkers } from './priority-marker-report.mjs';
import { auditEntryReplay } from './priority-entry-replay.mjs';
import { classifyDenseReturn, denseSequence } from './priority-open-chooser.mjs';
import { classifyReopen, reopenIntent } from './priority-native-reopen.mjs';

function count(table, key) {
    table[key] = (table[key] ?? 0) + 1;
}

function audit(row, stats) {
    const { trace: prefix, reopened, expected, immediateReopen } = row;
    const { trace, result } = reopened;
    const boundary = prefix.at(-1);
    assert.equal(boundary.step, immediateReopen ? 'keyup' : 'settled');
    if (immediateReopen) {
        assert.deepEqual(boundary, trace[0]);
        assert.ok(!prefix.some(e => ['page-return', 'settled'].includes(e.step)));
    } else assert.equal(trace[0].step, 'closed');
    assert.deepEqual(classifyDenseReturn(row), row.result);
    assert.deepEqual(classifyReopen(row), result);
    if (!result.ready) {
        stats.incomplete++;
        return;
    }

    if (stats.entry) auditEntryReplay(row, stats);
    if (stats.closeReconcile) auditCloseReconcile(row, stats);
    if (stats.reopenScroll) auditReopenScroll(row, stats);
    if (stats.markers) auditMarkers(row, stats.markers, stats.correctMarkers);
    const history = [...prefix, ...trace.slice(immediateReopen ? 1 : 0)];
    if (stats.denseScalar) auditDenseScalar(history, stats);
    const index = e => history.indexOf(e);
    const prior = (event, match) => history.slice(0, index(event)).findLast(match);
    const captures = history.filter(e => e.op === 'capture');
    const changes = history.filter(e => e.step === 'change');
    assert.deepEqual(captures.map(e => e.sourceTag), changes.map(e => e.route === 0 ? 'cem-select' : 'cem-dialog'));
    const dense = captures.filter(e => e.sourceTag === 'cem-select');
    assert.equal(dense.length, 1);
    const [capture] = dense;
    assert.ok(index(capture) < index(boundary) && capture.rev === boundary.rev && capture.value === expected);
    const keys = trace.filter(e => e.step === 'keydown' && e.trusted);
    const admission = trace.find(e => e.step === 'admission'), first = trace.find(e => e.step === 'focus');
    const phases = [
        ['byDenseKeyup', prefix.findLast(e => e.step === 'keyup')],
        ['beforeAdmission', admission],
        ['beforeFocus', first], ['beforeNextKey', keys[2]],
        ['beforeEdit', keys.find(e => e.key === row.reopened.key)], ['beforeEscape', keys.at(-1)],
    ];
    const phase = event => !event ? 'absent' : phases.find(([, e]) => index(event) < index(e))?.[0] ?? 'afterEscape';
    // Native admission may outrun the owner task itself. Attribute this
    // using event order, independent of the browser's clock precision.
    const beforeShow = history.slice(index(capture) + 1, index(admission));
    const ownerTask = beforeShow.find(e => e.op === 'perform' && e.host === 'owner');
    const ownerSnapshot = beforeShow.find(e => e.op === 'snapshot' && e.host === 'owner' && e.rev === capture.rev);
    const delivered = ownerSnapshot && beforeShow.some(e => e.op === 'attribute' && e.host === 'dialog' &&
        e.name === 'data-cem-data-revision' && e.source === 'owner' && e.renderToken === ownerSnapshot.renderToken);
    count(stats.ownerAtAdmission, delivered ? 'payloadWritten' : ownerTask ? 'started' : 'pending');
    count(stats.firstTargets, first.listTarget === 1 ? 'listbox' : first.label);
    count(stats.nextKeys, keys[2].key);
    for (const [step, state] of Object.entries(result.states)) count(stats.states[step] ??= {}, state);
    const group = stats.atEdit[result.states.edit] ??= { changes: 0, repeats: 0, lost: 0, duplicate: 0, final: 0 };
    if (reopened.repeat) group.repeats++;
    else group.changes++;
    for (const flag of ['lost', 'duplicate', 'final']) if (result[flag]) group[flag]++;
    if (!result.failures.length) stats.reopenPassed++;
    if (!row.result.failures.length && !result.failures.length) stats.passed++;

    const writes = history.filter(e => e.op === 'attribute' && e.host === 'chooser' && e.name === 'value-request');
    const reads = history.filter(isChooserConsumption);
    assert.ok(writes.length <= 1 && reads.length <= writes.length);
    if (!stats.candidate) {
        assert.equal(writes.length, 0);
        return;
    }
    const [write] = writes, [read] = reads;
    count(stats.write, phase(write));
    count(stats.consumption, phase(read));
    if (!write) {
        if (stats.late) auditLateChooser(history, stats, capture);
        if (trace.some(e => e.op === 'capture' && e.rev > capture.rev)) stats.newerWithoutWrite++;
        return;
    }

    const request = String(capture.rev);
    assert.ok(write.source === 'dialog' && write.host === 'chooser' && write.to === request && write.attempted === request);
    const dialog = prior(write, e => e.op === 'snapshot' && e.host === 'dialog' && e.renderToken === write.renderToken);
    assert.ok(dialog?.request === request && dialog.rendered === expected);
    const payload = prior(dialog, e => e.op === 'attribute' && e.host === 'dialog' && e.name === 'data-cem-data-revision');
    assert.ok(payload?.source === 'owner' && payload.to === dialog.dataRevision);
    const owner = prior(payload, e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === payload.renderToken);
    assert.ok(owner?.rendered === expected && owner.rev === capture.rev && prior(owner, e => e.op === 'capture') === capture);
    if (stats.late) auditLateChooser(history, stats, capture, write, payload, dialog);
    if (!read) return;
    if (read.rev > capture.rev) {
        stats.newerAtRead++;
        if (read.value !== expected) stats.conflictingAtRead++;
    }
    if (read.skip) {
        assert.equal(stats.lateChooser, 'guard');
        return;
    }
    assert.ok(index(write) < index(read) && read.host === 'chooser' && read.valueRequest === request && read.raw === expected);
    assert.deepEqual(read.requested, [expected]);
    assert.deepEqual(read.normalized, [expected]);
    const after = history[index(read) + 1];
    assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.token === read.token &&
        after.rev === read.rev && after.live === expected && after.local === expected);
}

const paths = process.argv.slice(2);
const entryAudit = paths[0] === '--entry-audit';
if (entryAudit) paths.shift();
assert.ok(paths.length, 'Pass traced immediate-reopen.json or settled reopen.json profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, revision, candidate, pace, reopen, immediateReopen, reconcileEntry, freshReopen, traceMarkers, correctMarkers, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, denseReturn, consumption, traceWrites, rows } =
        JSON.parse(await readFile(path, 'utf8'));
    assert.ok(reopen && traceWrites && rows.length === 24 && ['page', 'ordered'].includes(pace), path);
    assert.ok(!candidate || candidate === 'dense-replay', path);
    assert.ok(denseReturn === 'single' ? !consumption : denseReturn === 'burst' && consumption === 'guard', path);
    if (entryAudit) assert.ok(immediateReopen && candidate === 'dense-replay', path);
    if (correctMarkers) assert.ok(traceMarkers, path);
    if (denseScalar) assert.ok(['observe', 'guard'].includes(denseScalar) && ['apply', 'veto'].includes(closeReconcile), path);
    if (closeReconcile) assert.ok(reopenScroll === 'reveal' && ['observe', 'apply', 'veto'].includes(closeReconcile), path);
    if (reopenScroll) assert.ok(['observe', 'reveal'].includes(reopenScroll) && lateChooser === 'guard', path);
    if (lateChooser) assert.ok(['observe', 'guard'].includes(lateChooser) && originalReplay === 'guard' &&
        correctMarkers && denseReturn === 'single' && pace === 'page', path);
    if (traceMarkers) assert.ok(reconcileEntry && immediateReopen && candidate === 'dense-replay', path);
    const stats = { engine, width, revision, candidate, pace, denseReturn, reconcileEntry, freshReopen,
        correctMarkers, originalReplay, lateChooser, reopenScroll, closeReconcile, denseScalar, inspectOpen, markers: traceMarkers ? {} : undefined,
        scalar: denseScalar ? { current: 0, ownerAhead: 0, noRead: 0, atRisk: 0, writtenBeforeEdit: 0,
            afterReturn: 0, skipped: 0, acknowledged: 0, reversed: 0 } : undefined,
        close: closeReconcile ? {} : undefined,
        afterReturn: closeReconcile ? { reversed: 0, writtenBeforeEdit: 0, recovered: 0, beforePageSample: 0 } : undefined,
        scroll: reopenScroll ? {} : undefined, returns: reopenScroll ? {} : undefined,
        late: lateChooser ? { current: 0, noWrite: 0, unread: 0, writtenBeforeEdit: 0, writtenAfterEdit: 0,
            unchanged: 0, skipped: 0, rechecks: 0, requestReversals: 0, scalarReversals: 0 } : undefined,
        entry: entryAudit ? { change: {}, repeat: {} } : undefined, timing: immediateReopen ? 'immediate' : 'settled',
        attempts: rows.length, incomplete: 0, ownerAtAdmission: {}, firstTargets: {}, nextKeys: {}, states: {}, atEdit: {},
        write: {}, consumption: {}, newerWithoutWrite: 0, newerAtRead: 0, conflictingAtRead: 0, reopenPassed: 0, passed: 0 };
    for (const [i, row] of rows.entries()) {
        assert.equal(!!row.cancelClose, closeReconcile === 'veto', path);
        assert.equal(row.immediateReopen, immediateReopen, path);
        assert.equal(row.reopened.inspectOpen, inspectOpen, path);
        for (const [key, value] of Object.entries(denseSequence(i % 2, denseReturn))) assert.deepEqual(row[key], value, path);
        for (const [key, value] of Object.entries(reopenIntent(i))) assert.equal(row.reopened[key], value, path);
        audit(row, stats);
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
