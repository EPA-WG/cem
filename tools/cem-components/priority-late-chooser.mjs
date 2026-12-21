// Disposable Priority fixture. Follow the dense capture through both
// publications. The revision at either commit can already be newer.
export function installLateChooser(demo, { observer, mode }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const { write, start } = observer;
    const owners = new Map(), dialogs = new Map();
    let capture, payload, receipt;
    observer.start = () => {
        owners.clear();
        dialogs.clear();
        capture = payload = receipt = undefined;
        start();
    };
    observer.write = event => {
        const { op, host, renderToken, rendered, source, name, to, attempted } = event;
        if (op === 'capture') capture = event;
        if (op === 'snapshot' && host === 'owner' && capture?.sourceTag === 'cem-select' &&
            capture.rev === event.rev && capture.value === event.value && capture.value === rendered)
            owners.set(renderToken, { origin: capture.rev, scalar: rendered, ownerToken: renderToken });
        if (op === 'attribute' && host === 'dialog' && name === 'data-cem-data-revision') {
            const entry = owners.get(renderToken);
            payload = entry && source === 'owner' && attempted === to ? { ...entry, dataRevision: to } : undefined;
        }
        if (op === 'snapshot' && host === 'dialog' && payload && event.dataRevision === payload.dataRevision &&
            rendered === payload.scalar && event.request === String(payload.origin))
            dialogs.set(renderToken, { ...payload, dialogToken: renderToken });
        if (op === 'attribute' && host === 'chooser' && name === 'value-request') {
            const entry = dialogs.get(renderToken);
            receipt = entry && source === 'dialog' && attempted === to && to === String(entry.origin) ? entry : undefined;
        }
        write(event);
    };
    const originalRequest = globalThis.priorityReplayRequest;
    globalThis.priorityReplayRequest = (host, request, fresh, raw, previous, ordinary) => {
        if (host !== chooser) return originalRequest(host, request, fresh, raw, previous, ordinary);
        if (!observer.recording) return false;
        const state = runtime.instanceStates.get(owner);
        const event = state?.eventPayloads.priority;
        const rev = event?.revision, value = state?.slices.priority, live = chooser.value;
        const retained = owner?.isConnected && ownerOf(dense) === owner && ownerOf(dialog) === owner &&
            demo.contains(dense) && demo.contains(dialog) && dialog.contains(chooser) &&
            !chooser.form && !chooser.multiple && !chooser.hasAttribute('selected-values');
        const eligible = !!(ordinary && retained && receipt && receipt.scalar === raw && String(receipt.origin) === request);
        const stale = eligible && receipt.origin < rev && raw !== value && live === value &&
            event.currentTarget?.tag === 'cem-dialog' && capture?.sourceTag === 'cem-dialog' &&
            capture.rev === rev && capture.value === value;
        const skip = mode === 'guard' && stale;
        write({ op: 'chooser-read', host: 'chooser', request, fresh, raw, previous, ...receipt,
            rev, value, live, eligible, stale, skip });
        return skip;
    };
}
