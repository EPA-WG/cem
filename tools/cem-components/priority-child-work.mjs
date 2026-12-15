import assert from 'node:assert/strict';

// Observe the existing guarded-reopen fixture on a disposable page. All
// wrappers return the original values and promises. None gate preparation.
export function tracePriorityChildWork(demo) {
    const runtime = window.cemPlaygroundRuntime, { work } = window.ps01;
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog'), modal = surface.querySelector('dialog');
    const owner = runtime.sliceEventBindings.get(dense).instance.deref();
    const names = new Map([[owner, 'owner'], [surface, 'surface'], [dense, 'original'], [peer, 'chooser']]);
    const promises = new WeakMap();
    let next = 0, scanning = false, updating = false, mutations, requestId;
    const track = (host, promise, kind) => {
        if (!promise || promises.has(promise)) return;
        const info = { id: ++next, kind, done: false };
        promises.set(promise, info);
        const end = failed => {
            info.done = true;
            if (host === peer) work('resolved', { id: info.id, kind, failed });
        };
        promise.then(() => end(false), () => end(true));
    };
    const status = host => {
        const queued = runtime.queuedRenders.get(host);
        const promise = queued?.pending ?? runtime.renderSettled.get(host);
        const info = promises.get(promise);
        return { id: info?.id, requestId: host === peer ? requestId : undefined,
            phase: queued ? 'queued' : !info ? 'untracked' : info.done ? 'settled' : info.kind,
            token: runtime.renderTokens.get(host), job: runtime.processingRenderJobs.has(host) };
    };
    const wrap = (object, name, observe) => {
        const original = object[name];
        if (typeof original !== 'function') throw Error('Missing runtime hook ' + name);
        object[name] = function (...args) {
            return observe(() => original.apply(this, args), ...args);
        };
    };
    // Track both the queued request (which adopts its render) and the
    // replacement promise installed when the task actually starts rendering.
    for (const host of names.keys()) track(host, runtime.renderSettled.get(host), 'initial');
    wrap(runtime.renderSettled, 'set', (call, host, promise) => {
        const result = call();
        if (names.has(host)) {
            track(host, promise, runtime.queuedRenders.has(host) ? 'request' : 'render');
            if (host === peer) {
                if (runtime.queuedRenders.has(host)) requestId = promises.get(promise).id;
                work('published-promise', status(host));
            }
        }
        return result;
    });
    wrap(runtime, 'setInstanceSlices', (call, host, slices, options) => {
        if (host !== peer || options?.render === false) return call();
        const previous = updating;
        updating = true;
        try {
            const changed = call();
            work('slices', { changed, live: peer.value, ...status(peer) });
            return changed;
        } finally { updating = previous; }
    });
    wrap(runtime, 'handleInstanceMutations', (call, host, compiled, island, state, records) => {
        if (host !== peer) return call();
        const previous = mutations;
        mutations = records.map(r => r.target === peer ? r.attributeName ?? r.type : r.type);
        try { return call(); } finally { mutations = previous; }
    });
    wrap(runtime, 'renderInstance', (call, host) => {
        if (host !== peer) return call();
        const before = status(peer), result = call();
        work('request', { updating, mutations, before, live: peer.value, attribute: peer.getAttribute('value'), ...status(peer) });
        return result;
    });
    wrap(runtime, 'performRender', (call, host) => {
        if (host === peer) work('perform', status(peer));
        return call();
    });
    wrap(runtime, 'finishRender', (call, host, compiled, snapshot, token) => {
        if (host === peer) work('finish', { token, current: runtime.renderTokens.get(host) === token });
        return call();
    });
    for (const method of ['renderRetainedUpdate', 'submitProcessingRender', 'settleRetainedStylesheets']) {
        wrap(runtime, method, (call, host) => {
            if (host !== peer) return call();
            const span = ++next;
            work('begin', { method, span, ...status(host) });
            const promise = call();
            const end = (failed, result) => {
                const ops = result?.frames?.flatMap(frame => frame.ops?.map(op => op.name ?? op.op) ?? []);
                work('end', { method, span, failed, ops, ...status(host) });
            };
            promise.then(result => end(false, result), () => end(true));
            return promise;
        });
    }
    window.ps01.childStatus = () => status(peer);
    // This eager fixture discovers all children synchronously. Limit wait
    // attribution to that scan so the runner's post-burst drain cannot count.
    wrap(runtime, 'prepareSurfaceBody', (call, host, body) => {
        if (host !== surface || body !== modal) return call();
        scanning = true;
        try { return call(); } finally { scanning = false; }
    });
    wrap(runtime, 'whenRenderSettled', (call, host) => {
        if (!scanning) return call();
        const wait = ++next, child = names.get(host) ?? host.localName;
        work('wait', { wait, child, inside: modal.contains(host), ...status(host),
            others: [owner, surface, dense].map(node => ({ name: names.get(node), ...status(node) })) });
        const promise = call();
        const end = failed => work('ready', { wait, child, failed, ...status(host) });
        promise.then(() => end(false), () => end(true));
        return promise;
    });
}

export function summarizeChildWork(row, pointer) {
    const { trace } = row;
    const events = step => trace.filter(e => e.step === step);
    const work = events('work');
    const prepare = events('prepare')[1];
    const input = pointer === 'keyboard'
        ? events('keydown').filter(e => ['Home', 'End'].includes(e.key))[3]
        : events('pointerdown')[6];
    assert.ok(input?.trusted && input.childStatus, 'Missing fourth trusted action or chooser state');
    // A missed tap can hit the launcher and supersede the second preparation.
    // Use the wait ID to find its completion, even if the session has changed.
    const waits = work.filter(e => e.op === 'wait' && e.session === prepare?.session);
    if (prepare) assert.ok(waits.some(e => e.child === 'chooser' && e.inside), 'No chooser wait observed');
    const before = (a, b) => !!(a && b && trace.indexOf(a) < trace.indexOf(b));
    const children = waits.map(start => {
        const end = work.find(e => e.op === 'ready' && e.wait === start.wait);
        assert.ok(end && !end.failed && before(start, end), 'Incomplete or rejected child wait');
        const pendingAtInput = before(start, input) && before(input, end);
        const active = pendingAtInput && start.child === 'chooser' ? work.filter(e =>
            e.op === 'begin' && before(e, input) &&
            work.some(f => f.op === 'end' && f.span === e.span && before(input, f))) : [];
        const requests = work.filter(e => e.op === 'request' && e.requestId === start.requestId && before(e, start));
        return { child: start.child, id: start.id, phase: start.phase, finalId: end.id,
            requestId: start.requestId, finalRequestId: end.requestId,
            sources: requests.map(e => e.updating ? 'slices' : e.mutations?.join(',') ?? 'other'),
            durationMs: end.at - start.at, pendingAtInput,
            activeAtInput: active.map(e => e.method) };
    });
    return { changed: row.first !== row.second, attempted: !!prepare, outside: !input.modal,
        atInput: input.childStatus, children };
}
