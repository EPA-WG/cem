import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { CemElementRuntime } from './cem-elements.js';
import { cemChoiceSelectCheckpoint } from './choice-select-capability.js';
import { createCemDeclarationScope } from './declaration-scope.js';
import { renderedNativeAttributeBindings } from './projection.js';
import { readStringSequence } from './internal/runtime-support/cem-ql-render.js';
import { DEFAULT_CEM_VALUE_ARTIFACT_LIMITS as limits } from './native-values.js';

export default { title: 'CEM Elements/Typed Selection Input', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
type Choice = HTMLElement & { selectedValues: string[]; validity: ValidityState };
let sequence = 0;
async function fixture(root: HTMLElement, fallback = false, initialBinding = 'typed') {
    const id = ++sequence, scope = createCemDeclarationScope({ document });
    let nextDispatch: (() => void) | undefined;
    const runtime = new CemElementRuntime({ onProcessingTrace: event => {
        if (event.kind === 'dispatch' && event.operation === 'render-diff' && nextDispatch) {
            const action = nextDispatch; nextDispatch = undefined; action();
        }
    }, declarationTag: `input-declaration-${id}`, declarationScope: scope,
        ...(fallback ? { processingWorkerFactory: () => { throw Error('fixture fallback'); } } : {}) });
    runtime.install(window);
    const register = async (tag: string, source: string, choice = false) => {
        const declaration = document.createElement('div'); declaration.setAttribute('tag', tag);
        if (choice) { declaration.setAttribute('capability', 'choice-select'); declaration.setAttribute('payload-item', 'option'); }
        const template = document.createElement('template'); template.type = 'text/cem-ml'; template.textContent = source;
        declaration.append(template); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
    };
    const choiceTag = `input-choice-${id}`, tag = `input-owner-${id}`;
    await register(choiceTag, `{div @part="control listbox" @role=listbox @tabindex=0 @aria-activedescendant="{$datadom.slices.activeOptionId}" |
      {cem:for-each @select=datadom.slices.groups @as=group |
       {cem:for-each @select=group.options @as=option |
        {div @id="{$option.id}" @part=option @role=option @data-option-index="{$option.index}" @aria-selected="{$option.selected}" | {$option.label}}}}}`, true);
    await register(tag, `{form |
      {select @multiple=true @slice=people @slice-event=change @slice-value="$target.selectedValues" |
        {option @value=ada | Ada}{option @value=grace | Grace}{option @value="" | Empty}{option @value=disabled | Disabled}{option @value=unknown | Unknown}}
      {input @value=outside}
      {${choiceTag} @name=people @required=true @value-request="{$datadom.slices.request}"
        @multiple={if datadom.slices.mode == "multiple" { true } else { null }}
        @value={if datadom.slices.scalar == "present" { "" } else { null }}
        @selected-values={if datadom.slices.binding == "typed" { dom:reference(datadom.slices.people.targets) }
          else { if datadom.slices.binding == "invalid" { dom:reference((42)) } else { null } }} |
        {option @value=ada @selected=true | Ada}{option @value=grace | Grace}{option @value="" | Empty}{option @value=disabled @disabled=true | Disabled}
      }} `);
    const owner = document.createElement(tag);
    runtime.setInstanceSlices(owner, { binding: initialBinding, mode: 'multiple', scalar: 'absent', request: '' });
    root.append(owner);
    const settle = async () => { await runtime.whenRenderSettled(owner); const choice = owner.querySelector(choiceTag); if (choice) await runtime.whenRenderSettled(choice as HTMLElement); };
    await settle();
    expect(runtime.snapshotInstance(owner).slices.binding).toBe(initialBinding);
    const choice = owner.querySelector<Choice>(choiceTag)!, native = owner.querySelector('select')!;
    const publish = async (values: string[]) => {
        for (const option of native.options) option.selected = values.includes(option.value);
        native.dispatchEvent(new Event('change', { bubbles: true })); await settle();
    };
    const set = async (values: Record<string, unknown>) => { runtime.setInstanceSlices(owner, values); await settle(); };
    return { runtime, scope, owner, choice, native, publish, set, settle, interruptNextRender(action: () => void) { nextDispatch = action; }, dispose() { owner.remove(); scope.dispose(); } };
}
function scenario(fallback: boolean): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback);
        try {
            expect(f.choice.selectedValues).toEqual([]);
            const empty = cemChoiceSelectCheckpoint(f.choice);
            expect(empty?.authoredSelection?.artifact.base64).toBeTruthy();
            expect(empty?.selection).toEqual([]);
            await f.publish(['ada', 'grace']); expect(f.choice.selectedValues).toEqual(['ada', 'grace']);
            f.choice.selectedValues = ['grace']; await f.settle();
            await f.publish(['ada', 'grace']); expect(f.choice.selectedValues).toEqual(['grace']);
            await f.set({ request: 'replay-1' }); expect(f.choice.selectedValues).toEqual(['ada', 'grace']);
            await f.publish([]); expect(f.choice.selectedValues).toEqual([]); expect(f.choice.validity.valueMissing).toBe(true);
            await f.publish(['']); expect(f.choice.selectedValues).toEqual(['']); expect(f.choice.validity.valueMissing).toBe(false);
            await f.set({ binding: 'absent' }); expect(f.choice.selectedValues).toEqual(['']);
            expect(cemChoiceSelectCheckpoint(f.choice)?.kind).toBe('choice-select');
            expect(cemChoiceSelectCheckpoint(f.choice)).not.toHaveProperty('authoredSelection');
            f.choice.selectedValues = ['grace']; await f.settle();
            await f.set({ binding: 'typed' }); expect(f.choice.selectedValues).toEqual(['']);
        } finally { f.dispose(); }
    } };
}
export const Worker = scenario(false);
export const Fallback = scenario(true);

export const RefusalAndRetry: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            await f.publish(['grace']);
            const form = f.owner.querySelector('form')!, control = f.choice.querySelector('[part~=listbox]')!;
            const editor = f.owner.querySelector('input')!; editor.focus(); editor.setSelectionRange(1, 3);
            const html = f.choice.innerHTML;
            const before = f.choice.getAttribute('selected-values');
            for (const invalid of [{ binding: 'invalid' }, { binding: 'typed', scalar: 'present' }, { scalar: 'absent', mode: 'single' }]) {
                await f.set(invalid);
                expect(f.choice.selectedValues).toEqual(['grace']);
                expect(f.choice.innerHTML).toBe(html); expect(f.choice.querySelector('[part~=listbox]')).toBe(control);
                expect(f.choice.getAttribute('selected-values')).toBe(before); expect(f.choice.hasAttribute('multiple')).toBe(true);
                expect(new FormData(form).getAll('people')).toEqual(['grace']);
                expect(document.activeElement).toBe(editor); expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 3]);
                expect(f.runtime.diagnosticsFor(f.owner).filter(d => d.code === 'cem-element.selected_values_input_failed')).toHaveLength(1);
            }
            f.choice.selectedValues = ['ada']; await f.settle();
            await f.set({ binding: 'invalid', request: 'retry' });
            expect(f.choice.selectedValues).toEqual(['ada']);
            await f.set({ binding: 'typed', mode: 'multiple' });
            expect(f.choice.selectedValues).toEqual(['grace']); // Refusal did not consume the replay token.
            await f.set({ binding: 'absent', mode: 'single' });
            expect(f.choice.hasAttribute('multiple')).toBe(false); expect(f.choice.selectedValues).toEqual(['grace']);
            await f.set({ mode: 'multiple' });
            f.choice.setAttribute('selected-values', 'ada grace'); await f.settle();
            expect(f.choice.selectedValues).toEqual(['grace']);
            expect(f.runtime.diagnosticsFor(f.choice).some(d => d.code === 'cem-element.selected_values_input_failed' && d.message.includes('authoritative'))).toBe(true);
        } finally { f.dispose(); }
    },
};

export const NormalizationEchoAndReplay: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            let events = 0; f.choice.addEventListener('input', () => events++); f.choice.addEventListener('change', () => events++);
            await f.publish(['ada', 'grace', 'disabled', 'unknown']);
            expect(f.choice.selectedValues).toEqual(['ada', 'grace']); expect(events).toBe(0);
            const control = f.choice.querySelector<HTMLElement>('[part~=listbox]')!;
            const initialActive = control.getAttribute('aria-activedescendant');
            control.focus(); control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })); await f.settle();
            const active = control.getAttribute('aria-activedescendant');
            expect(active).not.toBe(initialActive);
            // A changed authored sequence whose normalized selection is equal acknowledges the edit.
            await f.publish(['ada', 'grace']);
            expect(f.choice.querySelector('[part~=listbox]')).toBe(control);
            expect(control.getAttribute('aria-activedescendant')).toBe(active); expect(document.activeElement).toBe(control);
            const editor = f.owner.querySelector('input')!; editor.focus(); editor.setSelectionRange(2, 5);
            await f.set({ request: 'explicit' });
            expect(control.getAttribute('aria-activedescendant')).not.toBe(active);
            expect(document.activeElement).toBe(editor); expect([editor.selectionStart, editor.selectionEnd]).toEqual([2, 5]);
            expect(events).toBe(0);
            // Distinguish exact authored order/duplicates before normalizing to the option set.
            f.choice.selectedValues = ['grace']; await f.settle();
            f.native.options[0].value = 'grace'; f.native.options[1].value = 'ada';
            await f.publish(['ada', 'grace']); expect(f.choice.selectedValues).toEqual(['ada', 'grace']);
            f.choice.selectedValues = ['grace']; await f.settle();
            f.native.options[2].value = 'ada';
            await f.publish(['ada', 'grace']); expect(f.choice.selectedValues).toEqual(['ada', 'grace']);
        } finally { f.dispose(); }
    },
};

export const OlderParentPublication: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            await f.publish(['ada']);
            let edits = 0;
            f.interruptNextRender(() => { edits++; f.choice.selectedValues = ['grace']; });
            await f.set({ request: 'older' });
            expect(edits).toBe(1); expect(f.choice.selectedValues).toEqual(['grace']);
            expect(f.runtime.diagnosticsFor(f.owner).some(d => d.code === 'cem-element.selected_values_input_failed' && d.message.includes('predates'))).toBe(true);
            await f.set({ request: 'newer' }); expect(f.choice.selectedValues).toEqual(['ada']);
        } finally { f.dispose(); }
    },
};

export const NativeReceiverRefusals: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            await f.publish(['ada', 'grace']);
            const value = renderedNativeAttributeBindings(f.choice).find(binding => binding.name === 'selected-values')!.value;
            expect(await readStringSequence(value, 'selected-values', limits)).toEqual(['ada', 'grace']);
            const error = (work: Promise<unknown>) => work.then(() => 'unexpected success', failure => String(failure));
            expect(await error(readStringSequence(value, 'wrong-name', limits))).toContain('does not match');
            expect(await error(readStringSequence(value, 'selected-values', { ...limits, maxBytes: 1 }))).toContain('limit');
            expect(await error(readStringSequence({ ...value, index: -1 }, 'selected-values', limits))).toContain('index');
            const broken = value.artifact.slice(0); new Uint8Array(broken)[broken.byteLength - 1] ^= 1;
            expect(await error(readStringSequence({ ...value, artifact: broken }, 'selected-values', limits))).toContain('integrity');
            expect(f.choice.selectedValues).toEqual(['ada', 'grace']);
        } finally { f.dispose(); }
    },
};

export const InvalidFirstPublication: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, false, 'invalid');
        try {
            expect(f.owner.querySelector('form')).toBeNull();
            expect(f.owner.querySelector('[name=people]')).toBeNull();
            expect(f.runtime.diagnosticsFor(f.owner).some(d => d.code === 'cem-element.selected_values_input_failed')).toBe(true);
            await f.set({ binding: 'typed' });
            expect(f.owner.querySelector<Choice>('[name=people]')!.selectedValues).toEqual([]);
        } finally { f.dispose(); }
    },
};
