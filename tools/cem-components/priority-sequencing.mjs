// Isolated instrumentation for the Priority property-page pilot. Runtime fields
// below are private implementation details of the built test dependency.
export function tracePriorityPreparation(demo, mode) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, peer] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog');
    const dialog = surface.querySelector('dialog');
    const owner = runtime.sliceEventBindings.get(dense)?.instance.deref();
    if (!owner || owner !== runtime.sliceEventBindings.get(surface)?.instance.deref()) {
        throw new Error('Expected both changes to be bound to the same Priority author');
    }
    const trace = window.prioritySequence = [];
    const state = () => runtime.instanceStates.get(owner);
    const read = host => ({
        live: host.value,
        attribute: host.getAttribute('value'),
        selected: host.querySelector('[role=option][aria-selected=true]')?.textContent.trim(),
    });
    const mark = step => trace.push({
        step, at: performance.now(), modal: dialog.matches(':modal'),
        revision: state().eventPayloads.priority?.revision ?? 0, value: state().slices.priority,
        queued: runtime.queuedRenders.has(owner), dense: read(dense), peer: read(peer),
    });
    const write = runtime.writeSlicesFromEvent;
    runtime.writeSlicesFromEvent = function (instance, compiled, names, attributes, expression, event, ...rest) {
        const result = write.call(this, instance, compiled, names, attributes, expression, event, ...rest);
        if (instance === owner && names.includes('priority')) {
            mark('owner-write');
            const revision = state().eventPayloads.priority.revision;
            const fromPeer = event.target === peer;
            void this.whenRenderSettled(owner).then(() => {
                mark('owner-settled-' + revision);
                if (mode === 'handoff' && fromPeer && owner.isConnected && owner.contains(dense) &&
                    state().eventPayloads.priority.revision === revision && dense.value !== state().slices.priority) {
                    dense.value = state().slices.priority;
                    mark('return');
                }
            });
            if (mode === 'pair') {
                const target = event.target === dense ? peer : dense;
                if (target.value !== state().slices.priority) {
                    target.value = state().slices.priority;
                    mark('pair');
                }
            }
        }
        return result;
    };
    const prepare = runtime.prepareSurfaceBody;
    runtime.prepareSurfaceBody = function (instance, body, signal) {
        if (instance !== surface || body !== dialog) return prepare.call(this, instance, body, signal);
        mark('prepare');
        const active = () => !signal.aborted && owner.isConnected && surface.contains(peer) && peer.isConnected;
        const prepareChildren = () => {
            if (!active()) return;
            const result = prepare.call(this, instance, body, signal);
            return Promise.resolve(result).then(() => {
                if (!active()) return;
                mark('children-ready');
                if ((mode === 'prime' || mode === 'handoff') && state().eventPayloads.priority?.revision &&
                    peer.value !== state().slices.priority) {
                    // The public setter updates local selection silently. Its
                    // DOM render is still scheduled by the regular runtime.
                    peer.value = state().slices.priority;
                    mark('prime');
                }
            });
        };
        if (mode === 'wait' || mode === 'chain') {
            return this.whenRenderSettled(owner).then(async () => {
                if (mode === 'chain' && active()) {
                    await this.whenRenderSettled(surface);
                    mark('surface-ready');
                }
                return prepareChildren();
            });
        }
        return prepareChildren();
    };
    const observe = new MutationObserver(records => {
        if (records.some(record => record.target === peer)) mark('peer-attribute');
        if (records.some(record => peer.contains(record.target) && record.target !== peer)) mark('peer-projection');
    });
    observe.observe(peer, { subtree: true, attributes: true, attributeFilter: ['value', 'aria-selected'] });
    for (const type of ['cem-before-open', 'cem-open', 'cem-close']) surface.addEventListener(type, () => mark(type));
}
