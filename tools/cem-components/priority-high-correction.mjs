// Disposable paired Priority fixture only. Leave the worker patch, live
// selection, existing guards and the native close fallback untouched.
export function installHighCorrection(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [original, chooser] = demo.querySelectorAll('cem-select');
    const surface = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(original);
    const { correctDenseMarkers } = observer;
    observer.correctDenseMarkers = (trace, patch, nodes) => {
        const existing = correctDenseMarkers(trace, patch, nodes);
        if (existing) return existing;
        const plan = runtime.processingRenderPlans.get(original);
        const state = runtime.instanceStates.get(owner);
        const current = state?.eventPayloads.priority;
        const refuse = reason => { patch.highRefusal = reason; };
        if (current?.revision !== 5 || current.currentTarget?.tag !== 'cem-dialog' ||
            state.slices.priority !== 'high' || patch.status !== 'applied' || patch.ops.length ||
            patch.structural.length || patch.writes.length || trace.outside.length ||
            patch.previous !== patch.committed || patch.next !== plan?.renderPlanId ||
            patch.token !== runtime.renderTokens.get(original) || trace.closes.length !== 1 ||
            trace.closes[0].rev !== 3 || !owner?.isConnected || ownerOf(original) !== owner ||
            ownerOf(surface) !== owner || !demo.contains(original) || !demo.contains(surface) ||
            !surface.querySelector('dialog:modal')?.contains(chooser)) return refuse('publication');
        for (const host of [original, chooser]) {
            if (host.form || host.multiple || host.hasAttribute('selected-values') ||
                host.value !== 'high' || host.selectedIndex !== 2 ||
                host.selectedValues?.length !== 1 || host.selectedValues[0] !== 'high') return refuse('live');
        }

        const history = observer.recordedWrites;
        const local = history.findLast(e => e.op === 'local-markers' && e.host === 'original');
        const prior = trace.publications.at(-1);
        if (local?.value !== 'low' || local.published !== trace.publications.length ||
            local.ids?.length !== 4 || local.rowIds?.length !== 3 || local.writes?.length !== 5 ||
            prior?.status !== 'applied' || prior.next !== patch.previous) return refuse('history');
        const events = history.slice(history.indexOf(local) + 1);
        const captures = events.filter(e => e.op === 'capture');
        const [low, high] = captures;
        if (captures.length !== 2 || low.rev !== 4 || low.sourceTag !== 'cem-select' || low.value !== 'low' ||
            high.rev !== 5 || high.sourceTag !== 'cem-dialog' || high.value !== 'high') return refuse('capture');
        const dense = events.filter(e => e.host === 'original');
        const snapshots = dense.filter(e => e.op === 'snapshot');
        const last = snapshots.at(-1), publication = dense.at(-1);
        if (snapshots.length < 2 || snapshots.slice(0, -1).some(e => e.rev !== 4 || e.value !== 'low' ||
            e.rendered !== 'low' || !Number.isSafeInteger(e.renderToken) || e.renderToken <= prior.token ||
            e.renderToken >= patch.token)) return refuse('low snapshot');
        const read = dense.findLast(e => e.op === 'original-read');
        const highEdit = events.findLast(e => e.op === 'local-markers' && e.host === 'chooser');
        const ordered = [low, snapshots[0], highEdit, high, read, last, publication];
        if (!ordered.every((e, i) => e && (!i || events.indexOf(ordered[i - 1]) < events.indexOf(e))) ||
            !Number.isSafeInteger(patch.token) || !Number.isSafeInteger(prior.token) ||
            highEdit.value !== 'high' || read.origin !== 5 || read.rev !== 5 || read.request !== '5' ||
            !read.eligible || read.skip || read.raw !== 'high' || last.rendered !== 'high' ||
            last.value !== 'high' || last.rev !== 5 || last.renderToken !== patch.token ||
            publication.op !== 'publish' || publication.renderToken !== patch.token || publication.rev !== 5 ||
            events.slice(events.indexOf(high) + 1).some(e => e.op === 'local-markers' ||
                (e.op === 'slices' && !e.silent && ['original', 'chooser'].includes(e.host)))) return refuse('order');

        const [list, ...rows] = nodes;
        const currentRows = list.querySelectorAll('[role=option]');
        if (rows.length !== 3 || original.querySelector('[role=listbox]') !== list ||
            currentRows.length !== 3 ||
            rows.some((row, i) => row !== currentRows[i] ||
                row.id !== local.rowIds[i] || row.textContent.trim() !== ['Low', 'Normal', 'High'][i])) return refuse('nodes');
        const plans = [prior.nextMarkers, patch.priorMarkers, patch.nextMarkers, plan.priorityMarkers];
        if (plans.some(p => p?.length !== 4)) return refuse('plans');
        const restore = [];
        const normal = prior.protection ?? trace.closes[0];
        const records = [prior.after, normal.after, local.before, local.after, patch.before, patch.after];
        if (records.some(record => record?.length !== 4 || nodes.some((_, i) => !record[i]))) return refuse('records');
        for (const [i, node] of nodes.entries()) {
            const id = trace.ids[i], role = i ? 'option' : 'listbox';
            if (!node.isConnected || !node.id || !id || id !== local.ids[i] ||
                node.getAttribute('data-cem-render-node-id') !== id || node.getAttribute('role') !== role ||
                plans.some(p => p[i]?.key !== id || p[i].id !== node.id || p[i].role !== role)) return refuse('identity');
            for (const [name, field] of i ? [['aria-selected', 'selected'], ['data-active', 'active']] :
                [['aria-activedescendant', 'descendant']]) {
                const from = i ? String(i === 1) : rows[0].id;
                const previous = i ? String(i === 2) : rows[1].id;
                const to = i ? String(i === 3) : rows[2].id;
                if (plans.some(p => p[i][field] !== to) || prior.after[i][name] !== to ||
                    normal.after[i][name] !== previous || local.before[i][name] !== previous ||
                    local.after[i][name] !== from || patch.before[i][name] !== from ||
                    patch.after[i][name] !== from || node.getAttribute(name) !== from) return refuse('markers');
                if (previous !== from && !local.writes.some(w => w.id === id && w.name === name &&
                    w.from === previous && w.to === from)) return refuse('mutations');
                if (from !== to) restore.push({ node, name, to });
            }
        }
        if (restore.length !== 5) return refuse('count');
        for (const { node, name, to } of restore) node.setAttribute(name, to);
        return { rev: 5, value: 'high', localLow: true, token: patch.token };
    };
}
