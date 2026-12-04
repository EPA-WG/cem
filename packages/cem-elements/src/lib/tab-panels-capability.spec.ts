import { describe, expect, it } from 'vitest';
import type { CemProducedElementBehaviorContext, SerializedPayloadNode } from './cem-elements.js';
import { CEM_TAB_PANELS_CAPABILITY, normalizeTabs } from './tab-panels-capability.js';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

const contract = resolveRetainedPayloadContract({ 'payload-item': 'entry Q{urn:tabs}entry', 'payload-topology': 'flat' });
const element = (tag: string, attributes: Record<string, string> = { value: 'one', label: 'One' }, children: SerializedPayloadNode[] = [], namespace: string | null = null): SerializedPayloadNode =>
    ({ kind: 'element', key: `original:${tag}`, tag, namespace, attributes, children, slot: '' });

describe('tab panel retained payload contract', () => {
    it.each([
        {},
        { 'payload-item': 'entry', 'payload-group': 'group', 'payload-topology': 'grouped' },
        { 'payload-item': 'entry', 'payload-topology': 'recursive' },
    ])('refuses missing or non-flat metadata before touching the DOM: %j', header => {
        const context = { payloadContract: resolveRetainedPayloadContract(header) } as CemProducedElementBehaviorContext;
        expect(() => CEM_TAB_PANELS_CAPABILITY.beforeRender?.({} as HTMLElement, context)).toThrow('cem.tab_panels.payload_contract');
    });
    it('preserves original children and trimmed identities for renamed items', () => {
        const children = [element('input', { value: 'edited', label: 'Editor' })];
        const result = normalizeTabs([element('entry', { value: ' one ', label: ' One ' }, children)], contract);
        expect(result.issue).toBeNull();
        expect(result.tabs[0]).toMatchObject({ value: 'one', label: 'One', disabled: false });
        expect(result.tabs[0].children).toBe(children);
    });
    it('matches semantic namespaces independently of prefixes and accepts declared aliases', () => {
        expect(normalizeTabs([element('x:entry', undefined, [], 'urn:tabs'), element('entry', { value: 'two', label: 'Two' })], contract).tabs).toHaveLength(2);
        expect(normalizeTabs([element('entry', undefined, [], 'urn:wrong')], contract).issue).toContain('direct');
        expect(normalizeTabs([element('cem-tab')], contract).tabs).toEqual([]);
    });
    it('preserves strict direct-item, nonempty-label, duplicate and enabled-item diagnostics', () => {
        for (const [nodes, message] of [
            [[], 'at least one'],
            [[{ kind: 'text', key: 'text', text: 'unexpected' }], 'direct'],
            [[element('wrapper', undefined, [element('entry')])], 'direct'],
            [[element('entry', { value: '', label: 'One' })], 'non-empty'],
            [[element('entry', { value: 'one', label: ' ' })], 'non-empty'],
            [[element('entry'), element('entry', { value: ' one ', label: 'Other' })], 'Duplicate'],
            [[element('entry', { value: 'one', label: 'One', disabled: 'false' })], 'enabled'],
        ] as [SerializedPayloadNode[], string][]) {
            const result = normalizeTabs(nodes, contract);
            expect(result.tabs).toEqual([]); expect(result.issue).toContain(message);
        }
        expect(normalizeTabs([{ kind: 'comment', key: 'comment', text: 'Note' }, element('entry')], contract).issue).toBeNull();
    });
});
