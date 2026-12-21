// Attribute a request to the event revision carried by the dialog, even
// when the chooser already has the requested value attribute.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { classifyDenseReturn, classifyOpenChooser } from './priority-open-chooser.mjs';
import { selection } from './priority-list-state.mjs';
import { classifyReopen } from './priority-native-reopen.mjs';

function auditRequest(trace, capture, write, before, stats) {
    const prior = (event, test) => trace.slice(0, trace.indexOf(event)).findLast(test);
    const snapshot = (event, host) => prior(event, e =>
        e.op === 'snapshot' && e.host === host && e.renderToken === event.renderToken);
    const revision = String(capture.rev), value = capture.value;
    assert.ok(write.source === 'dialog' && write.to === revision && write.attempted === revision);
    const dialog = snapshot(write, 'dialog');
    assert.ok(dialog?.request === revision && dialog.rendered === value);
    const payload = prior(dialog, e => e.op === 'attribute' && e.host === 'dialog' && e.name === 'data-cem-data-revision');
    assert.ok(payload?.source === 'owner' && payload.to === dialog.dataRevision);
    const owner = snapshot(payload, 'owner');
    assert.ok(owner?.rev === capture.rev && owner.rendered === value && prior(owner, e => e.op === 'capture') === capture);
    assert.ok(trace.indexOf(write) < trace.indexOf(before) && before.rev === capture.rev &&
        before.valueRequest === revision && before.raw === value && before.attribute === value);
    assert.deepEqual(before.requested, [value]);
    assert.deepEqual(before.normalized, [value]);
    const after = trace[trace.indexOf(before) + 1];
    assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.token === before.token &&
        after.live === value && after.local === value && after.rev === capture.rev);
    stats.requests++;
    if (!before.authoredValueChanged) stats.unchangedScalar++;
    if (before.live !== value) stats.correctedLive++;
    if (!trace.slice(trace.indexOf(capture), trace.indexOf(before)).some(e =>
        e.op === 'attribute' && e.host === 'chooser' && e.name === 'value')) stats.noValueWrite++;
}

function auditTrace(trace, denseEdit, stats) {
    const captures = trace.filter(e => e.op === 'capture');
    const changes = trace.filter(e => e.step === 'change');
    assert.deepEqual(captures.map(e => e.sourceTag), changes.map(e => e.route === 0 ? 'cem-select' : 'cem-dialog'));
    const dense = captures.filter(e => e.sourceTag === 'cem-select');
    assert.equal(dense.length, Number(denseEdit));
    const writes = trace.filter(e => e.op === 'attribute' && e.name === 'value-request');
    const requests = trace.filter(e => e.op === 'model-before' && e.valueRequested);
    const expected = denseEdit && stats.candidate === 'dense-replay';
    assert.equal(writes.length, Number(expected));
    assert.equal(requests.length, Number(expected));
    if (expected) {
        assert.ok(writes[0].host === 'chooser' && requests[0].host === 'chooser');
        auditRequest(trace, dense[0], writes[0], requests[0], stats);
        assert.equal(trace.at(-1).lists[1].request, String(dense[0].rev));
    }
    for (const [i, e] of trace.entries()) {
        if (e.op === 'consume' && e.skip) stats.skipped++;
        if (e.op !== 'model-before' || e.host !== 'chooser') continue;
        const after = trace[i + 1];
        assert.ok(after.op === 'model-after' && after.host === e.host && after.token === e.token);
        if (e.live !== after.live && after.live !== e.value) stats.rollbacks++;
    }
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass traced reopen.json or fourth-edit.json profiles');
const reports = [];
for (const path of paths) {
    const { engine, width, revision, candidate, consumption, pace, denseReturn, reopen, fourthEdit, traceWrites, rows } =
        JSON.parse(await readFile(path, 'utf8'));
    assert.ok(traceWrites && rows.length === 24 && !!reopen !== !!fourthEdit, path);
    assert.ok(!candidate || candidate === 'dense-replay', path);
    if (reopen) assert.ok(denseReturn === 'single' || denseReturn === 'burst', path);
    const stats = { engine, width, revision, candidate, consumption, pace, denseReturn, attempts: rows.length,
        requests: 0, unchangedScalar: 0, noValueWrite: 0, correctedLive: 0, skipped: 0, rollbacks: 0,
        ...(reopen ? { pageStale: 0, pageMarkers: 0, staleAtAdmission: 0 } : {}),
        lost: 0, duplicates: 0, final: 0, passed: 0 };
    for (const row of rows) {
        assert.deepEqual(reopen ? classifyDenseReturn(row) : classifyOpenChooser(row), row.result, path);
        auditTrace(row.trace, !!reopen, stats);
        if (reopen) {
            assert.ok(row.result.emitted && !row.repeat, 'Expected a successful dense edit');
            const page = row.trace.find(e => e.step === 'page-return');
            assert.ok(page && page.value === row.expected);
            const state = selection(page, row.expected);
            if (!state.live) stats.pageStale++;
            else if (!state.markers) stats.pageMarkers++;
            assert.deepEqual(classifyReopen(row), row.reopened.result, path);
            if (row.reopened.result.states.admission !== 'aligned') stats.staleAtAdmission++;
            auditTrace(row.reopened.trace, false, stats);
        }
        const result = reopen ? row.reopened.result : row.result;
        const outcome = result.outcome ?? result;
        if (outcome.lost) stats.lost++;
        if (outcome.duplicate) stats.duplicates++;
        if (result.final) stats.final++;
        if (!row.result.failures.length && !result.failures.length) stats.passed++;
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
