import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { CemElementRuntime } from './cem-elements.js';
import { createCemDeclarationScope } from './declaration-scope.js';
import { cemProcessingHostForScope } from './internal/runtime-support/processing-host-runtime.js';
import { captureNativeSelectedStrings, captureConnection, OrderedNativeSliceCaptures } from './native-string-capture.js';
import { DEFAULT_CEM_VALUE_ARTIFACT_LIMITS as limits, exportNativeCemSlices, importNativeCemSlices } from './native-values.js';

export default { title: 'CEM Elements/Typed Selection Capture', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
let sequence = 0;
function deferred<T>() { let resolve!: (value: T) => void, reject!: (error: Error) => void;
    const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; }

export const CompletionOrderAndFailure: Story = {
    render: () => '<section></section>',
    play: async () => {
        const queue = new OrderedNativeSliceCaptures(), signal = new AbortController().signal;
        const first = deferred<string>(), second = deferred<string>();
        const published: string[] = [], failures: string[] = [];
        queue.submit(['people'], () => first.promise, () => true, (_, value) => published.push(value), e => failures.push(String(e)), signal);
        queue.submit(['people'], () => second.promise, () => true, (_, value) => published.push(value), e => failures.push(String(e)), signal);
        second.reject(Error('latest capture failed')); await Promise.resolve();
        first.resolve('stale'); await queue.settled();
        expect(published).toEqual([]); expect(failures).toEqual(['Error: latest capture failed']);
        const a = deferred<string>(), b = deferred<string>();
        queue.submit(['people', 'other'], () => a.promise, () => true, (names, value) => published.push(`${names}:${value}`), () => {}, signal);
        queue.submit(['people'], () => b.promise, () => true, (names, value) => published.push(`${names}:${value}`), () => {}, signal);
        b.resolve('latest'); await Promise.resolve(); a.resolve('earlier'); await queue.settled();
        expect(published).toEqual(['people:latest', 'other:earlier']);
        const stopped = deferred<string>();
        queue.submit(['people'], () => stopped.promise, () => true, (_, value) => published.push(value), () => {}, signal);
        queue.stop(); await queue.settled(); stopped.resolve('disconnected'); await Promise.resolve();
        expect(published).toHaveLength(2);
        const scalar = new OrderedNativeSliceCaptures(), obsolete = deferred<string>();
        scalar.submit(['people'], () => obsolete.promise, () => true, (_, value) => published.push(value), () => {}, signal);
        scalar.supersede(['people']); obsolete.resolve('superseded by scalar'); await scalar.settled();
        expect(published).toHaveLength(2);
        const rebound = new OrderedNativeSliceCaptures(), binding = new AbortController(), pending = deferred<string>();
        rebound.submit(['people'], () => pending.promise, () => true, (_, value) => published.push(value), () => {}, binding.signal);
        binding.abort(); await rebound.settled(); pending.resolve('old binding'); await Promise.resolve();
        expect(published).toHaveLength(2);
        // A new event can arrive after settled() returns but before its caller
        // resumes. The render task must recheck pending work at that boundary.
        const late = new OrderedNativeSliceCaptures(), arriving = deferred<string>();
        late.submit(['people'], () => Promise.resolve('first'), () => true, () => {
            queueMicrotask(() => late.submit(['people'], () => arriving.promise, () => true,
                (_, value) => published.push(value), () => {}, signal));
        }, () => {}, signal);
        await late.settled(); expect(late.pending).toBe(true);
        arriving.resolve('arrived before render'); await late.settled();
        expect(late.pending).toBe(false); expect(published.at(-1)).toBe('arrived before render');
    },
};

export const SynchronousCopyAndAdmission: Story = {
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        const select = document.createElement('select'); select.multiple = true;
        for (const value of ['', ' a,b ', '👩🏽‍💻']) { const option = new Option(value, value, false, true); select.append(option); }
        select.options[1].disabled = true; canvasElement.append(select);
        const copy = captureNativeSelectedStrings(select, limits);
        select.options[0].selected = false; select.options[1].value = 'later';
        expect([...copy.lengths]).toEqual([0, 5, 7]);
        expect([...copy.units]).toEqual([...(' a,b 👩🏽‍💻')].flatMap(c => Array.from({ length: c.length }, (_, i) => c.charCodeAt(i))));
        const impostor = document.createElement('div'); let reads = 0;
        Object.defineProperty(impostor, 'selectedValues', { get() { reads++; return ['forged']; } });
        expect(() => captureNativeSelectedStrings(impostor, limits)).toThrow('admitted'); expect(reads).toBe(0);
        select.multiple = false; expect(() => captureNativeSelectedStrings(select, limits)).toThrow('multiple'); expect(copy.current()).toBe(false);
        select.multiple = true;
        expect(() => captureNativeSelectedStrings(select, { ...limits, maxValues: 1 })).toThrow('count limit');
        expect(() => captureNativeSelectedStrings(select, { ...limits, maxBytes: 1 })).toThrow('input limit');
        const binding = new AbortController(), lease = captureConnection([select], binding.signal);
        select.remove(); canvasElement.append(select); expect(lease.current()).toBe(false); lease.release();
        select.remove();
    },
};

async function fixture(root: HTMLElement, fallback = false, custom = false) {
    const id = ++sequence, scope = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationTag: `capture-declaration-${id}`, declarationScope: scope,
        ...(fallback ? { processingWorkerFactory: () => { throw Error('fixture fallback'); } } : {}) });
    runtime.install(window);
    const register = async (tag: string, source: string, choice = false, beforeRender?: () => void) => {
        const declaration = document.createElement('div'); declaration.setAttribute('tag', tag);
        if (choice) { declaration.setAttribute('capability', 'choice-select'); declaration.setAttribute('payload-item', 'option'); }
        const template = document.createElement('template'); template.type = 'text/cem-ml'; template.textContent = source; declaration.append(template);
        runtime.registerDeclaration(declaration, beforeRender ? { behavior: { beforeRender }, behaviorIdentity: `capture-observer-${id}` } : {});
        await runtime.whenDeclarationSettled(declaration);
    };
    const controlTag = custom ? `capture-choice-${id}` : 'select';
    if (custom) await register(controlTag, '{div @part=listbox @role=listbox @tabindex=0}', true);
    let renders = 0;
    const tag = `capture-owner-${id}`;
    await register(tag, `{${controlTag} @multiple="" @slice=people @slice-event="input change" @slice-value="$target.selectedValues" |
        {option @value=ada | Ada}{option @value=grace | Grace}{option @value="" | Empty}}
        {input @slice=scalar @slice-event=input @slice-value="$target.value"}
        {output | {cem:for-each @select=datadom.slices.people.targets @as=value | {span | {$value}}}}`, false, () => { renders++; });
    const owner = document.createElement(tag); root.append(owner); await runtime.whenRenderSettled(owner);
    const control = owner.querySelector(controlTag)! as HTMLElement & { selectedValues: string[] };
    if (custom) await runtime.whenRenderSettled(control);
    const values = () => [...owner.querySelectorAll('output span')].map(n => n.textContent);
    const select = (values: string[]) => {
        if (custom) control.selectedValues = values;
        else for (const option of (control as unknown as HTMLSelectElement).options) option.selected = values.includes(option.value);
    };
    return { runtime, scope, processing: cemProcessingHostForScope(scope, {
        workerScriptUrl: new URL('./internal/runtime-support/processing-worker.ts', import.meta.url),
    }), owner, control, select, values, renders: () => renders,
        dispose() { owner.remove(); scope.dispose(); } };
}
function nativeScenario(fallback: boolean): Story {
    return { render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, fallback);
        try {
            expect(f.processing.mode).toBe(fallback ? 'main-thread' : 'worker');
            const baseline = f.renders();
            const editor = f.owner.querySelector('input')!;
            editor.value = 'native text'; editor.focus(); editor.setSelectionRange(1, 4);
            f.select(['ada']); f.control.dispatchEvent(new Event('input', { bubbles: true }));
            f.select(['grace', '']); f.control.dispatchEvent(new Event('change', { bubbles: true }));
            f.select(['ada']); // Must not be reread after async initialization.
            expect(f.renders()).toBe(baseline);
            await f.runtime.whenRenderSettled(f.owner);
            expect(f.values()).toEqual(['grace', '']); expect(f.renders()).toBe(baseline + 1);
            expect(f.owner.querySelector('select')).toBe(f.control);
            expect([...(f.control as unknown as HTMLSelectElement).selectedOptions].map(option => option.value)).toEqual(['ada']);
            expect(document.activeElement).toBe(editor); expect([editor.selectionStart, editor.selectionEnd]).toEqual([1, 4]);
            const snapshot = f.runtime.snapshotInstance(f.owner);
            expect(snapshot.slices.people).toBeNull(); expect(snapshot.nativeSlices?.find(b => b.name === 'people')?.attribute).toBeUndefined();
            expect(snapshot.eventPayloads.people).toMatchObject({ type: 'change', revision: 2, sliceValue: null, target: { value: 'grace' } });
            expect(JSON.stringify(snapshot.eventPayloads)).not.toContain('selectedValues');
            const restored = importNativeCemSlices(JSON.parse(JSON.stringify(exportNativeCemSlices(snapshot.nativeSlices!))));
            expect(new Uint8Array(restored[0].value.artifact)).toEqual(new Uint8Array(snapshot.nativeSlices![0].value.artifact));
            const scalar = f.owner.querySelector('input')!; scalar.value = 'scalar retained'; scalar.dispatchEvent(new Event('input', { bubbles: true }));
            await f.runtime.whenRenderSettled(f.owner); expect(f.runtime.snapshotInstance(f.owner).slices.scalar).toBe('scalar retained');
            expect(f.values()).toEqual(['grace', '']);
            f.select([]); f.control.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner); expect(f.values()).toEqual([]);
            f.select(['']); f.control.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner); expect(f.values()).toEqual(['']);
            const exact = ['', ' a,b "<&\r\n👩🏽‍💻 ', ''];
            [...(f.control as unknown as HTMLSelectElement).options].forEach((option, index) => {
                option.value = exact[index]; option.selected = true;
            });
            f.control.dispatchEvent(new Event('change', { bubbles: true }));
            await f.runtime.whenRenderSettled(f.owner); expect(f.values()).toEqual(exact);
        } finally { f.dispose(); }
    } };
}
export const NativeWorker = nativeScenario(false);
export const NativeFallback = nativeScenario(true);

export const CanonicalProviderAndDescendantRefusal: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement, false, true);
        try {
            f.select(['ada', 'grace']); let getterReads = 0;
            Object.defineProperty(f.control, 'selectedValues', { configurable: true, get() { getterReads++; throw Error('public getter must not be used'); } });
            f.control.dispatchEvent(new Event('change', { bubbles: true }));
            await f.runtime.whenRenderSettled(f.owner); expect(f.values()).toEqual(['ada', 'grace']); expect(getterReads).toBe(0);
            const child = f.control.querySelector('[part=listbox]')!;
            child.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner);
            expect(f.values()).toEqual(['ada', 'grace']);
            expect(f.runtime.diagnosticsFor(f.owner).some(d => d.code === 'cem-element.selected_values_capture_failed' && d.message.includes('exact subscribed'))).toBe(true);
        } finally { f.dispose(); }
    },
};

export const FailedLatestAndReconnect: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            f.select(['ada']); f.control.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner);
            const select = f.control as unknown as HTMLSelectElement, beforeFailure = f.renders();
            f.select(['grace']); f.control.dispatchEvent(new Event('input', { bubbles: true }));
            select.options[1].value = '\ud800'; select.options[1].selected = true;
            f.control.dispatchEvent(new Event('change', { bubbles: true }));
            await f.runtime.whenRenderSettled(f.owner); expect(f.values()).toEqual(['ada']);
            expect(select.options[1].value).toBe('\ud800'); expect(select.options[1].selected).toBe(true);
            expect(f.renders()).toBe(beforeFailure);
            expect(f.runtime.snapshotInstance(f.owner).eventPayloads.people).toMatchObject({ revision: 1, target: { value: 'ada' } });
            expect(f.runtime.diagnosticsFor(f.owner).some(d => d.code === 'cem-element.selected_values_capture_failed' && d.message.includes('UTF-16'))).toBe(true);
            select.options[1].value = 'grace'; f.select(['grace']); f.control.dispatchEvent(new Event('change', { bubbles: true }));
            f.owner.remove(); canvasElement.append(f.owner); await f.runtime.whenRenderSettled(f.owner);
            expect(f.values()).toEqual(['ada']);
        } finally { f.dispose(); }
    },
};

export const NestedBurstAndEqualRevisions: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            const baseline = f.renders(), during: number[] = [];
            f.control.addEventListener('input', () => {
                during.push(f.renders()); f.select(['grace']);
                f.control.dispatchEvent(new Event('change', { bubbles: true }));
                queueMicrotask(() => f.control.dispatchEvent(new Event('change', { bubbles: true })));
            }, { once: true });
            f.select(['ada']); f.control.dispatchEvent(new Event('input', { bubbles: true }));
            await f.runtime.whenRenderSettled(f.owner);
            expect(during).toEqual([baseline]); expect(f.values()).toEqual(['grace']);
            expect(f.renders()).toBe(baseline + 1);
            expect(f.runtime.snapshotInstance(f.owner).eventPayloads.people).toMatchObject({ revision: 3 });
            f.control.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner);
            expect(f.renders()).toBe(baseline + 2);
            expect(f.runtime.snapshotInstance(f.owner).eventPayloads.people).toMatchObject({ revision: 4 });
        } finally { f.dispose(); }
    },
};

export const ImpostorAndSingleRefusal: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const id = ++sequence, tag = `capture-impostor-${id}`, ownerTag = `capture-admission-${id}`;
        let reads = 0;
        customElements.define(tag, class extends HTMLElement {
            static formAssociated = true;
            get value() { reads++; throw Error('impostor value getter'); }
            get selectedValues() { reads++; throw Error('impostor collection getter'); }
        });
        const runtime = new CemElementRuntime({ declarationTag: `capture-admission-declaration-${id}` }); runtime.install(window);
        const declaration = document.createElement('div'); declaration.setAttribute('tag', ownerTag);
        const template = document.createElement('template');
        template.innerHTML = `<${tag} slice="people" slice-event="change" slice-value="$target.selectedValues"></${tag}><select slice="people" slice-event="change" slice-value="$target.selectedValues"><option>One</option></select>`;
        declaration.append(template); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const owner = document.createElement(ownerTag); canvasElement.append(owner); await runtime.whenRenderSettled(owner);
        try {
            owner.querySelector(tag)!.dispatchEvent(new Event('change', { bubbles: true })); await runtime.whenRenderSettled(owner);
            expect(reads).toBe(0); expect(runtime.diagnosticsFor(owner).some(d => d.code === 'cem-element.selected_values_capture_failed' && d.message.includes('admitted'))).toBe(true);
            owner.querySelector('select')!.dispatchEvent(new Event('change', { bubbles: true })); await runtime.whenRenderSettled(owner);
            expect(runtime.diagnosticsFor(owner).filter(d => d.code === 'cem-element.selected_values_capture_failed')).toHaveLength(1);
            expect(runtime.diagnosticsFor(owner).some(d => d.message.includes('requires a multiple select'))).toBe(true);
            expect(runtime.snapshotInstance(owner).nativeSlices?.some(b => b.name === 'people') ?? false).toBe(false);
        } finally { owner.remove(); }
    },
};

export const ScopeDisposalRetiresCapture: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        const f = await fixture(canvasElement);
        try {
            f.select(['ada']); f.control.dispatchEvent(new Event('change', { bubbles: true })); await f.runtime.whenRenderSettled(f.owner);
            const baseline = f.renders();
            f.select(['grace']); f.control.dispatchEvent(new Event('change', { bubbles: true })); f.scope.dispose();
            await f.runtime.whenRenderSettled(f.owner);
            expect(f.values()).toEqual(['ada']); expect(f.renders()).toBe(baseline);
        } finally { f.dispose(); }
    },
};
