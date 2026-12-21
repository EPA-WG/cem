// Included in the disposable worker only. Carry the actual four marker
// records with the published handle, without changing the plan or diff.
export function attachDenseMarkers(handle, plan) {
    const markers = [];
    function visit(nodes) {
        for (const node of nodes) {
            if (node.kind !== 'element') continue;
            const role = node.attributes.find(a => a.name === 'role')?.value;
            if (role === 'listbox' || role === 'option') {
                const attrs = Object.fromEntries(node.attributes.map(a => [a.name, a.value]));
                markers.push({ key: node.renderNodeId, role, id: attrs.id,
                    selected: attrs['aria-selected'], active: attrs['data-active'],
                    descendant: attrs['aria-activedescendant'] });
            }
            visit(node.children);
        }
    }
    visit(plan.nodes);
    if (markers.length === 4 && markers[0].role === 'listbox') handle.priorityMarkers = markers;
}

export function installDenseMarkerCorrection(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const state = () => runtime.instanceStates.get(owner);
    const values = ['low', 'normal', 'high'];
    const { write, start } = observer;
    let capture, snapshot;
    observer.start = () => {
        capture = snapshot = undefined;
        start();
    };
    observer.write = event => {
        if (event.op === 'capture') {
            capture = event;
            snapshot = undefined;
        }
        if (event.op === 'snapshot' && event.host === 'original') snapshot = event;
        write(event);
    };
    observer.closeRevision = () => state().eventPayloads.priority.revision;
    observer.correctDenseMarkers = (trace, event, nodes) => {
        const close = trace.closes.findLast(c => c.writes.length);
        const plan = runtime.processingRenderPlans.get(dense);
        if (!close || close.writes.length !== 5 || trace.outside.length ||
            event.status !== 'applied' || event.previous !== event.committed ||
            event.token !== runtime.renderTokens.get(dense) || event.token !== snapshot?.renderToken ||
            event.ops.length || event.structural.length || event.writes.length ||
            !plan?.priorityMarkers || plan.renderPlanId !== event.next ||
            trace.publications.slice(close.published).some(p => p.correction || p.writes.length || p.structural.length))
            return;

        const [list, ...rows] = nodes;
        if (!owner?.isConnected || ownerOf(dense) !== owner || ownerOf(dialog) !== owner ||
            !demo.contains(dense) || !demo.contains(dialog) || !dialog.contains(chooser) ||
            dense.form || dense.multiple || dense.querySelector('[role=listbox]') !== list ||
            rows.length !== values.length || plan.priorityMarkers.length !== nodes.length) return;
        const current = list.querySelectorAll('[role=option]');
        if (current.length !== rows.length || rows.some((row, i) => row !== current[i] ||
            row.textContent.trim().toLowerCase() !== values[i])) return;

        const { revision: rev, currentTarget } = state().eventPayloads.priority;
        const value = state().slices.priority, index = values.indexOf(value);
        if (index < 0 || rev !== trace.closes.at(-1).rev + 1 || currentTarget?.tag !== 'cem-select' ||
            capture?.sourceTag !== 'cem-select' || capture.rev !== rev || capture.value !== value ||
            snapshot.rev !== rev || snapshot.value !== value || snapshot.rendered !== value ||
            dense.value !== value || dense.selectedIndex !== index ||
            dense.selectedValues.length !== 1 || dense.selectedValues[0] !== value) return;

        // Restore only the inverse of the outstanding five close mutations.
        // Validate all seven attributes, IDs and operations before any write.
        const restore = [];
        for (const [i, node] of nodes.entries()) {
            const marker = plan.priorityMarkers[i];
            if (!node.isConnected || !node.id || marker.id !== node.id || marker.key !== trace.ids[i] ||
                node.getAttribute('data-cem-render-node-id') !== marker.key ||
                marker.role !== (i ? 'option' : 'listbox') || node.getAttribute('role') !== marker.role) return;
            const desired = i ? { 'aria-selected': marker.selected, 'data-active': marker.active } :
                { 'aria-activedescendant': marker.descendant };
            for (const [name, from] of Object.entries(desired)) {
                const to = close.after[i][name];
                if (from !== (i ? String(i - 1 === index) : rows[index].id) ||
                    close.before[i][name] !== from || node.getAttribute(name) !== to) return;
                if (from !== to) restore.push({ node, id: marker.key, name, from, to });
            }
        }
        if (restore.length !== 5 || !restore.every(r => close.writes.some(w =>
            w.id === r.id && w.name === r.name && w.from === r.from && w.to === r.to))) return;
        for (const { node, name, from } of restore) node.setAttribute(name, from);
        return { rev, value, close: trace.closes.indexOf(close) };
    };
}
