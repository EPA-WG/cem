// The closed sample is observational. Never choose the next key or delay
// admission according to whether the chooser is already up to date.
import { expect } from 'playwright/test';
import { classifySecondReturn, secondReturnIntent } from './priority-second-return.mjs';
import { inspectKey, publications, publishedBetween, selection } from './priority-list-state.mjs';

export function reopenIntent(i) {
    const repeat = i % 4 >= 2;
    const [starting, opposite] = i % 2 ? ['high', 'low'] : ['low', 'high'];
    const requested = repeat ? starting : opposite;
    return { repeat, requested, key: requested === 'low' ? 'Home' : 'End' };
}

export async function runReopen({ row, i, observer, press, dialog, done, list, settle, inspectOpen, secondReturn }) {
    const attempt = reopenIntent(i);
    row.reopened = attempt;
    if (secondReturn) row.secondReturn = secondReturnIntent(i, attempt.requested);
    await press('Tab');
    await press('Enter');
    await expect(dialog).toBeVisible();
    if (await done.evaluate(node => node === document.activeElement)) await press('Shift+Tab');
    await expect(list).toBeFocused();
    await press(attempt.key);
    // A separate control for publications while the dialog is still open.
    // The immediate return route never waits here.
    if (inspectOpen) {
        attempt.inspectOpen = true;
        await settle();
        await observer.evaluate(async probe => {
            await probe.drain('page-open');
            probe.sampleOpen();
        });
    }
    if (row.cancelClose) {
        await press('Escape');
        await press(attempt.key);
    }
    await press('Escape');
    if (secondReturn) {
        await press('Shift+Tab');
        await press(row.secondReturn.key);
    }
    await settle();
    await observer.evaluate(probe => probe.drain('page-return'));
    Object.assign(attempt, await observer.evaluate(probe => probe.finish()));
}

export function classifyReopen(row) {
    const { trace, repeat, requested, key, retained, diagnostics } = row.reopened;
    const prior = row.expected, closed = trace[0], last = trace.at(-1);
    const failures = [];
    const check = (ok, reason) => { if (!ok) failures.push(reason); return !!ok; };
    const sample = step => trace.find(e => e.step === step);
    const admission = sample('admission'), opening = sample('opening'), shown = sample('shown');
    const first = sample('focus'), listFocus = trace.find(e => e.step === 'focus' && e.listTarget === 1);
    const closing = sample('closing');
    const prefix = row.secondReturn ? trace.slice(0, trace.indexOf(closing)) : trace;
    const keys = prefix.filter(e => e.step === 'keydown' && e.trusted);
    const [tab, enter] = keys, edit = keys.find(e => e.key === row.reopened.key), escape = keys.at(-1);
    const up = trace.find(e => e.step === 'keyup' && e.modal && e.trusted && e.key === key);
    const launcher = 'Larger priority choices';
    const returned = trace.find(e => e.step === 'focusin' && !e.modal && e.label === launcher &&
        trace.indexOf(e) > trace.indexOf(escape));
    const path = [closed, tab, enter, admission, opening, first, shown, edit, up, escape, sample('closing'), returned, last];
    const order = path.every((e, i) => e && (!i || trace.indexOf(path[i - 1]) < trace.indexOf(e)));
    const viaDone = keys.length === (row.cancelClose ? 8 : 6);
    const route = check(order && keys.map(e => e.key).join() ===
        ['Tab', 'Enter', ...(viaDone ? ['Shift', 'Tab'] : []), key, ...(row.cancelClose ? ['Escape', key] : []), 'Escape'].join() &&
        tab.listTarget === 0 && tab.focus === 0 && !tab.shift && enter.label === launcher && enter.button === launcher &&
        !admission.modal && opening.trusted && first.modal && first.trusted && shown.modal &&
        listFocus?.modal && trace.indexOf(listFocus) < trace.indexOf(edit) &&
        (!viaDone || keys.slice(2, 4).every(e => e.shift && e.modal && e.label === 'Done')) &&
        [edit, up, escape].every(e => e.modal && e.listTarget === 1 && e.focus === 1 && !e.shift) &&
        !last.modal && (row.secondReturn ? returned.button === launcher : last.button === launcher), 'native route');
    const original = selection(closed, prior, 0);
    const setup = check(row.result.emitted && row.trace.at(-1).rev === closed.rev && closed.focus === 0 &&
        !closed.modal && (row.immediateReopen ? original.live : original.aligned), 'dense edit');
    const phases = { closed, admission, opening, first, listFocus, shown, nextKey: keys[2], edit };
    const states = {};
    for (const [name, event] of Object.entries(phases)) {
        const state = selection(event, prior);
        states[name] = !event ? 'missing' : !state.live ? 'stale' : !state.markers ? 'markers' : 'aligned';
        check(state.aligned, name + ' selection');
    }
    if (row.reopened.inspectOpen) {
        const open = sample('open-settled');
        check(up && open?.modal && open.focus === 1 && trace.indexOf(open) > trace.indexOf(up) &&
            trace.indexOf(open) < trace.indexOf(escape) && open.rev === up.rev &&
            selection(open, requested).aligned, 'open chooser after publication');
    }
    const paint = inspectKey(edit, prior);
    check(paint.outline && paint.visible, 'key outline or visibility');
    const ready = route && setup && Object.values(phases).every(e => e?.value === prior && e.rev === closed.rev) &&
        !publications(trace, closed, edit).length;
    check(ready, 'owner before key');
    const silent = ready && !publications(trace, edit, up).length && up.rev === closed.rev && up.value === prior;
    const emitted = ready && publishedBetween(trace, edit, up, 1, requested);
    check(repeat ? silent : emitted, repeat ? 'redundant publication' : 'missing publication');
    check(prefix.filter(e => e.step === 'input' || e.step === 'change').length === (repeat ? 0 : 2), 'event count');
    const second = row.secondReturn && classifySecondReturn(row, failures);
    const wanted = row.secondReturn?.expected ?? requested;
    const revision = up?.rev + Number(!!row.secondReturn && !row.secondReturn.repeat);
    const agrees = event => !!event && event.rev === revision &&
        selection(event, wanted, 0).aligned && selection(event, wanted).aligned;
    const pageFinal = check(agrees(sample('page-return')), 'page selection');
    const final = check(agrees(last), 'settled selection');
    check(retained && !diagnostics.length, 'identity or diagnostics');
    // A stale chooser can already show the requested endpoint while the
    // owner and original never receive the edit. Track agreement separately.
    const outcome = row.secondReturn ? up : last;
    const lost = !repeat && silent && outcome.rev === closed.rev && selection(outcome, prior, 0).aligned;
    return { states, ready, viaDone, silent, emitted, lost, ...(second && { second }),
        duplicate: repeat && emitted, pageFinal, final, failures };
}
