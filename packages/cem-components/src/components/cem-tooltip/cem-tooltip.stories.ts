import { expect, userEvent, waitFor } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered, cemComponentDeclarationSource } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-tooltip.xhtml?raw';
function required<T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string): T {
    const node = root.querySelector<T>(selector); if (!node) throw new Error(`Missing ${selector}`); return node;
}
const meta = preview.meta({
    component: 'cem-tooltip', title: 'CEM Components/cem-tooltip',
    loaders: [async () => {
        await loadCemDeclaration('cem-tooltip', declarationSource);
        await loadCemDeclaration('cem-menu-item', await cemComponentDeclarationSource('cem-menu-item'));
        const menu = await cemComponentDeclarationSource('cem-menu');
        await loadCemDeclaration('cem-menu', menu.replace('tag="cem-menu"', 'tag="cem-menu" xml:base="/packages/cem-components/src/components/cem-menu/cem-menu.xhtml"'));
        return {};
    }],
});
export const DescriptionIdentityAndInterest = meta.story({
    render: () => '<section class="cem-theme-light"><span id="tooltip-authored-help">Existing help.</span><cem-tooltip message="Save the current document" show-delay="0" hide-delay="0"><button slot="trigger" type="button" aria-describedby="tooltip-authored-help">Save</button></cem-tooltip><button type="button">Outside</button></section>',
    play: async ({ canvasElement }) => {
        const host = required<HTMLElement>(canvasElement, 'cem-tooltip'); await whenCemRendered(host);
        const source = required<HTMLButtonElement>(host, '[slot=trigger]'), owner = required<HTMLElement>(host, '[part=surface]'), id = owner.id;
        expect(owner.getAttribute('role')).toBe('tooltip'); expect(owner.getAttribute('popover')).toBe('manual'); expect(source.getAttribute('aria-describedby')).toBe('tooltip-authored-help');
        expect(source).toHaveAccessibleName('Save'); expect(source).toHaveAccessibleDescription('Existing help.');
        source.focus(); await waitFor(() => expect(owner.matches(':popover-open')).toBe(true)); expect(document.activeElement).toBe(source);
        source.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })); required<HTMLElement>(canvasElement, 'section > button').focus(); expect(owner.matches(':popover-open')).toBe(true);
        owner.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })); source.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' })); expect(owner.matches(':popover-open')).toBe(true);
        await userEvent.keyboard('{Escape}'); expect(owner.matches(':popover-open')).toBe(false);
        host.setAttribute('message', 'Updated help'); await whenCemRendered(host);
        expect(host.querySelector('[part=surface]')).toBe(owner); expect(owner.id).toBe(id); expect(owner.matches(':popover-open')).toBe(false);
        expect(source.getAttribute('aria-describedby')).toBe('tooltip-authored-help'); expect(source).toHaveAccessibleDescription('Existing help.');
        host.remove(); expect(source.getAttribute('aria-describedby')).toBe('tooltip-authored-help');
    },
});
export const EditorTriggersAndDisabledTouch = meta.story({
    render: () => '<section><cem-tooltip message="Your display name" hide-delay="0"><input slot="trigger" aria-label="Name"></cem-tooltip><button type="button">Outside</button></section>',
    play: async ({ canvasElement }) => {
        const host = required<HTMLElement>(canvasElement, 'cem-tooltip'); await whenCemRendered(host);
        const source = required<HTMLInputElement>(host, 'input'), owner = required<HTMLElement>(host, '[part=surface]');
        source.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true })); source.focus();
        expect(owner.matches(':popover-open')).toBe(false); await userEvent.keyboard('{ArrowRight}'); expect(owner.matches(':popover-open')).toBe(true);
        host.setAttribute('disabled', 'false'); await whenCemRendered(host); await waitFor(() => expect(owner.matches(':popover-open')).toBe(false));
        expect(source.disabled).toBe(false); expect(source.getAttribute('aria-describedby')).toBe(owner.id);
        host.removeAttribute('disabled'); await whenCemRendered(host); await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        source.disabled = true; await waitFor(() => expect(owner.matches(':popover-open')).toBe(false));
    },
});
export const ScopedExternalAndProjectedDescription = meta.story({
    render: () => '<section><div interaction-scope><button type="button" interaction-name="help">First</button><cem-tooltip trigger-for="@help" message="Fallback" hide-delay="0"><strong slot="label">Projected help</strong></cem-tooltip></div><div interaction-scope><button type="button" interaction-name="help">Second</button><cem-tooltip trigger-for="@help" message="Second help" hide-delay="0"></cem-tooltip></div></section>',
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-tooltip')]; await Promise.all(hosts.map(whenCemRendered));
        const sources = [...canvasElement.querySelectorAll<HTMLButtonElement>('button')], owners = hosts.map(host => required<HTMLElement>(host, '[part=surface]'));
        expect(sources[0].getAttribute('aria-describedby')).toBe(owners[0].id); expect(sources[1].getAttribute('aria-describedby')).toBe(owners[1].id);
        expect(sources[0]).toHaveAccessibleDescription('Projected help'); sources[0].focus(); await waitFor(() => expect(owners[0].matches(':popover-open')).toBe(true));
        expect(owners[1].matches(':popover-open')).toBe(false); sources[1].focus(); await waitFor(() => expect(owners[1].matches(':popover-open')).toBe(true)); expect(owners[0].matches(':popover-open')).toBe(false);
        hosts[1].remove(); expect(sources[1].hasAttribute('aria-describedby')).toBe(false);
    },
});

export const CssAnchorFallbackAndLifetime = meta.story({
    render: () => '<section class="cem-theme-light"><cem-tooltip message="Help at the viewport edge" show-delay="0" hide-delay="0" placement="block-start center"><button slot="trigger" type="button" style="position:fixed;top:4px;left:180px">Help</button></cem-tooltip></section>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-tooltip'); await whenCemRendered(host);
        const source = required<HTMLButtonElement>(host, 'button'), owner = required(host, '[part=surface]');
        const originalNames = source.style.getPropertyValue('anchor-name');
        source.focus(); await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        await waitFor(() => expect(owner.style.getPropertyValue('position-anchor')).toMatch(/^--cem-surface-/));
        expect(owner.style.left).toBe('auto'); expect(owner.style.top).toBe('auto');
        expect(owner.getAttribute('data-placement')).toBe('block-end center');
        expect(owner.getBoundingClientRect().top).toBeGreaterThanOrEqual(source.getBoundingClientRect().bottom + 3);
        expect(document.activeElement).toBe(source); expect(source.getAttribute('aria-describedby')).toContain(owner.id);
        await userEvent.keyboard('{Escape}'); expect(owner.matches(':popover-open')).toBe(false);
        expect(source.style.getPropertyValue('anchor-name')).toBe(originalNames);
        expect(owner.style.getPropertyValue('position-anchor')).toBe('');
    },
});

export const AuthorDescriptionOwnership = meta.story({
    render: () => '<section><span id="tooltip-author-description">Author help</span><button id="tooltip-author-trigger" type="button">Action</button><cem-tooltip trigger-for="#tooltip-author-trigger" message="Supplemental help"></cem-tooltip></section>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-tooltip'); await whenCemRendered(host);
        const source = required(canvasElement, '#tooltip-author-trigger'), owner = required(host, '[part=surface]');
        expect(source.getAttribute('aria-describedby')).toBe(owner.id);
        source.setAttribute('aria-description', 'Author description');
        await waitFor(() => expect(source.hasAttribute('aria-describedby')).toBe(false));
        expect(source.getAttribute('aria-description')).toBe('Author description');
        source.removeAttribute('aria-description');
        await waitFor(() => expect(source.getAttribute('aria-describedby')).toBe(owner.id));
        source.setAttribute('aria-describedby', `${owner.id} tooltip-author-description`);
        await waitFor(() => expect(source.getAttribute('aria-describedby')).toBe('tooltip-author-description'));
        expect(source).toHaveAccessibleDescription('Author help');
        source.setAttribute('aria-describedby', '');
        host.setAttribute('message', 'Updated supplemental help'); await whenCemRendered(host);
        expect(source.getAttribute('aria-describedby')).toBe('');
        source.setAttribute('aria-describedby', `  tooltip-author-description  ${owner.id}  `);
        host.setAttribute('message', 'Final supplemental help'); await whenCemRendered(host);
        expect(source.getAttribute('aria-describedby')).toBe(`  tooltip-author-description  ${owner.id}  `);
        host.remove();
        expect(source.getAttribute('aria-describedby')).toBe(`  tooltip-author-description  ${owner.id}  `);
    },
});

export const InitialAuthorDescriptions = meta.story({
    render: () => '<section><cem-tooltip message="Supplemental help"><button slot="trigger" type="button" aria-description="Author help">First</button></cem-tooltip><cem-tooltip message="Supplemental help"><button slot="trigger" type="button" aria-description="">Second</button></cem-tooltip><cem-tooltip message="Supplemental help"><button slot="trigger" type="button" aria-describedby="">Third</button></cem-tooltip></section>',
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-tooltip')];
        await Promise.all(hosts.map(whenCemRendered));
        const sources = hosts.map(host => required(host, 'button'));
        for (const source of sources.slice(0, 2)) expect(source.hasAttribute('aria-describedby')).toBe(false);
        expect(sources[0].getAttribute('aria-description')).toBe('Author help');
        expect(sources[1].getAttribute('aria-description')).toBe('');
        expect(sources[2].getAttribute('aria-describedby')).toBe('');
        for (const host of hosts) host.remove();
        expect(sources[0].getAttribute('aria-description')).toBe('Author help');
        expect(sources[1].getAttribute('aria-description')).toBe('');
        expect(sources[2].getAttribute('aria-describedby')).toBe('');
    },
});

export const EqualNamesAndLiveEdits = meta.story({
    render: () => `<section>
      <span id="tooltip-name-label">Save document</span>
      <button id="tooltip-name-trigger" aria-labelledby="tooltip-name-label" aria-label="Ignored">Fallback</button>
      <cem-tooltip trigger-for="#tooltip-name-trigger" message="  Save   document  " show-delay="0" hide-delay="0"></cem-tooltip>
      <cem-tooltip message="Bold"><button slot="trigger" aria-label="Bold"><span aria-hidden="true">B</span></button></cem-tooltip>
      <cem-tooltip message="Search"><button slot="trigger"><img alt="Search"></button></cem-tooltip>
      <label for="tooltip-named-input">Account</label><input id="tooltip-named-input">
      <cem-tooltip trigger-for="#tooltip-named-input" message="Account"></cem-tooltip>
      <cem-tooltip message="Settings"><button slot="trigger" title="Settings"></button></cem-tooltip>
      <cem-tooltip message="Save changes"><button slot="trigger">Save <strong>changes</strong></button></cem-tooltip>
    </section>`,
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-tooltip')]; await Promise.all(hosts.map(whenCemRendered));
        const source = required(canvasElement, '#tooltip-name-trigger'), owner = required(hosts[0], '[part=surface]');
        for (const trigger of canvasElement.querySelectorAll('button,input')) expect(trigger.hasAttribute('aria-describedby')).toBe(false);
        expect(source).toHaveAccessibleName('Save document'); expect(source).not.toHaveAccessibleDescription();
        source.focus(); await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        expect(document.activeElement).toBe(source); await userEvent.keyboard('{Escape}');
        const labelText = required(canvasElement, '#tooltip-name-label').firstChild;
        if (!labelText) throw new Error('Missing label text');
        labelText.textContent = 'Save';
        await waitFor(() => expect(source.getAttribute('aria-describedby')).toBe(owner.id));
        labelText.textContent = 'Save document';
        await waitFor(() => expect(source.hasAttribute('aria-describedby')).toBe(false));
        source.removeAttribute('aria-labelledby');
        await waitFor(() => expect(source.getAttribute('aria-describedby')).toBe(owner.id));
        source.setAttribute('aria-label', 'Save document');
        await waitFor(() => expect(source.hasAttribute('aria-describedby')).toBe(false));
        hosts[0].setAttribute('message', 'Writes the document'); await whenCemRendered(hosts[0]);
        expect(source.getAttribute('aria-describedby')).toBe(owner.id);
        hosts[0].setAttribute('message', 'Save document'); await whenCemRendered(hosts[0]);
        expect(source.hasAttribute('aria-describedby')).toBe(false);
        source.setAttribute('aria-describedby', owner.id);
        hosts[0].remove(); expect(source.getAttribute('aria-describedby')).toBe(owner.id);
    },
});

export const UnnamedAndUncertainNames = meta.story({
    render: () => `<section>
      <cem-tooltip message="Supplemental help"><button slot="trigger"><span aria-hidden="true">?</span></button></cem-tooltip>
      <cem-tooltip message="Save"><button slot="trigger"><span style="display:block">Save</span></button></cem-tooltip>
      <cem-tooltip message="Save hidden"><button slot="trigger">Save<span hidden> hidden</span></button></cem-tooltip>
      <cem-tooltip message="Save"><button slot="trigger" aria-label="Save" aria-describedby="tooltip-authored-equal"></button></cem-tooltip>
      <span id="tooltip-authored-equal">Authored description</span>
      <style>.tooltip-generated-name::before { content: "Generated "; }</style>
      <cem-tooltip message="Save"><button slot="trigger" class="tooltip-generated-name">Save</button></cem-tooltip>
      <span id="tooltip-visible-name">Save<span hidden> hidden</span></span>
      <cem-tooltip message="Save hidden"><button slot="trigger" aria-labelledby="tooltip-visible-name">Ignored</button></cem-tooltip>
      <cem-tooltip message="Save"><input slot="trigger" type="button" value="Different" title="Save"></cem-tooltip>
      <cem-tooltip message="Save Save"><button slot="trigger" aria-labelledby="tooltip-visible-name tooltip-visible-name">Ignored</button></cem-tooltip>
    </section>`,
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-tooltip')]; await Promise.all(hosts.map(whenCemRendered));
        for (const host of hosts.slice(0, 3)) expect(required(host, 'button').getAttribute('aria-describedby')).toBe(required(host, '[part=surface]').id);
        const unnamed = required(hosts[0], 'button'); expect(unnamed).not.toHaveAccessibleName();
        expect(unnamed.hasAttribute('aria-label')).toBe(false); expect(unnamed.hasAttribute('aria-labelledby')).toBe(false);
        expect(required(hosts[2], 'button')).toHaveAccessibleName('Save');
        expect(required(hosts[3], 'button').getAttribute('aria-describedby')).toBe('tooltip-authored-equal');
        for (const host of hosts.slice(4)) expect(required(host, 'button,input').getAttribute('aria-describedby')).toBe(required(host, '[part=surface]').id);
        for (const host of hosts) host.remove();
        expect(unnamed.hasAttribute('aria-describedby')).toBe(false);
    },
});

export const NestedMenuDismissal = meta.story({
    render: () => `<section interaction-scope><p>Trusted nested-menu checks run in the browser test runner.</p>
      <cem-menu keynav aria-label="Tooltip commands"><cem-menu-item label="File"><cem-menu slot="submenu">
        <cem-menu-item label="More"><cem-menu slot="submenu"><cem-menu-item interaction-name="deep" label="Deep command"></cem-menu-item></cem-menu></cem-menu-item>
      </cem-menu></cem-menu-item></cem-menu>
      <cem-tooltip trigger-for="@deep" message="Runs the nested command" show-delay="0" hide-delay="0"></cem-tooltip>
      <button type="button" style="margin-block-start:20rem">Outside</button>
    </section>`,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: trusted, page } = await import('vitest/browser');
        for (let pass = 0; pass < 4; pass++) await Promise.all([...canvasElement.querySelectorAll<HTMLElement>('cem-menu,cem-menu-item,cem-tooltip')].map(whenCemRendered));
        const host = required(canvasElement, 'cem-tooltip'), owner = required(host, '[part=surface]');
        await waitFor(() => expect(canvasElement.querySelector('cem-menu-item[interaction-name=deep] > button')).not.toBeNull());
        const source = required(canvasElement, 'cem-menu-item[interaction-name=deep] > button');
        const panels = [...canvasElement.querySelectorAll<HTMLElement>('cem-menu[slot=submenu]')];
        await page.getByRole('menuitem', { name: 'File', exact: true }).click();
        await trusted.keyboard('{ArrowRight}');
        await waitFor(() => expect(document.activeElement).toBe(source));
        await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        for (const panel of panels) expect(panel.matches(':popover-open')).toBe(true);
        expect(source.hasAttribute('aria-expanded')).toBe(false);
        expect(source.getAttribute('aria-describedby')).toBe(owner.id);
        await trusted.keyboard('{Escape}');
        expect(owner.matches(':popover-open')).toBe(false);
        for (const panel of panels) expect(panel.matches(':popover-open')).toBe(true);
        expect(document.activeElement).toBe(source);
        host.setAttribute('message', 'Still supplemental'); await whenCemRendered(host);
        expect(owner.matches(':popover-open')).toBe(false);
        await trusted.keyboard('{Escape}');
        await waitFor(() => expect(panels[1].matches(':popover-open')).toBe(false));
        expect(panels[0].matches(':popover-open')).toBe(true);
        expect(document.activeElement?.textContent).toBe('More');
        await trusted.keyboard('{ArrowRight}');
        await waitFor(() => expect(owner.matches(':popover-open')).toBe(true));
        await page.getByRole('button', { name: 'Outside', exact: true }).click();
        await waitFor(() => expect(owner.matches(':popover-open')).toBe(false));
        for (const panel of panels) expect(panel.matches(':popover-open')).toBe(false);
        host.remove(); expect(source.hasAttribute('aria-describedby')).toBe(false);
    },
});

export const ConcurrentTooltipEscapePriority = meta.story({
    render: () => '<section><cem-tooltip message="Pointer hint" show-delay="0" hide-delay="0"><button slot="trigger">Hovered</button></cem-tooltip><cem-tooltip message="Keyboard hint" show-delay="0" hide-delay="0"><button slot="trigger">Focused</button></cem-tooltip></section>',
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-tooltip')]; await Promise.all(hosts.map(whenCemRendered));
        const pointer = required(hosts[0], 'button'), focused = required(hosts[1], 'button');
        const pointerHint = required(hosts[0], '[part=surface]'), focusHint = required(hosts[1], '[part=surface]');
        pointer.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' })); focused.focus();
        await waitFor(() => expect(pointerHint.matches(':popover-open')).toBe(true));
        await waitFor(() => expect(focusHint.matches(':popover-open')).toBe(true));
        await userEvent.keyboard('{Escape}');
        expect(focusHint.matches(':popover-open')).toBe(false); expect(pointerHint.matches(':popover-open')).toBe(true);
        expect(document.activeElement).toBe(focused);
        await userEvent.keyboard('{Escape}'); expect(pointerHint.matches(':popover-open')).toBe(false);
        hosts[1].remove();
        pointer.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
        pointer.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
        await waitFor(() => expect(pointerHint.matches(':popover-open')).toBe(true));
        await userEvent.keyboard('{Escape}'); expect(pointerHint.matches(':popover-open')).toBe(false);
    },
});
