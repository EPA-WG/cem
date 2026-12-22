// Disposable Priority fixture. Follow the dense capture through both
// publications. The revision at either commit can already be newer.
export function installLateChooser(demo, { observer, mode, denseScalar, guardDenseEdits = false, initialAdmission = false, guardOriginalCapture = false, handoffScalar = false }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const { write, start } = observer;
    const owners = new Map(), dialogs = new Map();
    let capture, payload, receipt, scalarWrite, chooserScalar;
    observer.start = () => {
        owners.clear();
        dialogs.clear();
        capture = payload = receipt = scalarWrite = chooserScalar = undefined;
        start();
    };
    function track(event) {
        const { op, host, renderToken, rendered, source, name, to, attempted } = event;
        if (op === 'capture') capture = event;
        if (op === 'snapshot' && host === 'owner' && capture?.sourceTag === 'cem-select' &&
            capture.rev === event.rev && capture.value === event.value && capture.value === rendered)
            owners.set(renderToken, { origin: capture.rev, scalar: rendered, ownerToken: renderToken });
        if (denseScalar && op === 'attribute' && host === 'original' && name === 'value') {
            const entry = owners.get(renderToken);
            scalarWrite = entry && source === 'owner' && attempted === to && to === entry.scalar ? entry : undefined;
        }
        if (op === 'attribute' && host === 'dialog' && name === 'data-cem-data-revision') {
            const entry = owners.get(renderToken);
            payload = entry && source === 'owner' && attempted === to ? { ...entry, dataRevision: to } : undefined;
        }
        if (op === 'snapshot' && host === 'dialog' && payload && event.dataRevision === payload.dataRevision &&
            rendered === payload.scalar && event.request === String(payload.origin))
            dialogs.set(renderToken, { ...payload, dialogToken: renderToken });
        if (guardOriginalCapture && op === 'attribute' && host === 'chooser' && name === 'value') {
            const entry = dialogs.get(renderToken);
            chooserScalar = entry && source === 'dialog' && attempted === to && to === entry.scalar ? entry : undefined;
        }
        if (op === 'attribute' && host === 'chooser' && name === 'value-request') {
            const entry = dialogs.get(renderToken);
            receipt = entry && source === 'dialog' && attempted === to && to === String(entry.origin) ? entry : undefined;
        }
    }
    // Carry only a verified plain value across the setup reset. Do not
    // replay original writes or seed the independent request guard.
    function setupScalar(events) {
        const writes = events.filter(e => e.step === 'write');
        const edits = writes.filter(e => e.op === 'capture');
        const attrs = writes.filter(e => e.op === 'attribute' && e.host === 'original' &&
            (e.name === 'value' || e.name === 'value-request'));
        if (edits.length !== 1 || attrs.length !== 1) return;
        const [edit] = edits, [attr] = attrs;
        const token = attr.renderToken, entry = owners.get(token);
        const plans = writes.filter(e => e.op === 'snapshot' && e.host === 'owner' && e.renderToken === token);
        const state = runtime.instanceStates.get(owner), current = state?.eventPayloads.priority;
        if (!entry || plans.length !== 1 || !Number.isSafeInteger(token) || token <= 0 ||
            plans[0].token !== token || writes.indexOf(edit) >= writes.indexOf(plans[0]) ||
            writes.indexOf(plans[0]) >= writes.indexOf(attr) || edit.host !== 'owner' ||
            edit.sourceTag !== 'cem-select' || !Number.isSafeInteger(edit.rev) || edit.rev <= 0 ||
            attr.name !== 'value' || attr.source !== 'owner' || attr.attempted !== attr.to ||
            attr.to !== entry.scalar || attr.rev !== edit.rev || attr.value !== edit.value ||
            current?.revision !== edit.rev || current.currentTarget?.tag !== edit.sourceTag ||
            state.slices.priority !== edit.value || !owner.isConnected || ownerOf(dense) !== owner ||
            ownerOf(dialog) !== owner || !demo.contains(dense) || !demo.contains(dialog) ||
            !dialog.contains(chooser) || dense.hasAttribute('value-request') ||
            dense.getAttribute('value') !== entry.scalar) return;
        return { ...entry, setupScalar: true };
    }
    // Set up the same provenance across the initial key boundary without
    // replaying edits, dispatching events or touching the original guard.
    if (initialAdmission) observer.seedChooser = events => {
        for (const event of events) {
            if (event.step === 'write' && event.host !== 'original') track(event);
        }
        if (handoffScalar) {
            scalarWrite = setupScalar(events);
            write({ op: 'scalar-handoff', host: 'original', ...scalarWrite });
        }
    };
    // Isolate historical tokens from the live maps. The live capture,
    // current owner and both guard predicates remain authoritative.
    if (observer.highEntry) observer.replayHigh = (record, queued = false) => {
        const saved = { capture, payload, receipt, chooserScalar };
        const [origin, snapshot, data, projection, scalar, stamp] = record.chain;
        try {
            for (const e of [origin, snapshot, data, projection, scalar, stamp])
                track({ ...e, renderToken: 'recorded-' + e.renderToken });
            capture = saved.capture;
            if (queued) {
                // The trace sees both host writes. Preserve their recorded
                // provenance until the next real dialog publication.
                const historical = receipt;
                saved.chooserScalar = chooserScalar;
                chooser.setAttribute('value', record.value);
                chooser.setAttribute('value-request', record.request);
                saved.receipt = historical;
                runtime.behaviorContext(chooser).requestRender();
            } else globalThis.priorityReadHigh(chooser, record);
        } finally {
            owners.delete('recorded-' + snapshot.renderToken);
            dialogs.delete('recorded-' + projection.renderToken);
            ({ capture, payload, receipt, chooserScalar } = saved);
        }
    };
    observer.write = event => {
        track(event);
        write(event);
    };
    // A plain value can outlive its dense edit. Check the producing
    // revision again at the read, even if the write preceded the edit.
    if (denseScalar) globalThis.priorityDenseScalar = (host, raw, previous, ordinary) => {
        if (host !== dense || !observer.recording) return false;
        const state = runtime.instanceStates.get(owner);
        const event = state?.eventPayloads.priority;
        const rev = event?.revision, value = state?.slices.priority, live = dense.value;
        const retained = owner?.isConnected && ownerOf(dense) === owner && ownerOf(dialog) === owner &&
            demo.contains(dense) && demo.contains(dialog) && dialog.contains(chooser) &&
            !dense.form && !dense.multiple && !dense.hasAttribute('selected-values') && !dense.hasAttribute('value-request');
        const eligible = !!(ordinary && retained && scalarWrite && scalarWrite.scalar === raw && raw !== previous);
        const conflict = eligible && scalarWrite.origin < rev && raw !== value;
        // Same-list protection is opt-in for replay and second-return fixtures.
        const source = capture?.sourceTag;
        const tracked = source === 'cem-dialog' || (guardDenseEdits && source === 'cem-select');
        const stale = conflict && live === value && tracked && event.currentTarget?.tag === source &&
            capture.rev === rev && capture.value === value;
        const skip = denseScalar === 'guard' && stale;
        write({ op: 'dense-scalar', host: 'original', raw, previous, ...scalarWrite,
            rev, value, live, eligible, conflict, stale, skip });
        return skip;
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
        // Only the paired fixture can use a newer original capture.
        // Require both projected attributes from the same dialog snapshot.
        const original = guardOriginalCapture && eligible && receipt === chooserScalar &&
            Number.isSafeInteger(receipt.origin) && receipt.origin > 0 && Number.isSafeInteger(rev) &&
            event?.currentTarget?.tag === 'cem-select' && capture?.sourceTag === 'cem-select' &&
            dense.value === value && !dense.form && !dense.multiple && !dense.hasAttribute('selected-values') &&
            chooser.getAttribute('value') === raw && chooser.getAttribute('value-request') === request;
        const local = event?.currentTarget?.tag === 'cem-dialog' && capture?.sourceTag === 'cem-dialog';
        const stale = eligible && receipt.origin < rev && raw !== value && live === value &&
            (local || original) && capture.rev === rev && capture.value === value;
        const skip = mode === 'guard' && stale;
        write({ op: 'chooser-read', host: 'chooser', request, fresh, raw, previous, ...receipt,
            rev, value, live, eligible, stale, skip,
            originalCapture: guardOriginalCapture ? !!original : undefined });
        return skip;
    };
}
