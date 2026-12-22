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

export function installDenseMarkerCorrection(demo, { observer, protectLateMarkers, protectSilentRepeat, protectInitialHigh }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const dialog = demo.querySelector('cem-dialog');
    const ownerOf = node => runtime.sliceEventBindings.get(node)?.instance.deref();
    const owner = ownerOf(dense);
    const state = () => runtime.instanceStates.get(owner);
    const values = ['low', 'normal', 'high'];
    const { write, start } = observer;
    let capture, snapshot, pending, armed, candidate, repeated;
    // Only the pointer fixture starts recording after the initial High
    // capture. Keep its provenance separate from ordinary keyboard replay.
    let initial;
    function trackHigh(event) {
        if (!initial) return;
        if (event.op === 'capture') {
            const rev = initial.rev + 1;
            if (rev > 3 || event.rev !== rev || event.value !== ['high', 'low', 'normal'][rev - 1] ||
                event.sourceTag !== (rev === 1 ? 'cem-select' : 'cem-dialog')) {
                initial = undefined;
                return;
            }
            initial.rev = rev;
        } else if (event.host === 'original' && event.op === 'snapshot') {
            const matches = (initial.rev === 1 && event.value === 'high') ||
                (initial.rev === 2 && event.value === 'low');
            initial.patch = matches && event.rev === initial.rev && event.rendered === 'high' &&
                event.renderToken === event.token && Number.isSafeInteger(event.token) ? event : undefined;
        } else if (event.host === 'original' && event.op === 'publish') {
            initial.patch = undefined;
        }
    }
    if (protectInitialHigh) observer.seedHigh = events => {
        initial = { rev: 0 };
        for (const event of events) if (event.step === 'write') trackHigh(event);
        if (initial?.rev !== 1) initial = undefined;
    };
    function expire() {
        candidate = armed = repeated = undefined;
    }
    if (protectSilentRepeat) {
        const sample = observer.repeatSample;
        observer.repeatSample = event => {
            sample(event);
            if (event.step === 'input' || event.step === 'change') expire();
            if (event.step !== 'keydown' || event.route !== 0) return;
            // Suspend protection during dispatch. A key alone is not proof
            // of a repeat. Require a matching non-silent setter and the
            // local hook's zero-write receipt before restoring eligibility.
            const old = armed;
            expire();
            const value = event.key === 'Home' ? 'low' : event.key === 'End' ? 'high' : undefined;
            if (old && !snapshot && value && event.trusted && !event.modal && event.focus === 0 &&
                event.listTarget === 0 && event.rev === capture?.rev && event.value === value &&
                capture.value === value && event.lists[0].live === value)
                candidate = { old, value };
        };
        dense.addEventListener('focusout', expire, { capture: true, passive: true });
    } else if (protectLateMarkers) {
        dense.addEventListener('keydown', expire, { capture: true, passive: true });
    }
    observer.start = () => {
        expire();
        initial = capture = snapshot = pending = undefined;
        start();
    };
    observer.write = event => {
        if (protectInitialHigh) trackHigh(event);
        // Suspend on the returned list's setter. Only a verified silent
        // Normal click can re-arm the exact patch. Endpoint edits expire it.
        if (armed?.initialHigh && event.op === 'slices' && event.host === 'original' && !event.silent) {
            const old = armed;
            expire();
            if (event.incoming === 'normal' && dense.value === 'normal')
                candidate = { old, value: 'normal' };
        }
        if (candidate && event.host === 'original') {
            if (event.op === 'slices') {
                if (!event.silent && event.rev === capture.rev && event.incoming === candidate.value &&
                    event.value === candidate.value && !candidate.setter) candidate.setter = true;
                else expire();
            } else if (event.op === 'local-markers') {
                if (candidate.setter && event.value === candidate.value && !event.writes.length) {
                    armed = candidate.old;
                    repeated = true;
                }
                candidate = undefined;
            }
        }
        if (event.op === 'capture') {
            expire();
            pending = protectLateMarkers && event.sourceTag === 'cem-dialog' &&
                capture?.sourceTag === 'cem-select' && capture.rev === snapshot?.rev &&
                capture.value === snapshot?.rendered ? snapshot : undefined;
            capture = event;
            snapshot = armed = undefined;
        }
        if (event.op === 'snapshot' && event.host === 'original') {
            expire();
            snapshot = event;
        }
        write(event);
    };
    observer.closeRevision = () => {
        const rev = state().eventPayloads.priority.revision;
        if (pending && !snapshot && pending.rev + 1 === rev) armed = pending;
        if (initial?.rev === 3 && initial.patch && rev === 3 && !snapshot &&
            capture?.rev === rev && capture.value === 'normal' && capture.sourceTag === 'cem-dialog' &&
            runtime.renderTokens.get(dense) === initial.patch.renderToken)
            armed = { ...initial.patch, initialHigh: true };
        initial = pending = undefined;
        return rev;
    };
    observer.correctDenseMarkers = (trace, event, nodes) => {
        const latest = trace.closes.at(-1);
        const late = !!armed && !snapshot && event.token === armed.renderToken;
        const plan = runtime.processingRenderPlans.get(dense);
        if (!latest || trace.outside.length || event.status !== 'applied' || event.previous !== event.committed ||
            event.token !== runtime.renderTokens.get(dense) || event.structural.length ||
            !plan?.priorityMarkers || plan.renderPlanId !== event.next) return;

        // Keep the worker patch intact. A protection becomes the outstanding
        // set of five writes if a later current publication omits markers.
        let source, receipt;
        if (late) {
            if (trace.publications.length !== latest.published || event.ops.length !== 7 || event.writes.length !== 7 ||
                (armed.initialHigh ? latest.rev !== 3 || dialog.querySelector('dialog')?.open !== false :
                    armed.value !== armed.rendered || armed.rev + 1 !== latest.rev)) return;
            source = { before: event.before, after: event.after, writes: event.writes.filter(w => w.from !== w.to) };
            receipt = { late: true, close: trace.closes.length - 1 };
            if (armed.initialHigh) receipt.highSnapshotRev = armed.rev;
            if (repeated) {
                if (document.activeElement !== nodes[0] || dialog.querySelector('dialog')?.open !== false) return;
                receipt.afterRepeat = true;
            }
        } else {
            if (event.token !== snapshot?.renderToken || event.ops.length || event.writes.length) return;
            const close = trace.closes.findLast(c => c.writes.length);
            const patch = protectLateMarkers && trace.publications.findLast(p => p.protection);
            if (patch && trace.publications.indexOf(patch) >= (close?.published ?? 0)) {
                source = { ...patch.protection, before: patch.after, published: trace.publications.indexOf(patch) + 1 };
                receipt = { protection: patch.token };
            } else {
                source = close;
                receipt = { close: trace.closes.indexOf(close) };
            }
            if (!source || trace.publications.slice(source.published).some(p =>
                p.correction || p.writes.length || p.structural.length)) return;
        }
        if (source.writes.length !== 5) return;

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
        const tag = late ? 'cem-dialog' : 'cem-select';
        if (index < 0 || rev !== latest.rev + (late ? 0 : 1) || currentTarget?.tag !== tag ||
            capture?.sourceTag !== tag || capture.rev !== rev || capture.value !== value ||
            (!late && (snapshot.rev !== rev || snapshot.value !== value || snapshot.rendered !== value)) ||
            dense.value !== value || dense.selectedIndex !== index ||
            dense.selectedValues.length !== 1 || dense.selectedValues[0] !== value) return;

        // The old plan must describe the patch, the current plan the repair.
        // Validate all seven attributes, IDs and operations before any write.
        const restore = [];
        for (const [i, node] of nodes.entries()) {
            const marker = plan.priorityMarkers[i];
            if (!node.isConnected || !node.id || marker.id !== node.id || marker.key !== trace.ids[i] ||
                node.getAttribute('data-cem-render-node-id') !== marker.key ||
                marker.role !== (i ? 'option' : 'listbox') || node.getAttribute('role') !== marker.role) return;
            const desired = i ? { 'aria-selected': marker.selected, 'data-active': marker.active } :
                { 'aria-activedescendant': marker.descendant };
            for (const [name, planned] of Object.entries(desired)) {
                const from = i ? String(i - 1 === index) : rows[index].id;
                const to = source.after[i][name];
                if (planned !== (late ? to : from) || source.before[i][name] !== from || node.getAttribute(name) !== to) return;
                if (late) {
                    const priorIndex = values.indexOf(armed.rendered);
                    const matches = op => op.id === marker.key && op.name === name && op.to === to;
                    if (priorIndex < 0 || to !== (i ? String(i - 1 === priorIndex) : rows[priorIndex].id) ||
                        latest.after[i][name] !== from || !event.ops.some(matches) ||
                        !event.writes.some(w => matches(w) && w.from === from)) return;
                }
                if (from !== to) restore.push({ node, id: marker.key, name, from, to });
            }
        }
        if (restore.length !== 5 || !restore.every(r => source.writes.some(w =>
            w.id === r.id && w.name === r.name && w.from === r.from && w.to === r.to))) return;
        for (const { node, name, from } of restore) node.setAttribute(name, from);
        return { rev, value, ...receipt };
    };
}
