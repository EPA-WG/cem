// Disposable Priority fixture only. Undo the exact outstanding entry patch
// once a current chooser publication returns to the prior endpoint.
export function installMarkerCorrection(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [original, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(original);
    const state = () => runtime.instanceStates.get(owner);
    const revision = () => state().eventPayloads.priority.revision;
    const values = ['low', 'normal', 'high'];
    const write = observer.write;
    let snapshot;
    observer.write = event => {
        if (event.op === 'snapshot' && event.host === 'chooser') snapshot = event;
        write(event);
    };
    observer.entryRevision = () => {
        snapshot = undefined;
        return revision();
    };
    observer.correctMarkers = (trace, event, nodes) => {
        const [list, ...rows] = nodes;
        if (event.status !== 'applied' || event.previous !== event.committed ||
            event.token !== runtime.renderTokens.get(chooser) || event.token !== snapshot?.renderToken ||
            event.ops.length || event.structural.length || event.writes.length || trace.outside.length ||
            trace.publications.some(p => p.correction || p.writes.length || p.structural.length)) return;
        if (!owner?.isConnected || ownerOf(original) !== owner || ownerOf(dialog) !== owner ||
            !demo.contains(dialog) || !dialog.contains(chooser) || chooser.querySelector('[role=listbox]') !== list ||
            chooser.form || chooser.multiple || nodes.some((node, i) =>
                !node.isConnected || node.getAttribute('data-cem-render-node-id') !== trace.ids[i])) return;
        const currentRows = list.querySelectorAll('[role=option]');
        if (currentRows.length !== rows.length || rows.some((row, i) =>
            row !== currentRows[i] || row.textContent.trim().toLowerCase() !== values[i])) return;
        const rev = revision(), value = state().slices.priority, index = values.indexOf(value);
        if (rev !== trace.entryRevision + 1 || rev !== snapshot.rev || value !== snapshot.rendered ||
            value !== snapshot.value || state().eventPayloads.priority.currentTarget?.tag !== 'cem-dialog' ||
            index < 0 || chooser.value !== value || chooser.selectedIndex !== index ||
            chooser.selectedValues.length !== 1 || chooser.selectedValues[0] !== value) return;

        // Check all seven attributes before writing any of them. Restore only
        // if the pre-entry markers describe this exact published endpoint.
        if (trace.entry.length !== 5 || !rows[index].id || trace.before[0]['aria-activedescendant'] !== rows[index].id ||
            rows.some((_, i) => ['aria-selected', 'data-active'].some(name =>
                trace.before[i + 1][name] !== String(i === index))) ||
            nodes.some((node, i) => Object.entries(trace.admitted[i]).some(([name, v]) => node.getAttribute(name) !== v)))
            return;
        for (const { id, name, from } of trace.entry) nodes[trace.ids.indexOf(id)].setAttribute(name, from);
        return { rev, value };
    };
}
