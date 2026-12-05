import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { applyRenderPlanToRange, diffRenderPlansToPatchFrames, preparePatchFramesForRange,
    renderPlanIdentity, type RenderPlan, type RenderPlanNode } from './projection.js';
import { createCemStoryRuntime } from '../../.storybook/preview.js';
import { validateLivePreviewFrames } from './live-preview-policy.js';

export default { title: 'CEM Elements/Root Reconciliation', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
const text = (id: string, value: string): RenderPlanNode => ({ kind: 'text', renderNodeId: id, text: value });
const element = (tag: string, id: string, attributes: Record<string, string> = {}, children: RenderPlanNode[] = []): RenderPlanNode =>
    ({ kind: 'element', tag, namespace: null, renderNodeId: id, attributes: Object.entries(attributes).map(([name, value]) => ({ name, value })), children });
const controls = () => [element('input', 'input', { value: 'Original' }), element('textarea', 'area', {}, [text('area-text', 'Original')]),
    element('input', 'check', { type: 'checkbox' }), element('select', 'select', {}, ['a', 'b'].map(v => element('option', v, { value: v }, [text(`${v}-text`, v)]))),
    element('div', 'editor', { contenteditable: 'true' }, [text('editor-text', 'Original')])];
const plan = (nodes: RenderPlanNode[], revision: number): RenderPlan => ({ producedTag: 'root-form', instanceId: 'instance', templateArtifactId: 'template',
    dataRevision: String(revision), scopePolicyStamp: 'policy', outputTarget: 'light-dom', nodes });
function roots(mode: 'direct' | 'patch' | 'serialized' | 'fallback'): Story {
    return { render: () => '<section></section>', play: ({ canvasElement }) => {
        const host = canvasElement.querySelector('section')!;
        if (mode === 'fallback') Object.defineProperty(host, 'moveBefore', { value: undefined });
        const outside = document.createElement('button'), preserved = document.createElement('aside');
        const bounds = { start: document.createComment('start'), end: document.createComment('end') };
        host.append(outside, bounds.start, preserved, bounds.end);
        const options = { preserveNode: (node: Node) => node === preserved };
        let previous: RenderPlan | null = null, revision = 0;
        const publish = (nodes: RenderPlanNode[]) => {
            const next = plan(nodes, ++revision);
            if (mode === 'direct') expect(applyRenderPlanToRange(bounds, next, document, options).mode).toBe('patch');
            else {
                const frames = diffRenderPlansToPatchFrames(previous, next, { textNodeIdsAvailable: mode !== 'serialized' });
                expect(preparePatchFramesForRange(bounds, frames, renderPlanIdentity(next), document, options).commit(renderPlanIdentity(next)).status).toBe('applied');
            }
            previous = next;
        };
        publish(controls());
        const input = host.querySelector('input')!, area = host.querySelector('textarea')!, check = host.querySelector<HTMLInputElement>('[type=checkbox]')!;
        const select = host.querySelector('select')!, editor = host.querySelector<HTMLElement>('[contenteditable]')!;
        input.value = 'User input'; area.value = 'User area'; check.checked = true; select.value = 'b'; editor.textContent = 'User editor';
        area.focus(); area.setSelectionRange(1, 5, 'backward');
        const assertEdits = () => {
            expect([host.querySelector('input:not([type])'), host.querySelector('textarea'), host.querySelector('[type=checkbox]'), host.querySelector('select'), host.querySelector('[contenteditable]')])
                .toEqual([input, area, check, select, editor]);
            expect([input.value, area.value, check.checked, select.value, editor.textContent]).toEqual(['User input', 'User area', true, 'b', 'User editor']);
        };
        const added = () => [text('heading', 'Heading'), { kind: 'comment', renderNodeId: 'comment', text: 'Comment' } as RenderPlanNode,
            element('p', 'notice', {}, [text('notice-text', 'Notice')])];
        publish([...added(), ...controls()]); assertEdits();
        expect(document.activeElement).toBe(area);
        expect([area.selectionStart, area.selectionEnd, area.selectionDirection]).toEqual([1, 5, 'backward']);
        editor.focus(); document.getSelection()!.setBaseAndExtent(editor.firstChild!, 1, editor.firstChild!, 5);
        publish([...controls().reverse(), ...added()]); assertEdits();
        expect(document.activeElement).toBe(editor); expect(document.getSelection()!.toString()).toBe('ser ');
        publish(controls()); assertEdits();
        // Changed root text/comments in restored output also reconcile the range.
        publish([...added(), ...controls()]);
        const changed = added(); if (changed[0].kind === 'text') changed[0].text = 'Updated heading';
        publish([...changed, ...controls()]); assertEdits(); expect(host.textContent).toContain('Updated heading');
        publish([]);
        expect(host.querySelector('input')).toBeNull(); expect(host.querySelector('[contenteditable]')).toBeNull();
        expect(Array.from(host.childNodes)).toEqual([outside, bounds.start, preserved, bounds.end]);
        publish([]); publish(controls());
        expect(host.querySelector('input')).not.toBe(input); expect(host.querySelector('input')!.value).toBe('Original');
        expect(host.contains(outside)).toBe(true); expect(host.contains(preserved)).toBe(true);
    } };
}
export const DirectRoots = roots('direct');
export const PatchRoots = roots('patch');
export const SerializedRoots = roots('serialized');
export const FallbackMoves = roots('fallback');

function requiredRetagElement<T extends Element>(root: ParentNode, selector: string): T {
    const node = root.querySelector<T>(selector);
    if (!node) throw new Error(`Missing retag fixture ${selector}`);
    return node;
}
function retag(mode: 'direct' | 'patch', fallback = false): Story {
    return { render: () => '<section></section>', play: ({ canvasElement }) => {
        const host = requiredRetagElement<HTMLElement>(canvasElement, 'section');
        const bounds = { start: document.createComment('start'), end: document.createComment('end') };
        host.append(bounds.start, bounds.end);
        let previous: RenderPlan | null = null, revision = 0;
        const publish = (tag: string, id = 'wrapper') => {
            const next = plan([element(tag, id, {}, controls())], ++revision);
            if (mode === 'direct') applyRenderPlanToRange(bounds, next, document);
            else expect(preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(previous, next), renderPlanIdentity(next), document)
                .commit(renderPlanIdentity(next)).status).toBe('applied');
            previous = next;
        };
        const moveBefore = Object.getOwnPropertyDescriptor(Element.prototype, 'moveBefore');
        if (fallback) Object.defineProperty(Element.prototype, 'moveBefore', { configurable: true, value: undefined });
        try {
            publish('div');
            const area = requiredRetagElement<HTMLTextAreaElement>(host, 'textarea'), check = requiredRetagElement<HTMLInputElement>(host, '[type=checkbox]');
            area.value = 'Retained edit'; check.checked = true; area.focus(); area.setSelectionRange(2, 5);
            for (const tag of ['section', 'article', 'div']) {
                const old = area.parentElement;
                publish(tag);
                expect(host.querySelector('textarea')).toBe(area); expect(area.parentElement).not.toBe(old);
                expect(area.parentElement?.localName).toBe(tag); expect(area.value).toBe('Retained edit');
                expect(check.checked).toBe(true); expect(document.activeElement).toBe(area);
                expect([area.selectionStart, area.selectionEnd]).toEqual([2, 5]);
            }
            // A new render identity is a new owner, not a structural retag.
            publish('section', 'different'); expect(host.querySelector('textarea')).not.toBe(area);
            const replacement = host.querySelector('textarea');
            publish('fieldset', 'different'); // Form/interactive owners keep replacement semantics.
            expect(host.querySelector('textarea')).not.toBe(replacement);
        } finally {
            if (fallback) {
                if (moveBefore) Object.defineProperty(Element.prototype, 'moveBefore', moveBefore);
                else Reflect.deleteProperty(Element.prototype, 'moveBefore');
            }
        }
    } };
}
export const DirectStructuralRetag = retag('direct');
export const PatchStructuralRetag = retag('patch');
export const FallbackStructuralRetag = retag('patch', true);

export const ProducedChildrenAcrossStructuralRetag: Story = {
    render: () => '<section></section>', play: async ({ canvasElement }) => {
        for (const fallback of [false, true]) {
            const { runtime, scope, declare } = createCemStoryRuntime(canvasElement, fallback);
            const childTag = `retag-child-${crypto.randomUUID()}`, parentTag = `retag-parent-${crypto.randomUUID()}`;
            const childDeclaration = await declare(`<cem-element tag="${childTag}"><template type="text/cem-ml">
                {style @type=text/css |\`\`\`[part=editor] { color: rgb(1, 2, 3); }\`\`\`}{input @part=editor @value=Initial}
            </template></cem-element>`, childTag);
            const declaration = await declare(`<cem-element tag="${parentTag}"><template type="text/cem-ml">
                {attribute @name=container | div}{element @name="{$container}" | {${childTag}}}
            </template></cem-element>`, parentTag);
            const host = document.createElement(parentTag); canvasElement.append(host);
            const moveBefore = Object.getOwnPropertyDescriptor(Element.prototype, 'moveBefore');
            try {
                await runtime.whenRenderSettled(host);
                const child = requiredRetagElement<HTMLElement>(host, childTag); await runtime.whenRenderSettled(child);
                const input = requiredRetagElement<HTMLInputElement>(child, 'input'); input.value = 'Edited'; input.focus();
                const sheets = [...document.styleSheets];
                if (fallback) Object.defineProperty(Element.prototype, 'moveBefore', { configurable: true, value: undefined });
                host.setAttribute('container', 'section'); await runtime.whenRenderSettled(host); await runtime.whenRenderSettled(child);
                expect(host.querySelector(childTag)).toBe(child); expect(child.querySelector('input')).toBe(input);
                expect(input.value).toBe('Edited'); expect(document.activeElement).toBe(input);
                expect(getComputedStyle(input).color).toBe('rgb(1, 2, 3)');
                expect([...document.styleSheets]).toEqual(sheets);
                expect(runtime.diagnosticsFor(child)).toEqual([]);
            } finally {
                if (fallback) {
                    if (moveBefore) Object.defineProperty(Element.prototype, 'moveBefore', moveBefore);
                    else Reflect.deleteProperty(Element.prototype, 'moveBefore');
                }
                host.remove(); declaration.remove(); childDeclaration.remove(); scope.dispose();
            }
        }
    },
};

export const EmptyAdmissionAndPreviewPolicy: Story = {
    render: () => '<section></section>', play: ({ canvasElement }) => {
        const host = canvasElement.querySelector('section')!;
        const bounds = { start: document.createComment('start'), end: document.createComment('end') };
        host.append(bounds.start, bounds.end);
        const before = plan(controls(), 1), empty = plan([], 2);
        applyRenderPlanToRange(bounds, before, document);
        const area = host.querySelector('textarea')!; area.value = 'Keep this'; area.focus();
        const frames = diffRenderPlansToPatchFrames(before, empty);
        expect(frames.some(f => f.type === 'ops')).toBe(true);
        const prepare = () => preparePatchFramesForRange(bounds, frames, renderPlanIdentity(empty), document);
        const cancelled = prepare(); cancelled.cancel(); expect(cancelled.commit(renderPlanIdentity(empty)).status).toBe('aborted');
        expect(prepare().commit({ ...renderPlanIdentity(empty), dataRevision: 'newer' }).status).toBe('stale');
        expect(host.querySelector('textarea')).toBe(area); expect(area.value).toBe('Keep this');
        const changed = prepare(); area.replaceWith(area.cloneNode(true));
        expect(changed.commit(renderPlanIdentity(empty)).status).toBe('aborted');
        const unsafe = plan([...controls(), element('script', 'unsafe')], 3);
        expect(() => validateLivePreviewFrames(diffRenderPlansToPatchFrames(before, unsafe))).toThrow('cem.preview.element_denied');
        const incompatible = structuredClone(frames);
        if (incompatible[0].type === 'begin') incompatible[0].renderEngineVersion = '1.7.0';
        expect(preparePatchFramesForRange(bounds, incompatible, renderPlanIdentity(empty), document).commit(renderPlanIdentity(empty)).status).toBe('aborted');
        const duplicate = diffRenderPlansToPatchFrames(before, plan([...controls(), element('p', 'extra')], 2));
        const rootBatch = duplicate.find(f => f.type === 'ops');
        const rootOp = rootBatch?.type === 'ops' ? rootBatch.ops[0] : undefined;
        if (rootOp?.op !== 'reconcileRoots') throw new Error('missing root operation');
        rootOp.children.push(structuredClone(rootOp.children[0]));
        expect(preparePatchFramesForRange(bounds, duplicate, renderPlanIdentity(empty), document).commit(renderPlanIdentity(empty)).status).toBe('aborted');
        const mixed = structuredClone(frames); const batch = mixed.find(f => f.type === 'ops');
        if (!batch || batch.type !== 'ops') throw new Error('missing empty operation');
        batch.ops.push({ op: 'setText', target: { id: 'area-text' }, value: 'Partial' });
        expect(preparePatchFramesForRange(bounds, mixed, renderPlanIdentity(empty), document).commit(renderPlanIdentity(empty)).status).toBe('aborted');
        const foreignEmpty = { ...empty, templateArtifactId: 'replacement' };
        expect(preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(before, foreignEmpty), renderPlanIdentity(foreignEmpty), document)
            .commit(renderPlanIdentity(foreignEmpty)).status).toBe('applied');
        expect(host.querySelector('textarea')).toBeNull();
    },
};

export const StableTextRootIdentity: Story = {
    render: () => '<section></section>', play: ({ canvasElement }) => {
        const host = canvasElement.querySelector('section')!;
        const bounds = { start: document.createComment('start'), end: document.createComment('end') };
        host.append(bounds.start, bounds.end);
        const before = plan([text('stable', 'Stable text'), ...controls()], 1);
        applyRenderPlanToRange(bounds, before, document);
        const stable = bounds.start.nextSibling;
        const after = plan([text('new', 'Added text'), ...before.nodes], 2);
        expect(preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(before, after), renderPlanIdentity(after), document)
            .commit(renderPlanIdentity(after)).status).toBe('applied');
        expect(bounds.start.nextSibling?.nextSibling).toBe(stable);
        expect(stable?.textContent).toBe('Stable text');
    },
};

export const CorruptionStillRecovers: Story = {
    render: () => '<section></section>', play: ({ canvasElement }) => {
        const host = canvasElement.querySelector('section')!;
        const bounds = { start: document.createComment('start'), end: document.createComment('end') };
        const retained = document.createElement('aside');
        host.append(bounds.start, retained, bounds.end);
        const options = { preserveNode: (node: Node) => node === retained };
        const before = plan(controls(), 1); applyRenderPlanToRange(bounds, before, document, options);
        const input = host.querySelector('input')!;
        input.setAttribute('data-cem-render-node-id', 'corrupted');
        (input as HTMLInputElement & { cemRenderNodeId?: string }).cemRenderNodeId = 'corrupted';
        const next = plan([...controls(), element('p', 'extra')], 2);
        const result = applyRenderPlanToRange(bounds, next, document, options);
        expect(result.mode).toBe('replaceScope');
        expect(result.diagnostics[0]?.reason).toBe('recovery');
        expect(host.querySelector('input')).not.toBe(input);
        expect(host.contains(retained)).toBe(true);
        const empty = plan([], 3);
        expect(preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(next, empty), renderPlanIdentity(empty), document, options)
            .commit(renderPlanIdentity(empty)).status).toBe('applied');
        expect(Array.from(host.childNodes)).toEqual([bounds.start, retained, bounds.end]);
    },
};

export const CapturedInputPatchInvalidatesOwner: Story = {
    render: () => '<section></section>', play: ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!;
        const tag = 'cem-captured-input-owner-fixture';
        if (!customElements.get(tag)) customElements.define(tag, class extends HTMLElement {});
        const bounds = {start:document.createComment('start'),end:document.createComment('end')};
        root.append(bounds.start,bounds.end);
        const original = plan([element(tag,'owner',{},[element('input','field',{value:'Original'})])],1);
        applyRenderPlanToRange(bounds,original,document);
        const owner = root.querySelector(tag)!, field = owner.querySelector('input')!;
        const inert = document.createElement('template');
        const payload = document.createElement('section'); inert.content.append(payload);
        payload.append(field);
        owner.append(document.createElement('p'));
        const options = {preserveElementChildren:(node:Element)=>node===owner,
            authoredChildContainer:(node:Element)=>node===owner?payload:undefined};
        const disabled = plan([element(tag,'owner',{},[element('input','field',{value:'Original',disabled:'true'})])],2);
        expect(preparePatchFramesForRange(bounds,diffRenderPlansToPatchFrames(original,disabled),renderPlanIdentity(disabled),document,options)
            .commit(renderPlanIdentity(disabled)).status).toBe('applied');
        expect(field.disabled).toBe(true);
        applyRenderPlanToRange(bounds,{...original,dataRevision:'3'},document,options);
        expect(field.disabled).toBe(false);
        expect(payload.querySelector('input')).toBe(field);
        expect(owner.querySelector('p')).not.toBeNull();
    },
};
