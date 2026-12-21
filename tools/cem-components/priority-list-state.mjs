const names = ['low', 'normal', 'high'];

export function selection(event, value, route = 1) {
    const list = event?.lists[route];
    const live = !!list && event.value === value && list.live === value &&
        names[list.index] === value && list.values.join() === value;
    const markers = !!list && list.selected.join() === value && list.active.join() === value && list.descendant === value;
    return { live, markers, aligned: live && markers };
}

export function inspectKey(event, value) {
    const paint = event?.paint ?? [];
    return { ...selection(event, value), delivered: !!event?.modal && event.route === 1 && event.focus === 1,
        outline: paint.filter(p => p.outlined).map(p => p.name).join() === value,
        visible: !!paint.find(p => p.name === value)?.visible };
}

export function publications(trace, from, to) {
    return trace.slice(trace.indexOf(from) + 1, trace.indexOf(to))
        .filter(e => e.step === 'input' || e.step === 'change');
}

export function publishedBetween(trace, from, to, route, value) {
    if (!from || !to || from.route !== route || from.modal !== (route === 1)) return false;
    const events = publications(trace, from, to);
    return events.map(e => e.step).join() === 'input,change' &&
        events.every(e => e.route === route && e.modal === from.modal && e.lists[route].live === value) &&
        to.rev === from.rev + 1 && to.value === value;
}
