import { expect, within } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered, storybookCemRuntime } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-menu-item.xhtml?raw';

const meta = preview.meta({
    component: 'cem-menu-item',
    title: 'CEM Components/cem-menu-item',
    loaders: [async () => {
        await loadCemDeclaration('cem-menu-item', declarationSource);
        const menuDeclarationSource = await (await fetch(new URL('../cem-menu/cem-menu.xhtml', import.meta.url))).text();
        await loadCemDeclaration('cem-menu', menuDeclarationSource.replace('tag="cem-menu"', 'tag="cem-menu" xml:base="/packages/cem-components/src/components/cem-menu/cem-menu.xhtml"'));
        return {};
    }],
});

export const AllAttributes = meta.story({
    render: () => '<section class="cem-theme-light"><cem-menu-item></cem-menu-item></section>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector('cem-menu-item') as HTMLElement;
        await whenCemRendered(host);
        const button = within(host).getByRole('button', { name: 'Menu item' }) as HTMLButtonElement;
        expect(button.type).toBe('button');
        expect(button.getAttribute('part')).toBe('control');
        expect(button.disabled).toBe(false);
        expect(button.hasAttribute('aria-expanded')).toBe(false);
        const runtime = storybookCemRuntime();
        expect(button.hasAttribute('aria-disabled')).toBe(false);
        expect(runtime.diagnosticsFor(host)).toEqual([]);
        for (const value of ['true', 'false', 'true', null]) {
            if (value === null) host.removeAttribute('aria-disabled');
            else host.setAttribute('aria-disabled', value);
            await whenCemRendered(host);
            expect(host.querySelector('button')).toBe(button);
            expect(button.getAttribute('aria-disabled')).toBe(value === 'true' ? 'true' : null);
            expect(button.disabled).toBe(false);
            expect(runtime.diagnosticsFor(host)).toEqual([]);
        }
        host.setAttribute('label', 'Open settings');
        await whenCemRendered(host);
        expect(within(host).getByRole('button', { name: 'Open settings' })).toBe(button);
        host.removeAttribute('label');
        await whenCemRendered(host);
        expect(within(host).getByRole('button', { name: 'Menu item' })).toBe(button);
        for (const value of ['', 'false', 'true']) {
            host.setAttribute('disabled', value);
            await whenCemRendered(host);
            expect(button.disabled).toBe(true);
            expect(button.hasAttribute('aria-disabled')).toBe(false);
            expect(runtime.diagnosticsFor(host)).toEqual([]);
        }
        host.removeAttribute('disabled');
        for (const value of ['false', 'true']) {
            host.setAttribute('expanded', value);
            await whenCemRendered(host);
            expect(button.getAttribute('aria-expanded')).toBe(value);
        }
        host.removeAttribute('expanded');
        host.setAttribute('class', 'consumer-class');
        await whenCemRendered(host);
        expect(button.disabled).toBe(false);
        expect(button.hasAttribute('aria-expanded')).toBe(false);
        expect(host.classList.contains('consumer-class')).toBe(true);
        host.hidden = true;
        await whenCemRendered(host);
        expect(getComputedStyle(host).display).toBe('none');
        host.hidden = false;
        await whenCemRendered(host);
        expect(getComputedStyle(host).display).not.toBe('none');
        expect(host.querySelector('button')).toBe(button);
        expect(host.querySelector('style')).toBeNull();
    },
});

export const NativeActivation = meta.story({
    render: () => '<section class="cem-theme-light"><p>Trusted pointer and keyboard checks run in the browser test runner.</p><cem-menu-item label="Run command"></cem-menu-item></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const host = canvasElement.querySelector('cem-menu-item') as HTMLElement;
        await whenCemRendered(host);
        const button = host.querySelector('button') as HTMLButtonElement;
        const runtime = storybookCemRuntime();
        const clicks: boolean[] = [];
        button.addEventListener('click', event => clicks.push(event.isTrusted));
        await userEvent.click(button);
        await whenCemRendered(host);
        expect(runtime.snapshotInstance(host).eventPayloads.selected).toMatchObject({ type: 'click', revision: 1, target: { tag: 'button' }, currentTarget: { tag: 'button' } });
        const before = runtime.snapshotInstance(host);
        await userEvent.keyboard('[Space>]');
        expect(runtime.snapshotInstance(host).eventPayloads).toEqual(before.eventPayloads);
        await userEvent.keyboard('[/Space]');
        await whenCemRendered(host);
        await userEvent.keyboard('{Enter}');
        await whenCemRendered(host);
        expect(clicks).toEqual([true, true, true]);
        expect(runtime.snapshotInstance(host).slices.selected).toBe('click');
        expect(runtime.snapshotInstance(host).eventPayloads.selected).toMatchObject({ revision: 3, target: { tag: 'button' } });
        expect(button.hasAttribute('aria-pressed')).toBe(false);
        host.setAttribute('disabled', '');
        await whenCemRendered(host);
        button.click();
        expect(clicks).toHaveLength(3);
        expect(host.querySelector('button')).toBe(button);
    },
});

const submenuExample = `<cem-menu keynav aria-label="Commands">
    <cem-menu-item label="File"><cem-menu slot="submenu">
        <cem-menu-item label="New"></cem-menu-item>
        <cem-menu-item label="More"><cem-menu slot="submenu"><cem-menu-item label="Deep command"></cem-menu-item></cem-menu></cem-menu-item>
    </cem-menu></cem-menu-item>
    <cem-menu-item label="Edit"><cem-menu slot="submenu"><cem-menu-item label="Copy"></cem-menu-item></cem-menu></cem-menu-item>
    <cem-menu-item label="Unavailable" disabled><cem-menu slot="submenu"><cem-menu-item label="Blocked command"></cem-menu-item></cem-menu></cem-menu-item>
</cem-menu>`;

async function settleSubmenus(root: HTMLElement) {
    for (let pass = 0; pass < 4; pass++) {
        await Promise.all(Array.from(root.querySelectorAll<HTMLElement>('cem-menu,cem-menu-item'), whenCemRendered));
        await new Promise(resolve => setTimeout(resolve, 20));
    }
}
function menuTrigger(root: ParentNode, label: string): HTMLButtonElement {
    const control = root.querySelector<HTMLButtonElement>(`cem-menu-item[label="${label}"] > button`);
    if (!control) throw new Error(`Missing ${label} menu trigger`);
    return control;
}
function expectSubmenuContour(control: HTMLButtonElement, open: boolean) {
    expect(control.getAttribute('aria-expanded')).toBe(String(open));
    expect(control.hasAttribute('aria-selected')).toBe(false);
    expect(control.hasAttribute('aria-pressed')).toBe(false);
    const contour = getComputedStyle(control, '::before');
    expect(contour.content).toBe(open ? '""' : 'none');
    if (open) {
        expect(contour.boxShadow).not.toBe('none');
        expect(contour.pointerEvents).toBe('none');
    }
}

export const OpenSubmenuSelection = meta.story({
    render: () => `<section class="cem-theme-light"><p>Trusted nested-menu checks run in the browser test runner.</p>${submenuExample}<button style="margin-block-start:20rem">Outside</button><cem-menu-item expanded="true" label="Standalone"></cem-menu-item></section>`,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent, page } = await import('vitest/browser');
        await settleSubmenus(canvasElement);
        const file = menuTrigger(canvasElement, 'File'), more = menuTrigger(canvasElement, 'More'), edit = menuTrigger(canvasElement, 'Edit');
        expectSubmenuContour(file, false);
        expect(getComputedStyle(menuTrigger(canvasElement, 'Standalone'), '::before').content).toBe('none');
        file.focus(); await userEvent.keyboard('{ArrowDown}');
        expectSubmenuContour(file, true); expect(document.activeElement).toBe(menuTrigger(canvasElement, 'New'));
        const panel = file.parentElement!.querySelector<HTMLElement>('cem-menu');
        expect(panel?.style.getPropertyValue('position-anchor')).toMatch(/^--cem-surface-/);
        expect(panel?.style.left).toBe('auto');
        await userEvent.keyboard('{ArrowDown}{ArrowRight}');
        expectSubmenuContour(file, true); expectSubmenuContour(more, true);
        expect(document.activeElement).toBe(menuTrigger(canvasElement, 'Deep command'));
        await userEvent.keyboard('{Escape}'); expectSubmenuContour(more, false); expectSubmenuContour(file, true);
        await userEvent.keyboard('{Escape}'); expectSubmenuContour(file, false);
        await page.getByRole('menuitem', { name: 'File', exact: true }).click(); expectSubmenuContour(file, true);
        await page.getByRole('menuitem', { name: 'Edit', exact: true }).click(); expectSubmenuContour(file, false); expectSubmenuContour(edit, true);
        await userEvent.keyboard('{Enter}'); expectSubmenuContour(edit, false);
        await page.getByRole('menuitem', { name: 'File', exact: true }).click(); await userEvent.click(canvasElement.querySelector('section > button')!);
        expectSubmenuContour(file, false);
        file.focus(); await userEvent.keyboard('{ArrowDown}{Tab}'); expectSubmenuContour(file, false);
        const unavailable = menuTrigger(canvasElement, 'Unavailable');
        unavailable.click(); expectSubmenuContour(unavailable, false);
        await page.getByRole('menuitem', { name: 'File', exact: true }).click();
        file.parentElement!.setAttribute('disabled', ''); await whenCemRendered(file.parentElement!);
        expectSubmenuContour(file, false); expect(file.disabled).toBe(true);
    },
});

export const OpenSubmenuThemes = meta.story({
    render: () => `<section class="cem-theme-light"><p>Trusted six-theme and forced-color checks run in the browser test runner.</p>${submenuExample}</section>`,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent, cdp, page } = await import('vitest/browser');
        await settleSubmenus(canvasElement);
        const container = canvasElement.querySelector('section')!;
        const file = menuTrigger(canvasElement, 'File');
        for (const theme of ['light', 'dark', 'projector', 'contrast-light', 'contrast-dark', 'native']) {
            container.className = `cem-theme-${theme}`;
            file.focus(); await userEvent.keyboard('{ArrowDown}'); expectSubmenuContour(file, true);
            const shadow = splitTopLevel(getComputedStyle(file, '::before').boxShadow)[0];
            expect(paintedColor(shadow.slice(0, shadow.indexOf(')') + 1))).toBe(resolveTokenColor(file, '--cem-zebra-color-1'));
            const bounds = file.getBoundingClientRect();
            await page.getByRole('menuitem', { name: 'File', exact: true }).hover(); expectSubmenuContour(file, true);
            expectPaintedColorToResolveFromToken(paintedColor(getComputedStyle(file).backgroundColor), file, '--cem-action-contextual-hover-background');
            const down = nextTrustedPointerDown(file), click = page.getByRole('menuitem', { name: 'File', exact: true }).click({ delay: 200 });
            await eventBeforeInteractionCompletes(down, click, 'pointerdown');
            expectSubmenuContour(file, true);
            expectPaintedColorToResolveFromToken(paintedColor(getComputedStyle(file).backgroundColor), file, '--cem-action-contextual-active-background');
            await click; expectSubmenuContour(file, false);
            expect(file.getBoundingClientRect().height).toBe(bounds.height);
        }
        // Theme focus-within rules own their state colors on the item host.
        // An owner override is inherited by its native control and contour.
        file.parentElement!.style.setProperty('--cem-zebra-color-1', 'rgb(12, 34, 56)');
        container.style.setProperty('--cem-zebra-strip-size', '3px');
        container.style.setProperty('--cem-stroke-selected', '4px');
        container.style.setProperty('--cem-stroke-indicator-offset', '2px');
        file.focus(); await userEvent.keyboard('{ArrowDown}'); expectSubmenuContour(file, true);
        expect(getComputedStyle(file, '::before').boxShadow).toContain('rgb(12, 34, 56) 0px 0px 0px 3px');
        expect(getComputedStyle(file, '::before').top).toBe('9px');
        await userEvent.keyboard('{Escape}');
        await cdp().send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
        try {
            file.focus(); await userEvent.keyboard('{ArrowDown}');
            const contour = getComputedStyle(file, '::before');
            expect(contour.content).toBe('""'); expect(contour.boxShadow).toBe('none');
            expect(contour.borderTopStyle).toBe('solid'); expect(contour.borderTopWidth).toBe('4px');
            expect(contour.forcedColorAdjust).toBe('auto');
            expect(contour.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
            await userEvent.keyboard('{Escape}'); expect(getComputedStyle(file, '::before').content).toBe('none');
        } finally { await cdp().send('Emulation.setEmulatedMedia', { features: [] }); }
    },
});

export const ProjectedContent = meta.story({
    render: () => '<section class="cem-theme-light"><cem-menu-item label="Accessible command"><span data-content="projected">Projected command</span></cem-menu-item></section>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector('cem-menu-item') as HTMLElement;
        await whenCemRendered(host);
        const button = within(host).getByRole('button', { name: 'Projected command' });
        expect(button.querySelector('[data-content="projected"]')?.textContent).toBe('Projected command');
        expect(host.shadowRoot).toBeNull();
    },
});

export const Hover = meta.story({
    render: () => `
            <section class="cem-theme-light">
                <cem-menu-item>Open menu</cem-menu-item>
                <cem-menu-item disabled>Disabled menu</cem-menu-item>
            </section>
        `,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const runtime = storybookCemRuntime();
        await Promise.all(Array.from(canvasElement.querySelectorAll<HTMLElement>('cem-menu-item'), whenCemRendered));
        const harness = {
            root: canvasElement,
            query<T extends Element>(selector: string): T {
                const node = canvasElement.querySelector<T>(selector);
                if (!node) throw new Error(`Missing ${selector}`);
                return node;
            },
        };
        const actionCases = [
            {
                host: harness.query<HTMLElement>('cem-menu-item:not([disabled])'),
                button: harness.query<HTMLButtonElement>('cem-menu-item:not([disabled]) button'),
                name: 'Open menu',
                role: null,
                tokens: {
                    defaultBackground: '--cem-action-contextual-default-background',
                    defaultText: '--cem-action-contextual-default-text',
                    hoverBackground: '--cem-action-contextual-hover-background',
                    hoverText: '--cem-action-contextual-hover-text',
                },
            },
        ] as const;
        const disabledCases = [
            {
                host: harness.query<HTMLElement>('cem-menu-item[disabled]'),
                button: harness.query<HTMLButtonElement>('cem-menu-item[disabled] button'),
                name: 'Disabled menu',
                role: null,
                tokens: actionCases[0].tokens,
            },
        ] as const;
        const activationEvents: string[] = [];
        for (const eventName of ['click', 'input', 'change', 'cem-loaded', 'cem-error', 'cem-cancel']) {
            harness.root.addEventListener(eventName, () => activationEvents.push(eventName));
        }

        assertStateHostsRendered(harness.root, 'cem-menu-item');

        for (const actionCase of actionCases) {
            const { button, host, name, role, tokens } = actionCase;
            expect(button.type).toBe('button');
            expect(button.disabled).toBe(false);
            expect(button.getAttribute('role')).toBe(role);
            expect(assertAccessibleName(button, name)).toBe(name);
            await assertFocusVisible(button);

            const baseline = captureActionState(runtime, host, button);
            expect(baseline.backgroundColor).toBe(resolveTokenColor(button, tokens.defaultBackground));
            expect(baseline.color).toBe(resolveTokenColor(button, tokens.defaultText));

            await userEvent.hover(button);
            await nextRenderFrame();

            const hovered = captureActionState(runtime, host, button);
            expect(hovered.backgroundColor).toBe(resolveTokenColor(button, tokens.hoverBackground));
            expect(hovered.color).toBe(resolveTokenColor(button, tokens.hoverText));
            expect(hovered.backgroundColor).not.toBe(baseline.backgroundColor);
            expectActionStructureAndGeometry(hovered, baseline);
            expect(hovered.focusTreatment).toEqual(baseline.focusTreatment);
            expect(document.activeElement).toBe(button);

            await userEvent.unhover(button);
            await nextRenderFrame();

            const restored = captureActionState(runtime, host, button);
            expect(restored.backgroundColor).toBe(baseline.backgroundColor);
            expect(restored.color).toBe(baseline.color);
            expectActionStructureAndGeometry(restored, baseline);
            expect(restored.focusTreatment).toEqual(baseline.focusTreatment);
            expect(document.activeElement).toBe(button);
        }

        for (const actionCase of disabledCases) {
            const { button, host, name, role, tokens } = actionCase;
            expect(button.type).toBe('button');
            expect(button.disabled).toBe(true);
            expect(button.getAttribute('role')).toBe(role);
            expect(assertAccessibleName(button, name)).toBe(name);

            const focusOwner = document.activeElement;
            button.focus();
            expect(document.activeElement).toBe(focusOwner);

            const baseline = captureActionState(runtime, host, button);
            expect(baseline.backgroundColor).toBe(resolveTokenColor(button, tokens.defaultBackground));
            expect(baseline.color).toBe(resolveTokenColor(button, tokens.defaultText));
            expect(baseline.backgroundColor).not.toBe(resolveTokenColor(button, tokens.hoverBackground));

            await userEvent.hover(button);
            await nextRenderFrame();

            const hovered = captureActionState(runtime, host, button);
            expect(hovered.backgroundColor).toBe(baseline.backgroundColor);
            expect(hovered.color).toBe(baseline.color);
            expectActionStructureAndGeometry(hovered, baseline);
            expect(document.activeElement).toBe(focusOwner);

            await userEvent.unhover(button);
            await nextRenderFrame();

            const restored = captureActionState(runtime, host, button);
            expect(restored.backgroundColor).toBe(baseline.backgroundColor);
            expect(restored.color).toBe(baseline.color);
            expectActionStructureAndGeometry(restored, baseline);
            expect(document.activeElement).toBe(focusOwner);
        }

        expect(activationEvents).toEqual([]);
        expect(() => assertAriaReferenceIntegrity(harness.root)).not.toThrow();
    },
});

export const Active = meta.story({
    render: () => `
            <section class="cem-theme-light">
                <cem-menu-item>Open menu</cem-menu-item>
                <cem-menu-item disabled>Disabled menu</cem-menu-item>
            </section>
        `,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const runtime = storybookCemRuntime();
        await Promise.all(Array.from(canvasElement.querySelectorAll<HTMLElement>('cem-menu-item'), whenCemRendered));
        const harness = {
            root: canvasElement,
            query<T extends Element>(selector: string): T {
                const node = canvasElement.querySelector<T>(selector);
                if (!node) throw new Error(`Missing ${selector}`);
                return node;
            },
        };
        const actionCases = [
            {
                host: harness.query<HTMLElement>('cem-menu-item:not([disabled])'),
                button: harness.query<HTMLButtonElement>('cem-menu-item:not([disabled]) button'),
                name: 'Open menu',
                role: null,
                slice: 'selected',
                targetTag: 'button',
                tokens: {
                    activeBackground: '--cem-action-contextual-active-background',
                    activeText: '--cem-action-contextual-active-text',
                    defaultBackground: '--cem-action-contextual-default-background',
                    defaultText: '--cem-action-contextual-default-text',
                    hoverBackground: '--cem-action-contextual-hover-background',
                    hoverText: '--cem-action-contextual-hover-text',
                },
            },
        ] as const;
        const disabledCases = [
            {
                host: harness.query<HTMLElement>('cem-menu-item[disabled]'),
                button: harness.query<HTMLButtonElement>('cem-menu-item[disabled] button'),
                name: 'Disabled menu',
                role: null,
                tokens: actionCases[0].tokens,
            },
        ] as const;
        const activationEvents: string[] = [];
        for (const eventName of ['click', 'input', 'change', 'cem-loaded', 'cem-error', 'cem-cancel']) {
            harness.root.addEventListener(eventName, () => activationEvents.push(eventName));
        }

        assertStateHostsRendered(harness.root, 'cem-menu-item');

        for (const [index, actionCase] of actionCases.entries()) {
            const { button, host, name, role, slice, targetTag, tokens } = actionCase;
            expect(button.type).toBe('button');
            expect(button.disabled).toBe(false);
            expect(button.getAttribute('role')).toBe(role);
            expect(assertAccessibleName(button, name)).toBe(name);
            await assertFocusVisible(button);
            await userEvent.hover(button);
            await nextRenderFrame();

            const hovered = captureActionState(runtime, host, button);
            expect(hovered.backgroundColor).toBe(resolveTokenColor(button, tokens.hoverBackground));
            expect(hovered.color).toBe(resolveTokenColor(button, tokens.hoverText));
            expect(hovered.forcedColorAdjust).toBe('auto');

            const pointerDown = nextTrustedPointerDown(button);
            const click = userEvent.click(button, { delay: 200 });
            const downEvent = await eventBeforeInteractionCompletes(pointerDown, click, 'pointerdown');
            expect(downEvent.isTrusted).toBe(true);
            await waitForPseudoClass(button, ':active');
            await nextRenderFrame();

            const active = captureActionState(runtime, host, button);
            expect(button.matches(':active')).toBe(true);
            expectPaintedColorToResolveFromToken(active.backgroundColor, button, tokens.activeBackground);
            expectPaintedColorToResolveFromToken(active.color, button, tokens.activeText);
            expect(active.backgroundColor).not.toBe(hovered.backgroundColor);
            expect(contrastRatio(active.backgroundColor, active.color)).toBeGreaterThanOrEqual(4.5);
            expectActionStructureAndGeometry(active, hovered);
            expect(active.focusTreatment).toEqual(hovered.focusTreatment);
            expect(active.forcedColorAdjust).toBe(hovered.forcedColorAdjust);
            expect(document.activeElement).toBe(button);
            expect(activationEvents).toHaveLength(index);

            await click;
            await runtime.whenRenderSettled(host);
            await nextRenderFrame();

            const released = captureActionState(runtime, host, button);
            expect(button.matches(':active')).toBe(false);
            expect(released.backgroundColor).toBe(resolveTokenColor(button, tokens.hoverBackground));
            expect(released.color).toBe(resolveTokenColor(button, tokens.hoverText));
            expectActionStructureAndGeometryAfterActivation(released, hovered);
            expect(released.focusTreatment).toEqual(hovered.focusTreatment);
            expect(released.forcedColorAdjust).toBe('auto');
            expect(released.runtime).not.toBe(active.runtime);
            expect(document.activeElement).toBe(button);
            expect(activationEvents).toEqual(Array.from({ length: index + 1 }, () => 'click'));

            const releaseSnapshot = runtime.snapshotInstance(host);
            const releasePayload = eventPayload(releaseSnapshot, slice);
            expect(releaseSnapshot.slices[slice]).toBe('click');
            expect(releasePayload.type).toBe('click');
            expect(releasePayload.sliceValue).toBe('click');
            expect(releasePayload.currentTarget?.tag).toBe('button');
            expect(releasePayload.target?.tag).toBe(targetTag);

            await userEvent.unhover(button);
            await nextRenderFrame();

            const restored = captureActionState(runtime, host, button);
            expect(restored.backgroundColor).toBe(resolveTokenColor(button, tokens.defaultBackground));
            expect(restored.color).toBe(resolveTokenColor(button, tokens.defaultText));
            expectActionStructureAndGeometryAfterActivation(restored, hovered);
            expect(restored.focusTreatment).toEqual(hovered.focusTreatment);
            expect(restored.forcedColorAdjust).toBe('auto');
            expect(document.activeElement).toBe(button);
        }

        for (const actionCase of disabledCases) {
            const { button, host, name, role, tokens } = actionCase;
            expect(button.type).toBe('button');
            expect(button.disabled).toBe(true);
            expect(button.getAttribute('role')).toBe(role);
            expect(assertAccessibleName(button, name)).toBe(name);

            const focusOwner = document.activeElement;
            button.focus();
            expect(document.activeElement).toBe(focusOwner);
            const baseline = captureActionState(runtime, host, button);
            const eventCount = activationEvents.length;
            expect(baseline.backgroundColor).toBe(resolveTokenColor(button, tokens.defaultBackground));
            expect(baseline.color).toBe(resolveTokenColor(button, tokens.defaultText));
            expect(baseline.forcedColorAdjust).toBe('auto');

            const pointerDown = nextTrustedPointerDown(button);
            const click = userEvent.click(button, { delay: 200, force: true });
            const downEvent = await eventBeforeInteractionCompletes(pointerDown, click, 'disabled pointerdown');
            expect(downEvent.isTrusted).toBe(true);
            await nextRenderFrame();

            const held = captureActionState(runtime, host, button);
            expect(held.backgroundColor).toBe(baseline.backgroundColor);
            expect(held.color).toBe(baseline.color);
            expect(held.backgroundColor).not.toBe(resolveTokenColor(button, tokens.activeBackground));
            expectActionStructureAndGeometry(held, baseline);
            expect(held.forcedColorAdjust).toBe('auto');
            expect(document.activeElement).not.toBe(button);
            expect(activationEvents).toHaveLength(eventCount);

            await click;
            await runtime.whenRenderSettled(host);
            await nextRenderFrame();

            const restored = captureActionState(runtime, host, button);
            expect(restored.backgroundColor).toBe(baseline.backgroundColor);
            expect(restored.color).toBe(baseline.color);
            expectActionStructureAndGeometry(restored, baseline);
            expect(restored.forcedColorAdjust).toBe('auto');
            expect(document.activeElement).not.toBe(button);
            expect(activationEvents).toHaveLength(eventCount);
            await userEvent.unhover(button);
        }

        const keyboardCase = actionCases[0];
        const { button, host, slice, tokens } = keyboardCase;
        await userEvent.unhover(button);
        await assertFocusVisible(button);
        const keyboardBaseline = captureActionState(runtime, host, button);
        const keyboardEventCount = activationEvents.length;
        expect(keyboardBaseline.backgroundColor).toBe(resolveTokenColor(button, tokens.defaultBackground));

        await userEvent.keyboard('[Space>]');
        await waitForPseudoClass(button, ':active');
        await nextRenderFrame();

        const keyboardActive = captureActionState(runtime, host, button);
        expect(button.matches(':active')).toBe(true);
        expectPaintedColorToResolveFromToken(keyboardActive.backgroundColor, button, tokens.activeBackground);
        expectPaintedColorToResolveFromToken(keyboardActive.color, button, tokens.activeText);
        expect(keyboardActive.backgroundColor).not.toBe(keyboardBaseline.backgroundColor);
        expect(contrastRatio(keyboardActive.backgroundColor, keyboardActive.color)).toBeGreaterThanOrEqual(4.5);
        expectActionStructureAndGeometry(keyboardActive, keyboardBaseline);
        expect(keyboardActive.focusTreatment).toEqual(keyboardBaseline.focusTreatment);
        expect(keyboardActive.forcedColorAdjust).toBe('auto');
        expect(document.activeElement).toBe(button);
        expect(activationEvents).toHaveLength(keyboardEventCount);

        await userEvent.keyboard('[/Space]');
        await runtime.whenRenderSettled(host);
        await nextRenderFrame();

        const keyboardReleased = captureActionState(runtime, host, button);
        expect(button.matches(':active')).toBe(false);
        expect(keyboardReleased.backgroundColor).toBe(keyboardBaseline.backgroundColor);
        expect(keyboardReleased.color).toBe(keyboardBaseline.color);
        expectActionStructureAndGeometryAfterActivation(keyboardReleased, keyboardBaseline);
        expect(keyboardReleased.focusTreatment).toEqual(keyboardBaseline.focusTreatment);
        expect(keyboardReleased.forcedColorAdjust).toBe('auto');
        const beforeRelease = JSON.parse(keyboardActive.runtime);
        const afterRelease = JSON.parse(keyboardReleased.runtime);
        for (const field of ['formData', 'payload', 'slices', 'validationState']) {
            expect(afterRelease[field]).toEqual(beforeRelease[field]);
        }
        expect(afterRelease.eventPayloads[slice].revision).toBe(beforeRelease.eventPayloads[slice].revision + 1);
        expect(document.activeElement).toBe(button);
        expect(activationEvents).toEqual(Array.from({ length: keyboardEventCount + 1 }, () => 'click'));

        const keyboardReleaseSnapshot = runtime.snapshotInstance(host);
        const keyboardReleasePayload = eventPayload(keyboardReleaseSnapshot, slice);
        expect(keyboardReleaseSnapshot.slices[slice]).toBe('click');
        expect(keyboardReleasePayload.type).toBe('click');
        expect(keyboardReleasePayload.sliceValue).toBe('click');
        expect(keyboardReleasePayload.currentTarget?.tag).toBe('button');
        expect(keyboardReleasePayload.target?.tag).toBe('button');
        expect(() => assertAriaReferenceIntegrity(harness.root)).not.toThrow();
    },
});

interface SerializedEventTarget {
    checked: boolean | null;
    name: string | null;
    tag: string;
    type: string | null;
    value: string | null;
}

interface SerializedEventPayload {
    bubbles: boolean;
    currentTarget: SerializedEventTarget | null;
    sliceValue: unknown;
    target: SerializedEventTarget | null;
    type: string;
}

function assertStateHostsRendered(root: ParentNode, selector: string): void {
    for (const host of Array.from(root.querySelectorAll<HTMLElement>(selector))) {
        assertLightDomRendered(host);
        expect(host.shadowRoot).toBeNull();
    }
}

function eventPayload(snapshot: DataIslandSnapshot, name: string): SerializedEventPayload {
    const payload = snapshot.eventPayloads[name];

    if (!isSerializedEventPayload(payload)) {
        throw new Error(`Expected serialized event payload for ${name}`);
    }

    return payload;
}

function isSerializedEventPayload(value: unknown): value is SerializedEventPayload {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const record = value as Partial<SerializedEventPayload>;

    return typeof record.type === 'string' && 'sliceValue' in record;
}

interface ActionStateSnapshot {
    backgroundColor: string;
    buttonHtml: string;
    buttonRect: readonly number[];
    color: string;
    focusTreatment: readonly string[];
    forcedColorAdjust: string;
    hostAttributes: readonly string[];
    hostRect: readonly number[];
    runtime: string;
}

function captureActionState(
    runtime: CemElementRuntime,
    host: HTMLElement,
    button: HTMLButtonElement,
): ActionStateSnapshot {
    const styles = getComputedStyle(button);
    const runtimeSnapshot = runtime.snapshotInstance(host);

    return {
        backgroundColor: paintedColor(styles.backgroundColor),
        buttonHtml: button.outerHTML,
        buttonRect: rectTuple(button),
        color: paintedColor(styles.color),
        focusTreatment: [styles.outlineColor, styles.outlineStyle, styles.outlineWidth, styles.boxShadow],
        forcedColorAdjust: styles.getPropertyValue('forced-color-adjust'),
        hostAttributes: Array.from(host.attributes, ({ name, value }) => `${name}=${value}`),
        hostRect: rectTuple(host),
        runtime: JSON.stringify({
            eventPayloads: runtimeSnapshot.eventPayloads,
            formData: runtimeSnapshot.formData,
            payload: runtimeSnapshot.payload,
            slices: runtimeSnapshot.slices,
            validationState: runtimeSnapshot.validationState,
        }),
    };
}

function expectActionStructureAndGeometry(actual: ActionStateSnapshot, expected: ActionStateSnapshot): void {
    expectActionStructureAndGeometryAfterActivation(actual, expected);
    expect(actual.runtime).toBe(expected.runtime);
}

function expectActionStructureAndGeometryAfterActivation(
    actual: ActionStateSnapshot,
    expected: ActionStateSnapshot,
): void {
    expect(actual.buttonHtml).toBe(expected.buttonHtml);
    expect(actual.buttonRect).toEqual(expected.buttonRect);
    expect(actual.hostAttributes).toEqual(expected.hostAttributes);
    expect(actual.hostRect).toEqual(expected.hostRect);
}

function nextTrustedPointerDown(button: HTMLElement): Promise<PointerEvent> {
    return new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
            button.removeEventListener('pointerdown', onPointerDown);
            reject(new Error('Expected a trusted pointerdown before the provider interaction completed'));
        }, 1000);
        const onPointerDown = (event: PointerEvent): void => {
            window.clearTimeout(timeout);
            resolve(event);
        };

        button.addEventListener('pointerdown', onPointerDown, { once: true });
    });
}

async function eventBeforeInteractionCompletes<T extends Event>(
    event: Promise<T>,
    interaction: Promise<void>,
    label: string,
): Promise<T> {
    return Promise.race([
        event,
        interaction.then(() => {
            throw new Error(`Expected ${label} while the provider interaction was still held`);
        }),
    ]);
}

async function waitForPseudoClass(element: Element, pseudoClass: string): Promise<void> {
    const deadline = Date.now() + 1000;

    while (Date.now() < deadline) {
        if (element.matches(pseudoClass)) {
            return;
        }
        await nextRenderFrame();
    }

    throw new Error(`Expected ${element.tagName.toLowerCase()} to match ${pseudoClass}`);
}

function contrastRatio(first: string, second: string): number {
    const firstLuminance = relativeLuminance(first);
    const secondLuminance = relativeLuminance(second);
    return (Math.max(firstLuminance, secondLuminance) + 0.05) / (Math.min(firstLuminance, secondLuminance) + 0.05);
}

function relativeLuminance(painted: string): number {
    const channels = painted.split(',').map(Number);
    if (channels.length !== 4 || channels.some((channel) => !Number.isFinite(channel)) || channels[3] !== 255) {
        throw new Error(`Expected an opaque painted RGBA color, received ${painted}`);
    }

    const [red, green, blue] = channels.slice(0, 3).map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function rectTuple(element: Element): readonly number[] {
    const rect = element.getBoundingClientRect();
    return [rect.x, rect.y, rect.width, rect.height];
}

function resolveTokenColor(element: Element, tokenName: string): string {
    const styles = getComputedStyle(element);
    const tokenValue = styles.getPropertyValue(tokenName).trim();

    if (!tokenValue) {
        throw new Error(`Expected generated theme token ${tokenName}`);
    }

    return paintedColor(resolveLightDark(tokenValue, styles.colorScheme));
}

function expectPaintedColorToResolveFromToken(actual: string, element: Element, tokenName: string): void {
    const expected = resolveTokenColor(element, tokenName);
    const actualChannels = actual.split(',').map(Number);
    const expectedChannels = expected.split(',').map(Number);

    expect(actualChannels).toHaveLength(4);
    expect(expectedChannels).toHaveLength(4);
    expect(actualChannels.every((channel) => Number.isFinite(channel))).toBe(true);
    expect(expectedChannels.every((channel) => Number.isFinite(channel))).toBe(true);
    for (const [index, channel] of actualChannels.entries()) {
        expect(Math.abs(channel - expectedChannels[index])).toBeLessThanOrEqual(1);
    }
}

function resolveLightDark(value: string, colorScheme: string): string {
    let resolved = value;
    let start = resolved.indexOf('light-dark(');

    while (start >= 0) {
        const open = start + 'light-dark'.length;
        const close = matchingParen(resolved, open);
        const choices = splitTopLevel(resolved.slice(open + 1, close));

        if (choices.length !== 2) {
            throw new Error(`Expected light-dark() token value to contain two colors: ${value}`);
        }

        const choice = colorScheme.includes('dark') ? choices[1] : choices[0];
        resolved = `${resolved.slice(0, start)}${choice.trim()}${resolved.slice(close + 1)}`;
        start = resolved.indexOf('light-dark(');
    }

    return resolved;
}

function matchingParen(value: string, open: number): number {
    let depth = 0;

    for (let index = open; index < value.length; index += 1) {
        if (value[index] === '(') {
            depth += 1;
        } else if (value[index] === ')') {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }

    throw new Error(`Unclosed CSS function in token value: ${value}`);
}

function splitTopLevel(value: string): string[] {
    const values: string[] = [];
    let depth = 0;
    let start = 0;

    for (let index = 0; index < value.length; index += 1) {
        if (value[index] === '(') {
            depth += 1;
        } else if (value[index] === ')') {
            depth -= 1;
        } else if (value[index] === ',' && depth === 0) {
            values.push(value.slice(start, index));
            start = index + 1;
        }
    }

    values.push(value.slice(start));
    return values;
}

function paintedColor(value: string): string {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true });

    if (!context) {
        throw new Error('Expected a 2D canvas context for computed color comparison');
    }

    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data).join(',');
}

type CemElementRuntime = ReturnType<typeof storybookCemRuntime>;
type DataIslandSnapshot = ReturnType<CemElementRuntime['snapshotInstance']>;

function nextRenderFrame(): Promise<void> {
    return new Promise(resolve => requestAnimationFrame(() => resolve()));
}

function assertAccessibleName(element: Element, expected: string): string {
    expect(element).toHaveAccessibleName(expected);
    return expected;
}

function assertLightDomRendered(host: HTMLElement): void {
    expect(host.shadowRoot).toBeNull();
    expect(host.querySelector('button')).not.toBeNull();
}

async function assertFocusVisible(element: HTMLElement): Promise<void> {
    const { userEvent } = await import('vitest/browser');
    await userEvent.keyboard('{Tab}');
    element.focus();
    await nextRenderFrame();
    expect(document.activeElement).toBe(element);
    const styles = getComputedStyle(element);
    expect((styles.outlineStyle !== 'none' && styles.outlineWidth !== '0px') || styles.boxShadow !== 'none').toBe(true);
}

function assertAriaReferenceIntegrity(root: HTMLElement): void {
    for (const attribute of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-errormessage']) {
        for (const element of root.querySelectorAll(`[${attribute}]`)) {
            for (const id of (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
                expect(document.getElementById(id)).not.toBeNull();
            }
        }
    }
}
