import assert from 'node:assert/strict';

// Only the disposable choice module consults this hook. Keep the request
// receipt consumed, but reject both the stale request and its scalar echo.
export function originalReplayModule(source, denseScalar) {
    const branch = `    const authoredValueChanged = authoredValue !== state.authoredValue;
    state.authoredValue = authoredValue;
    if (!state.initialized || payloadChanged || modeChanged || authoredValueChanged || valueRequested || freshTyped) {`;
    assert.equal(source.split(branch).length, 2, 'Unexpected choice selection branch');
    const plain = denseScalar ? `
    const skipScalar = valueRequest === null && authoredValueChanged && globalThis.priorityDenseScalar?.(
        instance, authoredValue, state.authoredValue,
        state.initialized && !typed && !payloadChanged && !modeChanged && !state.pendingValues);` : '';
    const accept = denseScalar ? '!skipRequest && !skipScalar' : '!skipRequest';
    return source.replace(branch, `    const skipRequest = valueRequest && (valueRequested || authoredValue !== state.authoredValue) &&
        globalThis.priorityReplayRequest?.(
            instance, valueRequest, valueRequested, authoredValue, state.authoredValue,
            state.initialized && !typed && !payloadChanged && !modeChanged && !state.pendingValues);
    const authoredValueChanged = authoredValue !== state.authoredValue;${plain}
    if (${accept}) state.authoredValue = authoredValue;
    if (${accept} && (!state.initialized || payloadChanged || modeChanged || authoredValueChanged || valueRequested || freshTyped)) {`);
}

export function installOriginalReplay(demo, { observer, mode, returnLow, guardDialogCapture = false }) {
    const runtime = window.cemPlaygroundRuntime;
    const [original, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(original);
    const { write, start } = observer;
    const snapshots = new Map();
    let capture, receipt, scalarToken, pairedToken;
    observer.start = () => {
        snapshots.clear();
        capture = receipt = scalarToken = pairedToken = undefined;
        start();
    };
    function track(event, renderToken = event.renderToken) {
        const { op, host, rev, value } = event;
        if (op === 'capture') capture = event;
        if (op === 'snapshot' && host === 'owner' && capture?.sourceTag === 'cem-dialog' &&
            capture.rev === rev && capture.value === value && event.rendered === value)
            snapshots.set(renderToken, capture);
        if (guardDialogCapture && op === 'attribute' && host === 'original' && event.name === 'value') {
            const source = snapshots.get(renderToken);
            pairedToken = undefined;
            scalarToken = Number.isSafeInteger(event.renderToken) && event.renderToken > 0 &&
                source && source.host === 'owner' && event.source === 'owner' &&
                event.attempted === event.to && event.to === source.value ? renderToken : undefined;
        }
        if (op === 'attribute' && host === 'original' && event.name === 'value-request') {
            pairedToken = renderToken;
            const source = snapshots.get(renderToken);
            receipt = source && event.source === 'owner' && event.attempted === event.to &&
                String(source.rev) === event.to ? source : undefined;
        }
    }
    observer.write = event => {
        track(event);
        write(event);
    };
    // Scope the historical receipt to one synchronous model read. Keep
    // the actual latest capture and all queued publications intact.
    if (returnLow) observer.readReturnLow = () => {
        const saved = { capture, receipt, scalarToken, pairedToken };
        const token = 'return-low-' + returnLow.chain[1].renderToken;
        try {
            for (const e of returnLow.chain) track(e, 'return-low-' + e.renderToken);
            capture = saved.capture;
            globalThis.priorityReadHigh(original, returnLow);
        } finally {
            snapshots.delete(token);
            ({ capture, receipt, scalarToken, pairedToken } = saved);
        }
    };
    globalThis.priorityReplayRequest = (host, request, fresh, raw, previous, ordinary) => {
        if (host !== original || !observer.recording) return false;
        const state = runtime.instanceStates.get(owner);
        const rev = state.eventPayloads.priority.revision, value = state.slices.priority;
        const retained = owner.isConnected && ownerOf(original) === owner && ownerOf(dialog) === owner &&
            demo.contains(original) && demo.contains(dialog) && dialog.contains(chooser) &&
            !original.form && !original.multiple && !original.hasAttribute('selected-values');
        const eligible = ordinary && retained && !!receipt && receipt.value === raw && String(receipt.rev) === request;
        // A dialog edit can supersede an earlier dialog request. Require
        // the scalar and stamp from one owner plan and both live lists
        // to agree with the latest capture before extending the guard.
        const dialogCapture = guardDialogCapture && eligible && scalarToken != null &&
            scalarToken === pairedToken && snapshots.get(scalarToken) === receipt &&
            Number.isSafeInteger(receipt.rev) && receipt.rev > 0 && Number.isSafeInteger(rev) &&
            capture?.host === 'owner' && capture.sourceTag === 'cem-dialog' &&
            state.eventPayloads.priority.currentTarget?.tag === 'cem-dialog' &&
            chooser.value === value && !chooser.form && !chooser.multiple && !chooser.hasAttribute('selected-values');
        const stale = eligible && receipt.rev < rev && raw !== value && original.value === value &&
            (capture?.sourceTag === 'cem-select' || dialogCapture) && capture.rev === rev && capture.value === value;
        const skip = mode === 'guard' && stale;
        write({ op: 'original-read', host: 'original', rev, value, request, fresh, raw, previous,
            origin: receipt?.rev, eligible, stale, skip, live: original.value,
            dialogCapture: guardDialogCapture ? !!dialogCapture : undefined });
        return skip;
    };
}
