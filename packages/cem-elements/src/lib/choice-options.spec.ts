import { describe, expect, it } from 'vitest';
import type { CemProducedElementBehaviorContext, SerializedPayloadNode } from './cem-elements.js';
import { normalizeChoiceOptions } from './choice-options.js';
import { CEM_TIME_INPUT_CAPABILITY } from './time-input-capability.js';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

const contract = resolveRetainedPayloadContract({
    'payload-item': 'entry option Q{urn:choices}entry',
    'payload-group': 'section optgroup Q{urn:choices}section',
    'payload-topology': 'grouped',
});
const text = (value: string): SerializedPayloadNode => ({ kind: 'text', key: `text:${value}`, text: value });
const element = (tag: string, attributes: Record<string, string> = {}, children: SerializedPayloadNode[] = [], namespace: string | null = null): SerializedPayloadNode =>
    ({ kind: 'element', key: `source:${tag}`, tag, namespace, attributes, slot: '', children });

describe('declaration-owned choice payload', () => {
    it.each([
        {},
        { 'payload-item': 'entry', 'payload-group': 'section', 'payload-topology': 'grouped' },
        { 'payload-item': 'entry', 'payload-topology': 'recursive' },
    ])('refuses non-flat time contracts before accessing payload: %j', header => {
        const context = { payloadContract: resolveRetainedPayloadContract(header) } as CemProducedElementBehaviorContext;
        expect(() => CEM_TIME_INPUT_CAPABILITY.beforeRender?.({} as HTMLElement, context)).toThrow('cem.time_input.payload_contract');
    });
    it('preserves original rich children, grouping and presence flags for renamed items', () => {
        const children = [element('strong', {}, [text('Alpha')])];
        const result = normalizeChoiceOptions([element('section', { label: 'Group', disabled: 'false' }, [
            element('entry', { value: 'a', selected: 'false', 'data-placeholder': '' }, children),
        ])], contract);
        expect(result.issue).toBeNull();
        expect(result.options[0]).toMatchObject({ value: 'a', label: 'Alpha', group: 0, disabled: true, defaultSelected: true, placeholder: true, rich: true });
        expect(result.options[0].children).toBe(children);
        expect(result.groups[0].options[0].children).toBe(children);
    });
    it('matches semantic namespaces independently of source prefixes', () => {
        const result = normalizeChoiceOptions([element('a:section', { label: 'Namespaced' }, [
            element('b:entry', { value: 'a' }, [text('Alpha')], 'urn:choices'),
            element('entry', { value: 'wrong' }, [], 'urn:other'),
        ], 'urn:choices')], contract);
        expect(result.issue).toBeNull();
        expect(result.options.map(option => option.value)).toEqual(['a']);
    });
    it('retains native value fallback and custom required-value diagnostics', () => {
        expect(normalizeChoiceOptions([element('option', {}, [text('Alpha')])], contract).options[0].value).toBe('Alpha');
        const missing = normalizeChoiceOptions([element('entry', {}, [text('Alpha')])], contract);
        expect(missing.options).toEqual([]);
        expect(missing.issue).toContain('explicit value');
    });
    it('supports flat contracts and distinguishes native XHTML from other namespaces', () => {
        const flat = resolveRetainedPayloadContract({ 'payload-item': 'Q{http://www.w3.org/1999/xhtml}option Q{urn:custom}option', 'payload-topology': 'flat' });
        const native = normalizeChoiceOptions([element('html:option', {}, [text('Native')], 'http://www.w3.org/1999/xhtml')], flat);
        expect(native.issue).toBeNull(); expect(native.options[0].value).toBe('Native');
        const custom = normalizeChoiceOptions([element('x:option', {}, [text('Custom')], 'urn:custom')], flat);
        expect(custom.options).toEqual([]); expect(custom.issue).toContain('explicit value');
    });
    it('refuses mixed vocabularies including a different vocabulary inside a group', () => {
        for (const nodes of [
            [element('entry', { value: 'a' }), element('option', { value: 'b' })],
            [element('section', { label: 'Mixed' }, [element('option', { value: 'b' })])],
        ]) {
            const result = normalizeChoiceOptions(nodes, contract);
            expect(result.options).toEqual([]);
            expect(result.issue).toContain('mix');
        }
    });
    it('keeps duplicate, group-label and interactive-descendant diagnostics', () => {
        expect(normalizeChoiceOptions([element('entry', { value: 'a' }), element('entry', { value: 'a' })], contract).issue).toContain('Duplicate');
        expect(normalizeChoiceOptions([element('section')], contract).issue).toContain('non-empty label');
        expect(normalizeChoiceOptions([element('entry', { value: 'a' }, [element('button')])], contract).issue).toContain('Interactive');
    });
    it('does not infer a vocabulary from component names or instance payload', () => {
        expect(normalizeChoiceOptions([element('cem-option', { value: 'a' })], contract).options).toEqual([]);
        expect(() => normalizeChoiceOptions([], null)).toThrow('payload_contract');
        expect(() => normalizeChoiceOptions([], resolveRetainedPayloadContract({ 'payload-item': 'entry', 'payload-topology': 'recursive' }))).toThrow('payload_contract');
    });
});
