import { describe, expect, it } from 'vitest';
import type { CemProducedElementBehaviorContext, SerializedPayloadNode } from './cem-elements.js';
import { CEM_TREE_VIEW_CAPABILITY, normalizeTree } from './tree-view-capability.js';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

const contract = resolveRetainedPayloadContract({ 'payload-item': 'entry Q{urn:tree}entry', 'payload-topology': 'recursive' });
const host = (attributes: Record<string, string> = { label: 'Resources', selection: 'single' }) =>
    ({ getAttribute: (name: string) => attributes[name] ?? null }) as unknown as HTMLElement;
const state = () => ({ ownerId: 'tree-owner', itemIds: new Map<string, string>() });
const element = (value: string, children: SerializedPayloadNode[] = [], attributes: Record<string, string> = {}, tag = 'entry', namespace: string | null = null): SerializedPayloadNode =>
    ({ kind: 'element', key: `original:${value}`, tag, namespace, attributes: { value, label: value, ...attributes }, children, slot: '' });

describe('tree retained payload contract', () => {
    it.each([
        {},
        { 'payload-item': 'entry', 'payload-topology': 'flat' },
        { 'payload-item': 'entry', 'payload-group': 'group', 'payload-topology': 'grouped' },
    ])('refuses missing or non-recursive metadata before touching the DOM: %j', header => {
        const context = { payloadContract: resolveRetainedPayloadContract(header) } as CemProducedElementBehaviorContext;
        expect(() => CEM_TREE_VIEW_CAPABILITY.beforeRender?.({} as HTMLElement, context)).toThrow('cem.tree_view.payload_contract');
    });
    it('retains hierarchy, sibling metadata, namespace aliases and original input', () => {
        const nodes = [element('parent', [element('child', [], {}, 'x:entry', 'urn:tree'), element('sibling')]), element('next')];
        const original = JSON.stringify(nodes);
        const result = normalizeTree(host(), state(), nodes, contract);
        expect(result.issue).toBeNull();
        expect(result.flatItems.map(item => item.value)).toEqual(['parent', 'child', 'sibling', 'next']);
        const child = result.itemsByValue.get('child');
        expect(child?.parent).toBe(result.roots[0]);
        expect(child).toMatchObject({ level: 2, position: 1, setSize: 2 });
        expect(result.roots[1]).toMatchObject({ level: 1, position: 2, setSize: 2, parent: null });
        expect(JSON.stringify(nodes)).toBe(original);
    });
    it('keeps IDs across reorder and retains presence flags and presentation metadata', () => {
        const owner = state();
        const a = element('a', [], { expandable: 'false', disabled: 'false', loading: 'false', icon: 'folder', kind: 'directory' });
        const first = normalizeTree(host(), owner, [a, element('b')], contract);
        const second = normalizeTree(host(), owner, [element('b'), a], contract);
        expect(second.itemsByValue.get('a')?.id).toBe(first.itemsByValue.get('a')?.id);
        expect(second.itemsByValue.get('a')).toMatchObject({ expandable: true, disabled: true, loading: true, icon: 'folder', kind: 'directory' });
        expect(second.itemsByValue.get('b')).toMatchObject({ expandable: false, disabled: false, loading: false });
    });
    it('refuses invalid descendants and global duplicate values without partial output', () => {
        for (const nodes of [
            [], [element('')], [element('a', [], { label: ' ' })], [element('two words')],
            [element('a', [element('a')])],
            [element('a', [element('b', [], {}, 'cem-tree-item')])],
            [element('a', [element('b', [], {}, 'x:entry', 'urn:wrong')])],
            [element('a', [{ kind: 'text', key: 'text', text: 'unexpected' }])],
        ] as SerializedPayloadNode[][]) {
            const result = normalizeTree(host(), state(), nodes, contract);
            expect(result.issue).not.toBeNull();
            expect(result.roots).toEqual([]); expect(result.flatItems).toEqual([]); expect(result.itemsByValue.size).toBe(0);
        }
    });
    it('preserves host validation, trimmed values and comments at every depth', () => {
        expect(normalizeTree(host({ label: '' }), state(), [element('a')], contract).issue).toContain('label');
        expect(normalizeTree(host({ label: 'Tree', selection: 'bad' }), state(), [element('a')], contract).issue).toContain('selection');
        const comment: SerializedPayloadNode = { kind: 'comment', key: 'note', text: 'Note' };
        const result = normalizeTree(host(), state(), [comment, element(' a ', [comment])], contract);
        expect(result.issue).toBeNull(); expect(result.roots[0]).toMatchObject({ value: 'a', label: 'a', children: [] });
    });
});
