import { publications, publishedBetween, selection } from './priority-list-state.mjs';

// Cross each reopened choice (including its repeat) with both final
// intents. Never derive the next key from a possibly stale DOM sample.
export function secondReturnIntent(i, prior) {
    const repeat = i % 8 >= 4;
    const expected = repeat ? prior : prior === 'high' ? 'low' : 'high';
    return { repeat, expected, key: expected === 'low' ? 'Home' : 'End' };
}

export function classifySecondReturn(row, failures) {
    const { trace, requested } = row.reopened;
    const { repeat, expected, key } = row.secondReturn;
    const check = (ok, reason) => { if (!ok) failures.push(reason); return !!ok; };
    const closing = trace.find(e => e.step === 'closing');
    const tail = trace.slice(trace.indexOf(closing) + 1);
    const launcher = tail.find(e => e.step === 'focusin' && !e.modal);
    const keys = tail.filter(e => e.step === 'keydown');
    const [shift, tab, edit] = keys;
    const focus = tail.find(e => e.step === 'focusin' && e.listTarget === 0);
    const up = tail.find(e => e.step === 'keyup' && e.key === key && !e.modal);
    const page = tail.find(e => e.step === 'page-return'), last = tail.at(-1);
    const path = [closing, launcher, shift, tab, focus, edit, up, page, last];
    const ready = check(path.every((e, i) => e && (!i || trace.indexOf(e) > trace.indexOf(path[i - 1]))) &&
        keys.map(e => e.key).join() === ['Shift', 'Tab', key].join() &&
        [launcher, shift, tab].every(e => e.trusted && !e.modal && e.label === 'Larger priority choices' && e.button === e.label) && tab.shift &&
        [focus, edit, up].every(e => e.trusted && !e.modal && e.focus === 0 && e.listTarget === 0) &&
        !edit.shift && !up.shift && last.step === 'settled' && !last.modal && last.focus === 0 &&
        [launcher, shift, tab, focus, edit].every(e => e.rev === closing.rev && e.value === requested) &&
        !publications(trace, closing, edit).length, 'second native return');
    const states = {};
    for (const [name, event] of Object.entries({ launcher, focus, edit })) {
        const { live, markers } = selection(event, requested, 0);
        const paint = event?.densePaint ?? [];
        const visible = paint.find(p => p.name === requested)?.visible;
        const outlined = paint.filter(p => p.outlined).map(p => p.name).join() === requested;
        states[name] = !live ? 'stale' : !markers ? 'markers' : !visible || !outlined ? 'paint' : 'aligned';
        check(states[name] === 'aligned', 'second ' + name + ' selection');
    }
    const emitted = ready && publishedBetween(trace, edit, up, 0, expected);
    const silent = ready && !publications(trace, edit, up).length && up.rev === edit.rev && up.value === requested;
    check(repeat ? silent : emitted, repeat ? 'second redundant publication' : 'second missing publication');
    check(ready && selection(up, expected, 0).live, 'second dense keyup');
    check(publications(trace, closing, last).length === (repeat ? 0 : 2), 'second event count');
    return { states, ready, silent, emitted, lost: !repeat && silent, duplicate: repeat && emitted };
}
