import assert from 'node:assert/strict';

// Disposable server response only. Keep the real attribute read, option
// normalization, setter, preparation, render and form synchronization.
export function scalarProbeModule(source) {
    const original = `    const authoredValueChanged = authoredValue !== state.authoredValue;
    state.authoredValue = authoredValue;`;
    assert.equal(source.split(original).length, 2, 'Unexpected scalar synchronization implementation');
    const end = '\n}\nfunction selectMode(instance) {';
    assert.equal(source.split(end).length, 2, 'Unexpected scalar synchronization boundary');
    return source.replace(original, `    const skipScalar = globalThis.ps01?.consumeScalar?.(instance, authoredValue, state.authoredValue,
        state.initialized && !typed && !valueRequest && !payloadChanged && !modeChanged && !state.pendingValues);
    const authoredValueChanged = !skipScalar && authoredValue !== state.authoredValue;
    if (!skipScalar) state.authoredValue = authoredValue;`).replace(end,
        '\n    globalThis.ps01?.scalarResult?.(instance, state.authoredValue);' + end);
}

// PS-01 already knows the owner and the two retained participants. A
// publication records the revision at the accepted DOM write, independently
// of later request coalescing and render token changes.
export function installScalarProbe(demo, mode) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog');
    const ownerOf = host => runtime.sliceEventBindings.get(host)?.instance.deref();
    const owner = ownerOf(dense);
    const state = () => runtime.instanceStates.get(owner);
    const revision = () => state().eventPayloads.priority?.revision ?? 0;
    const { mark } = window.ps01;
    const receipts = new Map(), consumed = new Map();
    const retained = host => owner?.isConnected && ownerOf(dense) === owner && ownerOf(surface) === owner &&
        demo.contains(dense) && surface.contains(peer) && demo.contains(surface) && host.isConnected &&
        !host.form && !host.multiple && !host.hasAttribute('selected-values') && !host.hasAttribute('value-request');
    for (const [route, host] of [dense, peer].entries()) {
        const write = host.setAttribute;
        host.setAttribute = function (name, value) {
            const result = write.call(this, name, value);
            if (name === 'value' && retained(host) && value === state().slices.priority && host.getAttribute(name) === value) {
                const receipt = { route, published: revision(), raw: value };
                receipts.set(host, receipt);
                mark('scalar-write', receipt);
            }
            return result;
        };
    }
    window.ps01.lastConsumed = host => consumed.get(host);
    window.ps01.scalarResult = (host, accepted) => {
        if (host !== dense && host !== peer) return;
        consumed.set(host, accepted);
        mark('scalar-result', { route: Number(host === peer), accepted });
    };
    window.ps01.consumeScalar = (host, raw, previous, ordinary) => {
        if (host !== dense && host !== peer) return false;
        const receipt = receipts.get(host);
        const eligible = !!(ordinary && retained(host) && receipt && receipt.raw === raw);
        const stale = eligible && receipt.published < revision() && raw !== state().slices.priority;
        const skipped = mode === 'guard' && stale;
        mark('scalar-read', { route: Number(host === peer), raw, previous, published: receipt?.published,
            eligible, stale, skipped });
        return skipped;
    };
}

export function verifyScalarTrace(row, mode) {
    const { trace, failures } = row;
    if (row.order === 'joined' || row.order === 'return') {
        // A fourth edit can coalesce before the held render resumes. Keep
        // the missed schedule as a failure and finish the other sequences.
        const release = trace.find(e => e.action === 'release');
        const reverse = trace.filter(e => e.step === 'capture')[2];
        if (!release || release.rev !== reverse?.rev || release.value !== row.reverse)
            failures.push('joined release superseded');
    }
    const reads = trace.filter(e => e.step === 'scalar-read');
    if (!reads.length) failures.push('missing scalar reads');
    const results = trace.filter(e => e.step === 'scalar-result');
    if (reads.length !== results.length) failures.push('incomplete scalar reads');
    for (const [i, read] of reads.entries()) {
        const result = results[i];
        if (!result || result.route !== read.route || result.accepted !== (read.skipped ? read.previous : read.raw) ||
            (read.skipped && result.lists[read.route].live !== read.lists[read.route].live)) {
            failures.push('scalar model consumption');
            break;
        }
        const stale = read.eligible && read.published < read.rev && read.raw !== read.value;
        if (stale !== read.stale || read.skipped !== (stale && mode === 'guard')) {
            failures.push('scalar revision check');
            break;
        }
    }
    for (const read of reads.filter(e => e.skipped && e.route === 0)) {
        const after = trace.slice(trace.indexOf(read) + 1).find(e => e.action === 'after');
        if (!after || after.consumed !== read.previous || after.lists[0].live !== read.lists[0].live ||
            (after.receipt !== undefined && after.receipt !== read.previous)) {
            failures.push('stale scalar consumed');
            break;
        }
    }
}

// Stationary checks, separate from the trusted-input timing sequences.
// Owner writes deliberately have no event capture or queued pair repair.
export async function verifyScalarContract(demo, report, save) {
    const sample = await demo.evaluate(async node => {
        const runtime = window.cemPlaygroundRuntime;
        const [dense, peer] = node.querySelectorAll('cem-select');
        const owner = runtime.sliceEventBindings.get(dense).instance.deref();
        const other = document.querySelector('cem-select[label="Reviewer"]');
        const probe = window.ps01;
        probe.start();
        const writes = [];
        for (const value of ['high', 'normal', 'low', 'normal']) {
            runtime.setInstanceSlices(owner, { priority: value });
            await probe.settle();
            writes.push({ value, ...probe.snapshot() });
        }
        // Live state can diverge from an unchanged attribute. An explicit
        // request should still reapply it, even without a new revision.
        dense.value = 'high';
        await probe.settle();
        const before = dense.value;
        dense.setAttribute('value-request', 'reapply-normal');
        await probe.settle();
        const explicit = [before, dense.value, peer.value];
        const unpaired = [other.value];
        for (const name of ['grace', 'ada']) {
            other.setAttribute('value', name);
            await runtime.whenRenderSettled(other);
            unpaired.push(other.value);
        }
        return { writes, explicit, unpaired, ...probe.finish() };
    });
    Object.assign(sample, { failures: [] });
    report.rows.push(sample);
    verifyScalarTrace(sample, report.scalar);
    await save('ps01', report);
    assert.deepEqual(sample.failures, []);
    assert.deepEqual(sample.writes.map(w => w.value), ['high', 'normal', 'low', 'normal']);
    for (const { value, lists } of sample.writes) for (const list of lists) {
        assert.equal(list.live, value);
        assert.equal(list.descendant, value);
        for (const field of ['active', 'values', 'selected']) assert.deepEqual(list[field], [value]);
    }
    assert.deepEqual(sample.explicit, ['high', 'normal', 'normal']);
    assert.deepEqual(sample.unpaired, ['ada', 'grace', 'ada']);
    assert.ok(sample.retained && !sample.diagnostics.length);
    assert.ok(!sample.trace.some(e => ['input', 'change', 'capture', 'task-start'].includes(e.step) || e.skipped));
    assert.ok(sample.trace.some(e => e.step === 'scalar-read' && !e.eligible && e.route === 0 && e.raw === 'normal'));
}
