import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent } from 'storybook/test';
import { CemElementRuntime } from './cem-elements.js';
import { createCemStoryRuntime, loadCemDeclaration, whenCemRendered } from '../../.storybook/preview.js';
import { cemFormControlCheckpoint, getCemEditorProvider } from './form-control-capability.js';
import { captureCheckpointControls } from './checkpoint-controls.js';
import { prepareCemRetainedFormResume } from './checkpoint-form-resume.js';

import fieldDeclaration from '../../../cem-components/src/components/cem-field/cem-field.xhtml?raw';
import textFieldDeclaration from '../../../cem-components/src/components/cem-text-field/cem-text-field.xhtml?raw';
import textareaDeclaration from '../../../cem-components/src/components/cem-textarea/cem-textarea.xhtml?raw';

const meta: Meta = { title: 'CEM Elements/Form Control', tags: ['test'] };
export default meta;
type Story = StoryObj;
interface FormHost extends HTMLElement {
    value: string;
    form: HTMLFormElement | null;
    validity: ValidityState;
    checkValidity(): boolean;
    setCustomValidity(message: string): void;
    formStateRestoreCallback(value: string, mode: 'restore' | 'autocomplete'): void;
}

export const NativeFieldNamesAndExternalForms: Story = {
    loaders: [async () => {
        await Promise.all([
            loadCemDeclaration('cem-field', fieldDeclaration),
            loadCemDeclaration('cem-text-field', textFieldDeclaration),
            loadCemDeclaration('cem-textarea', textareaDeclaration),
        ]);
        return {};
    }],
    parameters: { docs: { description: { story: 'Browser-runner-only: trusted external form and explicit label interaction.' } } },
    render: () => `
        <p id="native-field-context">Account</p>
        <p id="native-field-detail">settings</p>
        <p id="native-field-help">Help text</p>
        <p id="native-field-error">Error text</p>
        <form id="native-field-ancestor">
            <cem-field name="email" label="Email" form="native-field-owner" type="email" value="first@example.com" required></cem-field>
            <cem-text-field name="code" label="Fallback" form="native-field-owner" pattern="[A-Z]+" value="ABC" required>
                <strong slot="label">Project code</strong>
            </cem-text-field>
            <cem-textarea name="notes" label="Notes" form="native-field-owner" value="Initial note" required></cem-textarea>
        </form>
        <form id="native-field-owner">
            <button type="submit">Save</button>
            <button type="reset">Reset</button>
        </form>`,
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: native } = await import('vitest/browser');
        const ancestor = canvasElement.querySelector<HTMLFormElement>('#native-field-ancestor')!;
        const form = canvasElement.querySelector<HTMLFormElement>('#native-field-owner')!;
        const hosts = Array.from(ancestor.querySelectorAll<FormHost>('cem-field, cem-text-field, cem-textarea'));
        const settle = async () => { await Promise.all(hosts.map(whenCemRendered)); };
        await settle();

        const original = ['first@example.com', 'ABC', 'Initial note'];
        const labels = ['Email', 'Project code', 'Notes'];
        const controls = hosts.map(host => host.querySelector<HTMLInputElement | HTMLTextAreaElement>('[part~="control"]')!);
        expect(new Set(controls.map(control => control.id)).size).toBe(3);
        expect([...form.elements].filter(control => hosts.includes(control as FormHost))).toEqual(hosts);
        expect(ancestor.elements.length).toBe(0);
        expect([...new FormData(form).values()]).toEqual(original);

        for (const [index, host] of hosts.entries()) {
            const control = controls[index]!;
            const label = host.querySelector<HTMLLabelElement>('label')!;
            const controlId = control.id;
            expect(controlId).toBeTruthy();
            expect(label.htmlFor).toBe(controlId);
            expect(label.control).toBe(control);
            expect(label.contains(control)).toBe(false);
            expect([...control.labels!]).toEqual([label]);
            expect(control).toHaveAccessibleName(labels[index]!);
            expect(control.form).toBeNull();
            expect(control.hasAttribute('name')).toBe(false);
            expect(host.form).toBe(form);
            await native.click(label);
            expect(document.activeElement).toBe(control);

            const attributes = {
                'aria-label': 'Alternate name', 'aria-labelledby': 'native-field-context native-field-detail',
                'aria-describedby': 'native-field-help', 'aria-errormessage': 'native-field-error', 'aria-invalid': 'false',
                autocomplete: 'off', enterkeyhint: 'done', autocorrect: 'off', autocapitalize: 'none',
                inputmode: 'text', spellcheck: 'false',
            };
            for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value);
            await whenCemRendered(host);
            for (const [name, value] of Object.entries(attributes)) expect(control.getAttribute(name)).toBe(value);
            expect(control).toHaveAccessibleName('Account settings');
            expect(control).toHaveAccessibleDescription('Help text');
            host.removeAttribute('aria-labelledby');
            await whenCemRendered(host);
            expect(control).toHaveAccessibleName('Alternate name');
            for (const name of Object.keys(attributes)) host.removeAttribute(name);
            await whenCemRendered(host);
            for (const name of Object.keys(attributes)) expect(control.hasAttribute(name)).toBe(false);
            expect(control).toHaveAccessibleName(labels[index]!);
            expect(host.querySelector('[part~="control"]')).toBe(control);
            expect(control.id).toBe(controlId);
            expect(label.control).toBe(control);
            expect(document.activeElement).toBe(control);
        }

        const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
        const reset = form.querySelector<HTMLButtonElement>('button[type="reset"]')!;
        const submissions: FormDataEntryValue[][] = [];
        const invalid: FormHost[] = [];
        for (const host of hosts) host.addEventListener('invalid', event => {
            // Keep the browser's validation popup from obscuring the next
            // button in the test iframe. Submission must still be blocked.
            event.preventDefault();
            invalid.push(host);
        });
        form.addEventListener('submit', event => {
            event.preventDefault();
            submissions.push([...new FormData(form).values()]);
        });
        await native.fill(controls[0]!, 'bad-email');
        await native.fill(controls[1]!, '123');
        await native.fill(controls[2]!, '');
        expect(hosts[0]!.validity.typeMismatch).toBe(true);
        expect(hosts[1]!.validity.patternMismatch).toBe(true);
        expect(hosts[2]!.validity.valueMissing).toBe(true);
        expect(ancestor.checkValidity()).toBe(true);
        expect(form.checkValidity()).toBe(false);
        expect(invalid.splice(0)).toEqual(hosts);
        await native.click(submit);
        expect(invalid).toEqual(hosts);
        expect(submissions).toEqual([]);
        ancestor.reset();
        expect([...new FormData(form).values()]).toEqual(['bad-email', '123', '']);
        let resets = 0;
        form.addEventListener('reset', () => resets++);
        reset.focus();
        await native.keyboard(' ');
        expect(resets).toBe(1);
        await settle();
        expect(controls.map(control => control.value)).toEqual(original);
        expect(form.checkValidity()).toBe(true);

        controls[2]!.focus();
        controls[2]!.setSelectionRange(original[2]!.length, original[2]!.length);
        await native.keyboard('{Enter}Next line');
        expect(controls[2]!.value).toBe('Initial note\nNext line');
        expect(submissions).toEqual([]);
        hosts[2]!.setCustomValidity('Review notes');
        expect(form.reportValidity()).toBe(false);
        hosts[2]!.setCustomValidity('');
        expect(form.checkValidity()).toBe(true);
        submit.focus();
        await native.keyboard(' ');
        expect(submissions).toEqual([['first@example.com', 'ABC', 'Initial note\nNext line']]);
        expect([...new FormData(ancestor)]).toEqual([]);
        for (const [index, host] of hosts.entries()) expect(host.querySelector('[part~="control"]')).toBe(controls[index]);
    },
};

async function selectionContract(canvasElement: HTMLElement, fallback: boolean) {
    const { runtime, scope } = createCemStoryRuntime(canvasElement, fallback);
    const tag = `selection-control-${fallback ? 'fallback' : 'worker'}`;
    const declaration = document.createElement('div');
    declaration.setAttribute('tag', tag); declaration.setAttribute('capability', 'form-control');
    const template = document.createElement('template'); template.type = 'text/cem-ml';
    template.textContent = '{textarea @part=control @form="" @aria-label=Source @disabled={if datadom.slices.formDisabled { true } else { null }} @slice=value @slice-event=input @slice-value="$target.value" | {$datadom.slices.value}}';
    declaration.append(template);
    runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
    const host = document.createElement(tag) as FormHost;
    host.setAttribute('value', 'a😀bcdef');
    const other = document.createElement('button'); other.textContent = 'Other';
    canvasElement.append(host, other);
    const settle = () => runtime.whenRenderSettled(host);
    try {
        await settle();
        const editor = host.querySelector('textarea') as HTMLTextAreaElement;
        let changes = 0;
        host.addEventListener('input', () => changes++); host.addEventListener('change', () => changes++);
        other.focus();
        host.setAttribute('selection-start', '1'); host.setAttribute('selection-end', '3');
        host.setAttribute('selection-request', 'one'); await settle();
        expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
        expect(document.activeElement).toBe(other);
        host.setAttribute('selection-focus', ''); host.setAttribute('selection-request', 'two'); await settle();
        expect(document.activeElement).toBe(editor);
        editor.setSelectionRange(4, 4); other.focus();
        host.setAttribute('busy', ''); await settle();
        expect(host.querySelector('textarea')).toBe(editor);
        expect([editor.selectionStart, editor.selectionEnd]).toEqual([4, 4]);
        expect(document.activeElement).toBe(other);
        host.setAttribute('selection-request', 'three'); await settle();
        expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
        expect(document.activeElement).toBe(editor);
        other.focus(); host.setAttribute('selection-start', '-1'); host.setAttribute('selection-request', 'invalid'); await settle();
        host.setAttribute('selection-start', '0'); await settle();
        expect(document.activeElement).toBe(other);
        expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
        host.setAttribute('disabled', ''); host.setAttribute('selection-request', 'disabled'); await settle();
        host.removeAttribute('disabled'); await settle();
        expect(document.activeElement).toBe(other);
        editor.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        host.setAttribute('selection-request', 'composing'); await settle();
        editor.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve)); await settle();
        expect(document.activeElement).toBe(other);
        host.setAttribute('selection-end', '999'); host.setAttribute('selection-direction', 'backward');
        host.setAttribute('selection-request', 'clamped'); await settle();
        expect([editor.selectionStart, editor.selectionEnd, editor.selectionDirection]).toEqual([0, editor.value.length, 'backward']);
        expect(changes).toBe(0);
        expect(host.value).toBe('a😀bcdef');
        host.remove(); other.focus(); canvasElement.append(host); await settle();
        expect(document.activeElement).toBe(other);
        expect(runtime.diagnosticsFor(declaration).map(({ code }) => code)).toEqual(
            fallback ? ['cem.processing_host.worker_startup_fallback'] : []);
    } finally { host.remove(); other.remove(); scope.dispose(); }
}

export const SelectionWorker: Story = { render: () => document.createElement('section'), play: async ({ canvasElement }) => selectionContract(canvasElement, false) };
export const SelectionFallback: Story = { render: () => document.createElement('section'), play: async ({ canvasElement }) => selectionContract(canvasElement, true) };

async function controlledValueContract(canvasElement: HTMLElement, fallback: boolean) {
    const { runtime, scope } = createCemStoryRuntime(canvasElement, fallback);
    const tag = `value-request-control-${fallback ? 'fallback' : 'worker'}`;
    const declaration = document.createElement('div');
    declaration.setAttribute('tag', tag); declaration.setAttribute('capability', 'form-control');
    const template = document.createElement('template'); template.type = 'text/cem-ml';
    template.textContent = '{textarea @part=control @form="" @aria-label=Parameter @disabled={if datadom.slices.formDisabled { true } else { null }} @slice=value @slice-event=input @slice-value="$target.value" | {$datadom.slices.value}}';
    declaration.append(template);
    runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
    const form = document.createElement('form'), host = document.createElement(tag) as FormHost;
    const initial = 'Original café 🍒\nSecond line';
    host.setAttribute('name', 'parameter'); host.setAttribute('value', initial); host.setAttribute('value-request', 'first-context');
    form.append(host); canvasElement.append(form);
    const restored = document.createElement(tag) as FormHost;
    const settle = () => runtime.whenRenderSettled(host);
    try {
        await settle();
        const editor = host.querySelector('textarea') as HTMLTextAreaElement;
        const provider = getCemEditorProvider(host)!;
        let changes = 0;
        host.addEventListener('input', () => changes++); host.addEventListener('change', () => changes++);
        editor.focus(); host.value = 'Staged value'; await settle(); editor.setSelectionRange(1, 6, 'backward');
        host.setAttribute('value-request', 'first-context'); host.setAttribute('aria-description', 'Unrelated update'); await settle();
        expect(host.value).toBe('Staged value');
        expect([editor.selectionStart, editor.selectionEnd, editor.selectionDirection]).toEqual([1, 6, 'backward']);
        const revision = provider.revision;
        host.setAttribute('value-request', 'second-context'); await settle();
        expect(host.value).toBe(initial);
        expect(new FormData(form).getAll('parameter')).toEqual([initial]);
        expect(provider.revision).toBeGreaterThan(revision);
        expect(host.querySelector('textarea')).toBe(editor); expect(document.activeElement).toBe(editor);
        expect(cemFormControlCheckpoint(host)).toMatchObject({ valueRequest: 'second-context' });

        host.value = 'Kept after request removal'; await settle();
        host.removeAttribute('value-request'); await settle();
        expect(host.value).toBe('Kept after request removal');
        expect(cemFormControlCheckpoint(host)).not.toHaveProperty('valueRequest');
        host.setAttribute('value-request', 'second-context'); await settle(); expect(host.value).toBe(initial);
        host.setAttribute('value', ''); await settle(); host.value = 'A draft over an empty default'; await settle();
        host.setAttribute('value-request', 'empty-context'); await settle(); expect(host.value).toBe('');
        expect(new FormData(form).getAll('parameter')).toEqual(['']);
        host.removeAttribute('value'); await settle(); host.value = 'A draft over an omitted default'; await settle();
        host.setAttribute('value-request', 'omitted-default-context'); await settle();
        expect(host.value).toBe(''); expect(editor.value).toBe('');
        expect(runtime.snapshotInstance(host).slices.value).toBe('');
        expect(new FormData(form).getAll('parameter')).toEqual(['']); expect(changes).toBe(0);

        host.value = 'Retained edit'; await settle();
        const saved = cemFormControlCheckpoint(host)!, controls = captureCheckpointControls([editor])!;
        const resume = prepareCemRetainedFormResume(host, 'form-control', saved, controls,
            () => captureCheckpointControls([editor]), node => host.contains(node));
        expect(resume.current()).toBe(true); resume.activate();
        host.setAttribute('aria-description', 'After retained activation'); await settle();
        expect(host.value).toBe('Retained edit'); expect(resume.current()).toBe(true);
        host.setAttribute('value-request', 'pending-context');
        expect(cemFormControlCheckpoint(host)).toBeUndefined(); expect(resume.current()).toBe(false);
        const pending = provider.lease({});
        expect(pending.commit('Stale provider write', { revision: provider.revision })).toBe(false); pending.release();
        await settle(); expect(host.value).toBe('');
        expect(cemFormControlCheckpoint(host)).toMatchObject({ valueRequest: 'pending-context' });

        const lease = provider.lease({}), before = provider.revision;
        editor.addEventListener('beforeinput', () => host.setAttribute('value-request', 'changed-during-commit'), { once: true });
        expect(lease.commit('Late provider write', { revision: before })).toBe(false); lease.release();
        await settle(); expect(host.value).toBe('');
        expect(provider.revision).toBeGreaterThan(before);
        expect(cemFormControlCheckpoint(host)).toMatchObject({ valueRequest: 'changed-during-commit' });
        form.reset(); await settle(); expect(host.value).toBe(''); expect(changes).toBe(0);
        host.value = 'Retained reconnect'; await settle(); host.remove(); form.append(host); await settle();
        expect(host.value).toBe('Retained reconnect'); expect(host.querySelector('textarea')).toBe(editor);
        expect(changes).toBe(0);

        restored.setAttribute('value', 'Authored initial value'); restored.setAttribute('value-request', 'cold-context');
        runtime.setInstanceSlices(restored, { value: 'Hydrated unsaved value' }, { render: false });
        canvasElement.append(restored); await runtime.whenRenderSettled(restored);
        expect(restored.value).toBe('Hydrated unsaved value');
        restored.setAttribute('aria-description', 'Hydration complete'); await runtime.whenRenderSettled(restored);
        expect(restored.value).toBe('Hydrated unsaved value');
        expect(cemFormControlCheckpoint(restored)).toMatchObject({ valueRequest: 'cold-context' });
        expect(runtime.diagnosticsFor(host)).toEqual([]);
        expect(runtime.diagnosticsFor(declaration).map(({ code }) => code)).toEqual(
            fallback ? ['cem.processing_host.worker_startup_fallback'] : []);
    } finally { restored.remove(); form.remove(); scope.dispose(); }
}

export const ControlledValueWorker: Story = { render: () => document.createElement('section'), play: async ({ canvasElement }) => controlledValueContract(canvasElement, false) };
export const ControlledValueFallback: Story = { render: () => document.createElement('section'), play: async ({ canvasElement }) => controlledValueContract(canvasElement, true) };

export const Lifecycle: Story = {
    render: () => document.createElement('section'),
    play: async ({ canvasElement }) => {
        const runtime = new CemElementRuntime({ declarationTag: 'form-control-declaration' });
        runtime.install(window);
        const declaration = document.createElement('form-control-declaration');
        declaration.setAttribute('tag', 'story-form-control');
        declaration.setAttribute('capability', 'form-control');
        const template = document.createElement('template');
        template.setAttribute('type', 'text/cem-ml');
        template.textContent = '{input @part=control @form="" @aria-label=Account @type=email @value={datadom.slices.value} @disabled={if datadom.slices.formDisabled { true } else { null }} @required={if seq:count(datadom.attributes.required) > 0 { true } else { null }} @readonly={if seq:count(datadom.attributes.readonly) > 0 { true } else { null }} @slice=value @slice-event=input @slice-value="$target.value"}';
        declaration.append(template);
        canvasElement.append(declaration);
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        expect(runtime.diagnosticsFor(declaration)).toEqual([]);
        const form = document.createElement('form');
        form.innerHTML = '<fieldset><story-form-control name="account" value="initial@example.com" required></story-form-control></fieldset><button type="reset">Reset</button>';
        canvasElement.append(form);
        const host = form.querySelector('story-form-control') as FormHost;
        const settle = () => runtime.whenRenderSettled(host);
        await settle();
        const input = (host.querySelector('input') as HTMLInputElement);
        expect(host.form).toBe(form);
        expect(Array.from(form.elements)).toContain(host);
        expect(input.hasAttribute('name')).toBe(false);
        expect(new FormData(form).getAll('account')).toEqual(['initial@example.com']);
        await userEvent.clear(input);
        await userEvent.type(input, 'edited@example.com');
        await settle();
        expect(host.value).toBe('edited@example.com');
        expect(new FormData(form).getAll('account')).toEqual(['edited@example.com']);
        await userEvent.click((form.querySelector('button') as HTMLButtonElement));
        await settle();
        expect(input.value).toBe('initial@example.com');
        expect(host.value).toBe('initial@example.com');
        host.setAttribute('busy', '');
        await settle();
        expect(input.value).toBe('initial@example.com');

        host.value = '';
        await settle();
        expect(host.validity.valueMissing).toBe(true);
        expect(host.checkValidity()).toBe(false);
        host.value = 'invalid-email';
        await settle();
        expect(host.validity.typeMismatch).toBe(true);
        host.value = 'valid@example.com';
        await settle();
        expect(host.checkValidity()).toBe(true);
        host.setCustomValidity('Application error');
        expect(host.validity.customError).toBe(true);
        host.setCustomValidity('');
        expect(host.checkValidity()).toBe(true);
        host.setAttribute('readonly', '');
        host.value = '';
        await settle();
        expect(host.checkValidity()).toBe(true);
        host.removeAttribute('readonly');

        (form.querySelector('fieldset') as HTMLFieldSetElement).disabled = true;
        await settle();
        expect(input.disabled).toBe(true);
        expect(new FormData(form).getAll('account')).toEqual([]);
        (form.querySelector('fieldset') as HTMLFieldSetElement).disabled = false;
        await settle();
        expect(input.disabled).toBe(false);
        host.formStateRestoreCallback('restored@example.com', 'restore');
        await settle();
        expect(input.value).toBe('restored@example.com');
        expect(new FormData(form).getAll('account')).toEqual(['restored@example.com']);
        form.reset();
        await settle();
        expect(input.value).toBe('initial@example.com');
        expect(host.querySelector('input')).toBe(input);

        host.setAttribute('value', 'new-default@example.com');
        await settle();
        expect(input.value).toBe('new-default@example.com');
        host.value = 'dirty@example.com';
        await settle();
        const cancelReset = (event: Event) => event.preventDefault();
        form.addEventListener('reset', cancelReset);
        form.reset();
        await settle();
        expect(input.value).toBe('dirty@example.com');
        form.removeEventListener('reset', cancelReset);
        form.reset();
        await settle();
        expect(input.value).toBe('new-default@example.com');
        const external = document.createElement('form');
        external.id = 'external-form-control-owner';
        canvasElement.append(external);
        host.setAttribute('form', external.id);
        await settle();
        expect(input.form).toBeNull();
        expect(host.form).toBe(external);
        expect(new FormData(form).getAll('account')).toEqual([]);
        expect(new FormData(external).getAll('account')).toEqual(['new-default@example.com']);
        host.removeAttribute('name');
        await settle();
        expect([...new FormData(external)]).toEqual([]);
        host.setAttribute('name', 'renamed');
        await settle();
        expect(new FormData(external).getAll('renamed')).toEqual(['new-default@example.com']);
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: nativeUser } = await import('vitest/browser');
        const submitted: Array<HTMLElement | null> = [];
        external.addEventListener('submit', event => {
            event.preventDefault();
            submitted.push((event as SubmitEvent).submitter);
        });
        input.focus();
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(1);
        const blocker = document.createElement('input');
        external.append(blocker);
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(1);
        const submit = document.createElement('button');
        submit.type = 'submit';
        external.append(submit);
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(2);
        expect(submitted[1]).toBe(submit);
        submit.disabled = true;
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(2);
        submit.disabled = false;
        const cancelKey = (event: KeyboardEvent) => event.preventDefault();
        canvasElement.addEventListener('keydown', cancelKey);
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(2);
        canvasElement.removeEventListener('keydown', cancelKey);
        const cancelClick = (event: Event) => event.preventDefault();
        submit.addEventListener('click', cancelClick);
        await nativeUser.keyboard('{Enter}');
        expect(submitted).toHaveLength(2);
        submit.removeEventListener('click', cancelClick);
        expect(runtime.diagnosticsFor(host)).toEqual([]);
    },
};
