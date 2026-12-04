import { describe, expect, it } from 'vitest';
import type { CemProducedElementBehaviorContext, SerializedPayloadNode } from './cem-elements.js';
import { CEM_WORKFLOW_PANELS_CAPABILITY, normalizeSteps } from './workflow-panels-capability.js';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

const contract = resolveRetainedPayloadContract({ 'payload-item': 'entry Q{urn:steps}entry', 'payload-topology': 'flat' });
const element = (tag: string, attributes: Record<string, string> = { value: 'one', label: 'One' }, children: SerializedPayloadNode[] = [], namespace: string | null = null): SerializedPayloadNode =>
    ({ kind: 'element', key: `original:${tag}`, tag, namespace, attributes, children, slot: '' });

describe('workflow panel retained payload contract', () => {
    it.each([
        {},
        { 'payload-item': 'entry', 'payload-group': 'group', 'payload-topology': 'grouped' },
        { 'payload-item': 'entry', 'payload-topology': 'recursive' },
    ])('refuses missing or non-flat metadata before touching the DOM: %j', header => {
        const context = { payloadContract: resolveRetainedPayloadContract(header) } as CemProducedElementBehaviorContext;
        expect(() => CEM_WORKFLOW_PANELS_CAPABILITY.beforeRender?.({} as HTMLElement, context)).toThrow('cem.workflow_panels.payload_contract');
    });
    it('preserves original children and trimmed identities for renamed items', () => {
        const children = [element('input', { value: 'edited', label: 'Editor' })];
        const result = normalizeSteps([element('entry', { value: ' one ', label: ' One ' }, children)], contract);
        expect(result.issue).toBeNull();
        expect(result.steps[0]).toMatchObject({ value: 'one', label: 'One', disabled: false });
        expect(result.steps[0].children).toBe(children);
    });
    it('matches semantic namespaces independently of prefixes and accepts declared aliases', () => {
        expect(normalizeSteps([element('x:entry', undefined, [], 'urn:steps'), element('entry', { value: 'two', label: 'Two' })], contract).steps).toHaveLength(2);
        expect(normalizeSteps([element('entry', undefined, [], 'urn:wrong')], contract).issue).toContain('direct');
        expect(normalizeSteps([element('cem-step')], contract).steps).toEqual([]);
    });
    it('retains every authored presence flag and permits all-disabled workflows', () => {
        const flags = { completed: 'false', editable: 'false', optional: 'false', invalid: 'false', disabled: 'false' };
        const result = normalizeSteps([element('entry', { value: 'one', label: 'One', ...flags })], contract);
        expect(result.issue).toBeNull();
        expect(result.steps[0]).toMatchObject({ completed: true, editable: true, optional: true, invalid: true, disabled: true });
        expect(normalizeSteps([element('entry')], contract).steps[0]).toMatchObject({ completed: false, editable: false, optional: false, invalid: false, disabled: false });
    });
    it('preserves strict direct-item, nonempty-label, duplicate diagnostics', () => {
        for (const [nodes, message] of [
            [[], 'at least one'],
            [[{ kind: 'text', key: 'text', text: 'unexpected' }], 'direct'],
            [[element('wrapper', undefined, [element('entry')])], 'direct'],
            [[element('entry', { value: '', label: 'One' })], 'non-empty'],
            [[element('entry', { value: 'one', label: ' ' })], 'non-empty'],
            [[element('entry'), element('entry', { value: ' one ', label: 'Other' })], 'Duplicate'],
        ] as [SerializedPayloadNode[], string][]) {
            const result = normalizeSteps(nodes, contract);
            expect(result.steps).toEqual([]); expect(result.issue).toContain(message);
        }
        expect(normalizeSteps([{ kind: 'comment', key: 'comment', text: 'Note' }, element('entry')], contract).issue).toBeNull();
    });
});
