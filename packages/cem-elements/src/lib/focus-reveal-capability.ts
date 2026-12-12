import type { CemProducedElementBehavior } from './cem-elements.js';
import { revealFocusedControl } from './focus-reveal.js';

const owners = new WeakMap<HTMLElement, AbortController>();

/** Declaration opt-in for browser-focused descendants, including projected native controls. */
export const CEM_FOCUS_REVEAL_CAPABILITY: CemProducedElementBehavior = {
    connected(host) {
        if (owners.has(host)) return;
        const abort = new AbortController(); owners.set(host, abort);
        host.addEventListener('focus', event => {
            const control = event.target, view = host.ownerDocument.defaultView;
            if (!view || !(control instanceof view.HTMLElement) || control === host) return;
            // The nearest opted-in declaration owns nested focus, without duplicate work.
            for (let parent = control.parentElement; parent && parent !== host; parent = parent.parentElement) {
                if (owners.has(parent)) return;
            }
            view.requestAnimationFrame(() => {
                if (abort.signal.aborted || !host.isConnected || !host.contains(control)) return;
                revealFocusedControl(control, true);
            });
        }, { capture: true, signal: abort.signal });
    },
    disconnected(host) { owners.get(host)?.abort(); owners.delete(host); },
};
