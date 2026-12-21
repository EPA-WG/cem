import assert from 'node:assert/strict';

// Instrument only the served copy. Keep the reveal's original tests,
// measurements, assignments and position within rendered() intact.
export function traceChooserGeometry(source) {
    const before = '        const skipScroll = state.skipSelectionScroll;';
    const after = '    },\n    preserveRenderedAttribute(instance, current, _desired, attribute) {';
    for (const point of [before, after]) assert.equal(source.split(point).length, 2);
    const record = phase => "        globalThis.priorityGeometry?.(instance, '" + phase +
        "', state.activeIndex, !!state.skipSelectionScroll);\n";
    return source.replace(before, record('render-before') + before)
        .replace(after, record('render-after') + after);
}

export function installChooserGeometry(demo, { observer }) {
    const chooser = demo.querySelector('cem-dialog cem-select');
    const list = chooser.querySelector('[role=listbox]'), dialog = list.closest('dialog');
    const rows = [...list.querySelectorAll('[role=option]')];
    const ancestors = [];
    for (let node = list.parentElement; node; node = node.parentElement) ancestors.push(node);
    let events = [], opening = 0;
    function record(step, detail = {}) {
        if (!chooser.contains(list) || rows.some(row => !list.contains(row))) throw Error('Replaced Priority rows');
        const box = list.getBoundingClientRect(), style = getComputedStyle(list);
        const top = box.top + list.clientTop, bottom = top + list.clientHeight;
        events.push({ step, opening, at: performance.now(), ...detail, modal: dialog.matches(':modal'),
            live: chooser.value, selected: rows.findIndex(row => row.getAttribute('aria-selected') === 'true'),
            top, bottom, height: box.height, client: list.clientHeight, extent: list.scrollHeight,
            scroll: list.scrollTop, page: scrollY, ancestors: ancestors.map(n => n.scrollTop),
            innerHeight, border: [style.borderTopWidth, style.borderBottomWidth],
            padding: [style.paddingTop, style.paddingBottom], sizing: style.boxSizing,
            rows: rows.map(row => {
                const rect = row.getBoundingClientRect();
                return [rect.top, rect.bottom];
            }) });
    }
    window.priorityGeometry = (host, step, index, skip) => {
        if (host === chooser) record(step, { index, skip });
    };
    const passive = { capture: true, passive: true };
    dialog.addEventListener('beforetoggle', e => {
        if (e.newState === 'open') opening++;
        record(e.newState === 'open' ? 'opening' : 'closing');
    }, passive);
    for (const type of ['focus', 'focusin', 'keydown', 'keyup', 'input', 'change'])
        document.addEventListener(type, e => {
            if (dialog.contains(e.target)) record(type, { key: e.key, list: e.target === list, trusted: e.isTrusted });
        }, passive);
    list.addEventListener('scroll', () => record('scroll'), passive);
    const { write, start, finish } = observer;
    observer.write = e => {
        if (e.host === 'chooser' && e.op === 'local-markers') record('local', { writes: e.writes.length });
        write(e);
    };
    observer.start = () => {
        record('ready');
        start();
    };
    observer.finish = (...args) => {
        const result = finish(...args);
        result.geometry = events;
        events = [];
        opening = 0;
        return result;
    };
}
