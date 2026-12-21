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

export function installChooserGeometry(demo, { observer, revealChooser }) {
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
    // The separate reopening hook owns the second admission. Never scroll
    // on a render, an untrusted focus, or a silent repeat.
    let initialFocus = false;
    function reveal(reason) {
        const focus = document.activeElement;
        const selected = rows.filter(row => row.getAttribute('aria-selected') === 'true');
        const active = rows.filter(row => row.getAttribute('data-active') === 'true');
        const row = selected[0];
        const valid = dialog.matches(':modal') && dialog.contains(focus) &&
            (reason === 'focus' || reason === 'owner' || focus === list) && selected.length === 1 && active.length === 1 &&
            active[0] === row && row.id && list.getAttribute('aria-activedescendant') === row.id &&
            row.textContent.trim().toLowerCase() === chooser.value && row.getAttribute('aria-disabled') !== 'true';
        const before = events.at(-1);
        const [top, bottom] = before.rows[before.selected] ?? [];
        const allowed = !!valid && bottom > top && bottom - top <= before.client;
        const delta = !allowed ? 0 : top < before.top ? top - before.top :
            bottom > before.bottom ? bottom - before.bottom : 0;
        if (delta) list.scrollTop += delta;
        record('reveal', { reason, allowed, delta, focusPreserved: document.activeElement === focus });
    }
    observer.revealOwner = () => {
        record('owner');
        reveal('owner');
    };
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
            if (!dialog.contains(e.target)) return;
            record(type, { key: e.key, list: e.target === list, trusted: e.isTrusted });
            if (revealChooser && type === 'focus' && opening === 1 && !initialFocus &&
                e.isTrusted && document.activeElement === e.target && list.clientHeight) {
                initialFocus = true;
                reveal('focus');
            }
        }, passive);
    list.addEventListener('scroll', () => record('scroll'), passive);
    const { write, start, finish } = observer;
    observer.write = e => {
        if (e.host === 'chooser' && e.op === 'local-markers') {
            record('local', { writes: e.writes.length });
            if (revealChooser && e.writes.length) reveal('local');
        }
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
        initialFocus = false;
        return result;
    };
}
