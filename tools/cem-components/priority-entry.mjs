import assert from 'node:assert/strict';

// Disposable gallery page only. Share the child-work observer without
// installing the paired-selection fixture or rewriting the select module.
export function tracePriorityEntry(demo) {
    const runtime = window.cemPlaygroundRuntime;
    const surface = demo.querySelector('cem-dialog');
    const [original, chooser] = demo.querySelectorAll('cem-select');
    window.priorityEntry = {};
    const dialog = surface.querySelector('dialog');
    const mark = (step, data) => window.priorityFocusEvents.push({
        step, at: performance.now(), modal: dialog.matches(':modal'), ...data,
    });
    window.ps01 = { work: (op, data) => mark('work', { op, ...data }) };
    for (const type of ['click', 'command']) document.addEventListener(type, event => {
        if (surface.contains(event.target)) mark(type, { trusted: event.isTrusted, command: event.command });
    }, true);
    for (const type of ['click', 'change']) original.addEventListener(type, event => {
        mark('original', { type, trusted: event.isTrusted, value: original.value,
            attribute: chooser.getAttribute('value'), live: chooser.value });
    }, true);
    const prepare = runtime.prepareSurfaceBody;
    runtime.prepareSurfaceBody = function (host, body, ...args) {
        if (host !== surface || body !== dialog) return prepare.call(this, host, body, ...args);
        mark('prepare');
        const result = prepare.call(this, host, body, ...args);
        if (result) result.then(() => mark('prepared'), () => mark('rejected'));
        else mark('prepared');
        return result;
    };
    const show = dialog.showModal;
    dialog.showModal = function (...args) {
        mark('show', { original: original.value, live: chooser.value, attribute: chooser.getAttribute('value') });
        const result = show.apply(this, args);
        mark('shown');
        return result;
    };
}

// Separate calibration control only. Follow delivery in ownership order
// before the first key. Leave the entire keyboard sequence unpaced.
export async function settlePriorityNormal(demo) {
    const runtime = window.cemPlaygroundRuntime;
    const [original, chooser] = demo.querySelectorAll('cem-select');
    const owner = runtime.sliceEventBindings.get(original).instance.deref();
    for (const node of [owner, demo.querySelector('cem-dialog'), chooser]) await runtime.whenRenderSettled(node);
    const selected = [...chooser.querySelectorAll('[role=option][aria-selected=true]')];
    const status = window.ps01.childStatus();
    if (original.value !== 'normal' || chooser.value !== 'normal' || chooser.getAttribute('value') !== 'normal' ||
        selected.length !== 1 || selected[0].textContent.trim() !== 'Normal' || status.phase !== 'settled')
        throw Error('Normal calibration did not settle');
    window.priorityFocusEvents.push({ step: 'normal-ready', at: performance.now(), ...status });
}

// Compare positions rather than timestamps. Firefox can assign the same
// performance.now() value to key delivery and several promise completions.
export function summarizePriorityEntry({ setup, trace, edit }) {
    const history = [...setup, ...trace];
    const position = e => history.indexOf(e) - setup.length;
    const originalEdit = trace.findIndex(e => e.step === 'keydown' && e.key === edit && e.route === 0 && e.trusted);
    const reset = setup.findLast(e => e.step === 'original' && e.type === 'click' && e.trusted);
    assert.ok(reset && originalEdit >= 0, 'Missing Normal calibration or original edit');
    const event = (step, after = -1) => trace.findIndex((e, i) => i > after && e.step === step);
    const key = (name, after = -1) => trace.findIndex((e, i) =>
        i > after && e.step === 'keydown' && e.key === name && e.trusted);
    const enter = key('Enter'), click = event('click', enter), command = event('command', enter);
    const prepare = event('prepare', enter), prepared = event('prepared', prepare);
    const show = event('show', enter), shown = event('shown', show);
    assert.ok(enter > originalEdit && trace[enter].label === 'Larger priority choices' && !trace[enter].modal);
    assert.ok(click > enter && trace[click].trusted && command > click &&
        trace[command].trusted && trace[command].command === '--cem-show', 'Missing native launcher activation');
    assert.ok(prepare > command && prepared > prepare &&
        show > prepared && shown > show && !trace[show].modal && trace[shown].modal, 'Incomplete modal entry');
    assert.equal(event('prepare', prepare), -1, 'Unexpected repeated preparation');
    const shift = key('Shift', enter), tab = key('Tab', enter), choice = key(edit, enter), escape = key('Escape', enter);
    assert.ok(shift > enter && tab > shift && choice > tab && escape > choice, 'Missing entry keys');
    const work = history.filter(e => e.step === 'work');
    const waits = work.filter(e => e.op === 'wait' && e.inside && position(e) > prepare);
    assert.ok(waits.some(e => e.child === 'chooser'), 'Missing chooser readiness check');
    const children = waits.map(start => {
        const end = work.find(e => e.op === 'ready' && e.wait === start.wait);
        const from = trace.indexOf(start), to = trace.indexOf(end);
        assert.ok(!end?.failed && prepare < from && from < to && to < prepared, 'Unresolved native child');
        const requests = start.child === 'chooser' && start.requestId !== undefined
            ? work.filter(e => e.op === 'request' && e.requestId === start.requestId && position(e) < from) : [];
        return { child: start.child, from, to, phase: start.phase, durationMs: end.at - start.at,
            requestId: start.requestId, finalRequestId: end.requestId,
            sources: requests.map(e => ({ beforeEdit: position(e) < originalEdit, afterClick: position(e) > position(reset),
                attribute: e.attribute, mutations: e.mutations, updating: e.updating })) };
    });
    const delivery = index => {
        const e = trace[index];
        const pending = children.filter(child => child.from < index && index < child.to).map(child => child.child);
        const active = pending.includes('chooser') ? work.filter(begin => begin.op === 'begin' &&
            position(begin) < index && work.some(end => end.op === 'end' && end.span === begin.span &&
                position(end) > index)).map(begin => begin.method) : [];
        return { key: e.key, route: e.route, label: e.label, modal: e.modal, pending, active,
            sinceEnterMs: e.at - trace[enter].at, beforeShow: index < show };
    };
    return { children, enterToShowMs: trace[show].at - trace[enter].at,
        prepareMs: trace[prepared].at - trace[prepare].at,
        shift: delivery(shift), tab: delivery(tab), edit: delivery(choice), escape: delivery(escape) };
}
