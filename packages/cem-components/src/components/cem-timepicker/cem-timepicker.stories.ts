import { expect } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-timepicker.xhtml?raw';
const meta = preview.meta({ component: 'cem-timepicker', title: 'CEM Components/cem-timepicker', loaders: [async () => { await loadCemDeclaration('cem-timepicker', declarationSource); return {}; }] });

export const NativeOwners = meta.story({
    name: "keeps one direct native text input and optional native toggle as the exact owners",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        expect(timepickerContractFixture).not.toMatch(/<script\b/i);
        expect(timepickerContractFixture).not.toMatch(/\son[a-z]+\s*=/i);

        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(root, '#meeting-timepicker');

        expect(parts.owner.dataset.mode).toBe('valid');
        expect(parts.input).toBe(requiredElement(root, '#meeting-time'));
        expect(parts.input.parentElement).toBe(parts.owner);
        expect(parts.input.type).toBe('text');
        expect(parts.input.getAttribute('role')).toBe('combobox');
        expect(parts.input.getAttribute('aria-autocomplete')).toBe('list');
        expect(parts.input.getAttribute('aria-haspopup')).toBe('listbox');
        expect(parts.input.getAttribute('aria-controls')).toBe(parts.popup.id);
        expect(parts.input.getAttribute('aria-expanded')).toBe('false');
        expect(parts.input.hasAttribute('aria-activedescendant')).toBe(false);
        expect(parts.popup.getAttribute('role')).toBe('listbox');
        expect(parts.popup.getAttribute('popover')).toBe('manual');
        expect(parts.popup.matches(':popover-open')).toBe(false);
        expect(parts.toggle?.type).toBe('button');
        expect(parts.toggle?.getAttribute('aria-controls')).toBe(parts.popup.id);
        expect(parts.input).toHaveAccessibleName('Meeting time');
        expect(requiredToggle(parts)).toHaveAccessibleName('Choose meeting time');
        expect(parts.host.hasAttribute('name')).toBe(false);
        expect(new FormData(requiredElement<HTMLFormElement>(root, '#timepicker-form')).get('meeting-time')).toBe('09:30');
        expect(() => assertAriaReferenceIntegrity(root)).not.toThrow();
    },
});

export const ValueValidationAndReset = meta.story({
    name: "normalizes generated and authored choices while native value, validation, and reset stay on the input",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const meeting = timepickerParts(root, '#meeting-timepicker');
        const generated = timepickerParts(root, '#generated-timepicker');

        expect(optionValues(meeting)).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '17:30']);
        expect(optionLabels(meeting)).toEqual(['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '5:30 PM']);
        expect(optionFor(meeting, '09:30').getAttribute('aria-selected')).toBe('true');
        expect(optionFor(meeting, '10:30').getAttribute('aria-disabled')).toBe('true');
        expect(optionFor(meeting, '17:30').getAttribute('aria-disabled')).toBe('true');
        expect(optionValues(generated)).toEqual(['08:00', '08:45', '09:30']);
        expect(optionFor(generated, '08:45').getAttribute('aria-selected')).toBe('true');

        setNativeValue(meeting.input, '9:30');
        expect(meeting.input.validity.customError).toBe(true);
        expect(meeting.input.getAttribute('aria-invalid')).toBe('true');
        setNativeValue(meeting.input, '18:00');
        expect(meeting.input.validity.rangeOverflow).toBe(false);
        expect(meeting.input.validity.customError).toBe(true);
        setNativeValue(meeting.input, '10:00');
        expect(meeting.input.validity.valid).toBe(true);
        expect(meeting.input.hasAttribute('aria-invalid')).toBe(false);
        await waitFor(() => optionFor(meeting, '10:00').getAttribute('aria-selected') === 'true', 'typed selection');
        expect(optionFor(meeting, '10:00').getAttribute('aria-selected')).toBe('true');

        meeting.input.value = '';
        meeting.input.dispatchEvent(new Event('input', { bubbles: true }));
        expect(meeting.input.validity.valueMissing).toBe(true);
        expect(new FormData(requiredElement<HTMLFormElement>(root, '#timepicker-form')).get('meeting-time')).toBe('');
        requiredElement<HTMLButtonElement>(root, '#timepicker-reset').click();
        await waitForValue(meeting.input, '09:30');
        expect(meeting.input.validity.valid).toBe(true);
        await waitFor(() => optionFor(meeting, '09:30').getAttribute('aria-selected') === 'true', 'reset selection');
        expect(optionFor(meeting, '09:30').getAttribute('aria-selected')).toBe('true');
    },
});

export const TypedDisabledChoice = meta.story({
    name: "preserves a valid typed disabled-choice value without scrolling an absent active option",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: native keyboard navigation and retained native-input assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(canvasElement, '#meeting-timepicker');
        const original = parts.input;
        parts.input.focus();
        await userEvent.keyboard('{ArrowDown}');
        await waitForPopover(parts.popup, true);
        setNativeValue(parts.input, '10:30');
        parts.input.setSelectionRange(1, 3, 'forward');
        await whenCemRendered(parts.host);
        expect(requiredElement(canvasElement, '#meeting-time')).toBe(original);
        expect(document.activeElement).toBe(original);
        expect([original.selectionStart, original.selectionEnd, original.selectionDirection]).toEqual([1, 3, 'forward']);
        expect(original.value).toBe('10:30');
        expect(original.validity.valid).toBe(true);
        expect(original.hasAttribute('aria-activedescendant')).toBe(false);
        expect(optionFor(parts, '10:30').getAttribute('aria-disabled')).toBe('true');
        expect(new FormData(requiredElement<HTMLFormElement>(canvasElement, '#timepicker-form')).get('meeting-time')).toBe('10:30');
        await userEvent.keyboard('{ArrowDown}');
        await whenCemRendered(parts.host);
        expect(activeOption(parts)?.dataset.value).toBe('11:00');
        await userEvent.keyboard('{Enter}');
        await waitForPopover(parts.popup, false);
        expect(original.value).toBe('11:00');
    },
});

export const KeyboardNavigation = meta.story({
    name: "keeps focus on the combobox while keyboard navigation skips disabled choices and commits in order",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(root, '#meeting-timepicker');
        const events: string[] = [];
        for (const name of ['input', 'change']) {
            parts.input.addEventListener(name, (event) => events.push(`${event.type}:${event.target === parts.input}:${event.isTrusted}`));
        }
        parts.input.focus();

        await userEvent.keyboard('{ArrowDown}');
        await waitForPopover(parts.popup, true);
        expect(document.activeElement).toBe(parts.input);
        expect(activeOption(parts)?.dataset.value).toBe('09:30');
        expect(activeOption(parts)?.getAttribute('aria-selected')).toBe('true');

        await userEvent.keyboard('{ArrowDown}');
        await whenCemRendered(parts.host);
        expect(activeOption(parts)?.dataset.value).toBe('10:00');
        await userEvent.keyboard('{ArrowDown}');
        await whenCemRendered(parts.host);
        expect(activeOption(parts)?.dataset.value).toBe('11:00');
        await userEvent.keyboard('{Enter}');
        await waitForPopover(parts.popup, false);
        await nextRenderFrame();
        expect(parts.input.value).toBe('11:00');
        expect(document.activeElement).toBe(parts.input);
        expect(events).toEqual(['input:true:false', 'change:true:false']);

        await userEvent.keyboard('{ArrowUp}');
        await waitForPopover(parts.popup, true);
        const valueBeforeEscape = parts.input.value;
        await userEvent.keyboard('{Escape}');
        await waitForPopover(parts.popup, false);
        await nextRenderFrame();
        expect(parts.input.value).toBe(valueBeforeEscape);
        expect(document.activeElement).toBe(parts.input);
    },
});

export const PointerCommit = meta.story({
    name: "opens through native input and toggle clicks, commits pointer choice on the input, and closes outside",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(root, '#meeting-timepicker');
        const toggle = requiredToggle(parts);
        const events: string[] = [];
        toggle.addEventListener('click', (event) => events.push(`toggle:${event.isTrusted}`));
        for (const name of ['input', 'change']) {
            parts.input.addEventListener(name, (event) => events.push(`${event.type}:${event.target === parts.input}`));
        }

        await userEvent.click(toggle);
        await waitForPopover(parts.popup, true);
        expect(events).toEqual(['toggle:true']);
        expect(document.activeElement).toBe(parts.input);
        await userEvent.click(optionFor(parts, '10:00'));
        await waitForPopover(parts.popup, false);
        expect(parts.input.value).toBe('10:00');
        expect(events).toEqual(['toggle:true', 'input:true', 'change:true']);

        await userEvent.click(parts.input);
        await waitForPopover(parts.popup, true);
        await userEvent.click(requiredElement(root, '[data-timepicker-focus-start]'));
        await waitForPopover(parts.popup, false);
        expect(parts.input.value).toBe('10:00');
        expect(events).toEqual(['toggle:true', 'input:true', 'change:true']);
    },
});

export const DisabledAndMalformed = meta.story({
    name: "suppresses every disabled route and rejects malformed owner vocabulary without substitution",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const disabled = timepickerParts(root, '#disabled-timepicker');
        const malformed = timepickerParts(root, '#malformed-timepicker', false);

        expect(disabled.input.disabled).toBe(true);
        expect(requiredToggle(disabled).disabled).toBe(true);
        disabled.input.click();
        requiredToggle(disabled).click();
        await nextRenderFrame();
        expect(disabled.popup.matches(':popover-open')).toBe(false);

        disabled.host.removeAttribute('disabled');
        await waitFor(() => !disabled.input.disabled && !requiredToggle(disabled).disabled, 'disabled state clears');
        disabled.input.click();
        await waitForPopover(disabled.popup, true);
        disabled.host.setAttribute('disabled', '');
        await waitForPopover(disabled.popup, false);
        expect(disabled.input.disabled).toBe(true);

        expect(malformed.owner.dataset.mode).toBe('invalid');
        expect(malformed.owner.querySelectorAll(':scope > input[slot="input"]')).toHaveLength(2);
        expect(malformed.popup.querySelectorAll('[role="option"]')).toHaveLength(0);
        expect(malformed.inputs.every((input) => input.getAttribute('role') !== 'combobox')).toBe(true);
    },
});

export const StatePaintAndGeometry = meta.story({
    name: "keeps hover, focus-visible, expanded, active, selected, and disabled paint independent and geometry-stable",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent } = await import('vitest/browser');
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(root, '#meeting-timepicker');
        const inputIdentity = parts.input;
        const hostAttributes = attributes(parts.host);
        const baselineGeometry = geometry(parts.input);
        const baselineValue = parts.input.value;
        const mutationEvents: string[] = [];
        for (const name of ['input', 'change', 'cem-timepicker-toggle']) {
            parts.host.addEventListener(name, (event) => mutationEvents.push(event.type));
        }

        await userEvent.hover(parts.input);
        expect(parts.input.matches(':hover')).toBe(true);
        expect(getComputedStyle(parts.input).boxShadow).toBe('none');
        expect(geometry(parts.input)).toEqual(baselineGeometry);
        await userEvent.unhover(parts.input);

        requiredElement<HTMLButtonElement>(root, '[data-timepicker-focus-start]').focus();
        await userEvent.keyboard('{Tab}');
        expect(document.activeElement).toBe(parts.input);
        expect(parts.input.matches(':focus-visible')).toBe(true);
        expect(geometry(parts.input)).toEqual(baselineGeometry);

        await userEvent.keyboard('{ArrowDown}');
        await waitForPopover(parts.popup, true);
        const selectedActive = optionFor(parts, '09:30');
        expect(selectedActive.getAttribute('aria-selected')).toBe('true');
        expect(getComputedStyle(selectedActive).backgroundColor).toBe(
            resolveTokenColor(selectedActive, '--cem-select-option-active-background'),
        );
        const selectedState = semanticOptionState(parts);
        const hover = optionFor(parts, '10:00');
        const hoverGeometry = geometry(hover);
        await userEvent.hover(hover);
        expect(getComputedStyle(hover).backgroundColor).toBe(
            resolveTokenColor(hover, '--cem-select-option-hover-background'),
        );
        expect(semanticOptionState(parts)).toEqual(selectedState);
        expect(geometry(hover)).toEqual(hoverGeometry);
        await userEvent.unhover(hover);

        expect(parts.input.value).toBe(baselineValue);
        expect(requiredElement(root, '#meeting-time')).toBe(inputIdentity);
        expect(attributes(parts.host)).toEqual(hostAttributes);
        expect(geometry(parts.input)).toEqual(baselineGeometry);
        expect(mutationEvents).toEqual([]);
    },
});

export const LiveBoundsAndExpansion = meta.story({
    name: "supports a silent expanded property while live range changes update validity and option suppression",
    render: () => timepickerContractFixture,
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted native pointer and keyboard assertions.' } } },
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const root = canvasElement;
        for (const host of root.querySelectorAll<HTMLElement>('cem-timepicker')) await whenCemRendered(host);
        const parts = timepickerParts(root, '#meeting-timepicker');
        const host = parts.host as HTMLElement & { expanded: boolean };
        const events: string[] = [];
        for (const name of ['input', 'change', 'cem-timepicker-toggle']) host.addEventListener(name, () => events.push(name));

        host.expanded = true;
        await waitForPopover(parts.popup, true);
        expect(host.expanded).toBe(true);
        expect(host.hasAttribute('expanded')).toBe(false);
        host.expanded = false;
        await waitForPopover(parts.popup, false);

        parts.host.setAttribute('max', '09:15');
        await waitFor(() => optionFor(parts, '09:30').getAttribute('aria-disabled') === 'true', 'live max suppression');
        expect(parts.input.validity.customError).toBe(true);
        expect(parts.input.getAttribute('aria-invalid')).toBe('true');
        expect(events).toEqual([]);
    },
});

interface TimepickerParts {
    host: HTMLElement;
    input: HTMLInputElement;
    inputs: HTMLInputElement[];
    options: HTMLElement[];
    owner: HTMLElement;
    popup: HTMLElement;
    toggle: HTMLButtonElement | null;
}

function timepickerParts(root: ParentNode, selector: string, requireSingleInput = true): TimepickerParts {
    const host = requiredElement<HTMLElement>(root, selector);
    const owner = requiredElement<HTMLElement>(host, ':scope > .cem-timepicker');
    const inputs = [...owner.querySelectorAll<HTMLInputElement>(':scope > input[slot="input"]')];
    if (requireSingleInput && inputs.length !== 1) throw new Error(`Expected one timepicker input: ${selector}`);
    return {
        host,
        input: inputs[0] ?? document.createElement('input'),
        inputs,
        options: [...owner.querySelectorAll<HTMLElement>('.cem-timepicker__option')],
        owner,
        popup: requiredElement(owner, ':scope > .cem-timepicker__popup'),
        toggle: owner.querySelector<HTMLButtonElement>(':scope > button[slot="toggle"]'),
    };
}

function requiredToggle(parts: TimepickerParts): HTMLButtonElement {
    if (!parts.toggle) throw new Error('Missing required timepicker toggle');
    return parts.toggle;
}

function optionValues(parts: TimepickerParts): string[] {
    return parts.options.map((option) => option.dataset.value ?? '');
}

function optionLabels(parts: TimepickerParts): string[] {
    return parts.options.map((option) => option.textContent ?? '');
}

function optionFor(parts: TimepickerParts, value: string): HTMLElement {
    const option = parts.owner.querySelector<HTMLElement>(`.cem-timepicker__option[data-value="${value}"]`);
    if (!option) throw new Error(`Missing timepicker option: ${value}`);
    return option;
}

function activeOption(parts: TimepickerParts): HTMLElement | null {
    return parts.owner.querySelector<HTMLElement>('.cem-timepicker__option[data-active="true"]');
}

function semanticOptionState(parts: TimepickerParts): string[] {
    return parts.options.map((option) => [
        option.dataset.value,
        option.dataset.active,
        option.getAttribute('aria-selected'),
        option.getAttribute('aria-disabled'),
    ].join(':'));
}

function setNativeValue(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
}

function attributes(element: Element): Record<string, string> {
    return Object.fromEntries([...element.attributes].map((attribute) => [attribute.name, attribute.value]));
}

function geometry(element: Element): { height: number; width: number; x: number; y: number } {
    const rect = element.getBoundingClientRect();
    return { height: rect.height, width: rect.width, x: rect.x, y: rect.y };
}

function resolveTokenColor(owner: HTMLElement, token: string): string {
    const probe = owner.ownerDocument.createElement('span');
    probe.style.color = `var(${token})`;
    (owner.parentElement ?? owner.ownerDocument.body).append(probe);
    const value = getComputedStyle(probe).color;
    probe.remove();
    return value;
}

function requiredElement<T extends Element>(root: ParentNode | T | null, selector: string): T {
    if (root instanceof Element && root.matches(selector)) return root as T;
    const element = root?.querySelector<T>(selector);
    if (!element) throw new Error(`Missing required fixture element: ${selector}`);
    return element;
}


async function waitForPopover(popup: HTMLElement, open: boolean): Promise<void> {
    await waitFor(() => popup.matches(':popover-open') === open, `timepicker popup open=${String(open)}`);
}

async function waitForValue(input: HTMLInputElement, value: string): Promise<void> {
    await waitFor(() => input.value === value, `timepicker value ${value}`);
}

async function waitFor(predicate: () => boolean, label: string): Promise<void> {
    for (let attempt = 0; attempt < 120; attempt += 1) {
        if (predicate()) return;
        await nextRenderFrame();
    }
    throw new Error(`Timed out waiting for ${label}`);
}

async function nextRenderFrame(): Promise<void> {
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
}
function assertAriaReferenceIntegrity(root: ParentNode): void {
    for (const node of root.querySelectorAll('[aria-controls], [aria-labelledby], [aria-describedby]')) {
        for (const name of ['aria-controls', 'aria-labelledby', 'aria-describedby']) {
            for (const id of (node.getAttribute(name) ?? '').split(/\s+/).filter(Boolean)) {
                if (!node.ownerDocument.getElementById(id)) throw new Error(`Missing ARIA reference ${id}`);
            }
        }
    }
}

const timepickerContractFixture = "<section class=\"cem-theme-light\" data-timepicker-contract-fixture aria-label=\"Timepicker contract fixture\">\n  <button data-timepicker-focus-start type=\"button\">Focus start</button>\n\n  <form id=\"timepicker-form\">\n    <label for=\"meeting-time\">Meeting time</label>\n    <cem-timepicker id=\"meeting-timepicker\" min=\"09:00\" max=\"17:00\" interval=\"30\" required>\n      <input\n        id=\"meeting-time\"\n        slot=\"input\"\n        type=\"text\"\n        name=\"meeting-time\"\n        value=\"09:30\"\n        autocomplete=\"off\"\n      >\n      <button id=\"meeting-time-toggle\" slot=\"toggle\" type=\"button\" aria-label=\"Choose meeting time\">Choose</button>\n      <cem-option value=\"09:00\" label=\"9:00 AM\"></cem-option>\n      <cem-option value=\"09:30\" label=\"9:30 AM\"></cem-option>\n      <cem-option value=\"10:00\" label=\"10:00 AM\"></cem-option>\n      <cem-option value=\"10:30\" label=\"10:30 AM\" disabled></cem-option>\n      <cem-option value=\"11:00\" label=\"11:00 AM\"></cem-option>\n      <cem-option value=\"17:30\" label=\"5:30 PM\"></cem-option>\n    </cem-timepicker>\n    <button id=\"timepicker-submit\" type=\"submit\">Submit</button>\n    <button id=\"timepicker-reset\" type=\"reset\">Reset</button>\n  </form>\n\n  <label for=\"generated-time\">Generated time</label>\n  <cem-timepicker id=\"generated-timepicker\" min=\"08:00\" max=\"10:00\" interval=\"45\">\n    <input id=\"generated-time\" slot=\"input\" type=\"text\" value=\"08:45\">\n  </cem-timepicker>\n\n  <label for=\"disabled-time\">Disabled time</label>\n  <cem-timepicker id=\"disabled-timepicker\" disabled>\n    <input id=\"disabled-time\" slot=\"input\" type=\"text\" value=\"12:00\">\n    <button id=\"disabled-time-toggle\" slot=\"toggle\" type=\"button\" aria-label=\"Choose disabled time\">Choose</button>\n  </cem-timepicker>\n\n  <label for=\"invalid-time\">Invalid time</label>\n  <cem-timepicker id=\"invalid-timepicker\" min=\"09:00\" max=\"17:00\" invalid>\n    <input id=\"invalid-time\" slot=\"input\" type=\"text\" value=\"25:00\">\n  </cem-timepicker>\n\n  <cem-timepicker id=\"malformed-timepicker\">\n    <input slot=\"input\" type=\"text\" value=\"08:00\" aria-label=\"First malformed input\">\n    <input slot=\"input\" type=\"text\" value=\"09:00\" aria-label=\"Second malformed input\">\n  </cem-timepicker>\n\n  <button data-timepicker-focus-end type=\"button\">Focus end</button>\n</section>\n";
