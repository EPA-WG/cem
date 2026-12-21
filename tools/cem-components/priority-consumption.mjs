// Disposable unpaired fixture only. Carry the producing event revision via
// the actual render tokens and payload, independently of the commit clock.
export function installConsumption(demo, { observer, mode }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const state = () => runtime.instanceStates.get(owner);
    const revision = () => state().eventPayloads.priority?.revision ?? 0;
    const owners = new Map(), dialogs = new Map();
    let payload, receipt;
    const { start, write } = observer;
    observer.start = () => {
        owners.clear();
        dialogs.clear();
        payload = receipt = undefined;
        start();
    };
    observer.write = event => {
        const { op, host, renderToken, rendered, source, name, attempted, to } = event;
        if (op === 'snapshot' && host === 'owner' && rendered === event.value)
            owners.set(renderToken, { origin: event.rev, raw: rendered });
        if (op === 'attribute' && host === 'dialog' && name === 'data-cem-data-revision') {
            const entry = source === 'owner' && owners.get(renderToken);
            payload = entry && attempted === to ? { ...entry, dataRevision: to } : undefined;
        }
        if (op === 'snapshot' && host === 'dialog' && payload &&
            payload.dataRevision === event.dataRevision && payload.raw === rendered)
            dialogs.set(renderToken, payload);
        if (op === 'attribute' && host === 'chooser' && name === 'value') {
            const entry = source === 'dialog' && dialogs.get(renderToken);
            receipt = entry && attempted === to && to === entry.raw ? entry : undefined;
        }
        write(event);
    };

    // Reuse the scalar probe's two hooks without installing a pair,
    // changing an attribute, scheduling work or forcing a selection.
    if (globalThis.ps01) throw Error('Expected an unpaired chooser');
    globalThis.ps01 = {
        consumeScalar(host, raw, previous, ordinary) {
            if (!observer.recording || host !== chooser) return false;
            const rev = revision(), value = state().slices.priority;
            const retained = owner.isConnected && ownerOf(dense) === owner && ownerOf(dialog) === owner &&
                demo.contains(dense) && demo.contains(dialog) && dialog.contains(chooser) && !chooser.form &&
                !chooser.multiple && !chooser.hasAttribute('selected-values') && !chooser.hasAttribute('value-request');
            const origin = receipt?.raw === raw ? receipt.origin : undefined;
            const eligible = ordinary && retained && origin !== undefined && raw !== previous;
            const stale = eligible && origin < rev && raw !== value;
            const skip = mode === 'guard' && stale;
            write({ op: 'consume', host: 'chooser', raw, previous, origin, rev, value, live: chooser.value,
                ordinary, retained, eligible, stale, skip });
            return skip;
        },
        scalarResult(host, accepted) {
            if (observer.recording && host === chooser)
                write({ op: 'consumed', host: 'chooser', accepted, live: chooser.value, rev: revision() });
        },
    };
}
