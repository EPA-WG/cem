// Only initial setup in the disposable Priority fixture. Never change a
// model, dispatch an event or grant authority to a scalar alone.
export function installOwnerMarkers(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog'), modal = chooser.closest('dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const list = chooser.querySelector('[role=listbox]');
    const rows = [...list.querySelectorAll('[role=option]')];
    const names = ['low', 'normal', 'high'];
    const nodes = [list, ...rows], id = node => node.getAttribute('data-cem-render-node-id');
    const ids = nodes.map(id);
    let consumed;
    observer.ownerMarkers = events => {
        const after = events.at(-1), before = events.at(-2);
        const value = after.raw, revision = after.revision, request = String(revision);
        const index = names.indexOf(value);
        if (!observer.setupActive || !modal.matches(':modal') || !modal.contains(document.activeElement))
            return { refused: 'inactive' };
        if (!owner?.isConnected || ownerOf(dense) !== owner || ownerOf(dialog) !== owner ||
            !demo.contains(dialog) || !demo.contains(dense) || !dialog.contains(modal) || !modal.contains(chooser) ||
            !chooser.contains(list) || chooser.form || chooser.multiple || chooser.hasAttribute('selected-values') ||
            rows.length !== 3 || list.querySelectorAll('[role=option]').length !== 3 ||
            nodes.some((node, i) => !ids[i] || id(node) !== ids[i]) ||
            rows.some((row, i) => !list.contains(row) || !row.id || row.textContent.trim().toLowerCase() !== names[i]))
            return { refused: 'identity' };
        if (!Number.isSafeInteger(revision) || revision <= 0 || index < 0 ||
            before?.op !== 'model-before' || before.host !== 'chooser' || !before.initialized ||
            before.typed || before.payloadChanged || before.modeChanged || !before.valueRequested ||
            before.valueRequest !== request || before.raw !== value || before.revision !== revision ||
            before.normalized.length !== 1 || before.normalized[0] !== value ||
            after.op !== 'model-after' || after.host !== 'chooser' || after.live !== value)
            return { refused: 'model' };
        const last = (op, host, name) => events.findLast(e => e.op === op && e.host === host && (!name || e.name === name));
        const capture = last('capture', 'owner');
        const data = last('attribute', 'dialog', 'data-cem-data-revision');
        const scalar = last('attribute', 'chooser', 'value'), stamp = last('attribute', 'chooser', 'value-request');
        const snapshot = (host, token) => events.findLast(e => e.op === 'snapshot' && e.host === host && e.renderToken === token);
        const applied = (host, token) => events.findLast(e => e.step === 'published' && e.source === host &&
            e.renderToken === token && e.status === 'applied');
        const origin = snapshot('owner', data?.renderToken), projection = snapshot('dialog', stamp?.renderToken);
        const chain = [capture, origin, data, applied('owner', data?.renderToken), projection, scalar,
            stamp, applied('dialog', stamp?.renderToken), before, after];
        if (!chain.every((e, i) => e && e.revision === revision && e.owner === value &&
            (!i || events.indexOf(chain[i - 1]) < events.indexOf(e))) ||
            capture.sourceTag !== 'cem-select' || origin.rendered !== value || data.source !== 'owner' ||
            data.to !== data.attempted || projection.dataRevision !== data.to || projection.request !== request ||
            projection.rendered !== value || scalar.renderToken !== stamp.renderToken ||
            scalar.source !== 'dialog' || scalar.attempted !== value || scalar.to !== value ||
            stamp.source !== 'dialog' || stamp.to !== request || stamp.attempted !== request)
            return { refused: 'publication' };

        // Recheck authority at consumption, including same-value newer edits.
        const state = runtime.instanceStates.get(owner), event = state?.eventPayloads.priority;
        if (event?.revision !== revision || event.currentTarget?.tag !== 'cem-select' ||
            state.slices.priority !== value || consumed >= revision || dialog.getAttribute('data-cem-data-revision') !== data.to ||
            chooser.getAttribute('value-request') !== request || chooser.getAttribute('value') !== value ||
            chooser.value !== value || chooser.selectedIndex !== index || chooser.selectedValues.length !== 1 ||
            chooser.selectedValues[0] !== value || rows[index].getAttribute('aria-disabled') === 'true')
            return { refused: 'stale' };
        consumed = revision;
        const writes = [];
        function set(node, name, to) {
            const from = node.getAttribute(name);
            if (from === to) return;
            node.setAttribute(name, to);
            writes.push({ id: id(node), name, from, to });
        }
        rows.forEach((row, i) => {
            set(row, 'aria-selected', String(i === index));
            set(row, 'data-active', String(i === index));
        });
        set(list, 'aria-activedescendant', rows[index].id);
        if (writes.length) observer.revealOwner();
        return { ownerToken: origin.renderToken, dialogToken: projection.renderToken, writes };
    };
}
