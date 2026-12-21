// Only intercept a completed High response in the disposable Priority
// page. The browser still dispatches Home and the runtime owns all tokens.
export function installHomeResponse(demo, { observer, mode }) {
    const runtime = window.cemPlaygroundRuntime;
    const [dense, chooser] = demo.querySelectorAll('cem-select');
    const owner = runtime.sliceEventBindings.get(dense).instance.deref();
    const list = chooser.querySelector('[role=listbox]');
    const rows = [...list.querySelectorAll('[role=option]')];
    const submit = runtime.submitProcessingRender, publish = runtime.publishElementPlacements;
    let trial;
    function record(step, detail = {}) {
        const state = runtime.instanceStates.get(owner);
        trial.events.push({ step, ...detail, current: runtime.renderTokens.get(chooser),
            owner: state.slices.priority, revision: state.eventPayloads.priority?.revision ?? 0,
            live: chooser.value, selected: rows.findIndex(r => r.getAttribute('aria-selected') === 'true'),
            focused: document.activeElement === list });
    }
    function release(reason) {
        if (!trial?.resume) return;
        clearTimeout(trial.timer);
        record('release', { reason });
        trial.resume();
        trial.resume = undefined;
    }
    const passive = { capture: true, passive: true };
    document.addEventListener('keydown', e => {
        if (!e.isTrusted) return;
        if (!trial && dense.contains(e.target) && ['Home', 'End'].includes(e.key)) {
            trial = { events: [], target: e.key === 'End' && chooser.value !== 'high' };
            if (trial.target) trial.arrived = new Promise(resolve => trial.notify = resolve);
            record('setup');
        } else if (trial && e.target === list && !trial.done) {
            record('down', { key: e.key });
            if (e.key === 'Escape') trial.done = true;
        }
    }, passive);
    document.addEventListener('keyup', e => {
        if (!trial?.target || trial.done || !e.isTrusted || e.target !== list || e.key !== 'Home') return;
        record('up');
        // Keep the entire trusted keyup dispatch inside the hold.
        if (trial.resume) setTimeout(() => release('Home'), 0);
    }, passive);
    // Both arms wait for response arrival in place of this chooser's
    // settlement. All other instances and the frame waits remain unchanged.
    window.priorityHomeWait = (node, pending) => {
        if (node !== chooser || !trial?.target || !observer.setupActive) return pending;
        record('wait');
        const { arrived } = trial;
        let timer;
        const limit = new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error('Missing High response')), 5000);
        });
        return Promise.race([arrived, pending.then(() => arrived), limit]).finally(() => clearTimeout(timer));
    };
    runtime.submitProcessingRender = function (host, transport, token, input) {
        const pending = submit.apply(this, arguments);
        if (host !== chooser || !trial || trial.done) return pending;
        const value = input.snapshot.slices.value;
        record('submit', { token, value });
        if (!trial.target || trial.token !== undefined || !observer.setupActive || value !== 'high') return pending;
        const active = trial;
        active.token = token;
        return pending.then(result => {
            if (active !== trial || !observer.setupActive) return result;
            const ops = result.frames.flatMap(frame => frame.ops ?? []).filter(op =>
                op.op === 'setAttribute' && ['aria-selected', 'aria-activedescendant', 'data-active'].includes(op.name));
            const modal = !!list.closest('dialog:modal');
            record('response', { token, modal, ops: ops.map(op => ({ id: op.target.id, name: op.name, to: op.value })) });
            active.notify();
            if (!modal || mode === 'control') return result;
            active.timer = setTimeout(() => release('timeout'), 5000);
            return new Promise(resolve => active.resume = () => resolve(result));
        });
    };
    runtime.publishElementPlacements = function (host, token) {
        const result = publish.apply(this, arguments);
        if (trial && !trial.done && host === chooser) record('publish', { token, status: result.status });
        return result;
    };
    const finish = observer.finish;
    observer.finish = (...args) => {
        release('cleanup');
        const result = finish(...args);
        if (trial) result.home = { target: trial.target, token: trial.token, events: trial.events };
        trial = undefined;
        return result;
    };
}
