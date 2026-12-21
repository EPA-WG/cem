import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { auditCloseReconcile } from './priority-close-reconcile.mjs';
import { auditDenseScalar } from './priority-dense-scalar-audit.mjs';
import { selection } from './priority-list-state.mjs';
import { auditDenseMarkers } from './priority-dense-marker-report.mjs';
import { auditActiveMarkers, auditMarkers } from './priority-marker-report.mjs';
import { classifyReopen, reopenIntent } from './priority-native-reopen.mjs';
import { classifyDenseReturn, denseSequence } from './priority-open-chooser.mjs';
import { auditReopenScroll } from './priority-reopen-scroll.mjs';
import { secondReturnIntent } from './priority-second-return.mjs';

function count(group, key) {
    group[key] = (group[key] ?? 0) + 1;
}

// The last change can supersede either direction of queued replay.
// Check actual captures separately from the intended publication count.
function auditWrites(history, stats, setup = []) {
    const captures = history.filter(e => e.op === 'capture');
    const changes = history.filter(e => e.step === 'change');
    assert.deepEqual(captures.map(e => [e.sourceTag, e.rev, e.value]),
        changes.map(e => [e.route ? 'cem-dialog' : 'cem-select', e.rev + 1, e.lists[e.route].live]));
    assert.equal(history.at(-1).rev, captures.at(-1).rev);
    assert.equal(history.at(-1).value, captures.at(-1).value);
    for (const [i, read] of history.entries()) {
        if (read.op !== 'original-read' && read.op !== 'chooser-read') continue;
        const original = read.op === 'original-read';
        // A chooser request can originate before the first Home key.
        // Keep event counts and dense scalar evidence scoped to the edit.
        const prior = original ? history.slice(0, i) : [...setup, ...history.slice(0, i)];
        const write = prior.findLast(e => e.op === 'attribute' && e.host === read.host && e.name === 'value-request');
        const source = prior.find(e => e.op === 'capture' && e.rev === read.origin);
        const latest = prior.findLast(e => e.op === 'capture');
        assert.equal(read.host, original ? 'original' : 'chooser');
        assert.equal(source?.sourceTag, original ? 'cem-dialog' : 'cem-select');
        assert.ok(read.eligible && write?.source === (original ? 'owner' : 'dialog') &&
            write.to === write.attempted && write.to === read.request && read.request === String(source.rev) &&
            read.raw === source.value && latest.rev === read.rev && latest.value === read.value);
        const skip = source.rev < latest.rev && source.value !== latest.value && read.live === latest.value &&
            latest.sourceTag === (original ? 'cem-select' : 'cem-dialog');
        assert.equal(read.stale, skip);
        assert.equal(read.skip, skip);
        const next = history[i + 1];
        assert.ok(next.host === read.host && next.rev === read.rev);
        if (skip) assert.ok(next.op === 'slices' && next.silent && next.incoming === read.live);
        else {
            const after = history[i + 2];
            assert.ok(next.op === 'model-before' && next.valueRequest === read.request &&
                next.raw === read.raw && next.local === read.live && after.op === 'model-after' &&
                after.host === read.host && after.token === next.token && after.local === read.raw);
        }
        count(stats.requests, read.host + (skip ? 'Skipped' : 'Applied'));
    }
    auditDenseScalar(history, stats);
}

function audit(row, i, stats) {
    const { reopened, secondReturn } = row;
    const { trace, result } = reopened;
    for (const [key, value] of Object.entries(denseSequence(i % 2, stats.rapidEndpoints ? 'burst' : 'single'))) assert.deepEqual(row[key], value);
    for (const [key, value] of Object.entries(reopenIntent(i))) assert.equal(reopened[key], value);
    assert.deepEqual(secondReturn, secondReturnIntent(i, reopened.requested));
    assert.equal(!!row.cancelClose, stats.closeReconcile === 'veto');
    assert.ok(row.immediateReopen && !reopened.inspectOpen && reopened.retained);
    assert.deepEqual(reopened.diagnostics, []);
    assert.deepEqual(row.trace.at(-1), trace[0]);
    assert.deepEqual(classifyDenseReturn(row), row.result);
    assert.deepEqual(classifyReopen(row), result);
    assert.ok(row.result.emitted && result.ready && (reopened.repeat ? result.silent : result.emitted));
    auditCloseReconcile(row, stats);
    auditReopenScroll(row, stats);
    auditActiveMarkers(row, stats);
    auditMarkers(row, stats.markers, true, stats.correctRepeatMarkers);
    const { sameRoute, sameRouteReversed, sameRouteSkipped } = stats.scalar;
    auditWrites([...row.trace, ...trace.slice(1)], stats,
        stats.initialAdmission ? reopened.setup.events.filter(e => e.step === 'write') : []);
    if (stats.denseEdits) {
        // Only a chooser repeat followed by a dense change can leave
        // two successive dense captures with different values.
        const exposed = stats.scalar.sameRoute > sameRoute;
        if (exposed) assert.ok(reopened.repeat && !secondReturn.repeat);
        if (reopened.repeat && !secondReturn.repeat) {
            let outcome = 'noConflict';
            if (stats.scalar.sameRouteSkipped > sameRouteSkipped) outcome = 'protected';
            else if (stats.scalar.sameRouteReversed > sameRouteReversed) outcome = 'reversed';
            else if (exposed) outcome = 'alreadyBehind';
            stats.denseEdits[outcome].push(i);
        }
    }

    const group = stats.groups[(reopened.repeat ? 'repeat' : 'change') +
        (secondReturn.repeat ? 'Repeat' : 'Change')] ??= { focus: {}, key: {}, page: {}, settled: {} };
    if (stats.traceDenseMarkers) auditDenseMarkers(row, group, i, stats.correctDenseMarkers, stats.protectLateMarkers, stats.activeMarkers, stats.protectSilentRepeat,
        stats.initialAdmission ? reopened.setup.events : []);
    const { second } = result;
    assert.ok(second.ready && second.emitted !== second.silent);
    const denseChanges = trace.filter(e => e.step === 'change' && e.route === 0);
    assert.equal(denseChanges.length, Number(second.emitted));
    assert.equal(trace.filter(e => e.step === 'input' && e.route === 0).length, denseChanges.length);
    count(group, 'attempts');
    count(group.focus, second.states.focus);
    count(group.key, second.states.edit);
    count(group, second.lost ? 'lost' : second.duplicate ? 'duplicate' : second.emitted ? 'published' : 'silent');
    const edit = trace.findLast(e => e.step === 'keydown');
    const expectedRevision = edit.rev + Number(!secondReturn.repeat);
    for (const [name, sample] of [['page', trace.find(e => e.step === 'page-return')], ['settled', trace.at(-1)]]) {
        const counts = group[name];
        assert.ok(sample.focus === 0 && !sample.modal);
        if (sample.rev !== expectedRevision) count(counts, 'wrongRevision');
        if (sample.value !== secondReturn.expected) count(counts, 'wrongOwner');
        for (const [route, host] of ['dense', 'chooser'].entries()) {
            const state = selection(sample, secondReturn.expected, route);
            if (!state.live) count(counts, host + 'Stale');
            if (!state.markers) count(counts, host + 'Markers');
        }
        if (name === 'settled' ? result.final : result.pageFinal) count(counts, 'aligned');
    }
    const failures = [...row.result.failures, ...result.failures];
    if (failures.length) count(stats, 'strictFailures');
    for (const failure of failures) count(stats.failures, failure);
}

const paths = process.argv.slice(2);
assert.ok(paths.length, 'Pass second-return.json profiles');
const reports = [];
for (const path of paths) {
    const { rows, ...profile } = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(rows.length, 24, path);
    for (const [key, value] of Object.entries({ secondReturn: true, immediateReopen: true, reopen: true,
        traceWrites: true, traceMarkers: true, correctMarkers: true, reconcileEntry: true,
        denseReturn: 'single', pace: 'page', candidate: 'dense-replay', originalReplay: 'guard',
        lateChooser: 'guard', reopenScroll: 'reveal' })) assert.equal(profile[key], value, path);
    assert.ok(['guard', 'observe'].includes(profile.denseScalar) && ['apply', 'veto'].includes(profile.closeReconcile));
    if (profile.protectSilentRepeat) assert.equal(profile.activeMarkers, true);
    if (profile.activeMarkers) assert.equal(profile.correctRepeatMarkers, true);
    if (profile.correctRepeatMarkers) assert.equal(profile.protectLateMarkers, true);
    if (profile.protectLateMarkers) assert.equal(profile.correctDenseMarkers, true);
    if (profile.correctDenseMarkers) assert.equal(profile.traceDenseMarkers, true);
    if (profile.traceDenseMarkers) assert.equal(profile.guardDenseEdits, true);
    const stats = { ...profile, strictFailures: 0, failures: {}, groups: {}, requests: {}, markers: {},
        scalar: { current: 0, ownerAhead: 0, noRead: 0, atRisk: 0, writtenBeforeEdit: 0, afterReturn: 0,
            skipped: 0, acknowledged: 0, superseded: 0, reversed: 0,
            sameRoute: 0, sameRouteReversed: 0, sameRouteRecovered: 0 }, close: {}, scroll: {}, returns: {} };
    if (profile.guardDenseEdits !== undefined) {
        assert.equal(typeof profile.guardDenseEdits, 'boolean');
        if (profile.guardDenseEdits) assert.equal(profile.denseScalar, 'guard');
        stats.scalar.sameRouteSkipped = 0;
        stats.denseEdits = { noConflict: [], protected: [], reversed: [], alreadyBehind: [] };
    }
    for (const [i, row] of rows.entries()) {
        try { audit(row, i, stats); }
        catch (cause) { throw new Error(path + ' trial ' + i, { cause }); }
    }
    reports.push(stats);
}
console.log(JSON.stringify(reports, null, 2));
