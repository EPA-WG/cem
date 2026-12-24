// Playwright response only. Keep the standalone Theme experiment separate
// from nested menu entry and from the case with no container at Enter.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export const menuModule = '/packages/cem-elements/dist/lib/composite-menu-capability.js';

const implementation = String.raw`
const handoffs = new WeakMap();
function rememberEmptyMenu(menu, panel, last) {
    const box = container(menu);
    if (!box || last || !panel.closest('cem-theme-switch') || !panel.matches(':popover-open') ||
        box.getAttribute('tabindex') !== '-1' || parentMenu(menu)) return box;
    handoffs.get(menu)?.cancel();
    const abort = new AbortController();
    const cancel = () => {
        abort.abort();
        handoffs.delete(menu);
    };
    handoffs.set(menu, { panel, box, cancel });
    box.addEventListener('blur', cancel, { signal: abort.signal });
    panel.addEventListener('beforetoggle', event => {
        if (event.target === panel && event.newState === 'closed') cancel();
    }, { signal: abort.signal });
    return box;
}
function transferEmptyMenu(host, box, first) {
    const request = handoffs.get(host);
    if (!request) return;
    request.cancel();
    const { panel } = request;
    if (request.box === box && box.ownerDocument.activeElement === box &&
        box.getAttribute('tabindex') === '-1' && box.closest('[part~=popup]') === panel &&
        panel.matches(':popover-open') && first.isConnected && box.contains(first)) {
        first.focus();
    }
}
`;

export async function handoffResponse() {
    const source = await readFile(new URL('../..' + menuModule, import.meta.url), 'utf8');
    const fallback = 'return items(menu).at(last ? -1 : 0) ?? container(menu) ?? undefined;';
    const removal = "if (candidates.length)\n            setAttribute(box, 'tabindex', null);";
    for (const anchor of [fallback, removal]) {
        assert.equal(source.split(anchor).length, 2, 'Expected one menu anchor: ' + anchor);
    }
    const body = source.replace(fallback,
        'return items(menu).at(last ? -1 : 0) ?? rememberEmptyMenu(menu, panel, last) ?? undefined;')
        .replace(removal, 'if (candidates.length) transferEmptyMenu(host, box, candidates[0]);\n        ' + removal);
    return { contentType: 'text/javascript', body: body + implementation };
}
