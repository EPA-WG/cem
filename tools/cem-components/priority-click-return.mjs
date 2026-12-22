import assert from 'node:assert/strict';
import { selection } from './priority-list-state.mjs';
import { verifyLocalReceipt } from './priority-local-receipt.mjs';

const launcher = 'Larger priority choices';

export function auditClickReturn(row, count) {
    const { trace, denseMarkers, dismiss, settleBeforeClose } = row;
    const history = trace.slice(trace.findIndex(e => e.op === 'capture' && e.rev === 3) + 1).filter(e => e.lists);
    const samples = step => history.filter(e => e.step === step);
    const once = step => {
        const events = samples(step);
        assert.equal(events.length, 1, step);
        return events[0];
    };
    const keys = samples('keydown');
    assert.deepEqual(keys.map(e => e.key), dismiss === 'escape' ? ['Escape', 'Shift', 'Tab'] : ['Shift', 'Tab']);
    assert.ok(keys.every(e => e.trusted));
    const [shift, tab] = keys.slice(-2);
    assert.ok(tab.shift && [shift, tab].every(e => e.label === launcher && e.button === launcher));
    const request = once('close-request'), closing = once('closing'), ready = once('close-ready');
    const opened = samples('open-settled');
    assert.equal(opened.length, Number(settleBeforeClose));
    assert.equal(samples('before-dismiss').length, opened.length);
    if (dismiss === 'escape') assert.ok(keys[0].listTarget === 1 && keys[0].modal);
    else assert.equal(request.button, 'Done');
    const exposed = history.slice(history.indexOf(ready) + 1);
    const focus = exposed.filter(e => ['focus', 'focusin'].includes(e.step));
    assert.deepEqual(focus.map(e => e.step), ['focus', 'focusin', 'focus', 'focusin']);
    assert.ok(focus.every(e => e.trusted));
    assert.ok(focus.slice(0, 2).every(e => e.button === launcher && e.label === launcher));
    assert.ok(focus.slice(2).every(e => e.focus === 0 && e.listTarget === 0));
    const end = row.choice ? once('return-down') : once('settled');
    if (row.choice) assert.ok(end.trusted && end.route === 0 && end.focus === 0);
    const order = [...opened, ...(dismiss === 'escape' ? [keys[0]] : []), request, closing, ready,
        ...focus.slice(0, 2), shift, tab, ...focus.slice(2), end];
    assert.ok(history.indexOf(once('page-return')) < history.indexOf(once('settled')));
    if (row.choice) assert.ok(history.indexOf(end) < history.indexOf(once('page-return')));
    assert.ok(order.every((e, i) => !i || history.indexOf(order[i - 1]) < history.indexOf(e)));
    assert.ok([request, closing, ready, ...opened].every(e => e.modal && selection(e, 'normal', 1).aligned));
    assert.ok(exposed.every(e => !e.modal));
    assert.ok(order.every(e => e.value === 'normal' && e.rev === 3));
    assert.equal(once('settled').focus, 0);
    assert.equal(samples('cem-close').length, 1);
    for (const e of [closing, ready, ...opened, ...focus, shift, tab, end]) {
        assert.deepEqual(e.densePaint.filter(x => x.outlined).map(x => x.name), e.lists[0].selected);
    }
    if (opened.length && !selection(opened[0], 'normal', 0).aligned) {
        assert.ok(selection(opened[0], 'normal', 0).live);
        assert.equal(opened[0].lists[0].descendant, 'high');
        count('hiddenAfterSettlement');
    }
    const previous = closing.lists[0].descendant;
    assert.deepEqual(closing.lists[0].active, [previous]);
    assert.deepEqual(closing.lists[0].selected, [previous]);
    if (!selection(closing, 'normal', 0).live) count('hiddenLiveLag');
    if (previous !== 'normal') count('hiddenMarkerLag');
    assert.equal(denseMarkers.closes.length, 1);
    const [close] = denseMarkers.closes;
    assert.equal(close.rev, 3);
    assert.equal(close.plan, close.retained);
    const local = row.launch.find(e => e.local?.host === 'original').local;
    verifyLocalReceipt({ ...local, value: 'normal', before: close.before, after: close.after,
        writes: close.writes }, 'original', denseMarkers.ids, previous, 'normal');
    assert.ok(selection(ready, 'normal', 0).aligned);
    if (exposed.slice(0, exposed.indexOf(end) + 1).some(e => !selection(e, 'normal', 0).aligned)) count('exposedLag');
    if ([...focus, shift, tab, end].some(e => !e.densePaint.find(x => x.name === 'normal').visible))
        count('clipped');
    count('returns');
}
