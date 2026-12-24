// Playwright-only extension to the standalone Theme handoff. The native
// binding still owns opening, dismissal and return focus.
export const deferredMenu = String.raw`
import { nativePopupBinding } from './native-popup-binding.js';
const deferredEntries = new WeakMap();

function deferMenuEntry(menu, panel, last) {
    const binding = nativePopupBinding(panel);
    if (last || !binding?.fixtureKeyActivation || !binding.open || container(menu) ||
        !panel.closest('cem-theme-switch') || binding.trigger !== panel.ownerDocument.activeElement) return;
    deferredEntries.get(menu)?.finish('cancelled');
    const abort = new AbortController();
    const finish = (type, target = binding.trigger) => {
        abort.abort();
        deferredEntries.delete(menu);
        window.traceMenuEntry(type, panel, target, false);
    };
    deferredEntries.set(menu, { panel, binding, finish });
    binding.trigger.addEventListener('blur', () => finish('cancelled'), { signal: abort.signal });
    panel.addEventListener('beforetoggle', event => {
        if (event.target === panel && event.newState === 'closed') finish('cancelled');
    }, { signal: abort.signal });
    window.traceMenuEntry('deferred', panel, binding.trigger, true);
}

function resolveMenuEntry(host, box, first) {
    const request = deferredEntries.get(host);
    if (!request) return;
    const { panel, binding, finish } = request;
    if (!binding.open || nativePopupBinding(panel) !== binding || binding.trigger !== host.ownerDocument.activeElement ||
        host.closest('[part~=popup]') !== panel || !host.isConnected || (request.box && request.box !== box)) {
        finish('cancelled');
        return;
    }
    request.box = box;
    if (!first || !first.isConnected || !box.contains(first)) return;
    finish('delivering', first);
    first.focus();
}
`;

// Distinguish the new trigger-to-item path from the existing empty-menu
// handoff and a normal opening with an already available item.
export function reviewDeferredEntry(untilEscape, closing, check) {
    const escape = untilEscape.at(-1);
    const events = untilEscape.concat(closing.slice(1));
    const requests = events.filter(e => e.type === 'deferred');
    const outcomes = events.filter(e => e.type === 'delivering' || e.type === 'cancelled');
    const moves = events.filter(e => e.type === 'focusin' && e.stack.includes('resolveMenuEntry'));
    const resolved = untilEscape.find(e => e.type === 'resolved');
    if (!requests.length) {
        check(!outcomes.length && !moves.length, 'unrequested deferred entry');
        check(!resolved || resolved.box || resolved.node || resolved.active !== resolved.trigger,
            'failed to retain a missing-container entry');
        return null;
    }
    const request = requests[0], outcome = outcomes[0];
    check(requests.length === 1 && !request.box && request.open && request.pending &&
        request.active === request.trigger && request.node === request.trigger &&
        resolved?.node === null, 'invalid deferred request');
    check(outcomes.length === 1 && outcome.at >= request.at && !outcome.pending &&
        outcome.panel === request.panel && outcome.host === request.host &&
        outcome.active === request.trigger, 'invalid deferred outcome');
    if (outcome?.type === 'cancelled') {
        check(!moves.length && !escape.count && escape.active === escape.trigger &&
            closing.includes(outcome), 'expected cancellation on early dismissal');
        return 'cancelled';
    }
    const [move] = moves;
    check(moves.length === 1 && outcome?.open && outcome.node === outcome.first && outcome.at <= move.at &&
        move.related === request.trigger && move.target === outcome.node && move.label === 'Light' &&
        move.open && move.connected && move.tabindex === '-1' && escape.active === move.target &&
        untilEscape.some(e => e.type === 'synchronized' && e.pending && e.node === move.target),
        'expected one deferred move from trigger to first eligible item');
    return 'delivered';
}
