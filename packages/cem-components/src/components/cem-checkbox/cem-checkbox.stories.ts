import { expect, userEvent } from 'storybook/test';
import preview, { loadCemDeclaration, whenCemRendered, nextRenderFrame, createCemStoryRuntime } from '../../../../cem-elements/.storybook/preview.js';
import declarationSource from './cem-checkbox.xhtml?raw';

const meta = preview.meta({ component: 'cem-checkbox', title: 'CEM Components/cem-checkbox', loaders: [async () => { await loadCemDeclaration('cem-checkbox', declarationSource); return {}; }] });
function required<T extends HTMLElement>(root: ParentNode, selector: string): T {
    const node = root.querySelector<T>(selector); if (!node) throw new Error(`Missing ${selector}`); return node;
}

export const MixedStateAndNativeEvents = meta.story({
    render: () => '<cem-checkbox label="Mixed choice" indeterminate="mixed" checked></cem-checkbox>',
    play: async ({ canvasElement }) => {
        const host = required(canvasElement, 'cem-checkbox'); await whenCemRendered(host);
        const input = required<HTMLInputElement>(host, 'input');
        expect(input.indeterminate).toBe(true); expect(input.checked).toBe(true); expect(input.getAttribute('aria-checked')).toBeNull();
        const events: string[] = []; input.addEventListener('input', () => events.push('input')); input.addEventListener('change', () => events.push('change'));
        await userEvent.click(input); expect(input.indeterminate).toBe(false); expect(input.checked).toBe(false); expect(events).toEqual(['input', 'change']);
        host.setAttribute('label', 'Renamed mixed choice'); await whenCemRendered(host); expect(input.indeterminate).toBe(false); expect(input.checked).toBe(false);
        host.removeAttribute('indeterminate'); await whenCemRendered(host); host.setAttribute('indeterminate', 'false'); await whenCemRendered(host); expect(input.indeterminate).toBe(true);
    },
});

export const ParentSliceBinding = meta.story({
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const root = required(canvasElement, 'section'), { runtime, scope, declare } = createCemStoryRuntime(root, false);
        const tag = `checkbox-binding-${crypto.randomUUID()}`, parent = `checkbox-parent-${crypto.randomUUID()}`;
        const declaration = await declare(declarationSource, tag);
        const producer = await declare(`<cem-element><template type="text/cem-ml">{slice @name=choice | false}{${tag} @label=Choice @slice=choice @slice-event=change @slice-value="$target.checked"}{output | {$datadom.slices.choice}}</template></cem-element>`, parent);
        const host = document.createElement(parent); root.append(host);
        try {
            await runtime.whenRenderSettled(host); const child = required(host, tag); await runtime.whenRenderSettled(child); const input = required<HTMLInputElement>(child, 'input');
            await userEvent.click(input); await runtime.whenRenderSettled(host);
            expect(required(host, 'output').textContent).toBe('true'); expect(input.checked).toBe(true); expect(required(child, 'input')).toBe(input);
            const payload = runtime.snapshotInstance(host).eventPayloads.choice as { target: { checked: boolean; tag: string }; sliceValue: boolean };
            expect(payload.sliceValue).toBe(true); expect(payload.target.checked).toBe(true); expect(payload.target.tag).toBe('input');
        } finally { host.remove(); producer.remove(); declaration.remove(); scope.dispose(); }
    },
});

function expectIndicator(input: HTMLInputElement, appearance: string, anchorToken = '--cem-stroke-none'): void {
    const measure = (token: string) => {
        const probe = document.createElement('span'); probe.style.cssText = `position:absolute;inline-size:var(${token})`;
        input.parentElement?.append(probe); const size = parseFloat(getComputedStyle(probe).inlineSize); probe.remove(); return size;
    };
    const anchor = measure(anchorToken), stripe = measure('--cem-zebra-strip-size');
    const selection = input.type !== 'radio' && (input.checked || input.indeterminate) ? stripe : 0;
    const cumulative = [anchor, anchor + stripe, anchor + stripe + selection];
    const shadow = getComputedStyle(input, input.type === 'radio' ? '::before' : null).boxShadow;
    const layers = shadow.split(/,(?![^()]*\))/);
    expect(layers).toHaveLength(3);
    for (const [index, layer] of layers.entries()) {
        const lengths = [...layer.matchAll(/(-?\d*\.?\d+)px/g)].map(match => Number(match[1])).slice(-4);
        expect(lengths).toEqual(appearance === 'underline' ? [0, cumulative[index], 0, 0] : [0, 0, 0, cumulative[index]]);
    }
    const colors = layers.map(layer => layer.match(/(?:rgba?|color)\([^)]*\)/)?.[0]);
    const computed = getComputedStyle(input);
    const tokens = ['--_cem-input-indicator-anchor-color', '--_cem-input-indicator-focus-color', '--_cem-input-indicator-selection-color'];
    for (const [index, token] of tokens.entries()) {
        const probe = document.createElement('span'); probe.style.color = computed.getPropertyValue(token); input.parentElement?.append(probe);
        expect(colors[index]).toBe(getComputedStyle(probe).color); probe.remove();
    }
}

export const NamesAndPresence = meta.story({
    render: () => '<section class="cem-theme-light"><cem-checkbox></cem-checkbox><cem-checkbox label="Fallback" required aria-describedby="cem-checkbox-help"><strong>Projected choice</strong><em slot="required-marker">Required</em></cem-checkbox><p id="cem-checkbox-help">Choose carefully.</p><p id="cem-checkbox-name">Referenced choice</p></section>',
    play: async ({ canvasElement }) => {
        const hosts = [...canvasElement.querySelectorAll<HTMLElement>('cem-checkbox')];
        for (const host of hosts) await whenCemRendered(host);
        expect(required(hosts[0], 'input')).toHaveAccessibleName('Checkbox');
        const host = hosts[1], input = required<HTMLInputElement>(host, 'input');
        expect(input.type).toBe('checkbox'); expect(input.getAttribute('role')).toBe(null);
        expect(input).toHaveAccessibleName('Projected choice'); expect(input).toHaveAccessibleDescription('Choose carefully.');
        expect(required(host, '[part=label] strong').textContent).toBe('Projected choice');
        expect(required(host, '[part=required-marker]').getAttribute('aria-hidden')).toBe('true');
        expect(required(host, '[part=required-marker] em').textContent).toBe('Required');
        host.setAttribute('aria-label', 'Accessible choice'); await whenCemRendered(host); expect(input).toHaveAccessibleName('Accessible choice');
        host.setAttribute('aria-labelledby', 'cem-checkbox-name'); await whenCemRendered(host); expect(input).toHaveAccessibleName('Referenced choice');
        host.removeAttribute('aria-labelledby'); host.removeAttribute('aria-label');
        for (const value of ['', 'false', 'true']) {
            for (const name of ['checked', 'disabled', 'required', 'busy']) host.setAttribute(name, value);
            host.setAttribute('invalid', 'true'); await whenCemRendered(host);
            expect(input.checked).toBe(true); expect(input.disabled).toBe(true); expect(input.required).toBe(true);
            expect(input.getAttribute('aria-invalid')).toBe('true'); expect(input.getAttribute('aria-busy')).toBe('true'); expect(input.getAttribute('data-state')).toBe('loading');
            expect(input).toHaveAccessibleName('Projected choice');
            for (const name of ['checked', 'disabled', 'required', 'busy', 'invalid']) host.removeAttribute(name);
            await whenCemRendered(host); expect(input.checked).toBe(false); expect(input.disabled).toBe(false); expect(input.required).toBe(false);
            expect(input.hasAttribute('aria-busy')).toBe(false); expect(input.hasAttribute('data-state')).toBe(false); expect(host.querySelector('[part=required-marker]')).toBeNull();
        }
        expect(input.getAttribute('value')).toBe('on'); expect(host.hasAttribute('tabindex')).toBe(false); expect(host.querySelector('style')).toBeNull();
    },
});

export const NativeFormsWorkerAndFallback = meta.story({
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const root = required(canvasElement, 'section');
        for (const fallback of [false, true]) {
            const { runtime, scope, declare } = createCemStoryRuntime(root, fallback);
            const tag = `cem-checkbox-contract-${crypto.randomUUID()}`, declaration = await declare(declarationSource, tag);
            const form = document.createElement('form'), external = document.createElement('form'); external.id = `external-${crypto.randomUUID()}`;
            form.innerHTML = `<fieldset><${tag} name="choice" value="yes" checked required label="Choice"></${tag}></fieldset><button type="reset">Reset</button>`;
            root.append(form, external); const host = required(form, tag);
            try {
                await runtime.whenRenderSettled(host); const input = required<HTMLInputElement>(host, 'input'), fieldset = required<HTMLFieldSetElement>(form, 'fieldset');
                expect(input.form).toBe(form); expect([...form.elements]).not.toContain(host); expect(new FormData(form).getAll('choice')).toEqual(['yes']);
                expect(form.checkValidity()).toBe(true); input.checked = false;
                host.setAttribute('label', 'Renamed'); await runtime.whenRenderSettled(host);
                expect(input.checked).toBe(false); expect(form.checkValidity()).toBe(false); expect(new FormData(form).getAll('choice')).toEqual([]);
                expect(input.defaultChecked).toBe(true); expect(required(host, 'input')).toBe(input);
                const cancel = (event: Event) => event.preventDefault(); form.addEventListener('reset', cancel); form.reset(); expect(input.checked).toBe(false);
                form.removeEventListener('reset', cancel); await userEvent.click(required(form, 'button')); expect(input.checked).toBe(true);
                fieldset.disabled = true; expect(input.matches(':disabled')).toBe(true); expect(new FormData(form).getAll('choice')).toEqual([]); fieldset.disabled = false;
                host.setAttribute('form', ''); await runtime.whenRenderSettled(host); expect(input.form).toBeNull(); expect(new FormData(form).getAll('choice')).toEqual([]);
                host.setAttribute('form', external.id); await runtime.whenRenderSettled(host);
                expect(input.form).toBe(external); expect(new FormData(form).getAll('choice')).toEqual([]); expect(new FormData(external).getAll('choice')).toEqual(['yes']);
                input.checked = false; external.reset(); expect(input.checked).toBe(true);
                host.setAttribute('value', 'updated'); await runtime.whenRenderSettled(host); expect(new FormData(external).getAll('choice')).toEqual(['updated']);
                host.setAttribute('value', ''); await runtime.whenRenderSettled(host); expect(new FormData(external).getAll('choice')).toEqual(['']);
                host.removeAttribute('checked'); await runtime.whenRenderSettled(host); expect(input.checked).toBe(false); expect(input.defaultChecked).toBe(false);
                host.setAttribute('checked', ''); await runtime.whenRenderSettled(host); expect(input.checked).toBe(true);
                host.removeAttribute('name'); await runtime.whenRenderSettled(host); expect([...new FormData(external)]).toEqual([]);
                host.remove(); fieldset.append(host); await runtime.whenRenderSettled(host); expect(required(host, 'input')).toBe(input); expect(input.checked).toBe(true);
                expect(runtime.diagnosticsFor(host).map(({ code, message }) => `${code}: ${message}`)).toEqual([]);
            } finally { form.remove(); external.remove(); declaration.remove(); scope.dispose(); }
        }
    },
});

export const NativeKeyboardAndIndicators = meta.story({
    render: () => '<section class="cem-theme-light"><button type="button">Before</button><cem-checkbox label="Choice"></cem-checkbox><cem-checkbox label="Unavailable" disabled></cem-checkbox><button type="button">After</button></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        const host = required<HTMLElement>(canvasElement, 'cem-checkbox'), section = required(canvasElement, 'section'); await whenCemRendered(host);
        const input = required<HTMLInputElement>(host, 'input');
        required(canvasElement, 'button').focus(); await native.keyboard('{Tab}'); expect(document.activeElement).toBe(input);
        expect(input.matches(':focus-visible')).toBe(true);
        await native.keyboard('{Enter}'); expect(input.checked).toBe(false);
        await native.keyboard(' '); expect(input.checked).toBe(true);
        await native.keyboard('{Tab}'); expect(document.activeElement).toBe(required(canvasElement, 'button:last-child'));
        const events: string[] = []; const record = (event: Event) => events.push(event.type);
        host.addEventListener('input', record); host.addEventListener('change', record);
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'native']) {
            section.className = `cem-theme-${theme}`;
            for (const appearance of ['outline', 'underline', 'unsupported']) {
                host.setAttribute('indicator', appearance); await whenCemRendered(host);
                input.focus(); await native.keyboard('{Shift}');
                const rect = input.getBoundingClientRect(), style = () => getComputedStyle(input, null);
                const expected = getComputedStyle(input).getPropertyValue(appearance === 'underline' ? '--cem-indicator-appearance-underline' : '--cem-indicator-appearance-outline').trim();
                expect(getComputedStyle(input).getPropertyValue('--_cem-input-indicator-appearance').trim()).toBe(expected);
                expect(style().boxShadow).not.toBe('none'); expectIndicator(input, appearance);
                await native.hover(input); expectIndicator(input, appearance); expect(input.getBoundingClientRect().width).toBe(rect.width);
                host.setAttribute('busy', ''); await whenCemRendered(host); expect(input.getAttribute('aria-busy')).toBe('true'); expectIndicator(input, appearance, '--cem-stroke-pending');
                host.setAttribute('invalid', 'true'); await whenCemRendered(host);
                expect(input.getAttribute('aria-invalid')).toBe('true'); expectIndicator(input, appearance, '--cem-stroke-boundary');
                expect(input.getBoundingClientRect().width).toBe(rect.width); expect(document.activeElement).toBe(input); expect(required(host, 'input')).toBe(input);
                host.removeAttribute('busy'); host.removeAttribute('invalid'); await whenCemRendered(host);
            }
        }
        expect(events).toEqual([]); host.removeEventListener('input', record); host.removeEventListener('change', record);
    },
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted Space, Enter and Tab, disabled skipping, five themes and native hover/focus indicators without state-changing component events.' } } },
});

export const CanonicalTargetFloor = meta.story({
    render: () => '<div data-cem-density="normal"><cem-checkbox label="Target"></cem-checkbox></div>',
    play: async ({ canvasElement }) => {
        const region = canvasElement.querySelector<HTMLElement>('[data-cem-density]');
        if (!region) throw new Error('Missing density boundary');
        const host = region.querySelector<HTMLElement>('cem-checkbox');
        if (!host) throw new Error('Missing control host');
        await whenCemRendered(host);
        const target = host.querySelector<HTMLElement>('label');
        if (!target) throw new Error('Missing target');
        for (const density of ['normal', 'compact', 'super-compact']) {
            region.dataset.cemDensity = density;
            await nextRenderFrame();
            const precise = matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))').matches;
            const floor = density === 'super-compact' ? 0 : density === 'compact' && precise ? 24 : 48;
            expect(parseFloat(getComputedStyle(target).minBlockSize)).toBe(floor);
            expect(parseFloat(getComputedStyle(target).minInlineSize)).toBe(floor);
            expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(floor);
            expect(target.getBoundingClientRect().width).toBeGreaterThanOrEqual(floor);
        }
        region.style.setProperty('--cem-coupling-zone-min', '56px');
        await nextRenderFrame();
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(56);
        expect(target.getBoundingClientRect().width).toBeGreaterThanOrEqual(56);
    },
});
