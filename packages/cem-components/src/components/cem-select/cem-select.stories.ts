import { expect, userEvent, within, waitFor } from 'storybook/test';

import preview, {
    loadCemDeclaration,
    whenCemRendered,
    createCemStoryRuntime,
    mountCemView,
    cemComponentDeclarationSource,
} from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-select.xhtml?raw';

interface CemSelectElement extends HTMLElement {
    disabled: boolean;
    form: HTMLFormElement | null;
    multiple: boolean;
    required: boolean;
    size: number;
    type: 'select-multiple' | 'select-one';
    value: string;
    selectedValues: string[];
    validity: ValidityState;
    validationMessage: string;
    checkValidity(): boolean;
    setSelectedValues(values: readonly string[]): void;
}

const meta = preview.meta({
    component: 'cem-select',
    title: 'CEM Components/cem-select',
    loaders: [async () => {
        await loadCemDeclaration('cem-radio', await cemComponentDeclarationSource('cem-radio'));
        await loadCemDeclaration('cem-select', declarationSource);
        return {};
    }],
});

function required<T extends Element = HTMLElement>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing ${selector}`);
    return element;
}

export const AdaptiveRadioBoundaries = meta.story({
    render: () => [0, 1, 7, 8].map(count => `<form><cem-select radio-threshold="7" name="choice" label="${count} choices" value="${count ? '0' : ''}"><option value="" data-placeholder>Choose a value</option>${Array.from({ length: count }, (_, i) => `<option value="${i}">Choice ${i}</option>`).join('')}</cem-select></form>`).join(''),
    play: async ({ canvasElement }) => {
        for (const [index, host] of [...canvasElement.querySelectorAll<CemSelectElement>('cem-select')].entries()) {
            await whenCemRendered(host);
            for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio);
            const count = [0, 1, 7, 8][index];
            expect(host.querySelectorAll('input[type=radio]')).toHaveLength(count < 8 ? count : 0);
            expect(host.querySelector('[role=combobox]') !== null).toBe(count === 8);
            if (count < 8) expect(host.querySelector('[role=radiogroup]')).toHaveAccessibleName(`${count} choices`);
            if (!count) expect(host.textContent).toContain('No options available.');
            const form = host.closest('form'); if (!form) throw new Error('Missing owner form');
            expect([...new FormData(form).keys()]).toEqual(['choice']);
            expect(new FormData(form).get('choice')).toBe(count ? '0' : '');
        }
    },
});

export const AdaptiveRadioFormAndKeyboard = meta.story({
    name: 'Adaptive radio form and keyboard (browser runner)',
    render: () => '<form><fieldset><cem-select radio-threshold="7" name="plan" label="Plan" required value=""><option value="" data-placeholder>Choose a plan</option><optgroup label="Available"><option value="basic"><strong>Basic</strong> plan</option><option value="blocked" disabled>Blocked</option><option value="pro">Pro</option></optgroup></cem-select></fieldset></form>',
    play: async ({ canvasElement }) => {
        const host = required<CemSelectElement>(canvasElement, 'cem-select');
        await whenCemRendered(host); for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio);
        const form = required<HTMLFormElement>(canvasElement, 'form'), fieldset = required<HTMLFieldSetElement>(form, 'fieldset');
        expect(host.checkValidity()).toBe(false);
        const events: string[] = []; host.addEventListener('input', () => events.push('input')); host.addEventListener('change', () => events.push('change'));
        const radios = [...host.querySelectorAll<HTMLInputElement>('input[type=radio]')];
        expect(radios[0]).toHaveAccessibleName('Basic plan'); expect(radios[1]).toBeDisabled();
        await userEvent.click(radios[0]); await whenCemRendered(host);
        expect(host.value).toBe('basic'); expect(events).toEqual(['input', 'change']);
        expect([...new FormData(form).entries()]).toEqual([['plan', 'basic']]);
        expect(host.checkValidity()).toBe(true);
        if (import.meta.env.MODE === 'test') {
            const { userEvent: native } = await import('vitest/browser');
            await native.click(radios[0]); await native.keyboard('{ArrowDown}'); await whenCemRendered(host);
            expect(host.value).toBe('pro'); expect(document.activeElement).toBe(radios[2]);
            expect(events).toEqual(['input', 'change', 'input', 'change']);
        }
        fieldset.disabled = true; await whenCemRendered(host);
        expect(new FormData(form).has('plan')).toBe(false);
        for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) { await whenCemRendered(radio); expect(radio.querySelector('input')).toBeDisabled(); }
        fieldset.disabled = false; form.reset(); await whenCemRendered(host);
        expect(host.value).toBe(''); expect(host.checkValidity()).toBe(false);
        host.setAttribute('invalid', 'false'); host.setAttribute('busy', 'false'); await whenCemRendered(host);
        for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) {
            await whenCemRendered(radio);
            expect(radio.querySelector('input')).toHaveAttribute('aria-invalid', 'true');
            expect(radio.querySelector('input')).toHaveAttribute('aria-busy', 'true');
        }
        expect(host.querySelector('[role=radiogroup]')).toHaveAttribute('aria-invalid', 'true');
    },
});

export const AdaptiveRadioTransitions = meta.story({
    render: () => `<cem-select label="Adaptive selection" radio-threshold="7" value="b"><option value="a">Alpha</option><option value="b">Beta</option><option value="c">Gamma</option></cem-select><cem-select radio-threshold="7" label="Explicit listbox" size="3"><option value="a">Alpha</option></cem-select>`,
    play: async ({ canvasElement }) => {
        const [host, list] = [...canvasElement.querySelectorAll<CemSelectElement>('cem-select')];
        await whenCemRendered(host); await whenCemRendered(list);
        expect(list.querySelector('[role=listbox]')).not.toBeNull();
        host.value = 'c'; await whenCemRendered(host);
        for (const threshold of ['2', '7', '0', 'invalid', '7']) {
            host.setAttribute('radio-threshold', threshold); await whenCemRendered(host);
            for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio);
            expect(host.value).toBe('c');
            expect(host.querySelector('[role=radiogroup]') !== null).toBe(threshold === '7');
            if (threshold === '7') expect(host.querySelector('input[value=c]')).toBeChecked();
        }
    },
});

export const AdaptiveRadioPayloadTransitions = meta.story({
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const { runtime, declare, scope } = createCemStoryRuntime(canvasElement, false);
        const tag = `adaptive-choice-${crypto.randomUUID()}`;
        await declare(await cemComponentDeclarationSource('cem-radio'), 'cem-radio');
        await declare(declarationSource, 'cem-select');
        await declare(`<cem-element><template type="text/cem-ml">{module | {slice @name=choices}{slice @name=value}{body | {cem-select @label="Dynamic choices" @radio-threshold=7 @value={datadom.slices.value} @host-command=choose @host-command-event=change | {option @value="" @data-placeholder=true | Choose a value}{cem:for-each @as=item @select=datadom.slices.choices | {option @value={item.value} | {$ | item.label}}}}}}</template></cem-element>`, tag);
        const element = document.createElement(tag); canvasElement.append(element);
        const choices = (count: number) => Array.from({ length: count }, (_, i) => ({ value: String(i), label: `Choice ${i}` }));
        let selected = '5';
        const view = mountCemView(runtime, { root: canvasElement, element, tag,
            state: { choices: choices(7), value: selected }, commands: { choose: ({ value }) => { selected = value ?? ''; view.update({ value: selected }); } } });
        const settle = async () => { await view.whenSettled(); const host = required<CemSelectElement>(element, 'cem-select'); await whenCemRendered(host); for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio); return host; };
        try {
            let host = await settle();
            await userEvent.click(required(host, 'input[value="2"]')); host = await settle();
            expect(selected).toBe('2');
            for (const count of [8, 7]) {
                view.update({ choices: choices(count) }); host = await settle();
                expect(host.value).toBe('2');
                await waitFor(() => expect(Boolean(host.querySelector('[role=combobox]'))).toBe(count === 8));
                if (count === 7) expect(host.querySelector('input[value="2"]')).toBeChecked();
            }
            view.update({ choices: choices(1) }); host = await settle();
            expect(host.value).toBe(''); // Removed values never select a different build implicitly.
            view.update({ choices: [] }); host = await settle();
            expect(host.textContent).toContain('No options available.');
        } finally { view.dispose(); element.remove(); scope.dispose(); }
    },
});

export const AdaptiveRadioThemes = meta.story({
    render: () => ['light', 'dark', 'projector', 'contrast-light', 'contrast-dark', 'native'].map(mode => `<section class="cem-theme-${mode}" style="--cem-typography-ui-font-size:19px"><cem-select label="Themed choices" radio-threshold="7" value="one"><option value="one">One</option><option value="two">Two</option></cem-select></section>`).join(''),
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<CemSelectElement>('cem-select')) {
            await whenCemRendered(host);
            for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio);
            expect(host.querySelector('input[value=one]')).toBeChecked();
            expect(getComputedStyle(required(host, '[part~=radios]')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
            expect(getComputedStyle(required(host, 'cem-radio [part=label]')).fontSize).toBe('19px');
            expect(host.querySelector('[role=radiogroup]')).toHaveAccessibleName('Themed choices');
        }
    },
});

export const FieldLabelHierarchy = meta.story({
    render: () => ['light', 'dark', 'contrast-light', 'contrast-dark'].flatMap(theme =>
        ['sparse', 'normal', 'compact', 'super-compact'].map(density =>
            `<section class="cem-theme-${theme}" data-cem-density="${density}"><cem-select label="Build configuration"><cem-option value="build" selected>Build the project</cem-option></cem-select></section>`)).join(''),
    play: async ({ canvasElement }) => {
        for (const host of canvasElement.querySelectorAll<HTMLElement>('cem-select')) {
            await whenCemRendered(host);
            const label = host.querySelector<HTMLElement>('[part~=label]');
            const control = host.querySelector<HTMLElement>('[role=combobox]');
            const root = host.querySelector<HTMLElement>('[part~=root]');
            if (!label || !control || !root) throw new Error('Missing labeled select structure');
            const caption = getComputedStyle(label), field = getComputedStyle(control), group = getComputedStyle(root);
            await expect(control).toHaveAccessibleName('Build configuration');
            await expect(control.getAttribute('aria-labelledby')).toBe(label.id);
            await expect(Number.parseFloat(caption.fontSize)).toBeLessThan(Number.parseFloat(field.fontSize));
            await expect(caption.fontWeight).toBe(caption.getPropertyValue('--cem-typography-tag-font-weight').trim());
            await expect(caption.fontFamily).toBe(field.fontFamily);
            await expect(label.matches('a,button,[role=button],[role=link]')).toBe(false);
            const distance = control.getBoundingClientRect().top - label.getBoundingClientRect().bottom;
            await expect(Math.abs(distance - Number.parseFloat(group.rowGap))).toBeLessThan(0.5);
        }
    },
});

export const ListboxScrollOwnership = meta.story({
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const originalScroll = window.scrollY;
        const section = canvasElement.querySelector('section') as HTMLElement;
        try {
            window.scrollTo(0, 0);
            section.innerHTML = `<div style="height:150vh"></div><cem-select label="Offscreen choices" size="3">${
                Array.from({ length: 12 }, (_, index) => `<cem-option value="${index}"${index === 11 ? ' selected' : ''}>Choice ${index}</cem-option>`).join('')
            }</cem-select>`;
            const host = section.querySelector<HTMLElement>('cem-select') as HTMLElement;
            await whenCemRendered(host);
            await expect(window.scrollY).toBe(0);
            const listbox = host.querySelector<HTMLElement>('[role=listbox]') as HTMLElement;
            const visible = (option: Element) => {
                const rect = option.getBoundingClientRect();
                const box = listbox.getBoundingClientRect();
                return rect.top >= box.top && rect.bottom <= box.bottom;
            };
            await expect(visible(listbox.querySelector('[aria-selected=true]') as HTMLElement)).toBe(true);
            await userEvent.click(listbox.querySelector('[aria-selected=true]') as HTMLElement);
            await userEvent.keyboard('{Home}');
            await whenCemRendered(host);
            await expect(visible(listbox.querySelector('[role=option]') as HTMLElement)).toBe(true);
            await expect((host as CemSelectElement).value).toBe('0');
        } finally {
            section.replaceChildren();
            window.scrollTo(0, originalScroll);
        }
    },
});

export const PopupStacking = meta.story({
    render: () => `<section><cem-select label="First"><cem-option value="one">One</cem-option><cem-option value="two">Two</cem-option></cem-select><cem-select label="Second"><cem-option value="one">One</cem-option><cem-option value="two">Two</cem-option></cem-select></section>`,
    play: async ({ canvasElement }) => {
        const container = canvasElement.querySelector('section')!;
        const hosts = [...container.querySelectorAll<CemSelectElement>('cem-select')];
        for (const host of hosts) await whenCemRendered(host);
        const host = hosts[0];
        const control = host.querySelector<HTMLElement>('[role=combobox]')!;
        await userEvent.click(control);
        await whenCemRendered(host);
        const popup = host.querySelector<HTMLElement>('[part~=popup]')!;
        await expect(popup).not.toBeNull();
        await expect(getComputedStyle(popup).zIndex).toBe('1');
        container.style.setProperty('--cem-select-popup-z-index', '7');
        await expect(getComputedStyle(popup).zIndex).toBe('7');
        host.style.setProperty('--cem-select-popup-z-index', '9');
        await whenCemRendered(host);
        await expect(getComputedStyle(popup).zIndex).toBe('9');
        await expect(getComputedStyle(hosts[1]).getPropertyValue('--cem-select-popup-z-index').trim()).toBe('7');
        host.style.removeProperty('--cem-select-popup-z-index');
        await whenCemRendered(host);
        await expect(getComputedStyle(popup).zIndex).toBe('7');
        const option = within(popup).getByRole('option', { name: 'Two' });
        if (import.meta.env.MODE === 'test') {
            const { userEvent: native } = await import('vitest/browser');
            await native.click(option);
        } else {
            await userEvent.click(option);
        }
        await whenCemRendered(host);
        await expect(host.value).toBe('two');
        container.style.removeProperty('--cem-select-popup-z-index');
        await userEvent.click(control);
        await whenCemRendered(host);
        await expect(getComputedStyle(host.querySelector<HTMLElement>('[part~=popup]')!).zIndex).toBe('1');
    },
});

export const IndicatorThemeOverrides = meta.story({
    parameters: { docs: { description: { story: 'Existing theme indicator colors inherit through combined select states. Trusted focus and hover checks run only in the Vitest browser runner.' } } },
    render: () => `<section class="cem-theme-light"><cem-select label="Role"><cem-option value="author">Author</cem-option><cem-option value="editor">Editor</cem-option></cem-select></section>`,
    play: async ({ canvasElement }) => {
        const container = canvasElement.querySelector('section')!;
        const host = container.querySelector<HTMLElement>('cem-select')!;
        await whenCemRendered(host);
        const control = host.querySelector<HTMLElement>('[role=combobox]')!;
        const colors = {
            '--cem-input-indicator-anchor-color': 'rgb(11, 22, 33)',
            '--cem-input-indicator-anchor-hover-color': 'rgb(22, 33, 44)',
            '--cem-input-indicator-anchor-pending-color': 'rgb(33, 44, 55)',
            '--cem-input-indicator-anchor-invalid-color': 'rgb(44, 55, 66)',
            '--cem-input-indicator-anchor-invalid-hover-color': 'rgb(55, 66, 77)',
            '--cem-input-indicator-anchor-disabled-color': 'rgb(66, 77, 88)',
            '--cem-input-indicator-selection-color': 'rgb(88, 99, 110)',
        };
        Object.entries(colors).forEach(([property, value]) => container.style.setProperty(property, value));
        const shadow = () => getComputedStyle(control).boxShadow;
        for (const appearance of ['underline', 'outline']) {
            host.setAttribute('indicator', appearance);
            await whenCemRendered(host);
            await expect(shadow()).toBe('none');
            host.setAttribute('busy', '');
            await whenCemRendered(host);
            await expect(shadow()).toContain(colors['--cem-input-indicator-anchor-pending-color']);
            host.setAttribute('invalid', '');
            await whenCemRendered(host);
            await expect(shadow()).toContain(colors['--cem-input-indicator-anchor-invalid-color']);
            if (import.meta.env.MODE === 'test') {
                const { userEvent: native } = await import('vitest/browser');
                await native.hover(control);
                await expect(shadow()).toContain(colors['--cem-input-indicator-anchor-invalid-hover-color']);
                await native.unhover(control);
                control.focus();
                await native.keyboard('{ArrowDown}');
                await whenCemRendered(host);
                await expect(control.matches(':focus-visible')).toBe(true);
                await expect(control).toHaveAttribute('aria-expanded', 'true');
                // The theme binds zebra colors on focused controls for the active mode.
                const probe = document.createElement('span');
                probe.style.color = 'var(--cem-zebra-color-1)';
                control.append(probe);
                const focusColor = getComputedStyle(probe).color;
                probe.remove();
                await expect(shadow()).toContain(focusColor);
                await expect(shadow()).toContain(colors['--cem-input-indicator-selection-color']);
                host.style.setProperty('--cem-input-indicator-selection-color', 'rgb(99, 110, 121)');
                await whenCemRendered(host);
                await expect(shadow()).toContain('rgb(99, 110, 121)');
                host.style.removeProperty('--cem-input-indicator-selection-color');
                await whenCemRendered(host);
                await expect(shadow()).toContain(colors['--cem-input-indicator-selection-color']);
                await native.keyboard('{Escape}');
                control.blur();
            }
            host.setAttribute('disabled', '');
            await whenCemRendered(host);
            await expect(shadow()).toBe('none');
            for (const attribute of ['disabled', 'busy', 'invalid']) host.removeAttribute(attribute);
            await whenCemRendered(host);
        }
        Object.keys(colors).forEach(property => container.style.removeProperty(property));
        await expect(shadow()).not.toContain(colors['--cem-input-indicator-anchor-color']);
    },
});

export const NativeHidden = meta.story({
    parameters: { docs: { description: { story: 'Native host visibility and state retention. Trusted keyboard checks run only in the Vitest browser runner.' } } },
    render: () => `<button data-before>Before</button><cem-select hidden label="Role"><cem-option value="author">Author</cem-option><cem-option value="editor" selected>Editor</cem-option></cem-select><button data-after>After</button>`,
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector<HTMLElement>('cem-select')!;
        await whenCemRendered(host);
        const control = host.querySelector<HTMLElement>('[role=combobox]')!;
        const verifyHidden = async () => {
            await expect(getComputedStyle(host).display).toBe('none');
            await expect(host.getClientRects().length).toBe(0);
            await expect(control.getClientRects().length).toBe(0);
            await expect(control.hasAttribute('hidden')).toBe(false);
            if (import.meta.env.MODE === 'test') {
                const { userEvent: native } = await import('vitest/browser');
                canvasElement.querySelector<HTMLButtonElement>('[data-before]')!.focus();
                await native.keyboard('{Tab}');
                await expect(document.activeElement).toBe(canvasElement.querySelector('[data-after]'));
            }
        };
        await verifyHidden();
        for (const value of ['', 'hidden', 'false']) {
            host.removeAttribute('hidden');
            await whenCemRendered(host);
            await expect(getComputedStyle(host).display).not.toBe('none');
            await expect(host.getClientRects().length).toBeGreaterThan(0);
            await expect(host.querySelector<HTMLElement>('[role=combobox]')!).toBe(control);
            await expect((host as CemSelectElement).value).toBe('editor');
            host.setAttribute('hidden', value);
            await whenCemRendered(host);
            await verifyHidden();
        }
        for (const value of ['until-found', 'UnTiL-FoUnD']) {
            host.setAttribute('hidden', value);
            await whenCemRendered(host);
            await expect(host.hidden).toBe('until-found');
            await expect(getComputedStyle(host).display).not.toBe('none');
            await expect(getComputedStyle(host).contentVisibility).toBe('hidden');
            await expect(host.querySelector<HTMLElement>('[role=combobox]')!).toBe(control);
        }
        host.removeAttribute('hidden');
        await whenCemRendered(host);
        await expect(host.querySelector<HTMLElement>('[role=combobox]')!).toBe(control);
        await expect((host as CemSelectElement).value).toBe('editor');
        if (import.meta.env.MODE === 'test') {
            const { userEvent: native } = await import('vitest/browser');
            canvasElement.querySelector<HTMLButtonElement>('[data-before]')!.focus();
            await native.keyboard('{Tab}');
            await expect(document.activeElement).toBe(control);
        }
    },
});

export const Default = meta.story({
    render: () => `
        <cem-select name="role" label="Role">
            <cem-option-group label="Publishing">
                <cem-option value="author" selected>
                    <strong>Author</strong>
                    <small>Can create content</small>
                </cem-option>
                <cem-option value="editor">Editor</cem-option>
            </cem-option-group>
            <cem-option value="reader">Reader</cem-option>
            <cem-option value="retired" disabled>Retired</cem-option>
        </cem-select>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);
        const events: string[] = [];
        select?.addEventListener('input', () => events.push('input'));
        select?.addEventListener('change', () => events.push('change'));

        const control = canvas.getByRole('combobox', { name: 'Role' });
        await expect(control).toHaveAttribute('part', 'control');
        await expect(select?.querySelector('[part~="root"]')).not.toBeNull();
        await expect(select?.querySelector('[part~="label"]')).not.toBeNull();
        await expect(control).toHaveTextContent('Author');
        await expect(select?.value).toBe('author');
        await expect(select?.type).toBe('select-one');
        const declaration = document.querySelector<HTMLElement>(
            'cem-element[data-cem-storybook-declaration="cem-select"]'
        );
        const declarationStyles = declaration?.querySelectorAll<HTMLStyleElement>(
            ':scope > style[data-cem-declaration-style="private"]'
        );
        await expect(select?.querySelector('style')).toBeNull();
        await expect(declarationStyles?.length).toBe(1);
        await expect(declarationStyles?.[0]?.textContent).toMatch(/@scope\s*\(\s*cem-select\s*\)/u);
        await expect(select).toHaveAttribute('data-cem-render-scope');
        await expect(select).not.toHaveAttribute('data-cem-instance-scope');
        await expect(select).not.toHaveAttribute('data-cem-scope');

        await userEvent.tab();
        await expect(control).toHaveFocus();
        await expect(control.matches(':focus-visible')).toBe(true);

        await userEvent.click(control);
        await whenCemRendered(select as CemSelectElement);
        await expect(control).toHaveAttribute('aria-expanded', 'true');
        await expect(control).toHaveAttribute('aria-controls');
        await expect(canvas.getByRole('group', { name: 'Publishing' })).toBeVisible();
        await expect(canvas.getByRole('group', { name: 'Publishing' })).toHaveAttribute('part', 'group');
        await expect(canvas.getByRole('option', { name: /Author/ }).querySelector('strong')).toHaveTextContent('Author');
        await expect(canvas.getByRole('option', { name: /Author/ })).toHaveAttribute('part', 'option');
        await expect(canvas.getByRole('option', { name: 'Retired' })).toHaveAttribute('aria-disabled', 'true');

        await userEvent.click(canvas.getByRole('option', { name: 'Editor' }));
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.value).toBe('editor');
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        await expect(events).toEqual(['input', 'change']);

        await userEvent.click(control);
        await userEvent.keyboard('{ArrowDown}{Escape}');
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.value).toBe('editor');
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        await expect(events).toEqual(['input', 'change']);
    },
});

export const StylesheetOwnership = meta.story({
    render: () => `
        <cem-select label="First">
            <cem-option value="one" selected>One</cem-option>
        </cem-select>
        <cem-select label="Second">
            <cem-option value="two" selected>Two</cem-option>
        </cem-select>
    `,
    play: async ({ canvasElement }) => {
        const instances = Array.from(canvasElement.querySelectorAll<CemSelectElement>('cem-select'));
        await expect(instances).toHaveLength(2);
        await Promise.all(instances.map(whenCemRendered));

        const declaration = document.querySelector<HTMLElement>(
            'cem-element[data-cem-storybook-declaration="cem-select"]'
        );
        const styles = declaration?.querySelectorAll<HTMLStyleElement>(
            ':scope > style[data-cem-declaration-style]'
        );
        await expect(styles?.length).toBe(1);
        await expect(instances.every((instance) => instance.querySelector('style') === null)).toBe(true);
        await expect(getComputedStyle(instances[0]).display).toBe('inline-block');
        await expect(getComputedStyle(instances[1]).display).toBe('inline-block');
    },
});

export const FormAndKeyboard = meta.story({
    render: () => `
        <form>
            <p id="role-help">Choose the closest role.</p>
            <p id="role-error">Role is required.</p>
            <cem-select id="required-role" name="role" label="Role" required invalid describedby="role-help" error="role-error">
                <cem-option value="">Choose a role</cem-option>
                <cem-option value="author">
                    <strong>Author</strong>
                    <small>Can create content</small>
                </cem-option>
                <cem-option value="editor">Editor</cem-option>
                <cem-option value="retired" disabled>Retired</cem-option>
            </cem-select>
        </form>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const form = canvasElement.querySelector<HTMLFormElement>('form');
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(form).not.toBeNull();
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);
        const events: string[] = [];
        select?.addEventListener('input', () => events.push('input'));
        select?.addEventListener('change', () => events.push('change'));

        const control = canvas.getByRole('combobox', { name: 'Role' });
        await expect(select as CemSelectElement).toHaveAttribute('required');
        await expect(control).toHaveAttribute('aria-invalid', 'true');
        await expect(control).toHaveAttribute('aria-describedby', 'role-help');
        await expect(control).toHaveAttribute('aria-errormessage', 'role-error');
        await expect(select?.checkValidity()).toBe(false);
        await expect(select?.validity.valueMissing).toBe(true);
        await expect(select?.validationMessage).not.toBe('');
        await expect(select?.form).toBe(form);

        await userEvent.click(control);
        await userEvent.keyboard('{ArrowDown}{Enter}');
        await whenCemRendered(select as CemSelectElement);

        await expect(select?.value).toBe('author');
        await expect(control).toHaveTextContent('Author');
        await expect(select?.checkValidity()).toBe(true);
        await expect(new FormData(form as HTMLFormElement).get('role')).toBe('author');
        await expect(events).toEqual(['input', 'change']);

        select?.setSelectedValues(['']);
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.checkValidity()).toBe(false);
        await expect(events).toEqual(['input', 'change']);

        form?.reset();
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.value).toBe('');
    },
});

export const Loading = meta.story({
    render: () => `
        <cem-select name="role" label="Role" busy>
            <cem-option value="author" selected>Author</cem-option>
            <cem-option value="editor">Editor</cem-option>
        </cem-select>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);

        const control = canvas.getByRole('combobox', { name: 'Role' });
        await expect(control).toHaveAttribute('data-state', 'loading');
        await expect(control).toHaveAttribute('aria-busy', 'true');
        await expect(select?.value).toBe('author');
    },
});

export const MultipleListbox = meta.story({
    render: () => `
        <form>
            <cem-select name="tag" label="Tags" multiple size="4">
                <cem-option value="accessibility" selected>Accessibility</cem-option>
                <cem-option value="design">Design</cem-option>
                <cem-option value="runtime">Runtime</cem-option>
                <cem-option value="deprecated" disabled>Deprecated</cem-option>
            </cem-select>
        </form>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const form = canvasElement.querySelector<HTMLFormElement>('form');
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(form).not.toBeNull();
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);

        const listbox = canvas.getByRole('listbox', { name: 'Tags' });
        await expect(select?.type).toBe('select-multiple');
        await expect(select?.multiple).toBe(true);
        await expect(select?.size).toBe(4);
        await expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
        await expect(new FormData(form as HTMLFormElement).getAll('tag')).toEqual(['accessibility']);
        await userEvent.click(canvas.getByRole('option', { name: 'Design' }));
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.selectedValues).toEqual(['accessibility', 'design']);

        listbox.focus();
        await userEvent.keyboard('{Control>}a{/Control}');
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.selectedValues).toEqual(['accessibility', 'design', 'runtime']);
        await expect(new FormData(form as HTMLFormElement).getAll('tag')).toEqual([
            'accessibility',
            'design',
            'runtime',
        ]);
    },
});

export const SingleListbox = meta.story({
    render: () => `
        <cem-select name="tier" label="Tier" size="3">
            <cem-option value="one">One</cem-option>
            <cem-option value="two" selected>Two</cem-option>
            <cem-option value="three">Three</cem-option>
        </cem-select>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);

        const listbox = canvas.getByRole('listbox', { name: 'Tier' });
        await expect(select?.type).toBe('select-one');
        await expect(select?.size).toBe(3);
        await expect(listbox).not.toHaveAttribute('aria-multiselectable');

        listbox.focus();
        await userEvent.keyboard('{ArrowDown}');
        await whenCemRendered(select as CemSelectElement);
        await expect(select?.value).toBe('three');
    },
});

export const Disabled = meta.story({
    render: () => `
        <form>
            <cem-select name="role" label="Role" disabled>
                <cem-option value="author" selected>Author</cem-option>
                <cem-option value="editor">Editor</cem-option>
            </cem-select>
        </form>
    `,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const form = canvasElement.querySelector<HTMLFormElement>('form');
        const select = canvasElement.querySelector<CemSelectElement>('cem-select');
        await expect(form).not.toBeNull();
        await expect(select).not.toBeNull();
        await whenCemRendered(select as CemSelectElement);

        const control = canvas.getByRole('combobox', { name: 'Role' });
        await expect(select?.disabled).toBe(true);
        await expect(control).toBeDisabled();
        await expect(new FormData(form as HTMLFormElement).has('role')).toBe(false);

        await userEvent.click(control);
        await expect(control).toHaveAttribute('aria-expanded', 'false');
    },
});

export const NativeMouseSelection = meta.story({
    parameters: { docs: { description: { story: 'Hold and release an option with the mouse. Trusted pointer assertions run in the Vitest browser runner.' } } },
    render: () => `<button type="button">Outside select</button><cem-select label="Mouse selection" value="primary">
        <cem-option value="primary">Primary</cem-option>
        <cem-option value="destructive"><strong>Destructive</strong></cem-option>
    </cem-select>`,
    play: async ({ canvasElement }) => {
        const select = canvasElement.querySelector('cem-select') as CemSelectElement;
        await whenCemRendered(select);
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        const canvas = within(canvasElement);
        const control = canvas.getByRole('combobox', { name: 'Mouse selection' });
        const events: string[] = [];
        select.addEventListener('input', () => events.push('input'));
        select.addEventListener('change', () => events.push('change'));
        await native.click(control);
        await whenCemRendered(select);
        const option = canvas.getByRole('option', { name: 'Destructive' });
        const down = new Promise<void>(resolve => option.addEventListener('pointerdown', () => resolve(), { once: true }));
        const click = Promise.resolve(native.click(option.querySelector('strong') as HTMLElement, { delay: 250 }));
        try {
            await down;
            await new Promise(resolve => setTimeout(resolve, 80));
            await expect(document.activeElement).toBe(control);
            await expect(control).toHaveAttribute('aria-expanded', 'true');
            await expect(select.value).toBe('primary');
            await expect(events).toEqual([]);
        } finally {
            await click;
        }
        await whenCemRendered(select);
        await expect(select.value).toBe('destructive');
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        await expect(document.activeElement).toBe(control);
        await expect(events).toEqual(['input', 'change']);
        await native.click(control);
        await whenCemRendered(select);
        const outside = canvas.getByRole('button', { name: 'Outside select' });
        await native.click(outside);
        await whenCemRendered(select);
        await expect(document.activeElement).toBe(outside);
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        await expect(events).toEqual(['input', 'change']);
    },
});

export const PendingSelectFocusTransfer = meta.story({
    render: () => `<cem-select label="Priority" size="3"><option value="low">Low</option><option value="high">High</option></cem-select>
        <input aria-label="Notes" value="Native selection">`,
    play: async ({ canvasElement }) => {
        const host = required<CemSelectElement>(canvasElement, 'cem-select');
        const notes = required<HTMLInputElement>(canvasElement, 'input');
        await whenCemRendered(host);
        const list = required(host, '[role=listbox]');
        list.focus();
        // Keep both operations in one task so focus moves before the queued render.
        host.value = 'high';
        notes.focus();
        notes.setSelectionRange(2, 8, 'backward');
        await whenCemRendered(host);
        await expect(required(host, '[role=listbox]')).toBe(list);
        await expect(required(host, '[aria-selected=true]')).toHaveTextContent('High');
        await expect(notes).toHaveFocus();
        await expect([notes.selectionStart, notes.selectionEnd, notes.selectionDirection]).toEqual([2, 8, 'backward']);
    },
});

export const PendingSelectDialogReturn = meta.story({
    render: () => `<cem-select label="Priority" size="3"><option value="low" selected>Low</option><option value="high">High</option></cem-select>
        <button type="button">Choose priority</button>
        <dialog aria-label="Priority choices"><button type="button">Done</button></dialog>`,
    play: async ({ canvasElement }) => {
        const host = required<CemSelectElement>(canvasElement, 'cem-select');
        const trigger = required<HTMLButtonElement>(canvasElement, 'button');
        const dialog = required<HTMLDialogElement>(canvasElement, 'dialog');
        await whenCemRendered(host);
        const list = required(host, '[role=listbox]');
        list.focus();
        // Native close must restore the launcher before the select consumes its old request.
        list.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
        trigger.focus();
        dialog.showModal();
        dialog.close();
        const returned = document.activeElement;
        await whenCemRendered(host);
        await expect(host.value).toBe('high');
        await expect(returned).toBe(trigger);
        await expect(trigger).toHaveFocus();
        await userEvent.tab({ shift: true });
        await expect(list).toHaveFocus();
        await userEvent.keyboard('{Home}');
        await whenCemRendered(host);
        await expect(host.value).toBe('low');
        await expect(list).toHaveFocus();
    },
});

export const SelectReplacementFocus = meta.story({
    render: () => '<cem-select label="Priority"><option value="low">Low</option><option value="high" selected>High</option></cem-select>',
    play: async ({ canvasElement }) => {
        const host = required<CemSelectElement>(canvasElement, 'cem-select');
        await whenCemRendered(host);
        const dropdown = '[role=combobox]';
        let current = required(host, dropdown);
        current.focus();
        for (const [attribute, value, selector] of [
            ['size', '3', '[role=listbox]'],
            ['size', '1', dropdown],
            ['radio-threshold', '2', 'input[type=radio]:checked'],
            ['radio-threshold', '0', dropdown],
        ] as const) {
            host.setAttribute(attribute, value);
            await whenCemRendered(host);
            for (const radio of host.querySelectorAll<HTMLElement>('cem-radio')) await whenCemRendered(radio);
            await expect(current.isConnected).toBe(false);
            current = required(host, selector);
            // The radio restoration callback also waits for its projected items.
            await waitFor(() => expect(current).toHaveFocus());
            await expect(host.value).toBe('high');
        }
    },
});

export const ControlledValueReplay = meta.story({
    render: () => '<cem-select value="alpha" value-request="initial"><span slot="label">Controlled choice</span><option value="alpha">Alpha</option><option value="beta">Beta</option></cem-select>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector<CemSelectElement>('cem-select')!;
        await whenCemRendered(host);
        const control = host.querySelector<HTMLButtonElement>('[role=combobox]')!;
        const events: string[] = [];
        host.addEventListener('input', () => events.push('input'));
        host.addEventListener('change', () => events.push('change'));
        control.focus(); host.value = 'beta'; await whenCemRendered(host);
        host.setAttribute('value-request', 'initial'); host.setAttribute('aria-description', 'Unrelated update');
        await whenCemRendered(host); await expect(host.value).toBe('beta');
        await userEvent.click(control); await whenCemRendered(host);
        await expect(control.getAttribute('aria-expanded')).toBe('true');
        host.setAttribute('value-request', 'cancelled-1'); await whenCemRendered(host);
        await expect(host.value).toBe('alpha');
        await expect(control.getAttribute('aria-expanded')).toBe('false');
        await expect(host.querySelector('[role=combobox]')).toBe(control);
        await expect(document.activeElement).toBe(control);
        await expect(events).toEqual([]);
        host.value = 'beta'; host.removeAttribute('value-request'); await whenCemRendered(host);
        await expect(host.value).toBe('beta');
        host.setAttribute('value-request', 'cancelled-2'); await whenCemRendered(host);
        await expect(host.value).toBe('alpha');
    },
});

export const NarrowContainer = meta.story({
    render: () => '<section class="cem-theme-light" style="inline-size:240px"><cem-select label="Project resource"><option value="long">Project / deeply/nested/resources/very-long-resource-identity-without-breaks.cem — validation</option><option value="short">Short</option></cem-select></section>',
    play: async ({ canvasElement }) => {
        const container = canvasElement.querySelector<HTMLElement>('section')!;
        const host = container.querySelector<CemSelectElement>('cem-select')!;
        await whenCemRendered(host);
        const control = host.querySelector<HTMLButtonElement>('[role=combobox]')!;
        await expect(host.getBoundingClientRect().width).toBeLessThanOrEqual(240);
        await expect(container.scrollWidth).toBeLessThanOrEqual(240);
        await expect(control).toHaveAccessibleName('Project resource');
        await userEvent.click(control); await whenCemRendered(host);
        await expect(within(host).getByRole('option', { name: /deeply\/nested/ })).toBeVisible();
        await userEvent.click(within(host).getByRole('option', { name: 'Short' }));
        await whenCemRendered(host); await expect(host.value).toBe('short');
        await expect(document.activeElement).toBe(control);
        await expect(container.scrollWidth).toBeLessThanOrEqual(240);
    },
});

export const PopupGeometryLifecycle = meta.story({
    render: () => '<section style="position:fixed;bottom:8px;right:8px;width:240px"><cem-select label="Viewport choice" value="a"><option value="a">Alpha</option><option value="b">Beta</option><option value="c">Gamma</option></cem-select></section>',
    play: async ({ canvasElement }) => {
        const frame = required<HTMLElement>(canvasElement, 'section');
        const host = required<CemSelectElement>(frame, 'cem-select');
        await whenCemRendered(host);
        const control = required<HTMLButtonElement>(host, '[role=combobox]');
        const fits = (panel: HTMLElement) => {
            const bounds = panel.getBoundingClientRect();
            expect(bounds.width).toBeGreaterThan(0);
            expect(bounds.height).toBeGreaterThan(0);
            expect(bounds.left).toBeGreaterThanOrEqual(3);
            expect(bounds.top).toBeGreaterThanOrEqual(3);
            expect(bounds.right).toBeLessThanOrEqual(innerWidth - 3);
            expect(bounds.bottom).toBeLessThanOrEqual(innerHeight - 3);
        };
        await userEvent.click(control); await whenCemRendered(host);
        const first = required<HTMLElement>(host, '[part~=popup]');
        fits(first);
        expect(first.getBoundingClientRect().bottom).toBeLessThanOrEqual(control.getBoundingClientRect().top);
        expect(document.activeElement).toBe(control);
        await userEvent.keyboard('{ArrowDown}'); await whenCemRendered(host);
        fits(required(host, '[part~=popup]'));
        expect(control.getAttribute('aria-activedescendant')).toBeTruthy();
        await userEvent.keyboard('{Escape}'); await whenCemRendered(host);
        expect(host.value).toBe('a');
        expect(first.style.position).toBe('');
        expect(first.hasAttribute('data-placement')).toBe(false);

        frame.style.bottom = 'auto'; frame.style.top = '8px';
        frame.dir = 'rtl';
        await userEvent.click(control); await whenCemRendered(host);
        const second = required<HTMLElement>(host, '[part~=popup]');
        expect(second).not.toBe(first);
        fits(second);
        expect(second.getBoundingClientRect().top).toBeGreaterThanOrEqual(control.getBoundingClientRect().bottom);
        frame.style.width = '180px';
        await waitFor(() => {
            fits(second);
            expect(Math.abs(second.getBoundingClientRect().width - control.getBoundingClientRect().width)).toBeLessThan(1);
        });
        const rowHeight = required<HTMLElement>(second, '[role=option]').getBoundingClientRect().height;
        host.style.setProperty('--cem-list-popup-rows', '2');
        await waitFor(() => {
            fits(second);
            expect(second.scrollHeight).toBeGreaterThan(second.clientHeight);
            expect(second.getBoundingClientRect().height).toBeLessThanOrEqual(parseFloat(getComputedStyle(second).maxHeight) + 1);
            expect(required<HTMLElement>(second, '[role=option]').getBoundingClientRect().height).toBe(rowHeight);
        });
        host.style.removeProperty('--cem-list-popup-rows');
        frame.style.top = '80px'; window.dispatchEvent(new Event('scroll'));
        await waitFor(() => expect(second.getBoundingClientRect().top).toBeGreaterThanOrEqual(control.getBoundingClientRect().bottom));
        await userEvent.click(within(host).getByRole('option', { name: 'Beta' }));
        await whenCemRendered(host);
        expect(host.value).toBe('b'); expect(document.activeElement).toBe(control);
        expect(second.style.position).toBe('');

        await userEvent.click(control); await whenCemRendered(host);
        const third = required<HTMLElement>(host, '[part~=popup]');
        // A queued fit must not restore claims after disconnect.
        window.dispatchEvent(new Event('resize'));
        host.remove();
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        expect(third.style.position).toBe('');
        expect(third.hasAttribute('data-placement')).toBe(false);
        frame.append(host); await whenCemRendered(host);
        const reconnected = required<HTMLButtonElement>(host, '[role=combobox]');
        if (reconnected.getAttribute('aria-expanded') !== 'true') {
            await userEvent.click(reconnected); await whenCemRendered(host);
        }
        fits(required(host, '[part~=popup]'));
        host.setAttribute('size', '4'); await whenCemRendered(host);
        expect(host.querySelector('[part~=popup]')).toBeNull();
        expect(third.style.position).toBe('');
    },
});

export const TypedMultipleValueReplay = meta.story({
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const { runtime, declare, scope } = createCemStoryRuntime(canvasElement, false);
        const choiceTag = `typed-choice-${crypto.randomUUID()}`, tag = `typed-parent-${crypto.randomUUID()}`;
        await declare(declarationSource, choiceTag);
        await declare(`<cem-element><template type="text/cem-ml">
          {form | {input @value=outside}{${choiceTag} @multiple=true @name=people @required=true @label=People
            @value-request="{$datadom.slices.request}" @selected-values={dom:reference(("ada", "grace"))} |
            {cem-option @value=ada @selected=true | Ada}{cem-option @value=grace | Grace}}}
        </template></cem-element>`, tag);
        const owner = document.createElement(tag); canvasElement.append(owner);
        const settle = async () => { await runtime.whenRenderSettled(owner); await runtime.whenRenderSettled(required(owner, choiceTag)); };
        try {
            await settle();
            const host = required<CemSelectElement>(owner, choiceTag), control = required(host, '[role=listbox]');
            const form = required<HTMLFormElement>(owner, 'form'), editor = required<HTMLInputElement>(owner, 'input');
            expect(host.selectedValues).toEqual(['ada', 'grace']);
            expect(new FormData(form).getAll('people')).toEqual(['ada', 'grace']);
            const events: string[] = [];
            for (const name of ['input', 'change']) host.addEventListener(name, () => events.push(name));
            host.selectedValues = ['grace']; await settle();
            runtime.setInstanceSlices(owner, { unrelated: 1 }); await settle();
            expect(host.selectedValues).toEqual(['grace']);
            editor.focus(); editor.setSelectionRange(1, 4);
            runtime.setInstanceSlices(owner, { request: 'replay-1' }); await settle();
            expect(host.selectedValues).toEqual(['ada', 'grace']);
            expect(required(host, '[role=listbox]')).toBe(control);
            expect(document.activeElement).toBe(editor); expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 4]);
            expect(events).toEqual([]);
        } finally { owner.remove(); scope.dispose(); }
    },
});

export const TypedEchoKeyboardAndReset = meta.story({
    name: 'Typed echo keyboard and reset (browser runner)',
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        for (const density of ['normal', 'super-compact']) {
            const { runtime, declare, scope } = createCemStoryRuntime(canvasElement, false);
            const choiceTag = `echo-choice-${crypto.randomUUID()}`, tag = `echo-parent-${crypto.randomUUID()}`;
            await declare(declarationSource, choiceTag);
            await declare(`<cem-element><template type="text/cem-ml">
              {input @value="outside editor"}
              {form | {${choiceTag} @multiple=true @name=people @label=People @size=4
                @slice=people @slice-event=change @slice-value="$target.selectedValues"
                @selected-values={dom:reference(datadom.slices.people.targets)} |
                {cem-option @value=a @selected=true | Alpha}{cem-option @value=blocked @disabled=true | Blocked}
                {cem-option @value=b | Beta}{cem-option @value=c | {strong | Charlie}}
                {cem-option @value=d | Delta}{cem-option @value=e | Echo}}
                {button @type=reset | Reset}}
            </template></cem-element>`, tag);
            const owner = document.createElement(tag); owner.setAttribute('data-cem-density', density); canvasElement.append(owner);
            const settle = async () => { await runtime.whenRenderSettled(owner); await runtime.whenRenderSettled(required(owner, choiceTag)); };
            try {
                await settle();
                const host = required<CemSelectElement>(owner, choiceTag), control = required<HTMLElement>(host, '[role=listbox]');
                const form = required<HTMLFormElement>(owner, 'form'), editor = required<HTMLInputElement>(owner, 'input');
                host.selectedValues = ['a']; host.dispatchEvent(new Event('change', { bubbles: true })); await settle();
                const events: string[] = [], trusted: boolean[] = [];
                for (const type of ['input', 'change']) host.addEventListener(type, () => events.push(type));
                control.addEventListener('keydown', event => trusted.push(event.isTrusted));
                control.focus({ preventScroll: true }); const documentScroll = [window.scrollX, window.scrollY];
                await native.keyboard('{ArrowDown}{ArrowDown}'); await settle();
                expect(required(host, `#${control.getAttribute('aria-activedescendant')}`).textContent?.trim()).toBe('Charlie');
                await native.keyboard(' '); await settle(); expect(host.selectedValues).toEqual(['a', 'c']);
                await native.keyboard(' '); await settle(); expect(host.selectedValues).toEqual(['a']);
                await native.keyboard('{Shift>}{End}{/Shift}'); await settle();
                expect(host.selectedValues).toEqual(['a', 'c', 'd', 'e']);
                expect(events).toEqual(['input', 'change', 'input', 'change', 'input', 'change']);
                expect(trusted.length).toBeGreaterThan(0); expect(trusted.every(Boolean)).toBe(true);
                expect(required(host, '[role=listbox]')).toBe(control); expect(document.activeElement).toBe(control);
                expect([window.scrollX, window.scrollY]).toEqual(documentScroll);
                await native.keyboard('{Control>}a{/Control}'); await settle();
                expect(host.selectedValues).toEqual(['a', 'b', 'c', 'd', 'e']);
                await native.click(within(host).getByRole('option', { name: 'Charlie' })); await settle();
                expect(host.selectedValues).toEqual(['a', 'b', 'd', 'e']);
                expect(new FormData(form).getAll('people')).toEqual(['a', 'b', 'd', 'e']);
                const count = events.length;
                editor.focus(); editor.setSelectionRange(2, 7);
                form.reset(); await settle(); expect(host.selectedValues).toEqual(['a']);
                runtime.setInstanceSlices(owner, { unrelated: 'after-reset' }); await settle();
                expect(host.selectedValues).toEqual(['a']); expect(events).toHaveLength(count);
                expect(document.activeElement).toBe(editor); expect([editor.selectionStart, editor.selectionEnd]).toEqual([2, 7]);
                expect(required(host, '[role=listbox]')).toBe(control);
                host.selectedValues = ['b']; host.dispatchEvent(new Event('change', { bubbles: true })); await settle();
                const beforeResetEvents = events.length;
                owner.addEventListener('reset', event => event.preventDefault(), { once: true });
                await native.click(required<HTMLButtonElement>(form, 'button[type=reset]')); await settle();
                expect(host.selectedValues).toEqual(['b']);
                await native.click(required<HTMLButtonElement>(form, 'button[type=reset]')); await settle();
                expect(host.selectedValues).toEqual(['a']); expect(events).toHaveLength(beforeResetEvents);
            } finally { owner.remove(); scope.dispose(); }
        }
    },
});
