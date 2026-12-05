import { expect } from 'storybook/test';
import preview, { loadCemDeclaration, loadCemWorkflowDependencies, whenCemRendered, nextRenderFrame, assertAccessibleName, assertAriaReferenceIntegrity, createCemStoryRuntime } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-expansion.xhtml?raw';
const meta = preview.meta({ component: 'cem-expansion', title: 'CEM Components/cem-expansion', loaders: [async () => { await loadCemDeclaration('cem-expansion', declarationSource); await loadCemWorkflowDependencies(); return {}; }] });

async function verifyHeadingRetention(canvasElement: HTMLElement, fallback: boolean) {
    const { runtime, scope, declare } = createCemStoryRuntime(canvasElement, fallback);
    const tag = `native-heading-${crypto.randomUUID()}`, declaration = await declare(declarationSource, tag);
    const host = document.createElement(tag);
    host.setAttribute('expanded', '');
    host.innerHTML = '<span slot="summary">Retained <strong>summary</strong></span><input aria-label="Draft" value="Initial">';
    canvasElement.append(host);
    try {
        await runtime.whenRenderSettled(host);
        const button = requiredElement<HTMLButtonElement>(host, '[part=header]');
        const summary = requiredElement(host, '[slot=summary]'), panel = requiredElement(host, '[part=panel]');
        const draft = requiredElement<HTMLInputElement>(host, 'input');
        const ids = [button.id, panel.id, button.getAttribute('aria-labelledby')];
        draft.value = 'User draft'; button.focus();
        for (const level of ['1', '2', '4', '6', '9', '3']) {
            host.setAttribute('heading-level', level); await runtime.whenRenderSettled(host);
            const heading = requiredElement(host, '[part=heading]');
            expect(heading.localName).toBe(`h${level === '9' ? '3' : level}`);
            expect(heading).toHaveRole('heading'); expect(heading.hasAttribute('aria-level')).toBe(false);
            expect(host.querySelector('[part=header]')).toBe(button);
            expect(host.querySelector('[slot=summary]')).toBe(summary); expect(host.querySelector('[part=panel]')).toBe(panel);
            expect(host.querySelector('input')).toBe(draft); expect(draft.value).toBe('User draft');
            expect([button.id, panel.id, button.getAttribute('aria-labelledby')]).toEqual(ids);
            expect(document.activeElement).toBe(button); expect(getComputedStyle(heading).marginBlockStart).toBe('0px');
        }
        button.click(); await runtime.whenRenderSettled(host); expect(panel.hidden).toBe(true);
        button.click(); await runtime.whenRenderSettled(host); expect(panel.hidden).toBe(false);
        draft.focus(); host.removeAttribute('expanded'); await runtime.whenRenderSettled(host);
        expect(document.activeElement).toBe(button); expect(draft.value).toBe('User draft');
        expect(runtime.diagnosticsFor(host)).toEqual([]);
    } finally { host.remove(); declaration.remove(); scope.dispose(); }
}
export const WorkerNativeHeadingRetention = meta.story({ render: () => '<div></div>',
    play: async ({ canvasElement }) => verifyHeadingRetention(canvasElement, false) });
export const FallbackNativeHeadingRetention = meta.story({ render: () => '<div></div>',
    play: async ({ canvasElement }) => verifyHeadingRetention(canvasElement, true) });

export const ExplicitToggleNotification = meta.story({
    render: () => '<cem-expansion label="Project panel" notify-toggle value="projects"><p>Persistent content</p></cem-expansion>',
    play: async ({ canvasElement }) => {
        const host = requiredElement<HTMLElement>(canvasElement, 'cem-expansion'); await whenCemRendered(host);
        const events: unknown[] = [];
        host.addEventListener('cem-disclosure-toggle', event => events.push((event as CustomEvent).detail));
        requiredElement<HTMLButtonElement>(host, '[part=header]').click(); await whenCemRendered(host);
        expect(events).toEqual([{ value: 'projects', expanded: true }]);
        host.removeAttribute('expanded'); await whenCemRendered(host);
        expect(events).toHaveLength(1);
        host.setAttribute('value', 'invalid key');
        requiredElement<HTMLButtonElement>(host, '[part=header]').click(); await whenCemRendered(host);
        expect(events).toHaveLength(1);
    },
});
const expansionContractFixture = "<section class=\"cem-theme-light\" data-expansion-contract-fixture aria-label=\"Expansion contract fixture\">\n  <button data-expansion-focus-start type=\"button\">Focus start</button>\n\n  <cem-expansion id=\"account-expansion\" label=\"Account details\" heading-level=\"2\" region>\n    <p id=\"account-content\">Account content</p>\n    <a id=\"account-link\" href=\"#account\">Account action</a>\n  </cem-expansion>\n\n  <cem-expansion id=\"open-expansion\" expanded>\n    <span slot=\"summary\">Open <strong>summary</strong></span>\n    <button id=\"nested-action\" type=\"button\">Nested action</button>\n  </cem-expansion>\n\n  <cem-expansion id=\"disabled-expansion\" label=\"Disabled details\" disabled>\n    <a id=\"disabled-link\" href=\"#disabled\">Disabled panel content</a>\n  </cem-expansion>\n\n  <cem-expansion id=\"disabled-open-expansion\" label=\"Disabled open details\" disabled expanded>\n    <button id=\"disabled-open-action\" type=\"button\">Visible nested action</button>\n  </cem-expansion>\n\n  <cem-expansion id=\"fallback-expansion\" label=\"Fallback heading\" heading-level=\"9\">\n    <p>Fallback content</p>\n  </cem-expansion>\n\n  <button data-expansion-focus-end type=\"button\">Focus end</button>\n</section>\n";

export const NativeOwners = meta.story({
 name: "exposes one exact heading, button, and persistent controlled-panel relationship",
 render: () => expansionContractFixture,
 parameters: { docs: { description: { story: "Browser-runner-only: trusted native input assertions." } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== "test") return;
        expect(expansionContractFixture).not.toMatch(/<script\b/i);
        expect(expansionContractFixture).not.toMatch(/\son[a-z]+\s*=/i);

        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('*')) if (host.localName.startsWith('cem-') && customElements.get(host.localName)) await whenCemRendered(host);
        await nextRenderFrame();
        const account = expansionParts(root, '#account-expansion');
        const open = expansionParts(root, '#open-expansion');
        const fallback = expansionParts(root, '#fallback-expansion');

        expect(account.surface.parentElement).toBe(account.host);
        expect(account.heading.parentElement).toBe(account.surface);
        expect(account.heading.children).toHaveLength(1);
        expect(account.heading.firstElementChild).toBe(account.button);
        expect(account.heading.getAttribute('role')).toBeNull();
        expect(account.heading.localName).toBe('h2');
        expect(account.heading).toHaveRole('heading');
        expect(account.button).toBeInstanceOf(HTMLButtonElement);
        expect(account.button.type).toBe('button');
        expect(account.button.disabled).toBe(false);
        expect(assertAccessibleName(account.button, 'Account details')).toBe('Account details');
        expect(account.button.getAttribute('aria-labelledby')).toBe(
            requiredElement(account.button, '.cem-expansion__summary').id,
        );
        expect(account.button.getAttribute('aria-expanded')).toBe('false');
        expect(account.button.getAttribute('aria-controls')).toBe(account.panel.id);
        expect(account.panel.getAttribute('aria-labelledby')).toBe(account.button.id);
        expect(account.panel.getAttribute('role')).toBe('region');
        expect(account.panel.hidden).toBe(true);
        expect(account.host.querySelector('#account-content')).not.toBeNull();

        expect(open.host.hasAttribute('expanded')).toBe(true);
        expect(open.button.getAttribute('aria-expanded')).toBe('true');
        expect(open.panel.hidden).toBe(false);
        expect(open.panel.hasAttribute('role')).toBe(false);
        expect(assertAccessibleName(open.button, 'Open summary')).toBe('Open summary');
        expect(open.button.querySelector('strong')?.textContent).toBe('summary');
        expect(fallback.heading.localName).toBe('h3');
        expect(root.querySelector('details, summary, nav, [role="tablist"]')).toBeNull();
        expect(new Set([account.button.id, account.panel.id, open.button.id, open.panel.id]).size).toBe(4);
        expect(() => assertAriaReferenceIntegrity(root)).not.toThrow();
 },
});

export const NativeActivation = meta.story({
 name: "uses one native click path for pointer, Enter, and Space while preserving owner identity",
 render: () => expansionContractFixture,
 parameters: { docs: { description: { story: "Browser-runner-only: trusted native input assertions." } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== "test") return;
  const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('*')) if (host.localName.startsWith('cem-') && customElements.get(host.localName)) await whenCemRendered(host);
        await nextRenderFrame();
        const parts = expansionParts(root, '#account-expansion');
        const content = requiredElement<HTMLElement>(parts.panel, '#account-content');
        const events: string[] = [];
        for (const eventName of ['click', 'input', 'change', 'cem-toggle', 'cem-expansion-toggle']) {
            parts.host.addEventListener(eventName, (event) => events.push(`${event.type}:${event.isTrusted}`));
        }

        await userEvent.click(parts.button);
        await waitForExpanded(parts.host, true);
        expectExpansionState(parts, true);
        expect(parts.host.querySelector('.cem-expansion__header')).toBe(parts.button);
        expect(parts.host.querySelector('.cem-expansion__panel')).toBe(parts.panel);
        expect(parts.host.querySelector('#account-content')).toBe(content);
        expect(document.activeElement).toBe(parts.button);
        expect(events).toEqual(['click:true']);

        await userEvent.tab();
        expect(document.activeElement).toBe(requiredElement(parts.panel, '#account-link'));
        parts.button.focus();
        await userEvent.keyboard('{Enter}');
        await waitForExpanded(parts.host, false);
        expectExpansionState(parts, false);
        expect(events).toEqual(['click:true', 'click:true']);

        parts.button.focus();
        await userEvent.keyboard(' ');
        await waitForExpanded(parts.host, true);
        expectExpansionState(parts, true);
        expect(events).toEqual(['click:true', 'click:true', 'click:true']);
        expect(events.some((entry) => /input|change|toggle/.test(entry))).toBe(false);
        expect(() => assertAriaReferenceIntegrity(root)).not.toThrow();
 },
});

export const DisabledAndAuthorControl = meta.story({
 name: "keeps disabled activation suppressed while allowing silent programmatic state control",
 render: () => expansionContractFixture,
 parameters: { docs: { description: { story: "Browser-runner-only: trusted native input assertions." } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== "test") return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('*')) if (host.localName.startsWith('cem-') && customElements.get(host.localName)) await whenCemRendered(host);
        await nextRenderFrame();
        const disabled = expansionParts(root, '#disabled-expansion');
        const disabledOpen = expansionParts(root, '#disabled-open-expansion');
        const events: string[] = [];
        for (const eventName of ['click', 'input', 'change', 'cem-toggle', 'cem-expansion-toggle']) {
            disabled.host.addEventListener(eventName, (event) => events.push(event.type));
        }

        expect(disabled.button.disabled).toBe(true);
        expectExpansionState(disabled, false);
        disabled.button.focus();
        expect(document.activeElement).not.toBe(disabled.button);
        disabled.button.click();
        await nextRenderFrame();
        expectExpansionState(disabled, false);
        expect(events).toEqual([]);

        expect(disabledOpen.button.disabled).toBe(true);
        expectExpansionState(disabledOpen, true);
        expect(requiredElement(disabledOpen.panel, '#disabled-open-action').tabIndex).toBe(0);

        disabled.host.setAttribute('expanded', '');
        await waitForExpanded(disabled.host, true);
        expectExpansionState(disabled, true);
        disabled.host.removeAttribute('expanded');
        await waitForExpanded(disabled.host, false);
        expectExpansionState(disabled, false);
        expect(events).toEqual([]);
 },
});

export const TransientPaint = meta.story({
 name: "keeps hover, focus-visible, and active paint on the header with stable transient geometry",
 render: () => expansionContractFixture,
 parameters: { docs: { description: { story: "Browser-runner-only: trusted native input assertions." } } },
 play: async ({ canvasElement }) => {
  if (import.meta.env.MODE !== "test") return;
  const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('*')) if (host.localName.startsWith('cem-') && customElements.get(host.localName)) await whenCemRendered(host);
        await nextRenderFrame();
        const parts = expansionParts(root, '#account-expansion');
        const pointerEvents: string[] = [];
        await userEvent.hover(requiredElement(root, '[data-expansion-focus-start]'));
        await nextRenderFrame();
        parts.button.addEventListener('pointerenter', (event) => pointerEvents.push(`pointerenter:${event.isTrusted}`));
        parts.button.addEventListener('pointerleave', (event) => pointerEvents.push(`pointerleave:${event.isTrusted}`));
        const baseline = captureTransientState(parts);

        expect(baseline.backgroundColor).toBe(
            resolveTokenColor(parts.button, '--cem-action-contextual-default-background'),
        );
        expect(baseline.color).toBe(resolveTokenColor(parts.button, '--cem-action-contextual-default-text'));
        expect(baseline.height).toBeGreaterThanOrEqual(resolveTokenLength(parts.button, '--cem-coupling-zone-min'));

        await userEvent.hover(parts.button);
        await nextRenderFrame();
        const hovered = captureTransientState(parts);
        expect(hovered.backgroundColor).toBe(
            resolveTokenColor(parts.button, '--cem-action-contextual-hover-background'),
        );
        expect(hovered.color).toBe(resolveTokenColor(parts.button, '--cem-action-contextual-hover-text'));
        expectTransientGeometry(hovered, baseline);

        requiredElement<HTMLButtonElement>(root, '[data-expansion-focus-start]').focus();
        await userEvent.tab();
        expect(document.activeElement).toBe(parts.button);
        expect(parts.button.matches(':focus-visible')).toBe(true);
        const focused = captureTransientState(parts);
        expect(focused.outlineWidth).toBe(resolveTokenLength(parts.button, '--cem-stroke-focus'));
        expectTransientGeometry(focused, baseline);

        await userEvent.keyboard('[Space>]');
        await waitForPseudoClass(parts.button, ':active');
        const active = captureTransientState(parts);
        expect(active.backgroundColor).toBe(
            resolveTokenColor(parts.button, '--cem-action-contextual-active-background'),
        );
        expect(active.color).toBe(resolveTokenColor(parts.button, '--cem-action-contextual-active-text'));
        expect(active.ariaExpanded).toBe('false');
        expectTransientGeometry(active, baseline);

        await userEvent.keyboard('[/Space]');
        await waitForExpanded(parts.host, true);
        const expanded = captureTransientState(parts);
        expect(expanded.ariaExpanded).toBe('true');
        expect(expanded.outlineWidth).toBe(focused.outlineWidth);
        expectTransientGeometry(expanded, baseline);

        await userEvent.unhover(parts.button);
        await nextRenderFrame();
        expect(pointerEvents).toEqual(['pointerenter:true', 'pointerleave:true']);
        expect(parts.heading.matches(':hover')).toBe(false);
        expect(parts.surface.getAttribute('style')).toBeNull();
 },
});

interface ExpansionParts {
    button: HTMLButtonElement;
    heading: HTMLElement;
    host: HTMLElement;
    panel: HTMLElement;
    surface: HTMLElement;
}

function expansionParts(root: ParentNode, selector: string): ExpansionParts {
    const host = requiredElement<HTMLElement>(root, selector);
    return {
        button: requiredElement<HTMLButtonElement>(host, ':scope > .cem-expansion > .cem-expansion__heading > .cem-expansion__header'),
        heading: requiredElement<HTMLElement>(host, ':scope > .cem-expansion > .cem-expansion__heading'),
        host,
        panel: requiredElement<HTMLElement>(host, ':scope > .cem-expansion > .cem-expansion__panel'),
        surface: requiredElement<HTMLElement>(host, ':scope > .cem-expansion'),
    };
}

function expectExpansionState(parts: ExpansionParts, expanded: boolean): void {
    expect(parts.host.hasAttribute('expanded')).toBe(expanded);
    expect(parts.button.getAttribute('aria-expanded')).toBe(String(expanded));
    expect(parts.panel.hidden).toBe(!expanded);
    expect(parts.button.getAttribute('aria-controls')).toBe(parts.panel.id);
    expect(parts.panel.getAttribute('aria-labelledby')).toBe(parts.button.id);
}

function captureTransientState(parts: ExpansionParts) {
    const rect = parts.button.getBoundingClientRect();
    const style = getComputedStyle(parts.button);
    return {
        ariaExpanded: parts.button.getAttribute('aria-expanded'),
        backgroundColor: style.backgroundColor,
        color: style.color,
        height: rect.height,
        outlineOffset: style.outlineOffset,
        outlineWidth: pixels(style.outlineWidth),
        width: rect.width,
    };
}

function expectTransientGeometry(actual: ReturnType<typeof captureTransientState>, baseline: ReturnType<typeof captureTransientState>): void {
    expect(actual.height).toBeCloseTo(baseline.height, 4);
    expect(actual.width).toBeCloseTo(baseline.width, 4);
}

function resolveTokenColor(owner: HTMLElement, token: string): string {
    const probe = owner.ownerDocument.createElement('span');
    probe.style.color = `var(${token})`;
    owner.append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
}

function resolveTokenLength(owner: HTMLElement, token: string): number {
    const probe = owner.ownerDocument.createElement('span');
    probe.style.display = 'block';
    probe.style.inlineSize = `var(${token})`;
    owner.append(probe);
    const value = pixels(getComputedStyle(probe).inlineSize);
    probe.remove();
    return value;
}

function pixels(value: string): number {
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) throw new Error(`Expected a resolved CSS length, received ${value}`);
    return parsed;
}

async function waitForExpanded(host: HTMLElement, expanded: boolean): Promise<void> {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        const button = host.querySelector<HTMLButtonElement>('.cem-expansion__header');
        const panel = host.querySelector<HTMLElement>('.cem-expansion__panel');
        if (
            host.hasAttribute('expanded') === expanded
            && button?.getAttribute('aria-expanded') === String(expanded)
            && panel?.hidden === !expanded
        ) return;
        await nextRenderFrame();
    }
    throw new Error(`Timed out waiting for expansion state ${expanded}`);
}

async function waitForPseudoClass(owner: Element, selector: string): Promise<void> {
    for (let attempt = 0; attempt < 60; attempt += 1) {
        if (owner.matches(selector)) return;
        await nextRenderFrame();
    }
    throw new Error(`Timed out waiting for ${selector}`);
}

function requiredElement<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing required fixture element: ${selector}`);
    return element;
}

export const InheritedThemeContract = meta.story({
 render: () => '<section><cem-expansion label="Audit" length="120" page-size="25"><p>Content</p></cem-expansion></section>',
 play: async ({ canvasElement }) => {
    const container = requiredElement<HTMLElement>(canvasElement, 'section');
    const host = requiredElement<HTMLElement>(container, 'cem-expansion'); await whenCemRendered(host);
    const owner = requiredElement<HTMLElement>(host, '[part=header]');
    if (import.meta.env.MODE === 'test') { const { userEvent } = await import('vitest/browser'); await userEvent.unhover(owner); }
    for (const mode of ['light','dark','contrast-light','contrast-dark','native']) {
        container.className = `cem-theme-${mode}`;
        container.style.cssText = '--cem-typography-ui-font-size: 19px; --cem-typography-ui-line-height: 1.7; --cem-typography-data-font-variant-numeric: lining-nums proportional-nums; --cem-coupling-zone-min: 52px; --cem-table-row-height: 56px; --cem-control-height: 54px; --cem-icon-button-size: 58px; --cem-gap-related: 13px; --cem-action-contextual-default-background: rgb(11, 31, 51); --cem-action-contextual-default-text: rgb(241, 242, 243); --cem-palette-comfort: rgb(23, 33, 43); --cem-palette-comfort-text: rgb(231, 232, 233);';
        await nextRenderFrame();
        expect(getComputedStyle(owner).fontSize).toBe('19px');
        expect(getComputedStyle(owner).lineHeight).toBe('32.3px');
        expect(owner.getBoundingClientRect().height).toBeGreaterThanOrEqual(52);
        expect(getComputedStyle(owner).gap).toBe('13px');
        expect(getComputedStyle(owner).backgroundColor).toBe('rgb(11, 31, 51)');
        expect(getComputedStyle(owner).color).toBe('rgb(241, 242, 243)');
        expect(host.querySelector('[part=header]')).toBe(owner);
    }
 },
});
