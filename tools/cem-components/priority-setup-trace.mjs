// Separate from observer.recording so setup never enables the edit guards.
// Capture the existing waits in place. Read worker plans only after return.
export function installSetupTrace(demo, observer) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const owner = runtime.sliceEventBindings.get(dense).instance.deref();
    const dialog = demo.querySelector('cem-dialog');
    const list = chooser.querySelector('[role=listbox]');
    const rows = [...list.querySelectorAll('[role=option]')];
    const ids = [list, ...rows].map(n => n.getAttribute('data-cem-render-node-id'));
    const plan = () => runtime.processingRenderPlans.get(chooser).renderPlanId;
    let setup;
    function sample(step, detail = {}) {
        if (!observer.setupActive) return;
        const state = runtime.instanceStates.get(owner);
        setup.events.push({ step, at: performance.now(), owner: state.slices.priority,
            revision: state.eventPayloads.priority?.revision ?? 0,
            dialogRevision: dialog.getAttribute('data-cem-data-revision'),
            request: chooser.getAttribute('value-request'), scalar: chooser.getAttribute('value'),
            live: chooser.value, plan: plan(), selected: rows.map(r => r.getAttribute('aria-selected')),
            active: rows.map(r => r.getAttribute('data-active')),
            descendant: rows.findIndex(r => r.id === list.getAttribute('aria-activedescendant')),
            dense: observer.initialDense && (['initial-local', 'keydown', 'keyup', 'input', 'change', 'before-admission'].includes(step) ||
                (step === 'published' && detail.source === 'original')) ? observer.initialDense() : undefined,
            ...detail });
        if (detail.op === 'model-after' && detail.host === 'chooser' && observer.ownerMarkers) {
            const receipt = observer.ownerMarkers(setup.events);
            sample('owner-markers', receipt);
        }
    }
    observer.setupSample = window.prioritySetupSample = sample;
    observer.setupPlan = batch => {
        setup.publications.push(batch);
        sample('plan', { token: batch.token });
    };
    const passive = { capture: true, passive: true };
    observer.beginSetup = () => {
        setup = { ids, plan: plan(), publications: [], events: [] };
        observer.setupActive = true;
    };
    document.addEventListener('keydown', e => {
        const endpoint = e.isTrusted && ['Home', 'End'].includes(e.key);
        if (!setup && endpoint && dense.contains(e.target)) observer.beginSetup();
        sample('keydown', { key: e.key, list: e.target === list,
            ...(observer.initialDense && { trusted: e.isTrusted, shift: e.shiftKey, target: e.target === document.activeElement }) });
        if (observer.setupActive && endpoint && e.target === list) {
            setup.finalPlan = plan();
            observer.setupActive = false;
        }
    }, passive);
    if (observer.initialDense) for (const step of ['input', 'change', 'keyup']) {
        document.addEventListener(step, e => {
            if (dense.contains(e.target)) sample(step, { key: e.key, trusted: e.isTrusted });
        }, passive);
    }
    document.addEventListener('focus', e => {
        if (dialog.contains(e.target)) sample('focus', { list: e.target === list });
    }, passive);
    const { start, finish } = observer;
    observer.start = () => {
        sample('ready');
        start();
        observer.seedChooser?.(setup.events);
        observer.seedHigh?.(setup.events);
    };
    observer.finish = (...args) => {
        const result = finish(...args);
        result.setup = setup;
        setup = undefined;
        observer.setupActive = false;
        return result;
    };
}
