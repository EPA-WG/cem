// Only served by the isolated Playwright review. Keep the earlier Theme
// experiment reproducible, including its premature requests under "none".
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { entryResponses } from './slider-menu-entry-trace.mjs';

export async function policyResponses() {
    const responses = await entryResponses();
    async function patch(file, replacements, extra = '') {
        const path = '/packages/cem-elements/dist/lib/' + file + '.js';
        let body = responses.get(path)?.body ?? await readFile(new URL('../..' + path, import.meta.url), 'utf8');
        for (const [anchor, replacement] of replacements) {
            assert.equal(body.split(anchor).length, 2, 'Expected one policy anchor: ' + anchor);
            body = body.replace(anchor, replacement);
        }
        responses.set(path, { contentType: 'text/javascript', body: body + extra });
    }
    // The existing resolver owns explicit references, diagnostics and autofocus.
    // Only evaluate the menu fallback when the resolver actually needs it.
    await patch('surface-references', [
        ['?? fallback ?? firstPopupControl(surface)', "?? (typeof fallback === 'function' ? fallback() : fallback) ?? firstPopupControl(surface)"],
    ]);
    await patch('popup-capability', [
        ['import { popupMenuEntry }', 'import { enterStandalone }'],
        ['focusSurface(host, panel, popupMenuEntry(panel, false))', 'enterStandalone(host, panel, false)'],
        ["focusSurface(host, state.panel, popupMenuEntry(state.panel, event.key === 'ArrowUp'))",
            "enterStandalone(host, state.panel, event.key === 'ArrowUp')"],
    ]);
    await patch('composite-menu-capability', [
        ['function popupMenuEntry(panel, last)', 'function popupMenuEntry(panel, last, empty)'],
        ['return items(menu).at(last ? -1 : 0) ?? container(menu) ?? undefined;',
            'return items(menu).at(last ? -1 : 0) ?? empty(menu);'],
        ['if (state.syncing)', 'if (!box) deliverStandalone(host, box, []);\n    if (state.syncing)'],
        ['enterWhenReady(host);', 'enterWhenReady(host);\n        deliverStandalone(host, box, candidates);'],
        ['disconnected(host) {', 'disconnected(host) {\n        pendingMenus.get(host)?.cancel();'],
    ], implementation);
    return responses;
}

const implementation = String.raw`
import { nativePopupBinding } from './native-popup-binding.js';
const pendingMenus = new WeakMap();
const pendingPanels = new WeakMap();

export function enterStandalone(host, panel, last) {
    pendingPanels.get(panel)?.cancel();
    let menu, box;
    focusSurface(host, panel, () => popupMenuEntry(panel, last, empty => {
        menu = empty;
        box = container(empty);
        return box ?? undefined;
    }));
    const binding = nativePopupBinding(panel);
    if (!menu || !binding?.open) return;
    const origin = box ?? binding.trigger;
    if (panel.ownerDocument.activeElement !== origin) return;

    const abort = new AbortController();
    const finish = (type, target) => {
        abort.abort();
        pendingMenus.delete(menu);
        pendingPanels.delete(panel);
        window.traceMenuEntry(type, panel, target, false);
    };
    const cancel = () => finish('cancelled', origin);
    pendingMenus.get(menu)?.cancel();
    const request = { binding, origin, box, last, cancel, finish };
    pendingMenus.set(menu, request);
    pendingPanels.set(panel, request);
    origin.addEventListener('blur', cancel, { signal: abort.signal });
    panel.addEventListener('beforetoggle', event => {
        if (event.target === panel && event.newState === 'closed') cancel();
    }, { signal: abort.signal });
    window.traceMenuEntry('deferred', panel, origin, true);
}

function deliverStandalone(menu, box, candidates) {
    const request = pendingMenus.get(menu);
    if (!request) return;
    const { binding, origin, last, cancel, finish } = request;
    const { panel, host, trigger } = binding;
    if (nativePopupBinding(panel) !== binding || !binding.open ||
        host.matches('[disabled],[hidden]') || trigger.matches(':disabled,[aria-disabled="true"]') ||
        !menu.isConnected || menu.closest('[part~=popup]') !== panel || parentMenu(menu) ||
        !enabled(menu) || menu.ownerDocument.activeElement !== origin ||
        (request.box && request.box !== box)) return cancel();
    request.box = box;
    const target = candidates.at(last ? -1 : 0);
    if (!target) return;
    if (!box.contains(target) || !surfaceElementAvailable(target) || !surfaceFocusTargetEligible(target))
        return cancel();
    finish('delivering', target);
    target.focus();
}
`;
