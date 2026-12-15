import assert from 'node:assert/strict';

// PS-01 disposable page only. Observe the existing scalar capability in
// place so the queue, behavior identity and native event order stay intact.
export async function traceDensePriority(demo, controlOrder) {
    const { CEM_CHOICE_SELECT_CAPABILITY: behavior, cemChoiceSelectInputRevision: epoch,
        cemChoiceSelectCheckpoint: checkpoint } = await import('/packages/cem-elements/dist/lib/choice-select-capability.js');
    const runtime = window.cemPlaygroundRuntime;
    const dense = demo.querySelector('cem-select');
    const owner = runtime.sliceEventBindings.get(dense).instance.deref();
    const { mark } = window.ps01;
    const property = Object.getOwnPropertyDescriptor(dense, 'value');
    const read = dense.getAttribute, write = dense.setAttribute;
    const attribute = () => read.call(dense, 'value');
    if (epoch(dense) === undefined || dense.hasAttribute('selected-values') || dense.hasAttribute('value-request'))
        throw Error('Expected the loaded scalar Priority capability');
    let rendering = false, consumed = checkpoint(dense)?.authoredValue, observed;
    let mutation, request = 0;
    const record = (action, extra) => mark('dense', { action, request, attribute: attribute(), consumed,
        epoch: epoch(dense), token: runtime.renderTokens.get(dense), ownerToken: runtime.renderTokens.get(owner),
        slice: runtime.instanceStates.get(dense).slices.value, ...extra });

    Object.defineProperty(dense, 'value', { ...property, set(value) {
        record('setter', { incoming: value });
        property.set.call(this, value);
        record('set');
    } });
    dense.setAttribute = function (name, value) {
        if (name !== 'value') return write.call(this, name, value);
        const previous = attribute();
        const result = write.call(this, name, value);
        record('attribute', { previous, incoming: value });
        return result;
    };
    dense.getAttribute = function (name) {
        const result = read.call(this, name);
        if (rendering && name === 'value') {
            observed = result;
            const stale = result !== consumed && result !== runtime.instanceStates.get(owner).slices.priority;
            record('read', { result, stack: stale ? new Error().stack : undefined });
        }
        return result;
    };
    const handle = runtime.handleInstanceMutations;
    runtime.handleInstanceMutations = function (host, compiled, island, state, records) {
        if (host !== dense) return handle.apply(this, arguments);
        const previous = mutation;
        mutation = records.map(r => r.target === dense ? r.attributeName ?? r.type : r.type);
        try { return handle.apply(this, arguments); } finally { mutation = previous; }
    };
    const render = runtime.renderInstance;
    runtime.renderInstance = function (host, ...args) {
        if (host !== dense) return render.call(this, host, ...args);
        const queued = runtime.queuedRenders.get(dense);
        const result = render.call(this, host, ...args);
        if (runtime.queuedRenders.has(dense)) {
            if (!queued) request++;
            record('request', { mutation, joined: !!queued });
        }
        return result;
    };
    const before = behavior.beforeRender;
    behavior.beforeRender = function (host, context) {
        if (host !== dense) return before.call(this, host, context);
        record('before');
        observed = undefined;
        rendering = true;
        try { return before.call(this, host, context); }
        finally {
            rendering = false;
            consumed = window.ps01.lastConsumed?.(dense) ?? observed;
            record('after', { receipt: checkpoint(dense)?.authoredValue });
        }
    };
    const set = runtime.setInstanceSlices;
    runtime.setInstanceSlices = function (host, slices, options) {
        if (host === dense) record('slices', { rendering, incoming: slices.value, silent: options?.render === false });
        return set.call(this, host, slices, options);
    };

    // Separate ordering diagnostic. Only the original's Normal render
    // pauses. Keep its promise and the real preparation hook in the queue.
    if (!controlOrder) return;
    const surface = demo.querySelector('cem-dialog');
    const prepare = behavior.prepareRender;
    let order, release;
    window.ps01.armDense = schedule => { order = schedule; };
    window.ps01.denseHeld = () => !!release;
    window.ps01.consumeDense = () => {
        release();
        return runtime.whenRenderSettled(dense);
    };
    behavior.prepareRender = function (host, context) {
        if (host !== dense || !order || attribute() !== 'normal') return prepare.call(this, host, context);
        const schedule = order;
        order = undefined;
        record('hold', { schedule });
        return new Promise(resolve => {
            release = () => {
                record('release', { schedule });
                release = undefined;
                resolve();
            };
            if (schedule === 'early') return;
            const joined = schedule === 'joined' || schedule === 'return';
            const target = joined ? dense : surface;
            target.addEventListener(joined ? 'change' : 'cem-close', async () => {
                await window.ps01.pairTask();
                release();
            }, { once: true });
        }).then(() => prepare.call(this, host, context));
    };
}

export function summarizeDensePriority(row) {
    const { trace } = row;
    const at = event => trace.indexOf(event);
    const dense = trace.filter(e => e.step === 'dense');
    const starts = dense.filter(e => e.action === 'before');
    const ends = dense.filter(e => e.action === 'after');
    const close = trace.findIndex(e => e.step === 'before-close');
    const downs = trace.filter(e => e.step === 'pointerdown');
    assert.ok(starts.length && starts.length === ends.length, 'Missing dense render observation');
    if (row.order) {
        const holds = dense.filter(e => e.action === 'hold');
        const releases = dense.filter(e => e.action === 'release');
        assert.equal(holds.length, 1);
        assert.equal(releases.length, 1);
        const [hold] = holds, [release] = releases;
        const closed = trace.findIndex(e => e.step === 'cem-close');
        const task = trace.findIndex(e => e.step === 'task-end' && e.value === 'low');
        assert.ok(hold.attribute === 'normal' && hold.consumed === 'high' && hold.schedule === row.order &&
            hold.request === release.request && at(hold) < at(release) && at(hold) < at(downs[2]));
        if (row.order === 'early') {
            assert.ok(ends.some(e => e.request === hold.request && e.consumed === 'normal' &&
                at(release) < at(e) && at(e) < at(downs[2])));
        } else if (row.order === 'late') {
            assert.ok(closed >= 0 && task >= 0 && at(release) > Math.max(closed, task));
        } else {
            const joined = dense.find(e => e.action === 'request' && e.joined && e.request === hold.request &&
                at(e) > at(downs[4]) && e.epoch > hold.epoch && e.token > hold.token);
            const capture = trace.find(e => e.step === 'capture' && at(e) > at(downs[4]));
            assert.ok(joined && closed >= 0 && capture?.value === row.reverse && at(joined) < at(capture) &&
                at(capture) < at(release) && release.rev >= capture.rev &&
                trace.some(e => e.step === 'task-end' && e.rev === release.rev && at(e) < at(release)),
                'The reverse edit did not join the held request');
        }
    }
    const transitions = [];
    for (const [i, start] of starts.entries()) {
        const end = ends[i];
        const inside = trace.slice(at(start) + 1, at(end)).filter(e => e.step === 'dense');
        const read = inside.find(e => e.action === 'read');
        const slices = inside.find(e => e.action === 'slices' && e.rendering);
        assert.ok(read && slices && at(read) < at(slices) && slices.silent && start.request === end.request);
        const from = start.lists[0].live, to = end.lists[0].live;
        if (from === to) continue;
        const queued = dense.find(e => e.action === 'request' && e.request === start.request);
        const task = trace.findLast(e => e.step === 'task-end' && at(e) < at(start));
        assert.ok(read.result === to && slices.lists[0].live === to && slices.incoming === to &&
            start.epoch === end.epoch && start.rev === end.rev && start.consumed !== to &&
            end.consumed === to && (end.receipt === undefined || end.receipt === to),
            'Unexpected dense transition during scalar synchronization');
        transitions.push({ from, to, owner: start.value, selected: end.lists[0].selected,
            queued: at(queued), task: at(task), before: at(start), read: at(read), slices: at(slices), after: at(end),
            afterPair: !!task && task.rev === start.rev && task.lists[0].live === from && from === start.value,
            beforeReverse: close >= 0 && close < at(start) && at(start) < at(downs[4]) });
    }
    return transitions;
}
