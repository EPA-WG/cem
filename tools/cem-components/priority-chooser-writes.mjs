import assert from 'node:assert/strict';

// Observe the scalar assignment in the disposable response. Leave all
// conditions, attribute reads, normalization and real writes in place.
export function traceChoiceModule(source) {
    const assignment = '        state.selection = selection;';
    assert.equal(source.split(assignment).length, 2, 'Unexpected choice model assignment');
    return source.replace(assignment, `        globalThis.priorityModelWrite?.(instance, 'before', {
            raw: authoredValue, authoredValueChanged, initialized: state.initialized, payloadChanged, modeChanged,
            typed: !!typed, valueRequested, requested: [...requested], normalized: [...selection]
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
        if (!observer.recording) return;
        observer.write({ op, host: names.get(host), rev: revision(), value: state().slices.priority,
            token: token(host), live: chooser.value, attribute: chooser.getAttribute('value'), ...detail });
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
            record('capture', host);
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
        if (names.has(host) && observer.recording) {
            const child = host === dialog && snapshot.payload.nodes.find(node => node.tag === 'cem-select');
            const dataRevision = host === dialog ? host.getAttribute('data-cem-data-revision') : undefined;
            record('snapshot', host, { renderToken, dataRevision, rendered: host === owner ? snapshot.slices.priority :
                host === dialog ? child?.attributes.value : snapshot.slices.value });
        }
        return call();
    });
    wrap(runtime, 'publishElementPlacements', (call, host, renderToken) => {
        if (!names.has(host)) return call();
        const previous = commit;
        commit = { source: names.get(host), renderToken };
        record('publish', host, commit);
        try { return call(); }
        finally { commit = previous; }
    });
    for (const host of [dialog, dense, chooser]) {
        wrap(host, 'setAttribute', (call, name, attempted) => {
            if (name !== 'value' && name !== 'data-cem-data-revision') return call();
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
