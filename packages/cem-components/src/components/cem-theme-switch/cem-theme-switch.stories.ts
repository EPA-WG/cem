import { expect, userEvent, waitFor, within } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered, cemComponentDeclarationSource, createCemStoryRuntime } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-theme-switch.xhtml?raw';

const meta = preview.meta({
    component: 'cem-theme-switch',
    title: 'CEM Components/cem-theme-switch',
    globals: { cemTheme: 'light' },
    loaders: [async () => {
        for (const tag of ['cem-icon', 'cem-icon-button', 'cem-action', 'cem-menu-item', 'cem-menu', 'cem-dropdown']) await loadCemDeclaration(tag, await cemComponentDeclarationSource(tag));
        await loadCemDeclaration('cem-theme-switch', declarationSource); return {};
    }],
});

async function choose(host: HTMLElement, value: string): Promise<void> {
    await waitFor(() => expect(host.querySelector('[part=trigger] button')).not.toBeNull());
    await waitFor(() => expect(host.querySelectorAll('cem-menu cem-icon-button button')).toHaveLength(6));
    await userEvent.click(required(host, '[part=trigger] button'));
    await userEvent.click(required(host, `cem-icon-button[value="cem-theme-${value}"] button`));
    await whenCemRendered(host);
    await waitFor(() => expect(host).toHaveAttribute('data-theme', `cem-theme-${value}`));
}

export const ModesAndContrast = meta.story({
    render: () => `<cem-theme-switch storage-key="story-theme-modes"><label>Retained value <input data-retained value="Draft"></label></cem-theme-switch>`,
    beforeEach: () => { localStorage.removeItem('story-theme-modes'); },
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-theme-switch');
        await whenCemRendered(host);
        const retained = required<HTMLInputElement>(host, '[data-retained]');
        retained.value = 'Edited';
        await waitFor(() => expect(host.querySelectorAll('cem-menu cem-icon-button button')).toHaveLength(6));
        await expect(host.querySelector('cem-dropdown > [part=base] button')).toBeNull();
        await expect(required(host, 'cem-icon-button[part=trigger]')).toHaveAttribute('image', '◐');
        await expect(required(host, 'cem-icon-button[part=trigger]')).toHaveAttribute('variant', 'contextual');
        await expect(host).toHaveAttribute('data-theme', 'cem-theme-light');
        for (const [index, item] of [...host.querySelectorAll<HTMLElement>('cem-menu cem-icon-button')].entries()) {
            await expect(item).toHaveAttribute('align', 'start');
            await whenCemRendered(item);
            const icon = required(item, 'cem-icon');
            await whenCemRendered(icon);
            const glyph = required(icon, '[part=icon]');
            expect(glyph.textContent?.trim()).toBe(['☀', '☾', '☀', '☾', '▣', '◐'][index]);
            expect(parseFloat(getComputedStyle(glyph).fontSize)).toBeGreaterThan(parseFloat(getComputedStyle(required(item, 'button')).fontSize));
            await expect(required(item, 'button')).toHaveAttribute('role', 'menuitemradio');
            await expect(required(item, 'button')).not.toHaveAttribute('aria-pressed');
        }
        for (const mode of ['dark', 'contrast-light', 'contrast-dark', 'projector', 'native', 'light']) {
            await choose(host, mode);
            await waitFor(() => expect(localStorage.getItem('story-theme-modes')).toBe(`cem-theme-${mode}`));
            await expect(host.querySelector('[data-retained]')).toBe(retained);
            await expect(retained.value).toBe('Edited');
            const selected = required(host, `cem-icon-button[value="cem-theme-${mode}"]`);
            await waitFor(() => expect(selected).toHaveAttribute('selected'));
            await waitFor(() => expect(required(selected, 'button')).toHaveAttribute('aria-checked', 'true'));
            await expect(selected).toHaveAttribute('variant', 'contextual');
            await expect(getComputedStyle(required(selected, 'button')).boxShadow).not.toBe('none');
        }
    },
});

export const PresentationBackgrounds = meta.story({
    render: () => '<cem-theme-switch value="cem-theme-projector" storage-key="story-theme-presentation"><cem-action variant="primary">Continue</cem-action><cem-action variant="explicit" pending="true">Building</cem-action></cem-theme-switch>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-theme-switch');
        await whenCemRendered(host);
        for (const action of host.querySelectorAll<HTMLElement>('cem-action')) await whenCemRendered(action);
        await expect(host).toHaveAttribute('data-theme', 'cem-theme-projector');
        await expect(getComputedStyle(host).backgroundColor).toBe('rgb(255, 255, 255)');
        const normal = required(host, 'cem-action[variant="primary"] button');
        const pending = required(host, 'cem-action[pending] button');
        await expect(getComputedStyle(normal).backgroundColor).toBe('rgb(106, 27, 154)');
        await expect(getComputedStyle(normal).color).toBe('rgb(255, 255, 255)');
        await expect(getComputedStyle(pending).backgroundImage).toContain('linear-gradient');
        await expect(getComputedStyle(pending, '::before').display).toBe('none');
    },
});

export const IndependentScopes = meta.story({
    render: () => `<cem-theme-switch storage-key="story-theme-first" mode="dark" contrast="true"><p>First scope</p></cem-theme-switch><cem-theme-switch storage-key="story-theme-second"><p>Second scope</p></cem-theme-switch>`,
    beforeEach: () => { localStorage.removeItem('story-theme-first'); localStorage.removeItem('story-theme-second'); },
    play: async ({ canvasElement }) => {
        const [first, second] = [...canvasElement.querySelectorAll<HTMLElement>('cem-theme-switch')];
        for (const host of [first, second]) await whenCemRendered(host);
        await expect(first).toHaveAttribute('data-theme', 'cem-theme-contrast-dark');
        await choose(first, 'dark');
        await expect(second).toHaveAttribute('data-theme', 'cem-theme-light');
        first.remove();
        const restored = document.createElement('cem-theme-switch'); restored.setAttribute('storage-key', 'story-theme-first');
        canvasElement.append(restored); await whenCemRendered(restored);
        await waitFor(() => expect(restored).toHaveAttribute('data-theme', 'cem-theme-dark'));
    },
});

export const SavedSelection = meta.story({
    render: () => '<cem-theme-switch storage-key="story-theme-saved"></cem-theme-switch><cem-theme-switch storage-key="story-theme-invalid"></cem-theme-switch>',
    beforeEach: () => {
        localStorage.setItem('story-theme-saved', 'cem-theme-contrast-dark');
        localStorage.setItem('story-theme-invalid', 'unrecognized');
    },
    play: async ({ canvasElement }) => {
        const [saved, invalid] = [...canvasElement.querySelectorAll<HTMLElement>('cem-theme-switch')];
        await whenCemRendered(saved); await whenCemRendered(invalid);
        await waitFor(() => expect(saved).toHaveAttribute('data-theme', 'cem-theme-contrast-dark'));
        await expect(invalid).toHaveAttribute('data-theme', 'cem-theme-light');
    },
});

export const Keyboard = meta.story({
    parameters: { docs: { description: { story: 'Browser runner only. Verifies keyboard selection and native Escape dismissal with trigger focus restored.' } } },
    render: () => '<cem-theme-switch storage-key="story-theme-keyboard"></cem-theme-switch>',
    beforeEach: () => { localStorage.removeItem('story-theme-keyboard'); },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: nativeInput } = await import('vitest/browser');
        const host = required(canvasElement, 'cem-theme-switch'); await whenCemRendered(host);
        await waitFor(() => expect(host.querySelector('[part=trigger] button')).not.toBeNull());
        const trigger = required(host, '[part=trigger] button');
        await waitFor(() => expect(host.querySelectorAll('cem-menu cem-icon-button button')).toHaveLength(6));
        await nativeInput.click(trigger);
        await nativeInput.keyboard('{ArrowDown}{Enter}');
        await waitFor(() => expect(host).toHaveAttribute('data-theme', 'cem-theme-dark'));
        await nativeInput.click(trigger);
        await nativeInput.keyboard('{Escape}');
        await waitFor(() => {
            expect(trigger).toHaveFocus();
            expect(trigger).toHaveAttribute('aria-expanded', 'false');
        });
    },
});

export const ViewportMenu = meta.story({
    render: () => '<section style="position:fixed;inset-block-start:0;inset-inline-end:0"><cem-theme-switch storage-key="story-theme-viewport"></cem-theme-switch></section>',
    beforeEach: () => { localStorage.removeItem('story-theme-viewport'); },
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-theme-switch'); await whenCemRendered(host);
        await waitFor(() => expect(host.querySelectorAll('cem-menu button')).toHaveLength(6));
        await Promise.all([...host.querySelectorAll<HTMLElement>('cem-dropdown,cem-menu,cem-icon-button,cem-icon')].map(whenCemRendered));
        await userEvent.click(required(host, '[part=trigger] button'));
        const popup = required(host, 'cem-dropdown > [part=popup]');
        await waitFor(() => {
            const rect = popup.getBoundingClientRect();
            expect(rect.left).toBeGreaterThanOrEqual(0);
            expect(rect.right).toBeLessThanOrEqual(window.innerWidth);
            expect(rect.top).toBeGreaterThanOrEqual(0);
            expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight);
        });
        await userEvent.click(required(host, 'cem-icon-button[value="cem-theme-dark"] [part=glyph]'));
        await waitFor(() => expect(host).toHaveAttribute('data-theme', 'cem-theme-dark'));
    },
});

export const MenuIndicatorClearance = meta.story({
    render: () => '<p>Adjacent keyboard ring checks run in the browser test runner.</p>'
        + ['', '--cem-inset-control:20px;--cem-gap-related:18px', '--cem-inset-control:0px;--cem-gap-related:0px']
        .map((style, index) => `<section style="${style}"><cem-theme-switch storage-key="story-theme-menu-clearance-${index}"></cem-theme-switch></section>`).join(''),
    beforeEach: () => { for (let index = 0; index < 3; index++) localStorage.removeItem(`story-theme-menu-clearance-${index}`); },
    play: async ({ canvasElement }) => {
        for (const [index, host] of [...canvasElement.querySelectorAll<HTMLElement>('cem-theme-switch')].entries()) {
            await whenCemRendered(host);
            await waitFor(() => expect(host.querySelectorAll('cem-menu cem-icon-button button')).toHaveLength(6));
            await Promise.all([...host.querySelectorAll<HTMLElement>('cem-dropdown,cem-menu,cem-icon-button,cem-icon')].map(whenCemRendered));
            await userEvent.click(required(host, '[part=trigger] button'));
            const popup = required(host, 'cem-dropdown > [part=popup]');
            expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight + 1);
            const panel = popup.getBoundingClientRect();
            for (const button of host.querySelectorAll('cem-menu cem-icon-button button')) {
                const rect = button.getBoundingClientRect();
                expect(rect.top).toBeGreaterThanOrEqual(panel.top);
                expect(rect.bottom).toBeLessThanOrEqual(panel.bottom);
                const style = getComputedStyle(button);
                expect(required(button, '[part=icon]').getBoundingClientRect().left)
                    .toBeCloseTo(rect.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft), 0);
            }
            const selected = required(host, 'cem-menu cem-icon-button[selected] button');
            await expect(selected).toHaveAttribute('aria-checked', 'true');
            const style = getComputedStyle(selected);
            const ring = Math.max(...(style.boxShadow.match(/[\d.]+px/g) ?? []).map(parseFloat));
            expect(ring).toBeGreaterThan(0);
            const bounds = popup.getBoundingClientRect();
            const control = selected.getBoundingClientRect();
            expect(control.left - bounds.left).toBeGreaterThanOrEqual(ring);
            expect(bounds.right - control.right).toBeGreaterThanOrEqual(ring);
            expect(control.top - bounds.top).toBeGreaterThanOrEqual(ring);
            const next = required(host, 'cem-icon-button[value="cem-theme-dark"] button').getBoundingClientRect();
            expect(next.top - control.bottom).toBeGreaterThanOrEqual(ring);
            if (index === 1) {
                expect(control.left - bounds.left).toBeGreaterThanOrEqual(20);
                expect(next.top - control.bottom).toBeGreaterThanOrEqual(18);
            }
            await adjacentIndicators(host, selected, ring);
            await userEvent.click(required(host, '[part=trigger] button'));
        }
    },
});

export const SuperCompactMenuSurface = meta.story({
    parameters: { docs: { description: { story: 'Browser runner only. Verifies menu geometry and native keyboard dismissal across themes.' } } },
    render: () => ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].map(theme =>
        `<section data-cem-density="super-compact"><cem-theme-switch value="cem-theme-${theme}" storage-key="story-compact-menu-${theme}"></cem-theme-switch></section>`).join(''),
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { page, userEvent: nativeInput } = await import('vitest/browser');
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-theme-switch')];
        const triggers = page.getByRole('button', { name: 'Change theme', exact: true });
        for (const [index, host] of hosts.entries()) {
            await whenCemRendered(host);
            const dropdown = required(host, 'cem-dropdown');
            const triggerHost = required(host, 'cem-icon-button[part=trigger]');
            await Promise.all([dropdown, triggerHost].map(whenCemRendered));
            const trigger = required<HTMLButtonElement>(triggerHost, 'button');
            const popup = required(dropdown, '[part=popup]');
            await waitFor(() => expect(trigger.popoverTargetElement).toBe(popup));
            const triggerLocator = triggers.nth(index);
            expect(triggerLocator.element()).toBe(trigger);
            await triggerLocator.click();
            const menu = await waitFor(() => required(popup, 'cem-menu'));
            await whenCemRendered(menu);
            const items = [...menu.querySelectorAll<HTMLElement>('cem-icon-button')];
            await Promise.all(items.map(whenCemRendered));
            await Promise.all(items.map(item => whenCemRendered(required(item, 'cem-icon'))));
            const buttons = items.map(item => required(item, 'button'));
            expect(buttons).toHaveLength(6);
            await waitFor(() => expect(popup).toBeVisible());
            const expectSurface = () => {
                expect(getComputedStyle(popup).backgroundColor).toBe(getComputedStyle(host).backgroundColor);
                expect(getComputedStyle(popup).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
                expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight + 1);
                const bounds = popup.getBoundingClientRect();
                const selected = required(host, 'cem-menu cem-icon-button[selected] button');
                const ring = Math.max(...(getComputedStyle(selected).boxShadow.match(/[\d.]+px/g) ?? []).map(parseFloat));
                expect(ring).toBeGreaterThan(0);
                for (const [index, button] of buttons.entries()) {
                    const rect = button.getBoundingClientRect(), style = getComputedStyle(button);
                    expect(style.getPropertyValue('--cem-coupling-zone-min').trim()).toBe('0px');
                    expect(style.paddingBlockStart).toBe('0px');
                    expect(rect.left - bounds.left).toBeGreaterThanOrEqual(ring);
                    expect(bounds.right - rect.right).toBeGreaterThanOrEqual(ring);
                    expect(rect.top - bounds.top).toBeGreaterThanOrEqual(ring);
                    expect(bounds.bottom - rect.bottom).toBeGreaterThanOrEqual(ring);
                    if (index) expect(rect.top - buttons[index - 1].getBoundingClientRect().bottom).toBeGreaterThanOrEqual(2 * ring);
                }
            };
            expectSurface();
            const selected = required(host, 'cem-menu cem-icon-button[selected] button');
            selected.focus(); await nativeInput.keyboard('{ArrowDown}');
            const next = buttons[(buttons.indexOf(selected) + 1) % buttons.length];
            await waitFor(() => expect(next).toHaveFocus());
            expectSurface();
            host.style.setProperty('--cem-zebra-strip-size', '3px');
            expectSurface();
            host.style.setProperty('--cem-palette-comfort', 'rgb(31, 47, 63)');
            expect(getComputedStyle(popup).backgroundColor).toBe('rgb(31, 47, 63)');
            expectSurface();
            await nativeInput.keyboard('{Escape}');
            await waitFor(() => {
                expect(popup).not.toBeVisible();
                expect(trigger).toHaveFocus();
            });
        }
    },
});

async function adjacentIndicators(host: HTMLElement, selected: HTMLElement, ring: number): Promise<void> {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent: nativeInput } = await import('vitest/browser');
    selected.focus();
    await nativeInput.keyboard('{ArrowDown}');
    const focused = required(host, 'cem-icon-button[value="cem-theme-dark"] button');
    await expect(focused).toHaveFocus();
    const focusRing = Math.max(...(getComputedStyle(focused).boxShadow.match(/[\d.]+px/g) ?? []).map(parseFloat));
    expect(focusRing).toBeGreaterThan(0);
    expect(focused.getBoundingClientRect().top - selected.getBoundingClientRect().bottom).toBeGreaterThanOrEqual(ring + focusRing);
}

function required<T extends HTMLElement>(root: ParentNode, selector: string): T {
    const node = root.querySelector<T>(selector);
    if (!node) throw new Error(`Missing ${selector}`);
    return node;
}

export const NativeActivationThenThemeProjection = meta.story({
    parameters: { docs: { description: { story: 'Browser runner only. Checks native popover and dialog activation and retained theme projection.' } } },
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: nativeInput } = await import('vitest/browser');
        const root = required(canvasElement, 'section');
        for (const fallback of [false, true]) {
            const suffix = crypto.randomUUID();
            const actionTag = `action-${suffix}`, themeTag = `theme-${suffix}`;
            const { runtime, scope, declarationTag, declare } = createCemStoryRuntime(root, fallback);
            const actionSource = await cemComponentDeclarationSource('cem-action');
            const declarations = [await declare(actionSource, actionTag), await declare(declarationSource, themeTag)];
            const theme = document.createElement(themeTag); theme.setAttribute('mode', 'light'); theme.setAttribute('storage-key', `theme-${suffix}`);
            theme.innerHTML = `<template><cem-demo-element legend="Controlled selection"><template slot="source">
                <${declarationTag}><template type="text/cem-ml">
                {slice @name=choice | compact}
                {div @role=group @aria-label="Layout choice" |
                    {${actionTag} @selectable=true @selected={if datadom.slices.choice == "compact" { true } else { null }} @slice=choice @slice-event=click @slice-value="'compact'" | Compact}
                    {${actionTag} @selectable=true @selected={if datadom.slices.choice == "comfortable" { true } else { null }} @slice=choice @slice-event=click @slice-value="'comfortable'" | Comfortable}}
                </template></${declarationTag}>
                </template></cem-demo-element>
                <${actionTag} commandfor="popover-${suffix}" command="toggle-popover">Toggle details</${actionTag}>
                <div id="popover-${suffix}" popover="auto" role="dialog" aria-label="Details"><button type="button" popovertarget="popover-${suffix}" popovertargetaction="hide">Close details</button></div>
                <${actionTag} commandfor="dialog-${suffix}" command="show-modal">Open task</${actionTag}>
                <dialog id="dialog-${suffix}" aria-label="Task"><button type="button" commandfor="dialog-${suffix}" command="request-close">Close task</button></dialog></template>`;
            root.append(theme);
            try {
                await runtime.whenRenderSettled(theme);
                const card = required(theme, 'cem-demo-element');
                await (card as HTMLElement & { updateComplete: Promise<void> }).updateComplete;
                const declaration = required(card, `[slot=demo] ${declarationTag}`);
                await runtime.whenDeclarationSettled(declaration);
                const instance = required(card, '[data-cem-anonymous-instance]');
                await runtime.whenRenderSettled(instance);
                for (const action of theme.querySelectorAll<HTMLElement>(actionTag)) await runtime.whenRenderSettled(action);
                const group = required(card, '[aria-label="Layout choice"]');
                await userEvent.click(within(group).getByRole('button', { name: 'Comfortable' }));
                await runtime.whenRenderSettled(instance);
                await waitFor(() => expect(within(group).getByRole('button', { name: 'Comfortable' })).toHaveAttribute('aria-pressed', 'true'));
                const controls = within(theme);
                const popover = required(theme, '#popover-' + suffix);
                const dialog = required<HTMLDialogElement>(theme, '#dialog-' + suffix);
                const toggleDetails = controls.getByRole<HTMLButtonElement>('button', { name: 'Toggle details' });
                expect(toggleDetails.commandForElement).toBe(popover);
                await nativeInput.click(toggleDetails);
                await waitFor(() => expect(popover.matches(':popover-open')).toBe(true));
                await nativeInput.click(controls.getByRole('button', { name: 'Close details' }));
                await waitFor(() => expect(popover.matches(':popover-open')).toBe(false));
                await nativeInput.click(controls.getByRole('button', { name: 'Open task' }));
                await waitFor(() => expect(dialog.matches(':modal')).toBe(true));
                await nativeInput.click(controls.getByRole('button', { name: 'Close task' }));
                await waitFor(() => expect(dialog.open).toBe(false));
                for (const name of ['Dark', 'Native', 'Light']) {
                    await choose(theme, name.toLowerCase());
                    await runtime.whenRenderSettled(theme);
                    await expect(theme).toHaveAttribute('data-theme', `cem-theme-${name.toLowerCase()}`);
                    await expect(required(theme, 'cem-demo-element')).toBe(card);
                    await expect(required(card, `[slot=demo] ${declarationTag}`)).toBe(declaration);
                    await expect(required(card, '[data-cem-anonymous-instance]')).toBe(instance);
                    await expect(required(card, '[aria-label="Layout choice"]')).toBe(group);
                    await expect(runtime.snapshotInstance(instance).slices.choice).toBe('comfortable');
                    await expect(within(group).getByRole('button', { name: 'Comfortable' })).toHaveAttribute('aria-pressed', 'true');
                    await expect(within(group).getByRole('button', { name: 'Compact' })).toHaveAttribute('aria-pressed', 'false');
                }
            } finally { theme.remove(); declarations.forEach(declaration => declaration.remove()); scope.dispose(); }
        }
    },
});

export const InertPopupBeforeDropdownRegistration = meta.story({
    parameters: { docs: { description: { story: 'Browser runner only. Keeps closed choices inert until dropdown registration, without disturbing a native text selection.' } } },
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: nativeInput } = await import('vitest/browser');
        const root = required(canvasElement, 'section');
        for (const fallback of [false, true]) {
            const suffix = crypto.randomUUID(), popupTag = `popup-${suffix}`, themeTag = `theme-${suffix}`;
            const { runtime, scope, declare } = createCemStoryRuntime(root, fallback);
            const source = declarationSource
                .replace(/    \{cem-element @tag=cem-dropdown[^\n]*\n/, '')
                .replace('{cem-dropdown @part=menu', `{${popupTag} @part=menu`);
            const declarations = [await declare(source, themeTag)];
            const host = document.createElement(themeTag);
            host.setAttribute('storage-key', `inert-theme-${suffix}`);
            host.innerHTML = '<template><label>Retained draft <input value="Native draft"></label></template>';
            root.append(host);
            try {
                await runtime.whenRenderSettled(host);
                const pending = required(host, popupTag);
                const payload = required<HTMLTemplateElement>(pending, ':scope > template');
                expect(payload.content.querySelectorAll('cem-icon-button')).toHaveLength(6);
                expect(pending.querySelector('cem-menu')).toBeNull();
                expect(pending.querySelector('button')).toBeNull();
                const field = required<HTMLInputElement>(host, 'input');
                await nativeInput.click(field);
                await nativeInput.keyboard('{End}{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}');
                const selection = [field.selectionStart, field.selectionEnd];
                expect(selection[1]! - selection[0]!).toBe(3);
                declarations.push(await declare(await cemComponentDeclarationSource('cem-dropdown'), popupTag));
                await runtime.whenRenderSettled(pending);
                await waitFor(() => expect(pending.querySelectorAll('cem-menu button')).toHaveLength(6));
                expect(required(host, 'input')).toBe(field);
                expect(field.value).toBe('Native draft');
                expect([field.selectionStart, field.selectionEnd]).toEqual(selection);
                expect(field).toHaveFocus();
                expect(required(host, '[part=trigger]')).toHaveAttribute('title', 'Change theme');
                expect(required(pending, '[part=popup]')).not.toBeVisible();
                await choose(host, 'dark');
                expect(field.value).toBe('Native draft');
                expect([field.selectionStart, field.selectionEnd]).toEqual(selection);
                await waitFor(() => expect(required(host, '[part=trigger] button')).toHaveFocus());
                expect(required(pending, '[part=popup]')).not.toBeVisible();
            } finally {
                host.remove(); declarations.forEach(node => node.remove()); scope.dispose();
            }
        }
    },
});
