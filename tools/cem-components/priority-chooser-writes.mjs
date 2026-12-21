import assert from 'node:assert/strict';

// Observe the scalar assignment in the disposable response. Leave all
// conditions, attribute reads, normalization and real writes in place.
export function traceChoiceModule(source) {
    const assignment = '        state.selection = selection;';
    assert.equal(source.split(assignment).length, 2, 'Unexpected choice model assignment');
    return source.replace(assignment, `        globalThis.priorityModelWrite?.(instance, 'before', {
            raw: authoredValue, authoredValueChanged, initialized: state.initialized, payloadChanged, modeChanged,
            typed: !!typed, valueRequest, valueRequested, requested: [...requested], normalized: [...selection]
        });
${assignment}
        globalThis.priorityModelWrite?.(instance, 'after', { raw: authoredValue });`);
}

// Trace one existing Priority example. All wrappers are synchronous and
// return the original results, including the same queued render promises.
export function traceChooserWrites(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const owner = runtime.sliceEventBindings.get(dense).instance.deref();
    const names = new Map([[owner, 'owner'], [dialog, 'dialog'], [dense, 'original'], [chooser, 'chooser']]);
    const state = () => runtime.instanceStates.get(owner);
    const revision = () => state().eventPayloads.priority?.revision ?? 0;
    const token = node => runtime.renderTokens.get(node);
    const record = (op, host, detail) => {
        if (!observer.recording && !observer.setupActive) return;
        const event = { op, host: names.get(host), rev: revision(), value: state().slices.priority,
            token: token(host), live: chooser.value, attribute: chooser.getAttribute('value'), ...detail };
        if (observer.setupActive) observer.setupSample('write', event);
        if (observer.recording) observer.write(event);
    };
    const wrap = (object, method, watch) => {
        const original = object[method];
        if (typeof original !== 'function') throw Error('Missing trace point ' + method);
        object[method] = function (...args) {
            return watch(() => original.apply(this, args), ...args);
        };
    };
    let captured = revision(), commit;
    wrap(runtime, 'renderInstance', (call, host) => {
        if (host === owner && revision() !== captured) {
            captured = revision();
            record('capture', host, { sourceTag: state().eventPayloads.priority?.currentTarget?.tag });
        }
        if (names.has(host)) record('request', host, { joined: runtime.queuedRenders.has(host) });
        return call();
    });
    wrap(runtime, 'performRender', (call, host) => {
        if (names.has(host)) record('perform', host);
        return call();
    });
    wrap(runtime, 'setInstanceSlices', (call, host, slices, options) => {
        if (host === chooser || host === dense)
            record('slices', host, { incoming: slices.value, silent: options?.render === false });
        return call();
    });
    wrap(runtime, 'renderRetainedUpdate', (call, host, compiled, snapshot, renderToken) => {
        if (names.has(host) && (observer.recording || observer.setupActive)) {
            const child = host === dialog && snapshot.payload.nodes.find(node => node.tag === 'cem-select');
            const dataRevision = host === dialog ? host.getAttribute('data-cem-data-revision') : undefined;
            record('snapshot', host, { renderToken, dataRevision, request: child?.attributes?.['value-request'], rendered: host === owner ? snapshot.slices.priority :
                host === dialog ? child?.attributes.value : snapshot.slices.value });
        }
        return call();
    });
    wrap(runtime, 'publishElementPlacements', (call, host, renderToken) => {
        if (!names.has(host)) return call();
        const previous = commit;
        commit = { source: names.get(host), renderToken };
        record('publish', host, commit);
        try {
            const result = call();
            if (observer.setupActive) observer.setupSample('published', { ...commit, status: result.status });
            return result;
        }
        finally { commit = previous; }
    });
    for (const host of [dialog, dense, chooser]) {
        wrap(host, 'setAttribute', (call, name, attempted) => {
            if (name !== 'value' && name !== 'value-request' && name !== 'data-cem-data-revision') return call();
            const from = host.getAttribute(name);
            const result = call();
            record('attribute', host, { name, from, attempted, to: host.getAttribute(name), ...commit });
            return result;
        });
    }
    globalThis.priorityModelWrite = (host, phase, detail) => {
        if (host === chooser || host === dense) record('model-' + phase, host, { ...detail, local: host.value });
    };
}

// Follow a chooser model assignment back through the dialog to the exact
// owner capture. A repeated endpoint can occur at several revisions.
export function chooserProjection(trace, before) {
    const index = e => trace.indexOf(e);
    const prior = (event, match) => trace.slice(0, index(event)).findLast(match);
    const snapshot = (event, host) => prior(event, e =>
        e.op === 'snapshot' && e.host === host && e.renderToken === event.renderToken);
    const write = prior(before, e => e.op === 'attribute' && e.host === 'chooser' && e.name === 'value');
    assert.ok(write?.source === 'dialog' && write.to === before.raw && write.attempted === write.to);
    const dialog = snapshot(write, 'dialog');
    assert.ok(dialog?.rendered === write.to);
    const payload = prior(dialog, e => e.op === 'attribute' && e.host === 'dialog' && e.name === 'data-cem-data-revision');
    assert.ok(payload?.source === 'owner' && payload.to === dialog.dataRevision);
    const owner = snapshot(payload, 'owner');
    assert.ok(owner?.rendered === dialog.rendered);
    const capture = prior(owner, e => e.op === 'capture');
    assert.ok(capture?.rev === owner.rev && capture.value === owner.rendered);
    return [capture, owner, payload, dialog, write];
}

export function explainChooserWrite(trace, before, phase) {
    const index = e => trace.indexOf(e);
    const after = trace[index(before) + 1];
    const [capture, owner, payload, dialog, write] = chooserProjection(trace, before);
    assert.ok(before.initialized && before.authoredValueChanged && !before.typed && !before.valueRequested &&
        !before.payloadChanged && !before.modeChanged && before.attribute === write.to);
    assert.deepEqual(before.requested, [write.to]);
    assert.deepEqual(before.normalized, [write.to]);
    assert.ok(after.op === 'model-after' && after.host === 'chooser' && after.token === before.token &&
        after.rev === before.rev && after.live === write.to && after.local === after.live);
    return { sourceRevision: capture.rev, writeRevision: write.rev, consumedRevision: before.rev,
        from: before.live, to: after.live, phase: phase(after),
        indices: [capture, owner, payload, dialog, write, before, after].map(index) };
}
