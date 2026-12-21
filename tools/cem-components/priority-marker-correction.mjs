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
    let snapshot, repeat;

    // Only the reopened route can arm this branch. A veto requires another
    // silent key and an admitted close before a dense edit can qualify.
    if (observer.correctRepeatMarkers) observer.repeatSample = sample => {
        const { step, rev, value, route, key, trusted, modal, listTarget, lists } = sample;
        if (step === 'admission') {
            repeat = { rev, value };
        } else if (!repeat) return;
        else if (route === 1 && (step === 'input' || step === 'change')) repeat = undefined;
        else if (step === 'veto') repeat.silent = false;
        else if (step === 'close-ready') {
            if (repeat.silent && trusted && modal && rev === repeat.rev && value === repeat.value &&
                lists[1].live === value) repeat.closed = true;
            else repeat = undefined;
        } else if (step === 'keydown' && (key === 'Home' || key === 'End')) {
            const endpoint = key === 'Home' ? 'low' : 'high';
            if (!trusted || route !== listTarget || rev !== repeat.rev || value !== repeat.value) repeat = undefined;
            else if (route === 1 && modal && !repeat.closed && endpoint === value && lists[1].live === value)
                repeat.silent = true;
            else if (route === 0 && !modal && !repeat.target && repeat.closed && endpoint !== value && lists[0].live === value)
                repeat.target = endpoint;
            else repeat = undefined;
        }
    };

    observer.write = event => {
        if (repeat && event.op === 'capture') {
            if (!repeat.capture && event.sourceTag === 'cem-select' && event.rev === repeat.rev + 1 &&
                event.value === repeat.target) {
                repeat.capture = event;
                snapshot = undefined;
            } else repeat = undefined;
        }
        if (event.op === 'snapshot' && event.host === 'chooser') snapshot = event;
        write(event);
    };
    observer.entryRevision = () => {
        snapshot = repeat = undefined;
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
            value !== snapshot.value ||
            index < 0 || chooser.value !== value || chooser.selectedIndex !== index ||
            chooser.selectedValues.length !== 1 || chooser.selectedValues[0] !== value) return;

        const tag = state().eventPayloads.priority.currentTarget?.tag;
        if (tag === 'cem-select') {
            const plan = runtime.processingRenderPlans.get(chooser);
            if (!repeat?.capture || repeat.capture.rev !== rev || repeat.capture.value !== value ||
                snapshot.live !== value || dialog.querySelector('dialog')?.open !== false ||
                original.value !== value || original.selectedIndex !== index || original.selectedValues.length !== 1 ||
                original.selectedValues[0] !== value || !demo.contains(original) || original.multiple || original.form ||
                !plan?.priorityMarkers || plan.renderPlanId !== event.next || plan.priorityMarkers.length !== nodes.length)
                return;
            const prior = values.indexOf(repeat.value);
            if (prior < 0 || prior === index) return;
            // The worker still describes the pre-entry endpoint. Check the
            // exact inverse against the retained rows and the current plan.
            for (const [i, node] of nodes.entries()) {
                const marker = plan.priorityMarkers[i];
                if (marker.key !== trace.ids[i] || !node.id || node.id !== marker.id ||
                    marker.role !== (i ? 'option' : 'listbox') || node.getAttribute('role') !== marker.role) return;
                const attrs = i ? { 'aria-selected': marker.selected, 'data-active': marker.active } :
                    { 'aria-activedescendant': marker.descendant };
                for (const [name, from] of Object.entries(attrs)) {
                    const to = trace.admitted[i][name];
                    if (to !== (i ? String(i - 1 === prior) : rows[prior].id) ||
                        from !== trace.before[i][name] || (from !== to && !trace.entry.some(w =>
                        w.id === marker.key && w.name === name && w.from === from && w.to === to))) return;
                }
            }
        } else if (tag !== 'cem-dialog') return;

        // Check all seven attributes before writing any of them. Restore only
        // if the pre-entry markers describe this exact published endpoint.
        if (trace.entry.length !== 5 || !rows[index].id || trace.before[0]['aria-activedescendant'] !== rows[index].id ||
            rows.some((_, i) => ['aria-selected', 'data-active'].some(name =>
                trace.before[i + 1][name] !== String(i === index))) ||
            nodes.some((node, i) => Object.entries(trace.admitted[i]).some(([name, v]) => node.getAttribute(name) !== v)))
            return;
        for (const { id, name, from } of trace.entry) nodes[trace.ids.indexOf(id)].setAttribute(name, from);
        return tag === 'cem-select' ? { rev, value, afterRepeat: true } : { rev, value };
    };
}
