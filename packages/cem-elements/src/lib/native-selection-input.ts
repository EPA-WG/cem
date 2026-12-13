import type { NativeCemValue } from './native-values.js';
import { findNodeByRenderIdentityInRange, renderedNativeAttributeBindings,
    type PatchFrame, type RenderPlanDomRange, type SerializedNode } from './projection.js';

export type NativeStringReader = (value: NativeCemValue, attribute: string) => Promise<readonly string[]>;
export interface SelectionInput { value: NativeCemValue; values: readonly string[] }
export async function readSelectionInput(attributes: ReadonlyMap<string, string>, native: NativeCemValue | undefined,
    read: NativeStringReader): Promise<SelectionInput | undefined> {
    if (!attributes.has('selected-values') && !native) return undefined;
    if (!attributes.has('multiple')) throw Error('selected-values requires multiple mode');
    if (attributes.has('value')) throw Error('selected-values conflicts with authored value');
    if (!native) throw Error('selected-values requires an authoritative native string reference');
    const value = { ...native, artifact: native.artifact.slice(0) };
    return { value, values: await read(value, 'selected-values') };
}
export function equalStringSequence(a: readonly string[], b: readonly string[]): boolean {
    return a.length === b.length && a.every((value, index) => value === b[index]);
}
export function selectionAttributes(element: Element): Map<string, string> {
    return new Map([...element.attributes].map(attribute => [attribute.name, attribute.value]));
}

/** Preflight complete proposed host inputs, never an intermediate attribute patch. */
export async function prepareSelectionPublication(bounds: RenderPlanDomRange, frames: readonly PatchFrame[],
    isChoice: (tag: string) => boolean, read: NativeStringReader,
    current: (ids: ReadonlySet<string>) => void): Promise<() => void> {
    const requests = new Map<string, { attributes: Map<string, string>; native?: NativeCemValue }>();
    const visit = (node: SerializedNode) => {
        if (node.kind !== 'element') return;
        if (isChoice(node.tagName)) requests.set(node.renderNodeId,
            { attributes: new Map(Object.entries(node.attributes)), native: node.nativeAttributes?.['selected-values'] });
        for (const child of node.children) visit(child);
    };
    const witnesses = new Map<Element, string>();
    const signature = (element: Element) => JSON.stringify(['multiple', 'value', 'selected-values', 'value-request'].map(name => element.getAttribute(name)));
    for (const frame of frames) if (frame.type === 'ops') for (const operation of frame.ops) {
        if ('node' in operation) visit(operation.node.node);
        else if ('children' in operation) operation.children.forEach(child => visit(child.node));
        else if (operation.op === 'setAttribute') {
            const element = findNodeByRenderIdentityInRange(bounds, operation.target.id);
            if (!(element instanceof Element) || !isChoice(element.localName)) continue;
            let request = requests.get(operation.target.id);
            if (!request) {
                request = { attributes: selectionAttributes(element),
                    native: renderedNativeAttributeBindings(element).find(binding => binding.name === 'selected-values')?.value };
                requests.set(operation.target.id, request);
                witnesses.set(element, signature(element));
            }
            if (operation.value === null) request.attributes.delete(operation.name);
            else request.attributes.set(operation.name, operation.value);
            if (operation.name === 'selected-values') request.native = operation.value === null ? undefined : operation.nativeValue;
        }
    }
    const ids = new Set([...requests].filter(([, request]) => request.native || request.attributes.has('selected-values')).map(([id]) => id));
    if (!ids.size) return () => {};
    const guarded = () => {
        current(ids);
        for (const [element, before] of witnesses) if (signature(element) !== before)
            throw Error('Typed selection host inputs changed during publication');
    };
    for (const request of requests.values()) {
        guarded(); await readSelectionInput(request.attributes, request.native, read);
    }
    guarded(); return guarded;
}
