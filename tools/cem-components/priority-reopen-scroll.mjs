import assert from 'node:assert/strict';
import { inspectKey, selection } from './priority-list-state.mjs';

// Disposable Priority example only. The first focus during showModal is
// the first point at which the reconciled list has measurable geometry.
export function installReopenScroll(demo, { observer, mode }) {
    const [dense, list] = demo.querySelectorAll('cem-select [role=listbox]');
    const dialog = list.closest('dialog');
    const ancestors = [];
    for (let node = list.parentElement; node; node = node.parentElement) ancestors.push(node);
    const offset = node => [node.scrollLeft, node.scrollTop];
    const snapshot = () => ({ list: offset(list), dense: offset(dense), page: [scrollX, scrollY],
        ancestors: ancestors.map(offset) });
    let armed = false;
    observer.reopenScroll = (step, event, modal) => {
        if (step === 'admission') {
            armed = true;
            return { ...snapshot(), names: ancestors.map(node => node.localName), dialogIndex: ancestors.indexOf(dialog) };
        }
        if (!armed || step !== 'focus' || !modal) return snapshot();
        armed = false;
        const selected = list.querySelector('[role=option][aria-selected=true]');
        const before = snapshot();
        const bounds = list.getBoundingClientRect(), row = selected?.getBoundingClientRect();
        const top = bounds.top + list.clientTop, bottom = top + list.clientHeight;
        const measurable = !!row && row.width > 0 && row.height > 0 && row.height <= list.clientHeight;
        const valid = measurable && event.isTrusted && document.activeElement === event.target &&
            dialog.contains(event.target) && selected.id && list.getAttribute('aria-activedescendant') === selected.id &&
            selected.getAttribute('data-active') === 'true';
        const delta = !measurable ? 0 : row.top < top ? row.top - top : row.bottom > bottom ? row.bottom - bottom : 0;
        if (mode === 'reveal' && valid && delta) list.scrollTop += delta;
        return { ...snapshot(), attempt: { before, top, bottom, rowTop: row?.top, rowBottom: row?.bottom,
            delta, measurable, valid: !!valid, selected: selected?.textContent.trim().toLowerCase(),
            focusPreserved: document.activeElement === event.target } };
    };
}

// The closed dialog can report zero offsets. Only compare its internal
// scrollports while open. Keep checking every outside ancestor on return.
export function auditReopenScroll(row, stats) {
    const { expected, reopened: { trace, requested } } = row;
    const admission = trace.find(e => e.step === 'admission');
    const first = trace.find(e => e.step === 'focus');
    const shown = trace.find(e => e.step === 'shown');
    const keys = trace.filter(e => e.step === 'keydown' && e.modal);
    const edit = keys.find(e => e.key === row.reopened.key), escape = keys.at(-1);
    const { names, dialogIndex } = admission.scroll;
    assert.ok(dialogIndex >= 0 && names[dialogIndex] === 'dialog' && names.at(-1) === 'html');
    assert.equal(trace.filter(e => e.scroll?.attempt).length, 1);
    const { before, top, bottom, rowTop, rowBottom, delta, valid, focusPreserved, selected } = first.scroll.attempt;
    assert.ok(first.trusted && first.modal && valid && focusPreserved && selected === expected);
    assert.ok(top < bottom && rowTop < rowBottom && rowBottom - rowTop <= bottom - top);
    assert.equal(delta, rowTop < top ? rowTop - top : rowBottom > bottom ? rowBottom - bottom : 0);
    const moved = first.scroll.list[1] - before.list[1];
    assert.ok(Math.abs(moved - (stats.reopenScroll === 'reveal' ? delta : 0)) <= 0.5);
    assert.equal(first.scroll.list[0], before.list[0]);
    const box = first.paint.find(p => p.name === expected);
    assert.ok(Math.abs(box.clip.top - (Math.max(0, top) - rowTop + moved)) <= 0.5);
    assert.deepEqual(first.scroll.ancestors, before.ancestors);
    assert.deepEqual(first.scroll.page, before.page);
    assert.deepEqual(first.scroll.dense, before.dense);

    const group = stats.scroll[expected] ??= { attempts: 0, needed: 0, moved: 0, first: 0, shown: 0, listFocus: 0,
        nextKey: 0, edit: 0, visibleAtEscape: 0, stationary: 0 };
    group.attempts++;
    if (delta) group.needed++;
    if (moved) group.moved++;
    const listFocus = trace.find(e => e.step === 'focus' && e.listTarget === 1);
    for (const [name, sample] of Object.entries({ first, shown, listFocus, nextKey: keys[0], edit })) {
        const paint = inspectKey(sample, expected);
        assert.ok(paint.aligned && paint.outline && sample.value === expected && sample.rev === admission.rev);
        if (paint.visible) group[name]++;
        if (stats.reopenScroll === 'reveal') assert.ok(paint.visible, 'Clipped selection at ' + name);
    }
    if (inspectKey(escape, requested).visible) group.visibleAtEscape++;
    for (const event of trace.slice(trace.indexOf(admission))) {
        if (event.step === 'write') continue;
        const { scroll } = event;
        assert.equal(scroll.page[1], event.pageY);
        assert.equal(scroll.list[1], event.scrollTop);
        assert.equal(scroll.ancestors.length, names.length);
        assert.deepEqual(scroll.page, admission.scroll.page);
        assert.deepEqual(scroll.dense, admission.scroll.dense);
        assert.deepEqual(scroll.ancestors.slice(dialogIndex + 1), admission.scroll.ancestors.slice(dialogIndex + 1));
        if (event.modal) assert.deepEqual(scroll.ancestors, before.ancestors);
    }
    group.stationary++;

    // Returning focus can expose stale selection even on a stationary page.
    // Count those samples independently from the scroll verdict.
    for (const [name, events] of [['firstReturn', row.trace], ['secondReturn', trace]]) {
        const closing = events.findIndex(e => e.step === 'closing');
        const returned = events.slice(closing + 1).find(e => e.step === 'focusin' && !e.modal);
        assert.ok(closing >= 0 && returned?.button === 'Larger priority choices');
        const state = selection(returned, returned.value, 0);
        const counts = stats.returns[name] ??= { staleLive: 0, staleMarkers: 0, aligned: 0 };
        counts[!state.live ? 'staleLive' : !state.markers ? 'staleMarkers' : 'aligned']++;
    }
}
