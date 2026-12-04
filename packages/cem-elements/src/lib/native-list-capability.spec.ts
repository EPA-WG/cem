import { describe, expect, it } from 'vitest';
import type { CemProducedElementBehaviorContext } from './cem-elements.js';
import { CEM_NATIVE_LIST_CAPABILITY } from './native-list-capability.js';
import { resolveRetainedPayloadContract } from './retained-payload-contract.js';

describe('native list payload contract admission', () => {
    it.each([
        {},
        { 'payload-item': 'entry', 'payload-group': 'group', 'payload-topology': 'grouped' },
        { 'payload-item': 'entry', 'payload-topology': 'recursive' },
    ])('refuses missing or non-flat declaration metadata: %j', header => {
        const context = { payloadContract: resolveRetainedPayloadContract(header) } as CemProducedElementBehaviorContext;
        expect(() => CEM_NATIVE_LIST_CAPABILITY.beforeRender?.({} as HTMLElement, context))
            .toThrow('cem.native_list.payload_contract: expected a flat declaration-owned payload contract');
    });
});
