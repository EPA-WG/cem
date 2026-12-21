// Audit only completed native routes. A late attribute, a late model read,
// a reversal and a wrong final selection are four distinct observations.
import assert from 'node:assert/strict';
import { isChooserConsumption } from './priority-late-chooser-audit.mjs';
import { inspectKey, selection } from './priority-list-state.mjs';

function state(event, route) {
    const { live, markers } = selection(event, event.value, route);
    return !live ? 'stale' : markers ? 'aligned' : 'markers';
}

export function auditEntryReplay(row, stats) {
    const { trace, result, repeat, requested } = row.reopened;
    const admission = trace.find(e => e.step === 'admission');
    const before = trace.filter(e => e.step === 'before-reconcile');
    const keys = trace.filter(e => e.step === 'keydown' && e.trusted);
    const edit = keys.find(e => e.key === row.reopened.key), escape = keys.at(-1);
    const last = trace.at(-1);
    const index = event => trace.indexOf(event);
    const group = stats.entry[repeat ? 'repeat' : 'change'];
    const count = name => { group[name] = (group[name] ?? 0) + 1; };
    count('attempts');
    if (row.result.failures.includes('open selection')) count('unalignedStart');
    assert.equal(before.length, Number(!!stats.reconcileEntry));
    if (before.length) {
        const [start] = before;
        assert.ok(index(keys[1]) < index(start) && index(start) < index(admission));
        for (const prop of ['rev', 'value', 'focus', 'button', 'modal', 'pageY', 'scrollTop'])
            assert.equal(start[prop], admission[prop], prop);
        assert.deepEqual(start.lists[0], admission.lists[0]);
        assert.equal(start.lists[1].request, admission.lists[1].request);
        const updates = trace.slice(index(start) + 1, index(admission));
        assert.equal(updates.length, Number(start.lists[1].live !== start.value));
        for (const e of updates) {
            assert.ok(e.op === 'slices' && e.host === 'chooser' && e.silent &&
                e.incoming === start.value && e.rev === start.rev && e.live === start.value);
        }
        count('before-' + state(start, 1));
    }
    for (const phase of ['admission', 'first', 'nextKey', 'edit'])
        count(phase + '-' + result.states[phase]);
    const paint = inspectKey(edit, row.expected);
    if (!paint.outline) count('missingOutline');
    if (!paint.visible) count('clipped');
    if (result.emitted) count('published');
    if (result.silent) count('silent');
    if (result.lost) count('lost');
    if (result.duplicate) count('duplicate');
    if (result.final) count('correctFinal');
    count('original-' + state(last, 0));
    count('chooser-' + state(last, 1));
    if (last.value !== requested) count('wrongOwner');
    if (state(last, 0) === 'stale') {
        const history = [...row.trace, ...trace.slice(1)];
        const dense = history.findLastIndex(e => e.op === 'capture' && e.sourceTag === 'cem-select');
        const valueWrite = e => e.op === 'attribute' && e.host === 'original' && e.name === 'value';
        const prior = history.slice(0, dense).findLast(valueWrite);
        if (prior?.to === last.value && !history.slice(dense).some(valueWrite))
            count('originalUnchangedAttribute');
    }

    // The hook runs at publication entry. Match its exact render token.
    // A snapshot by itself can still be superseded before publication.
    if (stats.reconcileEntry && !repeat && result.emitted) {
        const snapshots = new Map();
        const published = [];
        for (const e of trace) {
            if (e.host !== 'chooser') continue;
            if (e.op === 'snapshot') snapshots.set(e.renderToken, e.rendered);
            if (e.op === 'publish' && index(e) > index(before[0]))
                published.push(snapshots.get(e.renderToken));
        }
        const denseSeen = published.includes(row.expected);
        count((denseSeen ? 'densePublished-' : 'noDensePublication-') + state(last, 1));
        if (published.at(-1) === requested) count('lastPublicationCurrent');
    }

    const capture = trace.find(e => e.op === 'capture');
    assert.equal(trace.filter(e => e.op === 'capture').length, Number(result.emitted));
    if (!capture) return;
    assert.ok(index(edit) < index(capture) && index(capture) < index(escape) &&
        capture.sourceTag === 'cem-dialog' && capture.rev === admission.rev + 1 &&
        capture.value === requested && capture.live === requested);
    assert.equal(last.rev, capture.rev);
    assert.equal(last.value, requested);
    const write = trace.find(e => e.op === 'attribute' && e.host === 'chooser' && e.name === 'value-request');
    const read = trace.find(isChooserConsumption);
    if (!write) {
        count('noRequestWrite');
        if (state(last, 1) === 'markers') count('markersWithoutWrite');
    } else if (index(write) > index(capture)) count('writtenAfterCapture');
    if (!read || index(read) < index(capture)) return;
    count('readAfterCapture');
    if (read.raw === requested) return;
    count('conflictingRead');
    assert.equal(read.rev, capture.rev);
    assert.equal(read.skip ? read.request : read.valueRequest, String(admission.rev));
    assert.equal(read.raw, admission.value);
    if (read.skip) {
        count('guarded');
        return;
    }
    const after = trace[index(read) + 1];
    if (read.live !== requested || after.live === requested) return;
    count('rollback');
    const up = trace.find(e => e.step === 'keyup' && e.modal && e.key === edit.key);
    count(index(read) < index(up) ? 'beforeKeyup' : index(read) < index(escape) ? 'beforeEscape' : 'afterEscape');
    if (last.lists[1].live === requested) count('liveRecovered');
    if (result.final) count('bothRecovered');
}
