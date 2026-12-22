import assert from 'node:assert/strict';
import { attachDenseMarkers } from './priority-dense-marker-correction.mjs';

// Only the disposable worker response exposes its existing plan cache.
// Keep the actual diff, transport and publication pipeline intact.
export function traceMarkerPlans(source, correctDenseMarkers = false) {
    const store = 'this.renderPlans.set(renderPlanId, lowered.renderPlan);';
    assert.equal(source.split(store).length, 2, 'Missing processing plan store');
    const proof = correctDenseMarkers ?
        '\n            (' + attachDenseMarkers.toString() + ')(nextRenderPlan, lowered.renderPlan);' : '';
    return source.replace(store, store + '\n            globalThis.priorityPlans = this.renderPlans;' + proof);
}

export function installMarkerTrace(demo, { observer, original = false, activeMarkers, initialLocalMarkers, clickMarkers, traceHighReturn }) {
    const runtime = window.cemPlaygroundRuntime;
    const target = demo.querySelector(original ? 'cem-select' : 'cem-dialog cem-select');
    const list = target.querySelector('[role=listbox]');
    const nodes = [list, ...list.querySelectorAll('[role=option]')];
    const ids = nodes.map(node => node.getAttribute('data-cem-render-node-id'));
    if (ids.length !== 4 || ids.includes(null) || new Set(ids).size !== 4) throw Error('Missing retained marker targets');
    const names = ['aria-activedescendant', 'aria-selected', 'data-active'];
    const current = () => runtime.processingRenderPlans.get(target).renderPlanId;
    const read = () => nodes.map((node, i) => Object.fromEntries(
        (i ? names.slice(1) : names.slice(0, 1)).map(name => [name, node.getAttribute(name)])));
    const pending = new Map();
    let trace;
    function writes(records) {
        return records.map(({ target, attributeName: name, oldValue: from }, i) => {
            const next = records.slice(i + 1).find(r => r.target === target && r.attributeName === name);
            return { id: ids[nodes.indexOf(target)], name, from, to: next ? next.oldValue : target.getAttribute(name) };
        });
    }
    function outside(records) {
        if (records.length) trace.outside.push(...writes(records));
    }
    const changes = new MutationObserver(outside);
    if (activeMarkers) {
        // A trusted endpoint key or opt-in option click may commit one local selection. Never project
        // a silent setter, a model echo, or a change on the inactive peer.
        const values = ['low', 'normal', 'high'];
        const dialog = demo.querySelector('dialog');
        let activation, previous;
        list.addEventListener('keydown', e => {
            activation = e.isTrusted && e.target === list && ['Home', 'End'].includes(e.key) ? e : undefined;
            if (activation && initialLocalMarkers && original && observer.setupActive) previous = target.value;
        }, { capture: true, passive: true });
        if (clickMarkers) list.addEventListener('click', e => {
            const row = e.target.closest('[role=option]');
            activation = e.isTrusted && e.button === 0 && nodes.indexOf(row) > 0 &&
                row.getAttribute('aria-disabled') !== 'true' ? e : undefined;
            if (activation) previous = target.value;
        }, { capture: true, passive: true });
        const set = runtime.setInstanceSlices;
        runtime.setInstanceSlices = function (host, slices, options) {
            const result = set.apply(this, arguments);
            const initial = initialLocalMarkers && original && observer.setupActive && !observer.recording;
            if (host !== target || (!initial && !observer.recording) || options?.render === false || !activation?.eventPhase) return result;
            const click = activation.type === 'click';
            const index = click ? nodes.indexOf(activation.target.closest('[role=option]')) - 1 :
                activation.key === 'Home' ? 0 : 2;
            activation = undefined;
            const rows = [...list.querySelectorAll('[role=option]')];
            if (document.activeElement !== list || dialog.matches(':modal') === original ||
                !demo.contains(target) || !target.contains(list) || target.multiple || target.form ||
                rows.length !== 3 || rows.some((row, i) => row !== nodes[i + 1] || !row.id ||
                    row.textContent.trim().toLowerCase() !== values[i]) ||
                nodes.some((n, i) => n.getAttribute('data-cem-render-node-id') !== ids[i]) ||
                slices.value !== values[index] || target.value !== slices.value || target.selectedIndex !== index ||
                target.selectedValues.length !== 1 || target.selectedValues[0] !== slices.value) return result;

            // Initial chooser edits precede the retained-plan trace for reopening.
            if (!trace) for (const node of nodes) changes.observe(node, { attributeOldValue: true, attributeFilter: names });
            else outside(changes.takeRecords());
            const before = read();
            // Observe a same-choice setter without repairing or rewriting its markers.
            const update = (!initial && !click) || previous !== slices.value;
            if (update) for (const [i, row] of rows.entries()) {
                for (const name of names.slice(1)) {
                    const value = String(i === index);
                    if (row.getAttribute(name) !== value) row.setAttribute(name, value);
                }
            }
            if (update && list.getAttribute(names[0]) !== rows[index].id) list.setAttribute(names[0], rows[index].id);
            const mutations = writes(changes.takeRecords());
            if (!trace) changes.disconnect();
            const local = { op: 'local-markers', host: original ? 'original' : 'chooser',
                value: slices.value, ids, rowIds: rows.map(row => row.id), before, writes: mutations, after: read() };
            if (click && original && trace) local.published = trace.publications.length;
            if (click) observer.launchSample('local', undefined, { previous, local });
            if (initial) observer.setupSample('initial-local', { previous, local });
            else observer.write(local);
            return result;
        };
    }
    observer[original ? 'denseMarkers' : 'markers'] = step => {
        if (step === (original ? 'ready' : 'before-reconcile')) {
            trace = { ids, plan: current(), before: read(), outside: [], publications: [] };
            if (original) trace.closes = [];
            for (const node of nodes) changes.observe(node, { attributeOldValue: true, attributeFilter: names });
        } else if (step === 'closing') {
            outside(changes.takeRecords());
            trace.closes.push({ published: trace.publications.length, plan: current(), before: read() });
        } else if (step === 'close-ready') {
            const close = trace.closes.at(-1);
            if (observer.closeRevision) close.rev = observer.closeRevision();
            close.writes = writes(changes.takeRecords());
            close.after = read();
            close.retained = current();
        } else if (step === 'admission') {
            trace.entry = writes(changes.takeRecords());
            trace.admitted = read();
            if (observer.entryRevision) trace.entryRevision = observer.entryRevision();
        } else if (step === 'settled' && trace) {
            outside(changes.takeRecords());
            changes.disconnect();
            const result = { ...trace, final: read(), finalPlan: current() };
            trace = undefined;
            return result;
        }
    };
    // Record even preparations that began before entry. Only attribute a
    // diff to the DOM if its exact token reaches the publication callback.
    const submit = runtime.submitProcessingRender;
    runtime.submitProcessingRender = function (host, transport, token, input, ...rest) {
        if (host === target) pending.set(token, { token, previous: input.previousRenderPlan?.renderPlanId });
        return submit.call(this, host, transport, token, input, ...rest);
    };
    const prepare = runtime.prepareSelectionInputs;
    runtime.prepareSelectionInputs = function (host, compiled, frames, token) {
        if (host === target) {
            const operations = frames.flatMap(frame => frame.ops ?? []);
            const batch = pending.get(token);
            batch.ops = operations.filter(op => op.op === 'setAttribute' && names.includes(op.name))
                .map(op => ({ id: op.target.id, name: op.name, to: op.value }));
            batch.structural = operations.filter(op => !['setAttribute', 'setText'].includes(op.op)).map(op => op.op);
        }
        return prepare.call(this, host, compiled, frames, token);
    };
    const publish = runtime.publishElementPlacements;
    runtime.publishElementPlacements = function (host, token, ...args) {
        if (!original && observer.setupActive && host === target) {
            observer.setupPlan({ ...pending.get(token), committed: current() });
        }
        if (!trace || host !== target) return publish.call(this, host, token, ...args);
        outside(changes.takeRecords());
        const event = { ...pending.get(token), committed: current(), before: read() };
        if (traceHighReturn) event.priorMarkers = runtime.processingRenderPlans.get(target).priorityMarkers;
        const result = publish.call(this, host, token, ...args);
        if (traceHighReturn) event.nextMarkers = runtime.processingRenderPlans.get(target).priorityMarkers;
        event.status = result.status;
        event.next = current();
        event.writes = writes(changes.takeRecords());
        event.after = read();
        const correct = original ? observer.correctDenseMarkers : observer.correctMarkers;
        const correction = correct?.(trace, event, nodes);
        if (correction) {
            const { late, ...receipt } = correction;
            event[late ? 'protection' : 'correction'] = { ...receipt, writes: writes(changes.takeRecords()), after: read() };
        }
        trace.publications.push(event);
        return result;
    };
}

// Inspect only the four target nodes, after the entire keyboard route.
export async function collectMarkerPlans(page, trace) {
    const keys = [...new Set([trace.plan, trace.finalPlan,
        ...trace.publications.flatMap(e => [e.previous, e.committed, e.next]).filter(Boolean)])];
    const workers = page.workers().filter(worker => worker.url().endsWith('/processing-worker.js'));
    assert.equal(workers.length, 1);
    trace.plans = await workers[0].evaluate(({ keys, ids }) => {
        const plans = {};
        for (const key of keys) {
            const plan = globalThis.priorityPlans.get(key);
            const targets = new Map();
            function visit(nodes) {
                for (const node of nodes) {
                    if (node.kind !== 'element') continue;
                    if (ids.includes(node.renderNodeId)) {
                        const attrs = Object.fromEntries(node.attributes.map(a => [a.name, a.value]));
                        targets.set(node.renderNodeId, { role: attrs.role, id: attrs.id,
                            'aria-selected': attrs['aria-selected'], 'data-active': attrs['data-active'],
                            'aria-activedescendant': attrs['aria-activedescendant'] });
                    }
                    visit(node.children);
                }
            }
            visit(plan.nodes);
            plans[key] = ids.map(id => targets.get(id));
        }
        return plans;
    }, { keys, ids: trace.ids });
}
