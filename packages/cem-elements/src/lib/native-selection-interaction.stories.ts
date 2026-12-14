import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { CemElementRuntime } from './cem-elements.js';
import { createCemDeclarationScope } from './declaration-scope.js';

export default { title: 'CEM Elements/Typed Selection Interaction and Reset', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
type Choice = HTMLElement & { selectedValues: string[]; value: string; validity: ValidityState;
    formStateRestoreCallback(value: FormData | string | null, mode: 'restore' | 'autocomplete'): void };
let sequence = 0;
async function fixture(root: HTMLElement, fallback: boolean, echo = true, pairedReset = false) {
    const id = ++sequence, scope = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationTag: `interaction-declaration-${id}`, declarationScope: scope,
        ...(fallback ? { processingWorkerFactory: () => { throw Error('fixture fallback'); } } : {}) });
    runtime.install(window);
    const register = async (tag: string, source: string, choice = false) => {
        const declaration = document.createElement('div'); declaration.setAttribute('tag', tag);
        if (choice) { declaration.setAttribute('capability', 'choice-select'); declaration.setAttribute('payload-item', 'option'); }
        const template = document.createElement('template'); template.type = 'text/cem-ml'; template.textContent = source;
        declaration.append(template); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
    };
    const choiceTag = `interaction-choice-${id}`, tag = `interaction-owner-${id}`;
    await register(choiceTag, `{div @part="control listbox" @role=listbox @tabindex=0 @aria-multiselectable=true
      @aria-activedescendant="{$datadom.slices.activeOptionId}" @style="max-block-size:6rem;overflow:auto" |
      {cem:for-each @select=datadom.slices.groups @as=group | {cem:for-each @select=group.options @as=option |
        {div @id="{$option.id}" @part=option @role=option @data-option-index="{$option.index}"
         @aria-selected="{$option.selected}" @aria-disabled="{$option.disabled}" @style="block-size:2rem" | {$option.label}}}}}`, true);
    const options = `{option @value=a @selected={if datadom.slices.defaultValue == "a" {true} else {null}} | Alpha}
      {option @value=blocked @disabled=true | Blocked}{option @value=b | Beta}
      {option @value=c @selected={if datadom.slices.defaultValue == "c" {true} else {null}} | Charlie}
      {option @value=d | Delta}{option @value=e | Echo}`;
    await register(tag, `{input @value="outside editor"}
      {form ${pairedReset ? '@slice=people @slice-event=reset @slice-value={dom:reference(("a"))}' : ''} |
        {${choiceTag} @multiple=true @name=people @required=true @value-request="{$datadom.slices.request}"
          ${echo ? '@slice=people @slice-event=change @slice-value="$target.selectedValues"' : ''}
          @selected-values={dom:reference(${echo ? 'datadom.slices.people.targets' : '("b")'})} | ${options}}
        {button @type=reset | Reset}}
      ${pairedReset ? `{${choiceTag} @multiple=true @selected-values={dom:reference(datadom.slices.people.targets)} | ${options}}` : ''}`);
    const owner = document.createElement(tag); runtime.setInstanceSlices(owner, { defaultValue: 'a' }); root.append(owner);
    const settle = async () => {
        await runtime.whenRenderSettled(owner);
        await Promise.all([...owner.querySelectorAll<HTMLElement>(choiceTag)].map(host => runtime.whenRenderSettled(host)));
    };
    await settle();
    const choice = owner.querySelector<Choice>(choiceTag)!;
    const form = owner.querySelector('form')!, editor = owner.querySelector('input')!;
    const control = choice.querySelector<HTMLElement>('[part~=control]')!;
    const events: string[] = [];
    for (const type of ['input', 'change']) choice.addEventListener(type, () => events.push(type));
    const set = async (values: Record<string, unknown>) => { runtime.setInstanceSlices(owner, values); await settle(); };
    const seed = async (values: string[]) => { choice.selectedValues = values;
        if (echo) choice.dispatchEvent(new Event('change', { bubbles: true })); await settle(); events.length = 0; };
    const key = (key: string, modifiers: KeyboardEventInit = {}) => control.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers }));
    const active = () => document.getElementById(control.getAttribute('aria-activedescendant')!)?.textContent;
    return { runtime, scope, owner, choice, form, editor, control, events, set, seed, key, active, settle,
        mirror: owner.querySelectorAll<Choice>(choiceTag)[1], dispose() { owner.remove(); scope.dispose(); } };
}
function interaction(fallback: boolean): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback);
        try {
            await f.seed(['a']); f.control.focus({ preventScroll: true });
            const scroll = [window.scrollX, window.scrollY];
            f.key('ArrowDown'); await f.settle(); expect(f.active()).toBe('Beta'); // Skip disabled.
            f.key('ArrowDown'); await f.settle(); expect(f.active()).toBe('Charlie');
            f.key(' '); await f.settle(); expect(f.choice.selectedValues).toEqual(['a', 'c']);
            f.key(' '); await f.settle(); expect(f.choice.selectedValues).toEqual(['a']);
            expect(f.active()).toBe('Charlie');
            // The echoed selection is Alpha, but the range anchor must remain Charlie.
            f.key('End', { shiftKey: true }); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a', 'c', 'd', 'e']); expect(f.active()).toBe('Echo');
            expect(f.events).toEqual(['input', 'change', 'input', 'change', 'input', 'change']);
            expect(f.choice.querySelector('[part~=control]')).toBe(f.control); expect(document.activeElement).toBe(f.control);
            expect([window.scrollX, window.scrollY]).toEqual(scroll);
            const selectedScroll = f.control.scrollTop;
            await f.set({ unrelated: 'echo' }); expect(f.control.scrollTop).toBe(selectedScroll);
            f.key('a', { ctrlKey: true }); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a', 'b', 'c', 'd', 'e']);
            const events = f.events.length;
            f.key('a', { ctrlKey: true }); await f.settle(); expect(f.events).toHaveLength(events);
            f.choice.selectedValues = []; await f.settle();
            f.key('a', { metaKey: true }); await f.settle(); expect(f.choice.selectedValues).toEqual(['a', 'b', 'c', 'd', 'e']);
            f.choice.querySelector<HTMLElement>('[data-option-index="3"]')!.click(); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a', 'b', 'd', 'e']); expect(f.active()).toBe('Charlie');
            const prior = f.events.length;
            f.choice.querySelector<HTMLElement>('[data-option-index="1"]')!.click(); await f.settle(); expect(f.events).toHaveLength(prior);
            expect(new FormData(f.form).getAll('people')).toEqual(['a', 'b', 'd', 'e']);
            expect([window.scrollX, window.scrollY]).toEqual(scroll);
        } finally { f.dispose(); }
    } };
}
export const InteractionWorker = interaction(false);
export const InteractionFallback = interaction(true);

function resetRestore(fallback: boolean): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback, false);
        try {
            expect(f.choice.selectedValues).toEqual(['b']);
            f.editor.focus(); f.editor.setSelectionRange(2, 6);
            f.form.reset(); await f.settle(); expect(f.choice.selectedValues).toEqual(['a']);
            await f.set({ unrelated: 1 }); expect(f.choice.selectedValues).toEqual(['a']);
            f.choice.selectedValues = ['d']; await f.settle();
            f.owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            f.form.reset(); await f.settle(); expect(f.choice.selectedValues).toEqual(['d']);
            await f.set({ defaultValue: 'c' }); expect(f.choice.selectedValues).toEqual(['d']);
            f.form.reset(); await f.settle(); expect(f.choice.selectedValues).toEqual(['c']);
            await f.set({ unrelated: 2 }); expect(f.choice.selectedValues).toEqual(['c']);
            const restored = new FormData(); restored.append('people', 'b'); restored.append('people', 'd'); restored.append('people', 'blocked');
            // Invoke the browser lifecycle callback directly; this is not a history/autofill journey.
            f.choice.formStateRestoreCallback(restored, 'restore'); await f.settle();
            await f.set({ unrelated: 3 }); expect(f.choice.selectedValues).toEqual(['b', 'd']);
            f.choice.formStateRestoreCallback(null, 'restore'); await f.settle();
            await f.set({ unrelated: 4 }); expect(f.choice.selectedValues).toEqual([]); expect(f.choice.validity.valueMissing).toBe(true);
            f.choice.formStateRestoreCallback('e', 'autocomplete'); await f.settle();
            await f.set({ unrelated: 5 }); expect(f.choice.selectedValues).toEqual(['e']);
            f.choice.value = 'c'; await f.settle(); await f.set({ unrelated: 6 }); expect(f.choice.selectedValues).toEqual(['c']);
            expect(f.events).toEqual([]); expect(new FormData(f.form).getAll('people')).toEqual(['c']);
            expect(f.choice.querySelector('[part~=control]')).toBe(f.control);
            expect(document.activeElement).toBe(f.editor); expect([f.editor.selectionStart, f.editor.selectionEnd]).toEqual([2, 6]);
            await f.set({ request: 'explicit' }); expect(f.choice.selectedValues).toEqual(['b']);
        } finally { f.dispose(); }
    } };
}
export const LocalResetAndRestoreWorker = resetRestore(false);
export const LocalResetAndRestoreFallback = resetRestore(true);

function pendingReset(fallback: boolean, canceled = false): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback);
        try {
            await f.seed(['a']); f.control.focus({ preventScroll: true });
            f.key('ArrowDown'); await f.settle();
            if (canceled) f.owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            f.key(' '); // Capture is pending; do not await its asynchronous conversion/publication.
            expect(f.choice.selectedValues).toEqual(['a', 'b']);
            f.form.reset();
            expect(f.choice.selectedValues).toEqual(canceled ? ['a', 'b'] : ['a']);
            await f.settle();
            expect(f.choice.selectedValues).toEqual(canceled ? ['a', 'b'] : ['a']);
            expect(f.events).toEqual(['input', 'change']);
        } finally { f.dispose(); }
    } };
}
export const PendingResetWorker = pendingReset(false);
export const PendingResetFallback = pendingReset(true);
export const PendingCanceledReset = pendingReset(false, true);

export const PairedResetCancellation: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, false, true, true);
        try {
            await f.seed(['b']); expect(f.mirror.selectedValues).toEqual(['b']);
            f.form.reset(); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a']); expect(f.mirror.selectedValues).toEqual(['a']);
            await f.seed(['b']);
            let canceled = false;
            f.owner.addEventListener('reset', event => { event.preventDefault(); canceled = event.defaultPrevented; }, { once: true });
            f.form.reset(); await f.settle(); expect(canceled).toBe(true);
            expect(f.choice.selectedValues).toEqual(['b']); expect(f.mirror.selectedValues).toEqual(['b']);
        } finally { f.dispose(); }
    },
};

function resetOrdering(fallback: boolean): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback, true, true);
        try {
            await f.seed(['b']);
            f.form.reset();
            f.choice.selectedValues = ['c']; f.choice.dispatchEvent(new Event('change', { bubbles: true }));
            await f.settle(); expect(f.choice.selectedValues).toEqual(['c']); expect(f.mirror.selectedValues).toEqual(['c']);
            // A canceled later reset must not suppress a preceding completed reset.
            f.form.reset();
            f.owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            f.form.reset(); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a']); expect(f.mirror.selectedValues).toEqual(['a']);
            await f.seed(['b']);
            f.owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            f.form.reset(); f.form.reset(); await f.settle();
            expect(f.choice.selectedValues).toEqual(['a']); expect(f.mirror.selectedValues).toEqual(['a']);
            for (const canceled of [true, false]) {
                await f.seed(['b']);
                // This nested change precedes the native reset's default action.
                f.form.addEventListener('reset', event => {
                    f.choice.selectedValues = ['c']; f.choice.dispatchEvent(new Event('change', { bubbles: true }));
                    if (canceled) event.preventDefault();
                }, { once: true });
                f.form.reset(); await f.settle();
                expect(f.choice.selectedValues).toEqual(canceled ? ['c'] : ['a']);
                expect(f.mirror.selectedValues).toEqual(canceled ? ['c'] : ['a']);
            }
        } finally { f.dispose(); }
    } };
}
export const ResetOrderingWorker = resetOrdering(false);
export const ResetOrderingFallback = resetOrdering(true);

export const RetiredResetOwner: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, false, true, true);
        try {
            await f.seed(['b']);
            f.form.reset(); f.owner.remove(); canvasElement.append(f.owner); await f.settle();
            expect(f.mirror.selectedValues).toEqual(['b']);
            await f.seed(['c']); f.form.reset();
            f.form.remove(); f.owner.append(f.form); await f.settle();
            expect(f.mirror.selectedValues).toEqual(['c']);
        } finally { f.dispose(); }
    },
};

export const NativeResetCaptureBoundary: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const { captureNativeSelectedStrings } = await import('./native-string-capture.js');
        const { DEFAULT_CEM_VALUE_ARTIFACT_LIMITS: limits } = await import('./native-values.js');
        const form = document.createElement('form'); form.id = `capture-form-${crypto.randomUUID()}`;
        const other = document.createElement('form'); other.id = `other-form-${crypto.randomUUID()}`;
        const select = document.createElement('select'); select.multiple = true; select.setAttribute('form', form.id);
        select.append(new Option('Alpha', 'a', true, true), new Option('Beta', 'b'));
        canvasElement.append(form, other, select);
        const captures: ReturnType<typeof captureNativeSelectedStrings>[] = [];
        const capture = () => { const value = captureNativeSelectedStrings(select, limits); captures.push(value); return value; };
        try {
            select.options[1].selected = true;
            const before = capture(); let trusted = false;
            form.addEventListener('reset', event => { trusted = event.isTrusted; }, { once: true });
            form.reset(); expect(trusted).toBe(true); expect(before.current()).toBe(false);
            const after = capture(); expect(after.current()).toBe(true);
            form.addEventListener('reset', event => event.preventDefault(), { once: true });
            form.reset(); expect(after.current()).toBe(true);
            const synthetic = new Event('reset', { bubbles: true, cancelable: true });
            form.dispatchEvent(synthetic); expect(synthetic.isTrusted).toBe(false); expect(after.current()).toBe(true);
            let during: ReturnType<typeof capture> | undefined;
            form.addEventListener('reset', () => { during = capture(); }, { once: true });
            form.reset(); expect(during?.current()).toBe(false);
            const reassociated = capture(); select.setAttribute('form', other.id); expect(reassociated.current()).toBe(false);
        } finally { for (const capture of captures) capture.release(); form.remove(); other.remove(); select.remove(); }
    },
};

export const SyntheticAndDisposedResetBindings: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, false, true, true);
        try {
            await f.seed(['b']);
            f.owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            f.form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true })); await f.settle();
            expect(f.choice.selectedValues).toEqual(['b']); expect(f.mirror.selectedValues).toEqual(['b']);
            f.form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
            expect(f.choice.selectedValues).toEqual(['b']); // No browser default action.
            await f.settle(); // The explicit authored binding still handles an uncanceled synthetic event.
            expect(f.choice.selectedValues).toEqual(['a']); expect(f.mirror.selectedValues).toEqual(['a']);
            await f.seed(['c']);
            const before = f.runtime.snapshotInstance(f.owner).nativeSlices;
            f.form.reset(); f.scope.dispose(); await f.runtime.whenRenderSettled(f.owner);
            expect(f.runtime.snapshotInstance(f.owner).nativeSlices).toEqual(before);
            expect(f.mirror.selectedValues).toEqual(['c']);
        } finally { f.dispose(); }
    },
};

export const ScalarResetBindings: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const scope = createCemDeclarationScope({ document }), id = ++sequence;
        const runtime = new CemElementRuntime({ declarationTag: `scalar-reset-declaration-${id}`, declarationScope: scope }); runtime.install(window);
        const tag = `scalar-reset-${id}`, declaration = document.createElement('div'); declaration.setAttribute('tag', tag);
        const template = document.createElement('template'); template.type = 'text/cem-ml';
        template.textContent = `{form @slice="/datadom/attributes/draft" @slice-event=reset @slice-value="'reset'" |
          {input @slice="/datadom/attributes/draft" @slice-event=input @slice-value="$target.value"}
          {output | {$datadom.attributes.draft}}}`;
        declaration.append(template); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const owner = document.createElement(tag); canvasElement.append(owner);
        const settle = () => runtime.whenRenderSettled(owner);
        try {
            await settle(); const form = owner.querySelector('form')!, input = owner.querySelector('input')!;
            const draft = () => owner.querySelector('output')!.textContent;
            const edit = (value: string) => { input.value = value; input.dispatchEvent(new Event('input', { bubbles: true })); };
            edit('before'); await settle(); expect(draft()).toBe('before');
            owner.addEventListener('reset', event => event.preventDefault(), { once: true });
            form.reset(); await settle(); expect(draft()).toBe('before');
            form.reset(); edit('after'); await settle(); expect(draft()).toBe('after');
            for (const canceled of [true, false]) {
                form.addEventListener('reset', event => { edit('inside'); if (canceled) event.preventDefault(); }, { once: true });
                form.reset(); await settle(); expect(draft()).toBe(canceled ? 'inside' : 'reset');
            }
            expect(owner.querySelector('input')).toBe(input);
        } finally { owner.remove(); scope.dispose(); }
    },
};
