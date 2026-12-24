import { expect, waitFor } from 'storybook/test';
import type { CemProducedElementBehaviorContext } from './cem-elements.js';
import preview, { storybookCemRuntime } from '../../.storybook/preview.js';
import { CEM_ACTION_CONTROL_CAPABILITY as action } from './action-control-capability.js';
import { CEM_POPUP_CAPABILITY as popup } from './popup-capability.js';
import { CEM_COMPOSITE_MENU_CAPABILITY as menu, handleMenuKeydown } from './composite-menu-capability.js';
import { connectKeynav, disconnectKeynav } from './composite-navigation.js';

const meta = preview.meta({ title: 'Runtime/Composite menu deferred focus', parameters: { docs: { description: { component: 'Browser-runner-only: native keyboard entry and focus transfer when projected menu controls arrive later.' } } } });

// These fixtures exercise live interaction adapters without a declaration render.
function interactionContext(): CemProducedElementBehaviorContext {
    const unexpectedRender = (): never => { throw new Error('Unexpected declaration render during menu interaction'); };
    return {
        runtime: storybookCemRuntime(), payloadContract: null, internals: null,
        snapshot: unexpectedRender, requestRender: unexpectedRender, setSlices: unexpectedRender,
    };
}

async function deferredEntry(canvasElement: HTMLElement, last: boolean, leave: false | 'outside' | 'blur') {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    const context = interactionContext();
    // An empty produced composite models a submenu whose projected controls
    // have not rendered yet. Native controls arrive through the same observer.
    canvasElement.innerHTML = '<section keynav><div part="composite"><div><button part="control" type="button">Open</button><section slot="submenu"><div part="composite"></div></section></div></div></section><button>Outside</button>';
    const root = canvasElement.querySelector<HTMLElement>('section')!;
    const panel = root.querySelector<HTMLElement>('[slot=submenu]')!;
    const box = panel.querySelector<HTMLElement>('[part=composite]')!;
    const trigger = root.querySelector<HTMLButtonElement>('button')!;
    const outside = canvasElement.querySelector<HTMLButtonElement>(':scope > button')!;
    for (const host of [root, panel]) { menu.connected!(host, context); connectKeynav(host, null, handleMenuKeydown); }
    try {
        trigger.focus(); await userEvent.keyboard(last ? '{ArrowUp}' : '{ArrowDown}');
        expect(panel.matches(':popover-open')).toBe(true);
        expect(document.activeElement).toBe(box);
        if (leave === 'outside') outside.focus();
        else if (leave === 'blur') box.blur();
        const first = document.createElement('button'), final = document.createElement('button');
        first.type = final.type = 'button'; first.textContent = 'First'; final.textContent = 'Last';
        box.append(first, final);
        await waitFor(() => expect(box.hasAttribute('tabindex')).toBe(false));
        expect(document.activeElement).toBe(leave === 'outside' ? outside : leave === 'blur' ? document.body : last ? final : first);
        if (!leave) {
            await userEvent.keyboard('{Escape}');
            await waitFor(() => expect(document.activeElement).toBe(trigger));
            expect(panel.matches(':popover-open')).toBe(false);
        }
    } finally {
        for (const host of [panel, root]) { disconnectKeynav(host); menu.disconnected!(host, context); }
        canvasElement.replaceChildren();
    }
}

export const FirstItemArrives = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, false) });
export const LastItemArrives = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, true, false) });
export const OutsideFocusWins = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, 'outside') });
export const BlurCancelsEntry = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, 'blur') });

type StandaloneCase = 'ready' | 'delayed' | 'missing' | 'blur' | 'none' | 'replace' | 'escape';

async function standaloneEntry(canvas: HTMLElement, scenario: StandaloneCase) {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    const context = interactionContext();
    canvas.innerHTML = '<section open="false"><div part="base"><button type="button">Open</button></div>' +
        '<aside part="popup"><section keynav="on" direction="column"></section></aside></section>';
    const host = canvas.querySelector('section')!, trigger = host.querySelector('button')!;
    const panel = host.querySelector('aside')!, list = panel.querySelector('section')!;
    const box = document.createElement('div');
    box.setAttribute('part', 'composite');
    const first = document.createElement('button');
    first.type = 'button';
    first.setAttribute('aria-disabled', 'true');
    const owner = document.createElement('span');
    owner.setAttribute('disabled', '');
    owner.setAttribute('href', '#blocked');
    owner.innerHTML = '<a part="control" aria-disabled="true">Unavailable</a>';
    const link = owner.querySelector('a')!;
    const moves: Element[] = [];
    list.addEventListener('focusin', event => moves.push(event.target as Element));
    if (scenario !== 'missing') list.append(box);
    if (scenario === 'ready') box.append(first, owner);
    if (scenario === 'none') host.setAttribute('focus-target', 'none');
    action.connected!(owner, context);
    menu.connected!(list, context);
    connectKeynav(list, null, handleMenuKeydown);
    menu.rendered!(list, context);
    popup.connected!(host, context);
    popup.rendered!(host, context);
    try {
        trigger.focus();
        await userEvent.keyboard(scenario === 'delayed' ? '{ArrowUp}' : '{Enter}');
        await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));
        if (scenario !== 'ready') {
            const keepTrigger = scenario === 'missing' || scenario === 'none';
            expect(document.activeElement).toBe(keepTrigger ? trigger : box);
            if (scenario === 'escape') {
                await userEvent.keyboard('{Escape}');
                await waitFor(() => expect(panel.matches(':popover-open')).toBe(false));
            }
            if (scenario === 'blur') { box.blur(); box.focus(); }
            if (scenario === 'missing') list.append(box);
            if (scenario === 'replace') list.replaceChildren(box.cloneNode());
            list.firstElementChild!.append(first, owner);
            await waitFor(() => expect(link.getAttribute('role')).toBe('menuitem'));
        }
        const target = scenario === 'delayed' ? link : first;
        if (['blur', 'none', 'escape', 'replace'].includes(scenario)) {
            expect(moves.filter(node => node === first || node === link)).toEqual([]);
            if (scenario === 'escape' || scenario === 'none') expect(document.activeElement).toBe(trigger);
            return;
        }
        expect(document.activeElement).toBe(target);
        expect(moves.filter(node => node === first || node === link)).toEqual([target]);
        const late = document.createElement('button');
        list.firstElementChild!.append(late);
        await waitFor(() => expect(late.getAttribute('role')).toBe('menuitem'));
        expect(document.activeElement).toBe(target);
        let invoked = false;
        target.addEventListener('click', () => { invoked = true; });
        await userEvent.keyboard('{Enter} ');
        expect(invoked).toBe(false);
        expect(panel.matches(':popover-open')).toBe(true);
        expect(link.hasAttribute('href')).toBe(false);
        expect(document.activeElement).toBe(target);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(document.activeElement).toBe(trigger));
        expect(panel.matches(':popover-open')).toBe(false);
    } finally {
        popup.disconnected!(host, context);
        disconnectKeynav(list);
        menu.disconnected!(list, context);
        action.disconnected!(owner, context);
        canvas.replaceChildren();
    }
}

export const StandaloneDisabledButton = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'ready') });
export const StandaloneDisabledLinkLast = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'delayed') });
export const StandaloneContainerArrives = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'missing') });
export const StandaloneBlurCancels = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'blur') });
export const StandaloneNoEntry = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'none') });
export const StandaloneContainerReplaced = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'replace') });
export const StandaloneEscapeCancels = meta.story({ render: () => '', play: ({ canvasElement }) => standaloneEntry(canvasElement, 'escape') });
