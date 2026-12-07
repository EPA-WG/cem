import { expect, userEvent, waitFor } from 'storybook/test';
import preview, { loadCemDeclaration, loadCemComponent, whenCemRendered } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-dialog-shell.xhtml?raw';
function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
    const node = root.querySelector<T>(selector); if (!node) throw new Error(`Missing ${selector}`); return node;
}
const meta = preview.meta({ component: 'cem-dialog-shell', title: 'CEM Components/cem-dialog-shell', loaders: [async () => { await loadCemComponent('cem-action'); await loadCemDeclaration('cem-dialog-shell', declarationSource); return {}; }] });
export const NativeAlias = meta.story({
    render: () => '<section class="cem-theme-light"><cem-dialog-shell label="Shell task" trigger="Open shell" close-label="Done"><input autofocus aria-label="Value"></cem-dialog-shell></section>',
    play: async ({ canvasElement }) => {
        const host = required<HTMLElement>(canvasElement, 'cem-dialog-shell'); await whenCemRendered(host);
        const owner = required<HTMLDialogElement>(host, 'dialog'), trigger = required<HTMLButtonElement>(host, '[part=trigger]');
        expect(owner.querySelector('[part=heading]')?.textContent).toBe('Shell task'); expect(owner.open).toBe(false); expect(owner.hasAttribute('aria-modal')).toBe(false);
        await userEvent.click(trigger); await waitFor(() => expect(owner.open).toBe(true)); expect(owner.matches(':modal')).toBe(false); expect(owner).toHaveAccessibleName('Shell task');
        await userEvent.click(required<HTMLElement>(owner, '[part=close]')); expect(owner.open).toBe(false); expect(document.activeElement).toBe(trigger);
        host.setAttribute('mode', 'modal'); await whenCemRendered(host); await userEvent.click(trigger);
        await waitFor(() => expect(owner.matches(':modal')).toBe(true)); expect(host.querySelector('dialog')).toBe(owner);
        host.remove(); expect(owner.open).toBe(false); expect(host.querySelector('[part=trigger]')).toBeNull();
    },
});
export const OutsideFocusAndExplicitReturn = meta.story({
    render: () => '<section interaction-scope><cem-dialog-shell label="Nonmodal task" trigger="Open" close-label="Done" return-focus="@workflow"><input autofocus aria-label="Entry"></cem-dialog-shell><input aria-label="Outside draft" value="Retained draft"><button interaction-name="workflow">Workflow</button></section>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-dialog-shell'); await whenCemRendered(host);
        const owner = required<HTMLDialogElement>(host, 'dialog'), source = required(host, '[part=trigger]'), outside = required<HTMLInputElement>(canvasElement, 'section > input'), workflow = required(canvasElement, '[interaction-name=workflow]');
        await userEvent.click(source); outside.focus(); outside.setSelectionRange(2, 7); owner.close();
        await waitFor(() => expect(document.activeElement).toBe(outside));
        expect([outside.value, outside.selectionStart, outside.selectionEnd]).toEqual(['Retained draft', 2, 7]);
        await userEvent.click(source); await userEvent.click(required(owner, '[part=close]')); expect(document.activeElement).toBe(workflow);
        host.setAttribute('return-focus', 'none'); await whenCemRendered(host); await userEvent.click(source); outside.focus();
        let sharedFocus = 0;
        const focus = outside.focus.bind(outside);
        Object.defineProperty(outside, 'focus', { configurable: true, value: (options?: FocusOptions) => { sharedFocus++; focus(options); } });
        try {
            owner.close(); await new Promise<void>(resolve => requestAnimationFrame(() => resolve())); expect(sharedFocus).toBe(0);
        } finally { Reflect.deleteProperty(outside, 'focus'); }
        host.removeAttribute('return-focus'); await whenCemRendered(host); await userEvent.click(source); outside.focus(); host.remove();
        await waitFor(() => expect(document.activeElement).toBe(outside));
    },
});

export const KeyboardFallbackFocus = meta.story({
    render: () => '<section class="cem-theme-light"><cem-dialog-shell label="Keyboard task" trigger="Open task" mode="modal"><p>Read this task.</p></cem-dialog-shell></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        const host = required<HTMLElement>(canvasElement, 'cem-dialog-shell'); await whenCemRendered(host);
        const owner = required<HTMLDialogElement>(host, 'dialog'), source = required<HTMLButtonElement>(host, '[part=trigger]');
        source.focus(); await native.keyboard('{Enter}'); await waitFor(() => expect(owner.open).toBe(true));
        expect(document.activeElement).toBe(owner); expect(owner.matches(':focus-visible')).toBe(true);
        const style = getComputedStyle(owner);
        expect(style.outlineStyle).toBe('solid'); expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
        expect(host.hasAttribute('tabindex')).toBe(false); expect(owner.hasAttribute('tabindex')).toBe(false);
        await native.keyboard('{Escape}'); await waitFor(() => expect(owner.open).toBe(false)); expect(document.activeElement).toBe(source);
    },
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted keyboard entry, native fallback focus, token outline and Escape restoration.' } } },
});
export const ClosePoliciesAndCompatibility = meta.story({
    render: () => '<section><cem-dialog-shell label="Close policy" trigger="Open" close-label="Done"><input autofocus aria-label="Entry"></cem-dialog-shell></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        const host = required(canvasElement, 'cem-dialog-shell'); await whenCemRendered(host);
        const owner = required<HTMLDialogElement>(host, 'dialog'), source = required(host, '[part=trigger]');
        let veto = false, requests = 0;
        host.addEventListener('cem-before-close', event => { requests++; if (veto) event.preventDefault(); });
        try {
            for (const missingApi of [false, true]) for (const mode of ['nonmodal', 'modal']) for (const policy of ['none', 'closerequest', 'any']) {
                if (missingApi) Object.defineProperty(owner, 'requestClose', { configurable: true, value: undefined }); else Reflect.deleteProperty(owner, 'requestClose');
                host.setAttribute('mode', mode); host.setAttribute('closedby', policy); await whenCemRendered(host);
                expect(required(host, 'dialog')).toBe(owner); expect(owner.getAttribute('closedby')).toBe(policy);
                await userEvent.click(source); await waitFor(() => expect(owner.open).toBe(true));
                await native.keyboard('{Escape}');
                if (policy === 'none') expect(owner.open).toBe(true); else await waitFor(() => expect(owner.open).toBe(false));
                if (!owner.open) await userEvent.click(source);
                veto = true; const before = requests;
                await userEvent.click(required(owner, '[part=close]')); expect(owner.open).toBe(true); expect(requests).toBe(before + 1);
                veto = false; await userEvent.click(required(owner, '[part=close]'));
                await waitFor(() => expect(owner.open).toBe(false)); expect(document.activeElement).toBe(source);
            }
        } finally { Reflect.deleteProperty(owner, 'requestClose'); host.remove(); }
    },
    parameters: { docs: { description: { story: 'Browser-runner-only: alias parity for native policies, guarded close controls and missing requestClose compatibility.' } } },
});

export const ModalBackdropInheritance = meta.story({
    render: () => '<section style="--cem-scrim-color: rgb(8, 16, 24); --cem-scrim-opacity: 0.6"><cem-dialog-shell label="Modal paint" mode="modal" trigger="Open veil" close-label="Done"><input autofocus aria-label="Inside"></cem-dialog-shell></section>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-dialog-shell'); await whenCemRendered(host);
        const owner = required<HTMLDialogElement>(host, 'dialog'), source = required(host, '[part=trigger]');
        await userEvent.click(source); await waitFor(() => expect(owner.matches(':modal')).toBe(true));
        expect(getComputedStyle(owner, '::backdrop').backgroundColor).toBe('rgb(8, 16, 24)');
        expect(getComputedStyle(owner, '::backdrop').opacity).toBe('0.6');
        expect(getComputedStyle(owner).overscrollBehavior).toBe('contain');
        expect(getComputedStyle(owner, '::backdrop').overflow).toBe('hidden');
        await userEvent.click(required(owner, '[part=close]')); expect(document.activeElement).toBe(source);
        host.setAttribute('mode', 'nonmodal'); host.setAttribute('popover', 'manual'); await whenCemRendered(host);
        await userEvent.click(source); await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        expect(owner.matches(':modal')).toBe(false);
        expect(getComputedStyle(owner, '::backdrop').backgroundColor).toBe('rgba(0, 0, 0, 0)');
        expect(getComputedStyle(owner, '::backdrop').opacity).toBe('1');
        await userEvent.click(required(owner, '[part=close]'));
    },
});

export const CanonicalBodyCloseSpacing = meta.story({
    render: () => '<section class="cem-theme-light"></section>',
    play: async ({ canvasElement }) => {
        const root = required<HTMLElement>(canvasElement, 'section');
        for (const density of ['normal', 'compact', 'super-compact']) {
            root.setAttribute('data-cem-density', density);
            for (const presentation of ['nonmodal', 'modal', 'popover']) {
                for (const bodyMode of ['eager', 'template-eager', 'retain', 'dispose']) {
                    for (const projected of [false, 'native', 'provider']) {
                        const host = document.createElement('cem-dialog-shell');
                        host.setAttribute('label', 'Spacing task'); host.setAttribute('trigger', 'Open');
                        host.setAttribute('close-label', 'Done');
                        if (presentation === 'popover') host.setAttribute('popover', 'manual');
                        else host.setAttribute('mode', presentation);
                        const body = '<input aria-label="Draft" value="Initial" autofocus>';
                        const close = projected === 'provider' ? '<cem-action slot="close" label="Projected close"></cem-action>' : projected ? '<button slot="close" type="button">Projected close</button>' : '';
                        if (bodyMode === 'eager') host.innerHTML = body + close;
                        else {
                            host.setAttribute('materialize', bodyMode === 'template-eager' ? 'eager' : bodyMode);
                            host.innerHTML = `<template><template slot="body">${body}</template>${close}</template>`;
                        }
                        root.append(host); await whenCemRendered(host);
                        const owner = required<HTMLDialogElement>(host, 'dialog');
                        const source = required<HTMLElement>(host, '[part=trigger]');
                        const isOpen = () => owner.open || owner.matches(':popover-open');
                        await userEvent.click(source); await waitFor(() => expect(isOpen()).toBe(true));
                        const input = required<HTMLInputElement>(owner, 'input');
                        const control = required<HTMLElement>(owner, projected ? '[slot=close]' : '[part=close]');
                        if (projected === 'provider') await whenCemRendered(control);
                        const activation = projected === 'provider' ? required<HTMLElement>(control, 'button') : control;
                        control.setAttribute('hidden', ''); expect(getComputedStyle(control).display).toBe('none'); control.removeAttribute('hidden');
                        const initialHeight = activation.getBoundingClientRect().height;
                        for (const override of [null, '20px']) {
                            if (override) root.style.setProperty('--cem-gap-related', override);
                            else root.style.removeProperty('--cem-gap-related');
                            await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
                            const expected = override ? 20 : density === 'normal' ? 8 : 4;
                            expect(parseFloat(getComputedStyle(control).marginBlockStart)).toBe(expected);
                            expect(control.getBoundingClientRect().top - input.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(expected - .1);
                            expect(Math.abs(activation.getBoundingClientRect().height - initialHeight)).toBeLessThan(.1);
                            if (density === 'super-compact') expect(getComputedStyle(control).getPropertyValue('--cem-coupling-zone-min').trim()).toBe('0px');
                        }
                        root.style.removeProperty('--cem-gap-related');
                        input.value = 'Retained draft';
                        await userEvent.click(activation); await waitFor(() => expect(isOpen()).toBe(false));
                        expect(document.activeElement).toBe(source);
                        await userEvent.click(source); await waitFor(() => expect(isOpen()).toBe(true));
                        const reopened = required<HTMLInputElement>(owner, 'input');
                        if (bodyMode === 'dispose') { expect(reopened).not.toBe(input); expect(reopened.value).toBe('Initial'); }
                        else { expect(reopened).toBe(input); expect(reopened.value).toBe('Retained draft'); }
                        await userEvent.click(activation); host.remove();
                    }
                }
            }
        }
    },
});
