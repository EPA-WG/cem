// Offline comparison of recorded scalar-guard runs. Keep the raw PS-01
// verdict, even if the next click happened to reach the reopened modal.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { summarizeChildWork } from './priority-child-work.mjs';

function describeMiss(row, number) {
    const t = row.trace;
    const at = e => t.indexOf(e);
    const events = step => t.filter(e => e.step === step);
    const input = events('pointerdown')[6];
    const session = events('prepare')[1].session;
    const wait = t.find(e => e.op === 'wait' && e.session === session && e.child === 'chooser');
    const ready = t.find(e => e.op === 'ready' && e.wait === wait.wait);
    assert.ok(wait.inside && !ready.failed && at(wait) < at(input) && at(input) < at(ready));
    const id = wait.requestId;
    assert.equal(input.childStatus.requestId, id);
    assert.equal(ready.requestId, id);
    const requests = t.filter(e => e.op === 'request' && e.requestId === id);
    // These samples each wait on one request. Reject a coalesced or
    // superseded trace instead of assigning all its work to one mutation.
    assert.equal(requests.length, 1);
    const [request] = requests;
    const preceding = t.slice(0, at(request)).findLast(e => e.route === 1 &&
        (e.step === 'scalar-write' || (e.step === 'stale-write' && e.name === 'value')));
    assert.ok(preceding && preceding.rev === request.rev);
    const work = t.slice(at(request), at(ready));
    const read = work.find(e => e.step === 'scalar-read' && e.route === 1);
    const receipt = work.find(e => e.step === 'scalar-result' && e.route === 1);
    const begin = method => work.find(e => e.requestId === id && e.op === 'begin' && e.method === method);
    const render = begin('renderRetainedUpdate'), submit = begin('submitProcessingRender');
    const output = work.find(e => e.op === 'end' && e.span === submit.span);
    const finish = work.find(e => e.op === 'finish' && e.token === render.token);
    assert.ok(read && receipt && submit.token === render.token && finish.current && !output.failed);
    const rejected = t.slice(at(output), at(finish)).filter(e => e.step === 'stale-write' && e.route === 1);
    const phase = at(input) < at(render) ? 'queued' : at(input) < at(submit) ? 'before submission'
        : at(input) < at(output) ? 'processing' : 'after processing';
    const chooser = input.lists[1];
    return {
        row: number, order: row.order, requestId: id, mutations: request.mutations,
        write: preceding.step === 'scalar-write' ? { accepted: preceding.raw } :
            { rejected: preceding.next, owner: preceding.required },
        model: { raw: read.raw, previous: read.previous, skipped: read.skipped, consumed: receipt.accepted },
        phase, waitMs: +(ready.at - wait.at).toFixed(1), remainingMs: +(ready.at - input.at).toFixed(1),
        owner: input.value, chooser, target: input.label ?? input.route,
        operations: output.ops, rejected: rejected.map(e => e.name),
        input: work.find(e => e.op === 'chooser-input' && e.token === render.token),
        commit: work.find(e => e.op === 'chooser-commit' && e.token === render.token),
        finished: work.find(e => e.op === 'chooser-finished' && e.token === render.token),
        failures: row.failures,
    };
}

function summarizePublications(rows) {
    const batches = {};
    for (const { trace } of rows) {
        for (const input of trace.filter(e => e.op === 'chooser-input')) {
            const sameRequest = trace.filter(e => e.requestId === input.requestId);
            const requests = sameRequest.filter(e => e.op === 'request');
            const commit = sameRequest.find(e => e.op === 'chooser-commit' && e.token === input.token);
            const finish = sameRequest.find(e => e.op === 'chooser-finished' && e.token === input.token);
            const key = requests.map(e => e.mutations?.join(',') ?? 'other').join(' + ');
            const counts = batches[key] ??= { renders: 0, samePayload: 0, unchangedSlices: 0,
                applied: 0, hookRestoredStyle: 0, markersChanged: 0, sameOutput: 0 };
            counts.renders++;
            if (input.samePayload) counts.samePayload++;
            if (!input.changedSlices.length) counts.unchangedSlices++;
            if (commit?.status !== 'applied' || !finish) continue;
            counts.applied++;
            if (commit.attributes.some(a => a.key.endsWith('/style') && a.from && !a.to &&
                finish.hook.attributes.some(b => b.key === a.key && b.to === a.from))) counts.hookRestoredStyle++;
            const diff = finish.total;
            if (diff.markers.length) counts.markersChanged++;
            if (diff.retained && diff.sameText && diff.sameFocus && diff.sameLive && !diff.attributes.length)
                counts.sameOutput++;
        }
    }
    return batches;
}

assert.ok(process.argv.length > 2, 'Pass one or more dense-order or dense-joined ps01.json paths');
for (const path of process.argv.slice(2)) {
    const report = JSON.parse(await readFile(path, 'utf8'));
    assert.ok(report.scalar === 'guard' && ['dense-order', 'dense-joined'].includes(report.ps01));
    const misses = [];
    for (const [index, row] of report.rows.entries()) {
        const summary = summarizeChildWork(row, report.pointer);
        assert.deepEqual(summary, row.childWork);
        if (summary.children.some(child => child.pendingAtInput) && summary.outside) {
            misses.push(describeMiss(row, index + 1));
        }
    }
    const publications = report.traceChooser ? summarizePublications(report.rows) : undefined;
    console.log(JSON.stringify({ path, rows: report.rows.length, publications, misses }));
}
