import { expect, waitFor } from 'storybook/test';
import preview from '../../.storybook/preview.js';
import { CEM_COMPOSITE_MENU_CAPABILITY as menu, handleMenuKeydown } from './composite-menu-capability.js';
import { connectKeynav, disconnectKeynav } from './composite-navigation.js';

const meta = preview.meta({ title: 'Runtime/Composite menu deferred focus', parameters: { docs: { description: { component: 'Browser-runner-only: native keyboard entry and focus transfer when projected menu controls arrive later.' } } } });

async function deferredEntry(canvasElement: HTMLElement, last: boolean, leave: false | 'outside' | 'blur') {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    // An empty produced composite models a submenu whose projected controls
    // have not rendered yet. Native controls arrive through the same observer.
    canvasElement.innerHTML = '<section keynav><div part="composite"><div><button part="control" type="button">Open</button><section slot="submenu"><div part="composite"></div></section></div></div></section><button>Outside</button>';
    const root = canvasElement.querySelector<HTMLElement>('section')!;
    const panel = root.querySelector<HTMLElement>('[slot=submenu]')!;
    const box = panel.querySelector<HTMLElement>('[part=composite]')!;
    const trigger = root.querySelector<HTMLButtonElement>('button')!;
    const outside = canvasElement.querySelector<HTMLButtonElement>(':scope > button')!;
    for (const host of [root, panel]) { menu.connected!(host); connectKeynav(host, null, handleMenuKeydown); }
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
        for (const host of [panel, root]) { disconnectKeynav(host); menu.disconnected!(host); }
        canvasElement.replaceChildren();
    }
}

export const FirstItemArrives = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, false) });
export const LastItemArrives = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, true, false) });
export const OutsideFocusWins = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, 'outside') });
export const BlurCancelsEntry = meta.story({ render: () => '<section></section>', play: ({ canvasElement }) => deferredEntry(canvasElement, false, 'blur') });
