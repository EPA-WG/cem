import { isDeepStrictEqual } from 'node:util';

// Disposable guarded-entry page only. Native focus makes the dialog
// measurable before the existing document focusin and first-frame samples.
export function installEntryScroll(demo, mode) {
    const probe = window.ps01;
    const modal = demo.querySelector('dialog');
    const list = modal.querySelector('[role=listbox]');
    const dense = demo.querySelector('#example-single [role=listbox]');
    const ancestors = [];
    for (let node = list.parentElement; node; node = node.parentElement) ancestors.push(node);
    const offset = node => [node.scrollLeft, node.scrollTop];
    const snapshot = () => ({
        list: offset(list), dense: offset(dense), page: [scrollX, scrollY],
        ancestors: ancestors.map(offset),
    });
    let armed = false;
    probe.entryScroll = (step, extra, open) => {
        if (step === 'before-show') {
            armed = true;
            return { scroll: snapshot(), ancestors: ancestors.map(node => node.localName),
                dialogIndex: ancestors.indexOf(modal) };
        }
        if (step === 'focusin' || step === 'before-close' || step === 'view-closed' ||
            (step === 'frame' && open) || (step === 'keydown' && ['Home', 'End', 'ArrowUp', 'ArrowDown', 'Escape', 'Tab'].includes(extra.key)))
            return { scroll: snapshot() };
    };
    window.addEventListener('focus', event => {
        if (!armed || !modal.contains(event.target) || !modal.matches(':modal')) return;
        armed = false;
        const selected = list.querySelector('[role=option][aria-selected=true]');
        if (!selected) return;
        const before = snapshot();
        const bounds = list.getBoundingClientRect(), row = selected.getBoundingClientRect();
        const top = bounds.top + list.clientTop, bottom = top + list.clientHeight;
        const measurable = list.clientHeight > 0 && row.height > 0 && row.width > 0;
        // Mirror choice-select's nearest vertical reveal. Never ask a
        // browser to scroll the element's containing scrollports.
        const delta = row.top < top ? row.top - top : row.bottom > bottom ? row.bottom - bottom : 0;
        if (mode === 'reveal' && measurable && delta) list.scrollTop += delta;
        probe.mark('row-reveal', { before, after: snapshot(), measurable, delta, trusted: event.isTrusted,
            selected: selected.textContent.trim().toLowerCase(), focusPreserved: document.activeElement === event.target });
    }, true);
}

export function verifyEntryScroll(row, mode) {
    const { trace, failures } = row;
    const show = trace.find(e => e.step === 'before-show');
    const attempts = trace.filter(e => e.step === 'row-reveal');
    const focus = trace.find(e => e.step === 'focusin' && e.modal);
    const attempt = attempts[0];
    if (attempts.length !== 1 || !attempt.trusted || !attempt.measurable || !attempt.modal ||
        trace.indexOf(attempt) <= trace.indexOf(show) || trace.indexOf(attempt) >= trace.indexOf(focus)) {
        failures.push('missing measurable entry');
        return;
    }
    const { before, after, delta } = attempt;
    if (row.startOffset !== undefined && (before.list[1] !== row.startOffset || delta >= 0))
        failures.push('missing bottom-start calibration');
    const expected = mode === 'reveal' ? delta : 0;
    const moved = after.list[1] - before.list[1];
    if (!attempt.focusPreserved || attempt.selected !== row.first || before.list[0] !== after.list[0] ||
        Math.abs(moved - expected) > 0.5) failures.push('entry scroll scope');
    const stationary = (a, b, outside = false) => {
        const start = outside ? show.dialogIndex + 1 : 0;
        return isDeepStrictEqual(a.page, b.page) && isDeepStrictEqual(a.dense, b.dense) &&
            isDeepStrictEqual(a.ancestors.slice(start), b.ancestors.slice(start));
    };
    const samples = trace.slice(trace.indexOf(attempt) + 1).filter(e => e.scroll);
    // Hidden descendants can report zero offsets after close. Continue
    // checking the dense original, document and every outside ancestor.
    const returned = samples.find(e => e.step === 'focusin' && !e.modal && e.label === 'Larger priority choices');
    // A missed Home/End on Done can scroll the page after native return.
    // Sample again before reverse navigation has a chance to move it back.
    const tab = returned && samples.find(e => trace.indexOf(e) > trace.indexOf(returned) &&
        e.step === 'keydown' && e.key === 'Tab' && !e.modal);
    const changed = samples.filter(e => e.modal && !stationary(before, e.scroll)).map(e => e.step);
    const opening = !stationary(show.scroll, before, true);
    const immediate = !stationary(before, after);
    const onReturn = returned ? !stationary(show.scroll, returned.scroll, true) : undefined;
    const atReturnTab = tab ? !stationary(show.scroll, tab.scroll, true) : undefined;
    // A late opening can miss the key altogether. Still check the first
    // focus and any modal frame separately from the pre-edit verdict.
    const visible = (e, name = row.first) => e?.paint?.find(p => p.name === name)?.visible;
    const frame = samples.find(e => e.step === 'frame' && e.modal);
    const edit = row.delivery === false ? undefined : samples.find(e => e.step === 'keydown' && e.paint);
    // A modal frame after a changed edit must expose the new row.
    const afterEdit = edit && trace.indexOf(frame) > trace.indexOf(edit);
    const afterThird = afterEdit && row.third && samples.some(e => e.step === 'keydown' && e.paint &&
        trace.indexOf(e) > trace.indexOf(edit) && trace.indexOf(e) < trace.indexOf(frame));
    const frameValue = afterThird ? row.third : afterEdit ? row.second : row.first;
    const firstFocus = visible(focus), firstFrame = visible(frame, frameValue), atEdit = visible(edit);
    row.scroll = { delta, moved, opening, immediate, changed, onReturn, atReturnTab, firstFocus, firstFrame, atEdit };
    if (!firstFocus || firstFrame === false || atEdit === false) failures.push('clipped entry sample');
    if (opening || immediate || changed.length || onReturn) failures.push('ancestor or original scroll');
    if (atReturnTab) failures.push('scroll after native return');
    if (row.focusReturn?.returned && (!returned || !tab)) failures.push('missing return scroll');
}
