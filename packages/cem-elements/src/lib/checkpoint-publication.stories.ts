import { prepareCemActionCommandGuard } from './action-command-capability.js';
import { prepareCemRetainedWidgetResume } from './checkpoint-form-resume.js';
import { captureCheckpointControls } from './checkpoint-controls.js';
import { isolatedOwnerReplacement } from './checkpoint-owner-replacement.fixtures.js';
import { isolatedMediaResume, createWorkerAllocationDiagnostics } from './retained-media.fixtures.js';
import { retainCemMlTemplateSource, disposeRetainedCemMlTemplate } from './internal/runtime-support/cem-ql-render.js';
import { connectCemNativeSurface } from './native-surface.js';
import type { NativeCemValue } from './native-values.js';
import { importNativeCemAttributes } from './native-values.js';
import { checkpointPopupGeometry, createCemSurfaceGeometryLease, releasePopupGeometry } from './popup-controller.js';
import { connectCemStandaloneDatalist } from './standalone-datalist.js';
import { CemSurfaceBody } from './surface-body.js';
import { applyRenderPlanToRange, checkpointRenderedDatalistOrigin, checkpointRenderedTemplateProjection, renderedNativeAttributeBindings, restoreNativeAttributeBindings, type RenderPlan } from './projection.js';
import { connectCemManualListbox } from './manual-listbox.js';
import type { CemCheckpointSealer, CemCommitReceipt } from './committed-checkpoint.js';
import type { CheckpointSource } from './checkpoint-interactions.js';
import type { CemNativeSuggestionsPublication } from './native-suggestions-publication.js';
import type { CemSuggestionsControllerOptions } from './suggestions-controller.js';
import { CemSuggestionsPlacementCoordinator, type CemSuggestionsPlacementLease } from './suggestions-placements.js';
import { cemCompositeMenuCheckpoint } from './composite-menu-capability.js';
import { CemNativeCapabilitySession } from './native-capability-session.js';
import { cemProcessingHostForScope } from './internal/runtime-support/processing-host-runtime.js';
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect, userEvent, waitFor } from 'storybook/test';
import { CemElementRuntime, type CemElementRuntimeOptions } from './cem-elements.js';
import { CemCheckpointPublicationCoordinator } from './checkpoint-publication.js';
import { ingestContractVersion } from './disposition.js';
import { CemRepositoryRegistry, type CemRepositoryChange } from './repository.js';
import { cemSuggestionsCheckpoint, cemSuggestionsControllerFor } from './suggestions-capability.js';
import { CemElementPlacementCoordinator } from './element-placement-coordinator.js';
import { elementReferenceFixtureInputs, ELEMENT_REFERENCE_TEMPLATE } from './element-reference-lifecycle.fixtures.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import suggestionsDeclaration from '../../../cem-components/src/components/cem-suggestions/cem-suggestions.xhtml?raw';
import { credentialProviderSlicesAllowed, getCemEditorProvider } from './form-control-capability.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import selectDeclaration from '../../../cem-components/src/components/cem-select/cem-select.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import autocompleteDeclaration from '../../../cem-components/src/components/cem-autocomplete/cem-autocomplete.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import fieldDeclaration from '../../../cem-components/src/components/cem-field/cem-field.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import checkboxDeclaration from '../../../cem-components/src/components/cem-checkbox/cem-checkbox.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import treeDeclaration from '../../../cem-components/src/components/cem-tree/cem-tree.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import tabsDeclaration from '../../../cem-components/src/components/cem-tabs/cem-tabs.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import stepperDeclaration from '../../../cem-components/src/components/cem-stepper/cem-stepper.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import navDeclaration from '../../../cem-components/src/components/cem-nav/cem-nav.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import menuDeclaration from '../../../cem-components/src/components/cem-menu/cem-menu.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import dropdownDeclaration from '../../../cem-components/src/components/cem-dropdown/cem-dropdown.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import dialogDeclaration from '../../../cem-components/src/components/cem-dialog/cem-dialog.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import gridDeclaration from '../../../cem-components/src/components/cem-grid/cem-grid.xhtml?raw';
import { mountCemView } from './host-view.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative XHTML is fixture input, not a runtime dependency.
import sourceEditorDeclaration from '../../../cem-components/src/components/cem-source-editor/cem-source-editor.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative sources are acceptance inputs.
import actionDeclaration from '../../../cem-components/src/components/cem-action/cem-action.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative sources are acceptance inputs.
import expansionDeclaration from '../../../cem-components/src/components/cem-expansion/cem-expansion.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative sources are acceptance inputs.
import listDeclaration from '../../../cem-components/src/components/cem-list/cem-list.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative sources are acceptance inputs.
import menuItemDeclaration from '../../../cem-components/src/components/cem-menu-item/cem-menu-item.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production sources exercise shared storage recovery.
import themeSwitchDeclaration from '../../../cem-components/src/components/cem-theme-switch/cem-theme-switch.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production sources exercise shared storage recovery.
import iconButtonDeclaration from '../../../cem-components/src/components/cem-icon-button/cem-icon-button.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production sources exercise shared storage recovery.
import iconDeclaration from '../../../cem-components/src/components/cem-icon/cem-icon.xhtml?raw';
// eslint-disable-next-line @nx/enforce-module-boundaries -- production declarative preview is an acceptance input.
import mediaPreviewDeclaration from '../../../cem-components/src/components/cem-media-preview/cem-media-preview.xhtml?raw';

import { createCemDeclarationScope } from './declaration-scope.js';
// eslint-disable-next-line @nx/enforce-module-boundaries -- real native checkpoint transport acceptance.
import * as wasm from '../../../cem_ql/dist/wasm/cem_ql.js';
export default { title: 'CEM Elements/Checkpoint Publication', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
type Reader = NonNullable<Exclude<NonNullable<CemElementRuntimeOptions['retainedStylesheets']>, false>['read']>;
const decode = (c: CemCheckpointPublicationCoordinator) => JSON.parse(new TextDecoder().decode(c.current()!.bytes)) as { receipt: CemCommitReceipt; owners: { instanceId: string; island: string }[] };
function fixture(root: HTMLElement, fallback: boolean, automatic = false, read?: Reader, options: Partial<CemElementRuntimeOptions> = {}, seal: CemCheckpointSealer = (candidate, receipt) => wasm.sealCommittedCheckpoint(candidate, receipt), shared?: CemCheckpointPublicationCoordinator) {
    const document = root.ownerDocument;
    const suffix = crypto.randomUUID();
    const coordinator = shared ?? new CemCheckpointPublicationCoordinator({ runtimeId: `session-${suffix}`, generation: 1, policyStamp: 'whole-private-island:1',
        allowOwner: () => true, seal, automatic });
    const scope = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ ...options, declarationTag: `declaration-${suffix}`, declarationScope: scope, checkpointPublication: coordinator,
        moduleUrlRoot: { baseUrl: 'https://example.test/', importMap: {} }, retainedStylesheets: { read },
        ...(fallback ? { processingWorkerFactory: () => { throw new Error('fixture selects fallback'); } } : {}) });
    async function create(source: string, mode: 'dom' | 'cem-ml' = 'cem-ml', container = root, payload?: string, capability?: string, attributes: Record<string, string> = {}, sourceDeclaration?: string) {
        const tag = `checkpoint-${crypto.randomUUID()}`;
        const declaration = document.createElement('div'); declaration.setAttribute('tag', tag);
        const template = document.createElement('template');
        if (capability) declaration.setAttribute('capability', capability);
        if (sourceDeclaration) {
            const owner = new DOMParser().parseFromString(sourceDeclaration, 'text/html').querySelector('cem-element');
            for (const name of ['payload-item', 'payload-group', 'payload-topology']) {
                const value = owner?.getAttribute(name);
                if (value != null) declaration.setAttribute(name, value);
            }
        }
        if (mode === 'cem-ml') { template.type = 'text/cem-ml'; template.textContent = source; } else template.innerHTML = source;
        declaration.append(template); root.append(declaration); runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        const instance = document.createElement(tag);
        for (const [name, value] of Object.entries(attributes)) instance.setAttribute(name, value);
        if (payload) { const inert = document.createElement('template'); inert.innerHTML = payload; instance.append(inert); }
        container.append(instance);
        return instance;
    }
    return { runtime, coordinator, scope, create, dispose() { root.replaceChildren(); scope.dispose(); if (!shared) coordinator.dispose(); } };
}
const source = '{attribute @name=label | Before}{slice @name=typed}{label | Draft {input @name=draft @slice=typed @slice-event=input @slice-value="$target.value"}}{p | {$label}}{output | {$typed}}';
async function init() { await wasm.default({ module_or_path: new URL('../../../cem_ql/dist/wasm/cem_ql_bg.wasm', import.meta.url) }); }
export const AllOwnerPublicationAndImmediateInput: Story = {
    render: () => '<section aria-label="Checkpoint publication fixture"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const parent = await f.create(source); await f.runtime.whenRenderSettled(parent);
                const child = await f.create('{p | Nested owner}', 'cem-ml', parent);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await f.runtime.whenRenderSettled(child); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners).toHaveLength(2);
                const initial = f.coordinator.lastCommitted()!.bytes;
                const input = parent.querySelector('input')!;
                input.value = 'Unsaved é draft'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                expect(f.coordinator.current()).toBeUndefined();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(initial);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await f.runtime.whenRenderSettled(parent); await waitFor(async () => f.coordinator.capture());
                const saved = decode(f.coordinator);
                expect(saved.owners.some(owner => owner.island.includes('Unsaved é draft'))).toBe(true);
                expect(saved.owners.every(owner => owner.island.startsWith('<template') && owner.island.includes('cem-island:context-root'))).toBe(true);
                expect(saved.receipt.owners.some(owner => owner.acceptedEventSequence > 0)).toBe(true);
                const ordinal = saved.receipt.owners.find((_owner, index) => saved.owners[index].island.includes('Unsaved é draft'))!.acceptedEventSequence;
                const container = parent.parentElement!; parent.remove();
                expect(f.coordinator.current()).toBeUndefined();
                container.append(parent); await f.runtime.whenRenderSettled(parent);
                if (child.isConnected) await f.runtime.whenRenderSettled(child);
                await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).receipt.owners.some(owner => owner.acceptedEventSequence === ordinal)).toBe(true);
                parent.setAttribute('label', 'Mutated before observer delivery');
                expect(f.coordinator.current()).toBeUndefined();
                await f.runtime.whenRenderSettled(parent); await waitFor(async () => f.coordinator.capture());
                expect(parent.querySelector('p')!.textContent).toBe('Mutated before observer delivery');
                expect(parent.querySelector('input')).toBe(input); expect(input.value).toBe('Unsaved é draft');
                // Parent reconciliation can remove an un-authored child; the
                // coordinator must reflect actual connected owners, not skip one.
                const count = root.querySelectorAll('template[data-cem-island="instance"]').length;
                expect(decode(f.coordinator).owners).toHaveLength(count);
                const beforeProbe = f.coordinator.lastCommitted()!.bytes;
                f.runtime.snapshotInstance(parent);
                expect(f.coordinator.current()).toBeUndefined();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(beforeProbe);
                await f.runtime.whenRenderSettled(parent); await waitFor(async () => f.coordinator.capture());
                f.coordinator.setPolicy('private:revoked', () => false);
                expect(f.coordinator.lastCommitted()).toBeUndefined();
                parent.setAttribute('label', 'New policy'); await f.runtime.whenRenderSettled(parent);
                if (child.isConnected) { child.setAttribute('title', 'New policy'); await f.runtime.whenRenderSettled(child); }
                await waitFor(async () => expect(f.coordinator.capture()).rejects.toThrow('privacy'));
            } finally { f.dispose(); }
        }
    },
};
export const CssDrainFailureAndAutomaticCapture: Story = {
    render: () => '<section aria-label="Checkpoint CSS barrier fixture"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            let resolve!: (value: { bytes: ArrayBuffer; finalUrl: string; contentType: string }) => void;
            let reads = 0;
            const f = fixture(root, fallback, true, () => { reads++; return new Promise(done => { resolve = done; }); });
            try {
                const instance = await f.create('{attribute @name=label | Before}{p | {$label}}', 'cem-ml', root, '<style>p { --checkpoint-style: old; }</style>');
                await f.runtime.whenRenderSettled(instance);
                await waitFor(() => expect(f.coordinator.current()).toBeDefined());
                const prior = f.coordinator.lastCommitted()!.bytes;
                const island = instance.querySelector<HTMLTemplateElement>('template[data-cem-island="instance"]')!;
                const style = island.content.querySelector('style')!; style.textContent = '@import "./held.css";';
                instance.setAttribute('label', 'After');
                expect(f.coordinator.current()).toBeUndefined();
                await waitFor(() => expect(reads).toBe(1));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(prior);
                resolve({ bytes: new TextEncoder().encode('p { --checkpoint-style: ready; }').buffer, finalUrl: 'https://example.test/held.css', contentType: 'text/css' });
                await f.runtime.whenRenderSettled(instance);
                await waitFor(() => expect(f.coordinator.current()).toBeDefined());
                expect(instance.querySelector('p')!.textContent).toBe('After');
                expect(getComputedStyle(instance.querySelector('p')!).getPropertyValue('--checkpoint-style').trim()).toBe('ready');
                const good = f.coordinator.lastCommitted()!.bytes;
                style.textContent = '@import "./failure.css";'; instance.setAttribute('label', 'Rejected');
                await waitFor(() => expect(reads).toBe(2));
                resolve({ bytes: new TextEncoder().encode('wrong content type').buffer, finalUrl: 'https://example.test/failure.css', contentType: 'text/html' });
                await f.runtime.whenRenderSettled(instance);
                expect(f.coordinator.current()).toBeUndefined(); expect(f.coordinator.lastCommitted()!.bytes).toEqual(good);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                style.textContent = 'p { --checkpoint-style: repaired; }'; instance.setAttribute('label', 'Repaired');
                await f.runtime.whenRenderSettled(instance);
                await waitFor(() => expect(f.coordinator.current()).toBeDefined());
                expect(instance.querySelector('p')!.textContent).toBe('Repaired');
                instance.remove(); expect(f.coordinator.current()).toBeUndefined();
            } finally { f.dispose(); }
        }
    },
};

export const EmptyCredentialControlsAndEnteredValueRefusal: Story = {
    render: () => '<section aria-label="Empty credential checkpoint policy fixture"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                for (const attributes of ['@type=password', '@type=PASSWORD @autocomplete=current-password',
                    '@autocomplete="section-login NEW-PASSWORD"', '@autocomplete="section-login one-time-code"']) {
                    const owner = await f.create(`{input ${attributes}}`); await f.runtime.whenRenderSettled(owner);
                    const input = owner.querySelector('input')!;
                    await waitFor(async () => f.coordinator.capture());
                    expect(decode(f.coordinator).owners).toHaveLength(1);
                    expect(decode(f.coordinator).owners[0].island).toContain('credential-empty');
                    const credential = `private-${crypto.randomUUID()}`;
                    input.value = credential;
                    expect(f.coordinator.current()).toBeUndefined();
                    await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                    expect(input.value).toBe(credential);
                    expect(() => f.coordinator.prepareResume()).toThrow();
                    expect(new TextDecoder().decode(f.coordinator.lastCommitted()!.bytes)).not.toContain(credential);
                    input.value = ''; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                    await f.runtime.whenRenderSettled(owner); await waitFor(async () => f.coordinator.capture());
                    input.defaultValue = credential;
                    await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                    input.defaultValue = ''; input.setCustomValidity(credential);
                    await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                    input.setCustomValidity('');
                    owner.remove();
                }
                const field = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control', { type: 'password' });
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                const control = field.querySelector('input')!;
                const { instanceId, slices } = f.runtime.readInstanceSnapshot(field);
                expect(control.id).toBe(`${instanceId}-control`);
                expect(slices.formControlId).toBe(control.id);
                expect(credentialProviderSlicesAllowed(slices, instanceId)).toBe(true);
                expect(credentialProviderSlicesAllowed({ value: '', formDisabled: false }, instanceId)).toBe(true);
                for (const formControlId of [undefined, null, '', 0, [control.id], `${control.id} `, `cem-instance-${crypto.randomUUID()}-control`]) {
                    expect(credentialProviderSlicesAllowed({ ...slices, formControlId }, instanceId)).toBe(false);
                }
                for (const extra of [{ value: 'private' }, { formDisabled: 'false' }, { privateDraft: '' }]) {
                    expect(credentialProviderSlicesAllowed({ ...slices, ...extra }, instanceId)).toBe(false);
                }
                control.defaultValue = 'private-default';
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                control.defaultValue = ''; control.value = '';
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                (field as HTMLInputElement).value = 'private-bound-value'; control.value = '';
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                (field as HTMLInputElement).value = '';
                (field as HTMLInputElement).setCustomValidity('private-validity'); control.setCustomValidity('');
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                (field as HTMLInputElement).setCustomValidity('');
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                control.value = 'private-event-value'; control.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await f.runtime.whenRenderSettled(field); (field as HTMLInputElement).value = '';
                await f.runtime.whenRenderSettled(field);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                control.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                const bytes = new TextDecoder().decode(f.coordinator.current()!.bytes);
                for (const secret of ['private-default', 'private-validity', 'private-bound-value', 'private-event-value'])
                    expect(bytes).not.toContain(secret);
                field.remove();
                const bound = await f.create('{slice @name=typed}{input @type=password @slice=typed @slice-event=input @slice-value="$target.value"}{output | {$typed}}');
                await f.runtime.whenRenderSettled(bound);
                const raw = bound.querySelector('input')!; raw.value = 'private-bound-raw';
                raw.dispatchEvent(new InputEvent('input', { bubbles: true })); await f.runtime.whenRenderSettled(bound);
                expect(bound.querySelector('output')!.textContent).toBe('private-bound-raw');
                raw.value = ''; f.coordinator.current(); await f.runtime.whenRenderSettled(bound);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
            } finally { f.dispose(); }
        }
    },
};

export const UnsupportedOwnersBlockTheWholeDomain: Story = {
    render: () => '<section aria-label="Checkpoint completeness refusal fixture"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const plain = await f.create('{p | Portable owner}'); await f.runtime.whenRenderSettled(plain);
                await waitFor(async () => f.coordinator.capture()); const good = f.coordinator.lastCommitted()!.bytes;
                const unsupported = await f.create('{label | Private control {input @name=draft @type=password}}');
                await f.runtime.whenRenderSettled(unsupported);
                const input = unsupported.querySelector('input')!; input.value = 'Keep this edit';
                input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await f.runtime.whenRenderSettled(unsupported);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(input.value).toBe('Keep this edit'); expect(f.coordinator.current()).toBeUndefined();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(good);
                unsupported.remove(); await waitFor(async () => f.coordinator.capture());
                for (const attributes of ['@type=file', '@type=PASSWORD', '@autocomplete=CURRENT-PASSWORD']) {
                    const secret = await f.create(`{input ${attributes}}`); await f.runtime.whenRenderSettled(secret);
                    secret.querySelector('input')!.value = attributes === '@type=file' ? '' : 'Private';
                    await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                    secret.remove(); await waitFor(async () => f.coordinator.capture());
                }
                expect(decode(f.coordinator).owners).toHaveLength(1);
                const action = await f.create('{button @host-command=save | Save}'); await f.runtime.whenRenderSettled(action);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                action.remove(); await waitFor(async () => f.coordinator.capture());
                // Overflow blocks capture but must not break normal rendering.
                expect(() => f.coordinator.register(decode(f.coordinator).owners[0].instanceId, () => '<template/>')).toThrow('owners');
                plain.setAttribute('title', 'Still renders'); await f.runtime.whenRenderSettled(plain);
                expect(plain.querySelector('p')!.textContent).toBe('Portable owner');
                const extra = await f.create('{p | Admission remains ordinary}'); await f.runtime.whenRenderSettled(extra);
                expect(extra.querySelector('p')!.textContent).toBe('Admission remains ordinary');
                expect(f.coordinator.current()).toBeUndefined();
            } finally { f.dispose(); }
        }
    },
};

export const CrossDocumentTemplateTraversalLimits: Story = {
    render: () => '<section aria-label="Cross-document checkpoint fixture"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        const frame = document.createElement('iframe'); root.append(frame);
        const body = frame.contentDocument!.body;
        const f = fixture(body, true);
        try {
            const instance = await f.create('<p>Other document</p>', 'dom', body, '<template><b>Nested inert content</b></template>');
            await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
            expect(decode(f.coordinator).owners[0].island).toContain('Nested inert content');
            const deep = '<template>' + '<div>'.repeat(70) + 'Bounded content' + '</div>'.repeat(70) + '</template>';
            const oversized = await f.create('<p>Deep template owner</p>', 'dom', body, deep);
            await f.runtime.whenRenderSettled(oversized);
            await expect(f.coordinator.capture()).rejects.toThrow('limit');
            expect(f.coordinator.current()).toBeUndefined();
        } finally { f.dispose(); frame.remove(); }
    },
};

export const CompleteNativeControlEditsAndProperties: Story = {
    render: () => '<section aria-label="Portable native control edits"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const instance = await f.create('{input @aria-label=Draft}{input @type=checkbox}{textarea}{select @multiple=true | {option @value=a | A}{option @value=b | B}}');
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                const input = instance.querySelector('input')!, check = instance.querySelector<HTMLInputElement>('input[type=checkbox]')!;
                input.value = 'Unsaved é😀'; input.setSelectionRange(1, 4, 'backward'); input.readOnly = true;
                check.checked = false; check.indeterminate = true; check.disabled = true;
                instance.querySelector('textarea')!.value = 'Multiline\nedit\n';
                const select = instance.querySelector('select')!; select.options[0].selected = true; select.options[1].selected = true;
                input.setCustomValidity('Review this draft');
                expect(f.coordinator.current()).toBeUndefined();
                // A barred control hides its private custom-validity message.
                // Refuse that owner until the complete message is available.
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.readOnly = false; instance.querySelector('textarea')!.readOnly = true;
                expect(f.coordinator.current()).toBeUndefined();
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                const island = decode(f.coordinator).owners[0].island;
                expect(island).toContain('cem-checkpoint-controls/1'); expect(island).toContain('Unsaved é😀');
                expect(island).toContain('version="1.0.0-checkpoint.1"');
                expect(ingestContractVersion('1.0.0-checkpoint.1', '0.2.0', 'application', 'data-snapshot').accept).toBe(false);
                const exported = document.createElement('template'); exported.innerHTML = island;
                const canonical = exported.content.querySelector<HTMLTemplateElement>('template')!.content;
                expect(canonical.querySelector('cem-form\\:form-state')!.textContent).toContain('Unsaved é😀');
                expect(island).toContain('Review this draft'); expect(island).toContain('indeterminate'); expect(island).toContain('backward');
                expect(input.value).toBe('Unsaved é😀'); expect(check.indeterminate).toBe(true);
                expect(check.checked).toBe(false); expect(check.disabled).toBe(true); expect(instance.querySelector('textarea')!.readOnly).toBe(true);
                expect([...select.selectedOptions].map(option => option.value)).toEqual(['a', 'b']);
                input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                // An exported checkpoint cannot silently enter ordinary HTML hydration.
                const copy = document.createElement(instance.localName); copy.innerHTML = decode(f.coordinator).owners[0].island; root.append(copy);
                await f.runtime.whenRenderSettled(copy);
                expect(f.runtime.diagnosticsFor(copy).some(item => item.code === 'cem-element.checkpoint_resume_required')).toBe(true);
            } finally { f.dispose(); }
        }
    },
};
export const FocusRevealPortableState: Story = {
    render: () => '<section></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const host = await f.create('{div | {slot}}', 'cem-ml', root,
                    '<textarea aria-label="Projected draft">Original</textarea>', 'focus-reveal');
                await f.runtime.whenRenderSettled(host);
                const control = host.querySelector('textarea')!;
                control.value = 'Unsaved projected draft'; control.focus(); control.setSelectionRange(2, 5);
                await new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done())));
                await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners[0].island).toContain('Unsaved projected draft');
                expect(() => f.coordinator.prepareResume()).not.toThrow();
                expect(host.querySelector('textarea')).toBe(control);
                expect([control.selectionStart, control.selectionEnd]).toEqual([2, 5]);
            } finally { f.dispose(); }
        }
    },
};

export const SharedSourceEditorPortableState: Story = {
    render: () => '<section aria-label="Portable shared source editor"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        const original = new DOMParser().parseFromString(sourceEditorDeclaration, 'application/xml');
        const originalTemplate = original.querySelector('template') as HTMLTemplateElement;
        const template = originalTemplate.content?.textContent || originalTemplate.textContent!;
        expect(template).toContain('part=control');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const instance = await f.create(template, 'cem-ml', root, undefined, 'plaintext-editor');
                await f.runtime.whenRenderSettled(instance);
                (instance as HTMLElement & { value: string }).value = 'Draft é😀\n';
                await f.runtime.whenRenderSettled(instance);
                await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners[0].island).toContain('Draft é😀');
                const control = instance.querySelector<HTMLElement>('[contenteditable]')!;
                control.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                control.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                expect((instance as HTMLElement & { value: string }).value).toBe('Draft é😀\n');
                const text = control.textContent;
                control.textContent = 'Unreported DOM edit';
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(control.textContent).toBe('Unreported DOM edit');
                control.textContent = text; await waitFor(async () => f.coordinator.capture());
            } finally { f.dispose(); }
        }
    },
};
export const NativeMultilineEditorCheckpointAdmission: Story = {
    render: () => '<section aria-label="Native multiline editor checkpoint admission"></section>',
    play: async ({ canvasElement }) => {
        if (import.meta.env.MODE !== 'test') return;
        const { userEvent: nativeUserEvent } = await import('vitest/browser');
        await init(); const root = canvasElement.querySelector('section')!;
        const parsed = new DOMParser().parseFromString(sourceEditorDeclaration, 'application/xml');
        const sourceTemplate = parsed.querySelector('template') as HTMLTemplateElement;
        const template = sourceTemplate.content?.textContent || sourceTemplate.textContent!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const parent = await f.create('{p | Parent editor owner}'); await f.runtime.whenRenderSettled(parent);
                const instance = await f.create(template, 'cem-ml', parent, undefined, 'plaintext-editor');
                await f.runtime.whenRenderSettled(instance);
                const control = instance.querySelector<HTMLElement>('[contenteditable]')!;
                control.focus();
                await f.runtime.whenRenderSettled(parent); await f.runtime.whenRenderSettled(instance);
                await waitFor(async () => f.coordinator.capture());
                const before = f.coordinator.lastCommitted()!.receipt.owners;
                const text = Array.from({ length: 16 }, (_, index) => `Line ${index} Café`).join('\n');
                await nativeUserEvent.fill(control, text);
                await f.runtime.whenRenderSettled(parent); await f.runtime.whenRenderSettled(instance);
                await waitFor(async () => f.coordinator.capture());
                const after = f.coordinator.lastCommitted()!.receipt.owners;
                expect(before).toHaveLength(2); expect(after).toHaveLength(2);
                for (const owner of after) {
                    const previous = before.find(item => item.instanceId === owner.instanceId)!;
                    expect(owner.acceptedEventSequence - previous.acceptedEventSequence).toBe(2);
                }
                expect((instance as HTMLElement & { value: string }).value).toBe(text);
                expect(instance.querySelector('[contenteditable]')).toBe(control);
                expect(document.activeElement).toBe(control);
            } finally { f.dispose(); }
        }
    },
};
export const HostCommandJournalRecordsOutcomesWithoutReplay: Story = {
    render: () => '<section aria-label="Host command checkpoint journal"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            let release!: () => void, calls = 0;
            let view: ReturnType<typeof mountCemView> | undefined;
            try {
                const instance = await f.create('{button @host-command=save | Save}{button @host-command=fail | Fail}{button @host-command=reject | Reject}');
                view = mountCemView(f.runtime, { root, element: instance, tag: instance.localName,
                    commands: { save: () => { calls++; return new Promise<void>(resolve => { release = resolve; }); },
                        fail: () => { calls++; throw new Error('Uncertain external outcome'); },
                        reject: async () => { calls++; throw new Error('Rejected external outcome'); } } });
                await view.whenSettled(); await waitFor(async () => f.coordinator.capture());
                instance.querySelector<HTMLButtonElement>('button')!.click(); await view.whenSettled(); await waitFor(async () => f.coordinator.capture());
                const receipts = () => JSON.parse(new TextDecoder().decode(f.coordinator.current()!.bytes)).receipt.operations as { outcome: string; operationId: string }[];
                expect(receipts().map(item => item.outcome)).toEqual(['unknown']);
                release(); await Promise.resolve(); await waitFor(async () => f.coordinator.capture());
                expect(receipts().map(item => item.outcome)).toEqual(['acknowledged']);
                instance.querySelectorAll<HTMLButtonElement>('button')[1].click(); await view.whenSettled(); await waitFor(async () => f.coordinator.capture());
                expect(receipts().map(item => item.outcome)).toEqual(['acknowledged', 'unknown']);
                expect(receipts().every(item => !item.operationId.includes('save') && !item.operationId.includes('fail'))).toBe(true);
                expect(calls).toBe(2); expect(view.errors).toHaveLength(1);
                await waitFor(async () => f.coordinator.capture()); expect(calls).toBe(2);
                instance.querySelectorAll<HTMLButtonElement>('button')[2].click();
                await Promise.resolve(); await view.whenSettled(); await waitFor(async () => f.coordinator.capture());
                expect(receipts().map(item => item.outcome)).toEqual(['acknowledged', 'unknown', 'unknown']);
                expect(calls).toBe(3); expect(view.errors).toHaveLength(2);
                instance.querySelector<HTMLButtonElement>('button')!.click(); await view.whenSettled(); await waitFor(async () => f.coordinator.capture());
                expect(receipts().map(item => item.outcome)).toEqual(['acknowledged', 'unknown', 'unknown', 'unknown']);
                view.dispose(); expect(f.coordinator.current()).toBeUndefined(); release(); await Promise.resolve();
                const releaseAuthority = f.runtime.registerCheckpointCommands(instance);
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                expect(receipts().map(item => item.outcome)).toEqual(['acknowledged', 'unknown', 'unknown', 'unknown']);
                expect(calls).toBe(4); releaseAuthority();
            } finally { view?.dispose(); f.dispose(); }
        }
    },
};
export const PinnedReadOnlyResourcesAndAmbientRefusal: Story = {
    render: () => '<section aria-label="Portable resource disposition"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section'); if (!root) throw new Error('missing fixture');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            const storageKey = `checkpoint-write-${crypto.randomUUID()}`;
            try {
                const pinned = await f.create('{location-element @slice=page @href="https://example.test/docs?theme=light" @live=false}{p | Fixed URL}');
                await f.runtime.whenRenderSettled(pinned); await waitFor(async () => f.coordinator.capture());
                const island = decode(f.coordinator).owners[0].island;
                expect(island).toContain('https://example.test/docs'); expect(island).toContain('read-again');
                expect(island).not.toContain('AbortController');
                const ambient = await f.create('{location-element @slice=current @live=true}{p | Ambient URL}');
                await f.runtime.whenRenderSettled(ambient); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners.some(owner => owner.island.includes('read-and-subscribe'))).toBe(true);
                ambient.remove(); await waitFor(async () => f.coordinator.capture());
                const effectOutcomes: string[] = [];
                const operation = f.coordinator.operation.bind(f.coordinator);
                f.coordinator.operation = (instanceId) => {
                    const effect = operation(instanceId); effectOutcomes.push('unknown');
                    return { operationId: effect.operationId, acknowledge: () => { effectOutcomes.push('acknowledged'); effect.acknowledge(); } };
                };
                const writer = await f.create(`{local-storage @slice=draft @key="${storageKey}" @type=text @value=recorded}{p | Storage writer}`);
                await f.runtime.whenRenderSettled(writer); expect(localStorage.getItem(storageKey)).toBe('recorded');
                expect(effectOutcomes.length).toBeGreaterThanOrEqual(2);
                expect(effectOutcomes).toEqual(Array.from({ length: effectOutcomes.length / 2 }, () => ['unknown', 'acknowledged']).flat());
                await waitFor(async () => f.coordinator.capture());
                const receipt = f.coordinator.current()!.receipt;
                expect(receipt.operations.every(record => record.outcome === 'acknowledged')).toBe(true);
                writer.remove();
                // The external effect belongs to the removed owner and must not
                // vanish just because that owner's resource object was released.
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(f.coordinator.lastCommitted()).toBeDefined();
                expect(localStorage.getItem(storageKey)).toBe('recorded');
                f.coordinator.retireOperations(receipt.operations.map(record => record.operationId), receipt);
                await waitFor(async () => f.coordinator.capture()); expect(f.coordinator.current()!.receipt.operations).toHaveLength(0);
            } finally { localStorage.removeItem(storageKey); f.dispose(); }
            const g = fixture(root, fallback);
            const previousUrl = root.ownerDocument.location.href;
            try {
                const base = await g.create('{p | Before rejected URL effect}');
                await g.runtime.whenRenderSettled(base); await waitFor(async () => g.coordinator.capture());
                const effectOutcomes: string[] = [];
                const operation = g.coordinator.operation.bind(g.coordinator);
                g.coordinator.operation = (instanceId) => {
                    const effect = operation(instanceId); effectOutcomes.push('unknown');
                    return { operationId: effect.operationId, acknowledge: () => { effectOutcomes.push('acknowledged'); effect.acknowledge(); } };
                };
                const writer = await g.create('{location-element @method=history.replaceState @src="https://outside.example.invalid/"}{p | Rejected writer}');
                await g.runtime.whenRenderSettled(writer);
                expect(root.ownerDocument.location.href).toBe(previousUrl);
                expect(g.runtime.diagnosticsFor(writer).some(item => item.code === 'cem-element.location_write_failed')).toBe(true);
                expect(effectOutcomes).toEqual(['unknown']);
                await waitFor(async () => g.coordinator.capture());
                const receipt = g.coordinator.current()!.receipt;
                expect(receipt.operations.map(record => record.outcome)).toEqual(['unknown']);
                expect(decode(g.coordinator).owners.some(owner => owner.island.includes('suppress-until-new-input'))).toBe(true);
                writer.remove(); await expect(g.coordinator.capture()).rejects.toThrow('unavailable');
                expect(g.coordinator.lastCommitted()).toBeDefined();
                g.coordinator.reconcileOperation(receipt.operations[0].operationId, 'not-applied', receipt);
                g.coordinator.retireOperations([receipt.operations[0].operationId], receipt);
                await waitFor(async () => g.coordinator.capture()); expect(g.coordinator.current()!.receipt.operations).toHaveLength(0);
            } finally { g.dispose(); }
        }
    },
};

function declarationTemplate(source: string): string {
    const template = new DOMParser().parseFromString(source, 'application/xml').querySelector('template') as HTMLTemplateElement;
    return template.content?.textContent || template.textContent!;
}
function islandContent(island: string): DocumentFragment {
    return (new DOMParser().parseFromString(island, 'text/html').querySelector('template') as HTMLTemplateElement).content;
}
export const SharedFormAndCheckableCapabilityState: Story = {
    render: () => '<section aria-label="Shared form capability checkpoints"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const form = root.ownerDocument.createElement('form'); root.append(form);
                const field = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', form, undefined, 'form-control');
                field.setAttribute('name', 'draft'); await f.runtime.whenRenderSettled(field);
                const control = field.querySelector<HTMLInputElement>('input')!;
                control.value = 'Unsaved é😀'; control.setSelectionRange(1, 5, 'backward');
                control.dispatchEvent(new InputEvent('input', { bubbles: true }));
                (field as HTMLElement & { setCustomValidity(message: string): void }).setCustomValidity('Review draft');
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                const saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('Unsaved é😀'); expect(saved).toContain('Review draft'); expect(saved).toContain('form-control');
                expect(new FormData(form).get('draft')).toBe('Unsaved é😀');
                const lease = getCemEditorProvider(field)!.lease({});
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); lease.release();
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                control.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                control.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                await f.runtime.whenRenderSettled(field); await waitFor(async () => f.coordinator.capture());
                const check = await f.create(declarationTemplate(checkboxDeclaration), 'cem-ml', form, undefined, 'checkable-control');
                check.setAttribute('indeterminate', ''); await f.runtime.whenRenderSettled(check);
                const checkbox = check.querySelector<HTMLInputElement>('input')!;
                checkbox.checked = false; checkbox.indeterminate = true;
                await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners.some(owner => owner.island.includes('checkable-control'))).toBe(true);
                expect(checkbox.checked).toBe(false); expect(checkbox.indeterminate).toBe(true);
            } finally { f.dispose(); }
        }
    },
};
export const HttpDocumentsAndPendingResourceRefusal: Story = {
    render: () => '<section aria-label="HTTP document checkpoint source"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            let release!: () => void, reads = 0, credentialRead = false;
            const raw = '<catalog><entry>é😀 source</entry></catalog>';
            const f = fixture(root, fallback, false, undefined, {
                httpResourcePolicy: { allowCrossOrigin: true },
                loadHttpResource: request => {
                    reads++;
                    if (request.authoredUrl.includes('secret')) credentialRead = request.headers.authorization === 'fixture-secret';
                    if (request.authoredUrl.includes('failed')) throw new Error('Fixture read failure');
                    const source = request.authoredUrl.includes('large') ? 'x'.repeat(256 * 1024 + 1) : raw;
                    const contentType = request.authoredUrl.includes('large') ? 'text/plain' : 'application/xml';
                    const result = { response: { url: request.resolvedUrl, status: 200, statusText: 'OK', ok: true, redirected: false,
                        headers: { 'content-type': contentType }, contentType }, body: (async function* () { yield new TextEncoder().encode(source); })() };
                    return reads === 1 ? new Promise(resolve => { release = () => resolve(result); }) : Promise.resolve(result);
                },
            });
            try {
                const instance = await f.create('{http-request @slice=remote @url="https://example.test/source.xml" @content-type="application/xml"}{p | {$datadom.slices.remote.state}}');
                await waitFor(() => expect(reads).toBe(1));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); release();
                await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture());
                const saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('reimport-and-read-again'); expect(saved).not.toContain('documentKey');
                const content = islandContent(saved);
                const base64 = content.querySelector('[name=base64]')!.textContent!;
                const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
                expect(new TextDecoder().decode(bytes)).toBe(raw);
                expect(content.querySelector('[name=digest]')!.textContent).toMatch(/^[a-f0-9]{64}$/);
                const native = wasm.retainCemDocument(bytes, 'application/xml', 'https://example.test/source.xml');
                expect(native).toBeGreaterThan(0); expect(wasm.disposeCemDocument(native)).toBe(true);
                await waitFor(async () => f.coordinator.capture()); expect(reads).toBe(1);
                const large = await f.create('{http-request @slice=large @url="https://example.test/large.txt" @content-type="text/plain"}{p | {$datadom.slices.large.state}}');
                await f.runtime.whenRenderSettled(large); await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); large.remove();
                const credential = await f.create(`<http-request slice="secret" url="https://example.test/secret.xml" header-authorization="fixture-secret"></http-request><p>Credential owner</p>`, 'dom');
                await f.runtime.whenRenderSettled(credential); expect(credentialRead).toBe(true); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                credential.remove(); await waitFor(async () => f.coordinator.capture()); expect(reads).toBe(3);
                const failed = await f.create('{http-request @slice=failed @url="https://example.test/failed.xml"}{p | {$datadom.slices.failed.state}}');
                await f.runtime.whenRenderSettled(failed); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners.some(owner => owner.island.includes('Fixture read failure'))).toBe(true);
                await waitFor(async () => f.coordinator.capture()); expect(reads).toBe(4);
            } finally { f.dispose(); }
        }
    },
};
export const LiveRepositoryStorageAndLocationState: Story = {
    render: () => '<section aria-label="Live provider checkpoint state"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const key = `checkpoint-json-${crypto.randomUUID()}`;
            localStorage.setItem(key, '{"label":"Original é"}');
            const registry = new CemRepositoryRegistry(), subscribers = new Set<(change: CemRepositoryChange) => void>();
            let revision = 1, queries = 0, releases = 0, executions = 0;
            registry.register('checkpoint-tests', {
                query: async request => ({ protocolVersion: 1, repository: request.repository, operation: request.operation,
                    requestRevision: request.requestRevision, repositoryRevision: revision, value: { label: `Repository ${++queries}` }, diagnostics: [] }),
                execute: async () => { executions++; throw new Error('Render must not execute commands'); },
                status: async () => ({ protocolVersion: 1, repository: 'checkpoint-tests', state: 'ready', repositoryRevision: revision, persisted: true, diagnostics: [] }),
                subscribe: (_cursor, notify) => { subscribers.add(notify); return () => { releases++; subscribers.delete(notify); }; },
            });
            const f = fixture(root, fallback, false, undefined, { repositoryRegistry: registry.readOnly() });
            const href = root.ownerDocument.location.href;
            try {
                const instance = await f.create(`{repository-query @slice=projects @repository=checkpoint-tests @operation=list @live=true @cursor=0}{storage-status @slice=status @repository=checkpoint-tests @live=true @cursor=0}{local-storage @slice=draft @key="${key}" @type=json @live=true}{location-element @slice=page @live=true}{p | {$datadom.slices.projects.data.label}}`);
                await waitFor(async () => { await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture()); });
                let saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('Original é'); expect(saved).toContain('cem-native-slices-v1');
                expect(saved).toContain('repository-query'); expect(saved).toContain('storage-status'); expect(saved).toContain('read-and-subscribe');
                revision++; for (const notify of subscribers) notify({ protocolVersion: 1, repository: 'checkpoint-tests', cursor: revision, repositoryRevision: revision });
                expect(f.coordinator.current()).toBeUndefined();
                await waitFor(async () => { await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture()); });
                expect(queries).toBe(2);
                localStorage.setItem(key, '{"label":"Changed é"}'); expect(f.coordinator.current()).toBeUndefined();
                await waitFor(async () => { await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture()); });
                saved = decode(f.coordinator).owners[0].island; expect(saved).toContain('Changed é');
                root.ownerDocument.defaultView!.history.replaceState({}, '', `${href.split('#')[0]}#checkpoint-live`);
                expect(f.coordinator.current()).toBeUndefined();
                await waitFor(async () => { await f.runtime.whenRenderSettled(instance); await waitFor(async () => f.coordinator.capture()); });
                expect(decode(f.coordinator).owners[0].island).toContain('#checkpoint-live');
                expect(executions).toBe(0); expect(subscribers.size).toBe(2);
                instance.remove(); expect(subscribers.size).toBe(0); expect(releases).toBe(2);
            } finally { f.dispose(); root.ownerDocument.defaultView!.history.replaceState({}, '', href); localStorage.removeItem(key); }
            const failed = fixture(root, fallback, false, undefined, { repositoryRegistry: {
                query: async () => { throw new Error('Unavailable reader'); },
                status: async () => { throw new Error('Unavailable status'); },
                subscribe: () => { throw new Error('Unavailable subscription'); },
            } });
            try {
                const instance = await failed.create('{repository-query @slice=query @repository=missing @operation=list @live=true}{storage-status @slice=status @repository=missing @live=true}{p | Failed subscriptions}');
                await failed.runtime.whenRenderSettled(instance); await failed.coordinator.capture();
                const saved = decode(failed.coordinator).owners[0].island;
                expect(saved).toContain('read-and-subscribe'); expect(saved).toContain('Unavailable subscription');
            } finally { failed.dispose(); }

        }
    },
};

export const FormAssociatedChoiceState: Story = {
    render: () => '<section aria-label="Choice capability checkpoint edits"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        const payload = '<cem-option value="a" selected>Alpha</cem-option><cem-option value="b">Beta</cem-option>';
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const select = await f.create(declarationTemplate(selectDeclaration), 'cem-ml', root, payload, 'choice-select', {}, selectDeclaration);
                await f.runtime.whenRenderSettled(select);
                (select as HTMLElement & { value: string }).value = 'b';
                await f.runtime.whenRenderSettled(select); select.querySelector<HTMLButtonElement>('[role=combobox]')!.click();
                await f.runtime.whenRenderSettled(select); await waitFor(async () => f.coordinator.capture());
                let saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('choice-select'); expect(saved).toContain('previewSelection'); expect(saved).toContain('Beta');
                const editor = await f.create(declarationTemplate(autocompleteDeclaration), 'cem-ml', root, payload, 'editable-choice', {}, autocompleteDeclaration);
                await f.runtime.whenRenderSettled(editor);
                const input = editor.querySelector<HTMLInputElement>('input')!;
                input.value = 'Unsaved choice é'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await f.runtime.whenRenderSettled(editor); await waitFor(async () => f.coordinator.capture());
                saved = decode(f.coordinator).owners.find(owner => owner.island.includes('editable-choice'))!.island;
                expect(saved).toContain('Unsaved choice é'); expect(saved).toContain('defaultDisplayValue');
                input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                await f.runtime.whenRenderSettled(editor); await waitFor(async () => f.coordinator.capture());
                expect(input.value).toBe('Unsaved choice é');
            } finally { f.dispose(); }
        }
    },
};


export const WorkflowCheckpointRefusal: Story = {
    render: () => '<section aria-label="Workflow checkpoint boundary"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const workflow = await f.create(declarationTemplate(stepperDeclaration), 'cem-ml', root,
                    '<cem-step value="one" label="One"><input aria-label="Draft" value="original"></cem-step><cem-step value="two" label="Two">Second</cem-step>',
                    'workflow-panels', {}, stepperDeclaration);
                await f.runtime.whenRenderSettled(workflow);
                const input = workflow.querySelector('input')!;
                input.value = 'Retained draft';
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(input.value).toBe('Retained draft');
                expect(workflow.querySelector('input')).toBe(input);
                expect(f.runtime.diagnosticsFor(workflow)).toEqual([]);
            } finally { f.dispose(); }
        }
    },
};

export const NonFormWidgetContracts: Story = {
    render: () => '<section aria-label="Non-form checkpoint interaction"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            const capture = async () => { await waitFor(async () => f.coordinator.capture()); return decode(f.coordinator); };
            try {
                const tree = await f.create(declarationTemplate(treeDeclaration), 'cem-ml', root,
                    '<cem-tree-item value="docs" label="Documentation"><cem-tree-item value="readme" label="Readme"></cem-tree-item></cem-tree-item><cem-tree-item value="source" label="Source"></cem-tree-item>',
                    'tree-view', { label: 'Project resources', selection: 'single', 'expanded-values': 'docs', 'selected-values': 'readme' }, treeDeclaration);
                await f.runtime.whenRenderSettled(tree);
                const node = tree.querySelector<HTMLButtonElement>('[data-tree-value="readme"]')!;
                node.focus(); node.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));
                await f.runtime.whenRenderSettled(tree);
                let saved = (await capture()).owners[0].island;
                expect(saved).toContain('tree-view'); expect(saved).toContain('typeahead'); expect(saved).toContain('source');
                expect(saved).toContain('selected-values'); expect(saved).toContain('expanded-values'); expect(saved).toContain('nodeId');
                const focused = document.activeElement; await capture(); expect(document.activeElement).toBe(focused);
                const tabs = await f.create(declarationTemplate(tabsDeclaration), 'cem-ml', root,
                    '<cem-tab value="one" label="One"><p>First</p></cem-tab><cem-tab value="two" label="Two"><p>Second</p></cem-tab>', 'tab-panels', { label: 'Views' }, tabsDeclaration);
                await f.runtime.whenRenderSettled(tabs);
                tabs.querySelectorAll<HTMLButtonElement>('[role=tab]')[1].focus();
                await f.runtime.whenRenderSettled(tabs);
                saved = (await capture()).owners.find(owner => owner.island.includes('tab-panels'))!.island;
                expect(saved).toContain('focusIndex'); expect(saved).toContain('tabCount');
                const nav = await f.create(declarationTemplate(navDeclaration), 'cem-ml', root, '<a href="#checkpoint" aria-current="page">Current</a>', 'navigation-landmark');
                await f.runtime.whenRenderSettled(nav); nav.querySelector('a')!.focus();
                await f.runtime.whenRenderSettled(nav); saved = (await capture()).owners.find(owner => owner.island.includes('navigation-landmark'))!.island;
                expect(saved).toContain('aria-current'); expect(saved).toContain('nodeId');
                const grid = await f.create(declarationTemplate(gridDeclaration), 'cem-ml', root, '<button type="button">Grid action</button>');
                await f.runtime.whenRenderSettled(grid); grid.querySelector('button')!.focus(); await f.runtime.whenRenderSettled(grid);
                expect((await capture()).owners.length).toBe(4);
            } finally { f.dispose(); }
        }
    },
};
export const SettledSurfacesAndTransientSessionRefusal: Story = {
    render: () => '<section aria-label="Checkpoint surface admission"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const popup = await f.create(declarationTemplate(dropdownDeclaration), 'cem-ml', root, '<p>Popup content</p>', 'popup', { open: 'false' });
                await f.runtime.whenRenderSettled(popup); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners[0].island).toContain('popup');
                popup.setAttribute('open', 'true'); await f.runtime.whenRenderSettled(popup);
                await new Promise(requestAnimationFrame);
                await waitFor(async () => f.coordinator.capture()); expect(decode(f.coordinator).owners[0].island).toContain('reacquire');
                popup.setAttribute('open', 'false'); await f.runtime.whenRenderSettled(popup); await waitFor(async () => f.coordinator.capture());
                const surface = await f.create(declarationTemplate(dialogDeclaration), 'cem-ml', root, '<p>Dialog content</p>', 'native-surface');
                await f.runtime.whenRenderSettled(surface); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners.find(owner => owner.island.includes('native-surface'))!.island).toContain('defaultsInitialized');
                const dialog = surface.querySelector('dialog')!; dialog.showModal();
                await f.runtime.whenRenderSettled(surface); await waitFor(async () => { await f.coordinator.capture(); });
                expect(dialog.open).toBe(true);
                dialog.close('complete'); await f.runtime.whenRenderSettled(surface);
                await waitFor(async () => { await f.coordinator.capture(); });
                expect(decode(f.coordinator).owners.find(owner => owner.island.includes('native-surface'))!.island).toContain('complete');
                dialog.returnValue = ''; await waitFor(async () => { await f.runtime.whenRenderSettled(surface); await waitFor(async () => f.coordinator.capture()); });
                // A menu without an open submenu carries only roving focus/typeahead.
                const menu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root, '<button type="button">First</button><button type="button">Second</button>', 'composite-menu');
                await f.runtime.whenRenderSettled(menu); await waitFor(async () => f.coordinator.capture());
                expect(decode(f.coordinator).owners.find(owner => owner.island.includes('composite-menu'))!.island).toContain('activeNode');
            } finally { f.dispose(); }
        }
    },
};

function readySuggestionsCheckpoint(host: HTMLElement) {
    const state = cemSuggestionsCheckpoint(host);
    return state && !('phase' in state) ? state : undefined;
}
async function activeSuggestionsCheckpointContract(canvasElement: HTMLElement, mode: boolean, lateSelection = false): Promise<void> {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [mode]) {
            const f = fixture(root, fallback, false, undefined, { localSuggestions: true });
            let armed = false, released = false, observed: (() => void) | undefined;
            const selected = new Promise<void>(resolve => { observed = resolve; }), notifications: (() => void)[] = [];
            const prototype = EventTarget.prototype, add = prototype.addEventListener, remove = prototype.removeEventListener;
            const wrappers = new WeakMap<EventListener, EventListener>();
            if (lateSelection) {
                prototype.addEventListener = function(type, listener, options) {
                    if (type === 'select' && options === true && typeof listener === 'function' && listener.name === 'input'
                        && this instanceof HTMLElement && root.contains(this)) {
                        const wrapped: EventListener = event => {
                            if (!armed || released || !event.isTrusted) listener.call(this, event);
                            else { notifications.push(() => listener.call(this, event)); observed?.(); }
                        };
                        wrappers.set(listener, wrapped); return add.call(this, type, wrapped, options);
                    }
                    return add.call(this, type, listener, options);
                };
                prototype.removeEventListener = function(type, listener, options) {
                    return remove.call(this, type, type === 'select' && typeof listener === 'function' ? wrappers.get(listener) ?? listener : listener, options);
                };
            }
            try {
                const original = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control');
                await f.runtime.whenRenderSettled(original); const tag = original.localName; original.remove();
                const host = await f.create(declarationTemplate(suggestionsDeclaration), 'cem-ml', root,
                    `<${tag} slot="editor" name="choice" label="Choice"></${tag}><template slot="options"><option value="same">Alpha</option><option value="same">Another</option><option value="b">Beta</option></template>`, 'suggestions', { filter: 'none', 'require-selection': '' });
                await f.runtime.whenRenderSettled(host);
                const field = host.querySelector<HTMLElement>(tag)!; await f.runtime.whenRenderSettled(field);
                const input = field.querySelector('input')!;
                const ready = () => waitFor(() => expect(readySuggestionsCheckpoint(host)).toBeDefined());
                let captureIndex = 0;
                const capture = async () => {
                    const index = ++captureIndex;
                    try { await waitFor(async () => { await f.coordinator.capture(); }); }
                    catch (error) { throw Error(`suggestions capture ${index}: ${JSON.stringify({ owners: f.coordinator.inspectRecovery(),
                        provider: (() => { const state = cemSuggestionsCheckpoint(host); return state && { phase: 'phase' in state ? state.phase : 'ready', queryRevision: state.queryRevision, providerRevision: state.providerRevision }; })(), flags: [host, field].map(element => ({ tag: element.localName,
                            token: f.runtime['renderTokens'].get(element), published: f.runtime['checkpointPublishedTokens'].get(element),
                            revision: f.runtime['dataRevisions'].get(element), queued: f.runtime['queuedRenders'].has(element),
                            processing: f.runtime['processingRenderJobs'].has(element), interacting: f.runtime['checkpointInteracting'].has(element) })) })}`, { cause: error }); }
                };
                await ready();
                const revision = f.runtime.readInstanceSnapshot(host).dataRevision;
                expect(f.runtime.readInstanceSnapshot(host).dataRevision).toBe(revision);
                await capture(); expect(decode(f.coordinator).owners).toHaveLength(2);
                expect(f.coordinator.current()!.receipt.relationships?.some(edge => edge.kind === 'editor-provider')).toBe(true);
                input.focus(); input.value = 'same'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await ready(); await capture();
                input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
                await ready(); await capture(); expect(readySuggestionsCheckpoint(host)?.activeIndex).toBe(0);
                input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
                await capture(); expect(readySuggestionsCheckpoint(host)?.activeIndex).toBe(1);
                const listbox = host.querySelector<HTMLElement>('[part~=surface]')!;
                listbox.querySelector('[role=option]')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', isPrimary: true, pointerId: 1, button: 0 }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                listbox.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1 })); await capture();
                input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
                await ready(); await capture();
                expect(readySuggestionsCheckpoint(host)?.committedIndex).toBe(1); expect(input.value).toBe('same');
                const saved = decode(f.coordinator).owners.find(owner => owner.island.includes('cem-native-source/1'))!.island;
                expect(saved).toContain('committedIndex'); expect(saved).not.toContain('sessionKey');
                const captured = readySuggestionsCheckpoint(host)!;
                const copyScope = createCemDeclarationScope({ document });
                const copyOwner = cemProcessingHostForScope(copyScope, { workerScriptUrl: new URL('./internal/runtime-support/processing-worker.ts', import.meta.url),
                    ...(fallback ? { workerFactory: () => { throw new Error('independent checkpoint fallback'); } } : {}) });
                const originalSource = captured.source.sources[0];
                const bytes = Uint8Array.from(atob(originalSource.base64), character => character.charCodeAt(0));
                const copy = await CemNativeCapabilitySession.prepare(copyOwner, { action: 'prepare', adapter: 'suggestions-v1',
                    handle: { sessionKey: crypto.randomUUID(), instanceId: 'checkpoint-copy', scopePolicyStamp: 'copy-policy', sourceRevision: captured.source.revision },
                    sources: { kind: 'cem-native-session-import-v1', bytes: bytes.buffer, sourceUri: originalSource.sourceUri!, contentType: 'application/xml' },
                    data: {}, select: captured.source.select, limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }, () => true);
                try {
                    const publication = await copy.publishSuggestions({ query: captured.query, queryRevision: captured.queryRevision, filter: 'none' }, () => true);
                    const binding = publication.bind({ instanceId: 'fresh-consumer', scopePolicyStamp: 'fresh-policy', revision: '1', current: () => true });
                    const rows = await binding.rows();
                    expect(rows[captured.committedIndex].value).toBe(captured.committedValue);
                    expect(rows[0].source).not.toBe(rows[1].source);
                    expect(rows[captured.committedIndex].source).not.toBe(cemSuggestionsControllerFor(host)?.committed);
                    binding.release(); await publication.release();
                } finally { await copy.release(); copyScope.dispose(); }
                // The same native proof survives a read-only handoff without serializing a publication lease.
                const retained = cemSuggestionsControllerFor(host)!.committed;
                input.blur(); field.setAttribute('readonly', ''); await f.runtime.whenRenderSettled(field);
                const inactive = () => { const state = cemSuggestionsCheckpoint(host); return state && 'phase' in state && state.phase === 'inactive' ? state : undefined; };
                await waitFor(() => expect(inactive()?.proof?.index).toBe(1)); await capture();
                expect(inactive()?.proof?.source).toEqual(captured.source);
                expect(inactive()?.proof?.value).toBe('same'); expect(input.validationMessage).toBe(''); expect(input.validity.customError).toBe(false);
                expect(cemSuggestionsControllerFor(host)!.committed).toBe(retained);
                const inactiveForeign = getCemEditorProvider(field)!.subscribe(() => undefined);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); inactiveForeign(); await capture();
                const inactiveIsland = decode(f.coordinator).owners.find(owner => owner.island.includes('revalidate'))!.island;
                expect(inactiveIsland).toContain('proof'); expect(inactiveIsland).not.toContain('sessionKey');
                field.removeAttribute('readonly'); await f.runtime.whenRenderSettled(field);
                await ready(); await capture(); input.focus(); await ready(); await capture();
                const provider = getCemEditorProvider(field)!;
                const foreign = provider.subscribe(() => undefined);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign(); await capture();
                const emptyValidity = provider.validity({});
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); emptyValidity.release(); await capture();
                input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                expect(getCemEditorProvider(field)?.composing).toBe(true);
                expect(cemSuggestionsCheckpoint(host)).toBeUndefined();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await ready(); await capture();
                if (lateSelection) {
                    armed = true; input.setSelectionRange(0, 2, 'forward'); await selected;
                    await waitFor(() => expect(f.coordinator['ready']()).toBe(true));
                    const sequence = f.coordinator.lastCommitted()!.receipt.owners.map(owner => owner.acceptedEventSequence);
                    const seal = f.coordinator['options'].seal;
                    f.coordinator['options'].seal = (candidate, receipt) => {
                        released = true; for (const notify of notifications.splice(0)) notify();
                        return seal(candidate, receipt);
                    };
                    await f.coordinator.capture();
                    expect(f.coordinator.current()!.receipt.owners.map(owner => owner.acceptedEventSequence)).toEqual(sequence);
                    expect(input.selectionStart).toBe(0); expect(input.selectionEnd).toBe(2);
                    f.coordinator['options'].seal = seal;
                }
                host.setAttribute('options-state', 'pending'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                host.setAttribute('options-state', 'ready'); await ready(); await capture();
                expect(input.value).toBe('same');
                input.blur(); field.setAttribute('readonly', ''); await f.runtime.whenRenderSettled(field);
                await waitFor(() => expect(inactive()?.proof).toBeDefined()); await capture();
                const retainedCommit = f.coordinator.lastCommitted()!.bytes;
                const originalOptions = f.runtime.localSuggestionsEnvironmentFor(host)!.optionsSources[0] as HTMLTemplateElement;
                originalOptions.innerHTML = '<option value=changed>Changed source</option>';
                await expect(f.coordinator.capture()).rejects.toThrow();
                await waitFor(() => expect(cemSuggestionsControllerFor(host)?.committed).toBeUndefined());
                await waitFor(() => expect(inactive()?.feedbackState).toBe('unavailable'));
                expect(inactive()?.proof).toBeUndefined(); expect(input.validity.customError).toBe(true);
                // Read-only native controls hide customError messages; preserve whole-domain refusal.
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(retainedCommit);
                field.removeAttribute('readonly'); await f.runtime.whenRenderSettled(field); input.focus();
                await ready(); await capture(); expect(input.validationMessage).toBe('Select a suggestion.');
                expect(input.value).toBe('same');
            } finally { f.dispose(); if (lateSelection) { prototype.addEventListener = add; prototype.removeEventListener = remove; } }
        }

}
export const ActiveSuggestionsProviderAndProofCapture: Story = {
    render: () => '<section aria-label="Active suggestions worker checkpoint"></section>',
    play: ({ canvasElement }) => activeSuggestionsCheckpointContract(canvasElement, false),
};
export const ActiveSuggestionsProviderAndProofCaptureFallback: Story = {
    render: () => '<section aria-label="Active suggestions fallback checkpoint"></section>',
    play: ({ canvasElement }) => activeSuggestionsCheckpointContract(canvasElement, true),
};
export const CommittedPlacementCaptureAndRevocation: Story = {
    render: () => '<section aria-label="Committed placement checkpoint"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const placements = new CemElementPlacementCoordinator(document), references = elementReferenceFixtureInputs();
            const f = fixture(root, fallback, false, undefined, { placementCoordinator: placements, elementReferenceInputs: () => references });
            try {
                const producer = await f.create(`{dialog @id=checkpoint-target-${crypto.randomUUID()} | Target}`); await f.runtime.whenRenderSettled(producer);
                await waitFor(async () => f.coordinator.capture());
                const target = producer.querySelector('dialog')!, receipt = f.coordinator.current()!.receipt.owners[0];
                const lease = placements.register({ producer: receipt.instanceId, path: [0], revision: String(receipt.dataRevision), element: target,
                    source: references.sources[1], select: 'input.children', currentRevision: () => producer.isConnected ? String(receipt.dataRevision) : undefined });
                const consumer = await f.create(ELEMENT_REFERENCE_TEMPLATE.replace('{$destination}', '')); await f.runtime.whenRenderSettled(consumer);
                const revoke = placements.grant(f.runtime.snapshotInstance(consumer).instanceId, lease, ['commandfor']);
                f.runtime.refreshElementReferences(consumer); await f.runtime.whenRenderSettled(consumer);
                expect(consumer.querySelector('button')?.getAttribute('commandfor')).toBe(target.id);
                await waitFor(async () => f.coordinator.capture()); expect(f.coordinator.current()!.receipt.relationships).toHaveLength(1);
                expect(decode(f.coordinator).owners.find(owner => owner.island.includes('cem-native-source/1'))!.island).toContain('cemb');
                const last = f.coordinator.lastCommitted()!.bytes;
                producer.remove(); await expect(f.coordinator.capture()).rejects.toThrow();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
                revoke(); lease.dispose(); consumer.remove();
                const repaired = await f.create('{p | Portable owner after revocation}'); await f.runtime.whenRenderSettled(repaired);
                await waitFor(async () => { await f.coordinator.capture(); });
                const button = repaired.querySelector('p');
                if (button) { button.setAttribute('data-cem-placement-ref-commandfor', ''); await expect(f.coordinator.capture()).rejects.toThrow(); }
            } finally { f.dispose(); placements.dispose(); }
        }
    },
};

async function remainingSuggestionsFixture(root: HTMLElement, fallback: boolean, profile: 'listbox' | 'native-datalist', type = 'text', readonly = false) {
    const f = fixture(root, fallback, false, undefined, { localSuggestions: true });
    const declaration = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control');
    await f.runtime.whenRenderSettled(declaration); const tag = declaration.localName; declaration.remove();
    const host = await f.create(declarationTemplate(suggestionsDeclaration), 'cem-ml', root,
        `<${tag} slot="editor" type="${type}" name="choice" label="Choice"${readonly ? ' readonly' : ''}></${tag}><template slot="options"><option value="1" label="One">One</option><option value="2" label="Two">Two</option></template>`,
        'suggestions', profile === 'listbox' ? { filter: 'none' } : { profile });
    await f.runtime.whenRenderSettled(host);
    const field = host.querySelector<HTMLElement>(tag)!; await f.runtime.whenRenderSettled(field);
    const input = field.querySelector('input')!;
    const capture = () => waitFor(async () => { await f.coordinator.capture(); });
    return { f, host, field, input, capture };
}
async function inactiveSuggestionsContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    const { f, host, field, input, capture } = await remainingSuggestionsFixture(root, fallback, 'listbox', 'text', true);
    const inactive = () => { const state = cemSuggestionsCheckpoint(host); return state && 'phase' in state && state.phase === 'inactive' ? state : undefined; };
    try {
        await waitFor(() => expect(inactive()?.feedbackState).toBe('unavailable')); await capture();
        expect(inactive()?.source.rowCount).toBe(0);
        field.removeAttribute('readonly'); await f.runtime.whenRenderSettled(field);
        await waitFor(() => expect(inactive()?.feedbackState).toBe('idle')); await capture();
        const provider = getCemEditorProvider(field)!;
        const foreign = provider.subscribe(() => undefined);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign(); await capture();
        const validity = provider.validity({});
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); validity.release(); await capture();
        input.focus(); await waitFor(() => expect(readySuggestionsCheckpoint(host)).toBeDefined());
        host.setAttribute('require-selection', '');
        input.value = 'Unsaved'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        await waitFor(() => expect(readySuggestionsCheckpoint(host)?.query).toBe('Unsaved')); await capture();
        host.setAttribute('options-state', 'failed');
        await waitFor(() => expect(inactive()?.feedbackState).toBe('failed')); await capture();
        expect(inactive()?.query).toBe('Unsaved'); expect(inactive()?.source.rowCount).toBe(0);
        expect(input.validationMessage).toBe('Select a suggestion.');
        expect(atob(inactive()!.source.sources[0].base64)).toContain('One');
        const saved = decode(f.coordinator).owners.find(owner => owner.island.includes('cem-native-source/1'))!.island;
        expect(saved).not.toContain('committedIndex'); expect(saved).not.toContain('sessionKey');
        input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true })); await capture();
        host.setAttribute('options-state', 'pending'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        host.setAttribute('options-state', 'ready');
        await waitFor(() => expect(readySuggestionsCheckpoint(host)).toBeDefined()); await capture();
        expect(input.value).toBe('Unsaved');
        const last = f.coordinator.lastCommitted()!.bytes;
        f.runtime.setLocalSuggestionsEnabled(false); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        f.runtime.setLocalSuggestionsEnabled(true);
        await waitFor(() => expect(readySuggestionsCheckpoint(host)).toBeDefined()); await capture();
    } finally { f.dispose(); }
}
export const InactiveSuggestionsCheckpoint: Story = {
    render: () => '<section aria-label="Inactive suggestions worker checkpoint"></section>',
    play: ({ canvasElement }) => inactiveSuggestionsContract(canvasElement, false),
};
export const InactiveSuggestionsCheckpointFallback: Story = {
    render: () => '<section aria-label="Inactive suggestions fallback checkpoint"></section>',
    play: ({ canvasElement }) => inactiveSuggestionsContract(canvasElement, true),
};
async function nativeDatalistCheckpointContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!; root.tabIndex = -1;
    for (const type of ['text', 'email', 'number']) {
        const { f, host, field, input, capture } = await remainingSuggestionsFixture(root, fallback, 'native-datalist', type);
        const datalist = () => { const state = cemSuggestionsCheckpoint(host); return state && 'phase' in state && state.phase === 'native-datalist' ? state : undefined; };
        try {
            await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
            expect(input.type).toBe(type); expect(input.list?.options.length).toBe(2);
            expect(input.hasAttribute('aria-controls')).toBe(false);
            expect(datalist()?.source.rowCount).toBe(2);
            expect(f.coordinator.current()!.receipt.relationships?.some(edge => edge.kind === 'editor-provider')).toBe(true);
            const last = f.coordinator.lastCommitted()!.bytes;
            input.focus(); input.value = '2'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
            root.focus(); await capture(); expect(input.value).toBe('2');
            const foreign = getCemEditorProvider(field)!.subscribe(() => undefined);
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign(); await capture();
            field.setAttribute('readonly', ''); await f.runtime.whenRenderSettled(field);
            await waitFor(() => expect(datalist()?.claim).toBe('unavailable')); await capture();
            expect(input.hasAttribute('list')).toBe(false);
            field.removeAttribute('readonly'); await f.runtime.whenRenderSettled(field);
            await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
            const source = f.runtime.localSuggestionsEnvironmentFor(host)!.optionsSources[0] as HTMLTemplateElement;
            source.innerHTML = '<option value="3" label="New">New</option>';
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
            await waitFor(() => expect(datalist()?.source.rowCount).toBe(1)); await capture();
            expect(atob(datalist()!.source.sources[0].base64)).toContain('New'); expect(input.list?.options[0].value).toBe('3');
            if (type === 'text') {
                const inactive = () => { const state = cemSuggestionsCheckpoint(host); return state && 'phase' in state && state.phase === 'inactive' ? state : undefined; };
                host.setAttribute('options-state', 'failed');
                await waitFor(() => expect(inactive()?.feedbackState).toBe('failed')); await capture();
                expect(input.hasAttribute('list')).toBe(false); expect(inactive()?.profile).toBe('native-datalist');
                host.setAttribute('options-state', 'pending'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                host.setAttribute('options-state', 'ready'); await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
                source.innerHTML = '<optgroup label="Unsupported"><option value="x">X</option></optgroup>';
                await waitFor(() => expect(inactive()?.feedbackState).toBe('failed')); await capture();
                expect(atob(inactive()!.source.sources[0].base64)).toContain('Unsupported');
                expect(input.hasAttribute('list')).toBe(false);
                // Equal bytes still schedule a source handover; reject the now-stale async export.
                const failedSourceCommit = f.coordinator.lastCommitted()!.bytes;
                const sameSourceText = source.innerHTML; source.innerHTML = sameSourceText;
                await expect(f.coordinator.capture()).rejects.toThrow('cem.checkpoint.stale');
                expect(f.coordinator.current()).toBeUndefined();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(failedSourceCommit);
                await waitFor(() => expect(inactive()?.feedbackState).toBe('failed')); await capture();
                source.innerHTML = '<option value="3" label="New">New</option>';
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
            }
            input.setAttribute('list', 'author-owned'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
            input.removeAttribute('list'); await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
            f.runtime.setLocalSuggestionsEnabled(false); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
            f.runtime.setLocalSuggestionsEnabled(true); await waitFor(() => expect(datalist()?.claim).toBe('attached')); await capture();
            expect(input.value).toBe('2');
        } finally { f.dispose(); }
    }
}
export const NativeDatalistCheckpoint: Story = {
    render: () => '<section aria-label="Native datalist worker checkpoint"></section>',
    play: ({ canvasElement }) => nativeDatalistCheckpointContract(canvasElement, false),
};
export const NativeDatalistCheckpointFallback: Story = {
    render: () => '<section aria-label="Native datalist fallback checkpoint"></section>',
    play: ({ canvasElement }) => nativeDatalistCheckpointContract(canvasElement, true),
};

async function submenuTaskCheckpointContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    const f = fixture(root, fallback);
    try {
        const menu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root,
            '<div><button part="control" type="button">More</button></div>', 'composite-menu', { keynav: 'on', direction: 'column' });
        await f.runtime.whenRenderSettled(menu);
        const launcher = menu.querySelector<HTMLButtonElement>('button')!; launcher.id = `submenu-launcher-${crypto.randomUUID()}`;
        const submenu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root,
            '<button type="button">Edit</button>', 'composite-menu', { 'parent-item': `#${launcher.id}` });
        await f.runtime.whenRenderSettled(submenu);
        const surface = await f.create(declarationTemplate(dialogDeclaration), 'cem-ml', root, '<input aria-label="Task entry" autofocus>', 'native-surface');
        await f.runtime.whenRenderSettled(surface);
        const dialog = surface.querySelector('dialog')!; dialog.id = `submenu-task-${crypto.randomUUID()}`;
        const edit = submenu.querySelector<HTMLButtonElement>('button')!;
        edit.setAttribute('commandfor', dialog.id); edit.setAttribute('command', '--cem-show');
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture(); expect(submenu.hidden).toBe(true);
        await userEvent.click(launcher); await waitFor(() => expect(submenu.hidden).toBe(false));
        await capture();
        expect(decode(f.coordinator).owners.filter(owner => owner.island.includes('composite-menu'))).toHaveLength(2);
        expect(f.coordinator.current()!.receipt.relationships?.filter(edge => edge.id.includes(':menu:'))).toHaveLength(3);
        expect(cemCompositeMenuCheckpoint(menu, () => ({ instanceId: 'fixture', dataRevision: '1', nodeId: 'node' }))?.open).toBe(true);
        launcher.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        launcher.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true })); await capture();
        let queuedRefused = false;
        submenu.addEventListener('click', () => { queuedRefused = !cemCompositeMenuCheckpoint(submenu, () => ({ instanceId: 'fixture', dataRevision: '1', nodeId: 'node' })); }, { once: true });
        await userEvent.click(edit); await waitFor(() => expect(dialog.open).toBe(true));
        expect(queuedRefused).toBe(true); await capture();
        const edges = f.coordinator.current()!.receipt.relationships!;
        expect(edges.some(edge => edge.id.includes(':surface:interaction'))).toBe(true);
        expect(edges.some(edge => edge.id.includes(':surface:return-focus') && edge.provider.nodeId === launcher.getAttribute('data-cem-render-node-id'))).toBe(true);
        expect(submenu.hidden).toBe(true); expect(document.activeElement).toBe(dialog.querySelector('input'));
        dialog.close('saved'); await waitFor(() => expect(document.activeElement).toBe(launcher)); await capture();
        const last = f.coordinator.lastCommitted()!.bytes;
        submenu.setAttribute('parent-item', '#missing-submenu-parent');
        await expect(f.coordinator.capture()).rejects.toThrow(); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        submenu.setAttribute('parent-item', `#${launcher.id}`); await f.runtime.whenRenderSettled(submenu); await capture();
    } finally { f.dispose(); }
}
export const SubmenuAndCompletedTaskCheckpoint: Story = {
    render: () => '<section aria-label="Submenu and task worker checkpoint"></section>',
    play: ({ canvasElement }) => submenuTaskCheckpointContract(canvasElement, false),
};
export const SubmenuAndCompletedTaskCheckpointFallback: Story = {
    render: () => '<section aria-label="Submenu and task fallback checkpoint"></section>',
    play: ({ canvasElement }) => submenuTaskCheckpointContract(canvasElement, true),
};

async function explicitSubmenuCheckpointContract(canvasElement: HTMLElement, fallback: boolean, crossRuntime = false) {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    root.setAttribute('interaction-scope', '');
    let duringSeal: (() => void) | undefined;
    const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
        duringSeal?.(); duringSeal = undefined;
        await Promise.resolve(); return wasm.sealCommittedCheckpoint(candidate, receipt);
    });
    const peerRoot = root.appendChild(document.createElement('div'));
    const peer = crossRuntime ? fixture(peerRoot, !fallback, false, undefined, {}, undefined, f.coordinator) : undefined;
    const producer = peer ?? f;
    try {
        const targets = await producer.create('{div @interaction-name=bounds @style="position:relative;width:600px;height:260px" | {button @type=button @interaction-name=dock | Dock}{button @type=button @interaction-name=return | Return}{input @name=draft @value=Original}}');
        await producer.runtime.whenRenderSettled(targets);
        const dock = targets.querySelector<HTMLButtonElement>('button')!, returnTo = targets.querySelector<HTMLButtonElement>('button:nth-of-type(2)')!;
        const input = targets.querySelector('input')!;
        expect(f.coordinator.endpoint(dock)?.instanceId).toBe(producer.runtime.readInstanceSnapshot(targets).instanceId);
        const forged = dock.cloneNode(true) as HTMLButtonElement;
        (forged as HTMLElement & { cemRenderNodeId?: string }).cemRenderNodeId = dock.getAttribute('data-cem-render-node-id')!;
        targets.append(forged); expect(f.coordinator.endpoint(forged)).toBeUndefined(); forged.remove();
        input.focus(); input.value = 'Unsaved draft'; input.setSelectionRange(2, 8);
        input.dispatchEvent(new InputEvent('input', { bubbles: true })); await producer.runtime.whenRenderSettled(targets);
        const menu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root,
            '<button part="control" type="button">More</button>', 'composite-menu', { keynav: 'on', direction: 'column', boundary: '@bounds' });
        await f.runtime.whenRenderSettled(menu);
        const launcher = menu.querySelector<HTMLButtonElement>('button')!; launcher.id = `explicit-launcher-${crypto.randomUUID()}`;
        const submenu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root,
            '<button type="button">Alpha</button><button type="button" interaction-name="entry">Beta</button>', 'composite-menu',
            { 'parent-item': `#${launcher.id}`, anchor: '@dock', 'focus-target': '@entry', 'return-focus': '@return', 'anchor-lost': 'freeze' });
        await f.runtime.whenRenderSettled(submenu);
        const entry = submenu.querySelector<HTMLButtonElement>('button:nth-of-type(2)')!;
        const capture = async () => {
            await Promise.all([f.runtime.whenRenderSettled(menu), f.runtime.whenRenderSettled(submenu), producer.runtime.whenRenderSettled(targets)]);
            await waitFor(async () => { await f.coordinator.capture(); });
        };
        const policyIsland = () => decode(f.coordinator).owners.find(owner => owner.instanceId === f.runtime.readInstanceSnapshot(submenu).instanceId)!.island;
        await capture(); expect(submenu.hidden).toBe(true);
        expect(policyIsland()).toContain('recompute'); expect(policyIsland()).toContain('boundaryOwner');
        const edges = f.coordinator.current()!.receipt.relationships!;
        const hostId = f.runtime.readInstanceSnapshot(submenu).instanceId;
        for (const property of ['anchor', 'boundary', 'focus-target', 'return-focus']) {
            expect(edges.some(edge => edge.requester.instanceId === hostId && edge.requester.nodeId === 'host' && edge.property === property)).toBe(true);
        }
        expect(edges.some(edge => edge.requester.instanceId === hostId && edge.property === 'interaction' && edge.requester.nodeId === 'host'
            && edge.provider.instanceId === f.runtime.readInstanceSnapshot(menu).instanceId)).toBe(true);
        await userEvent.click(launcher); await waitFor(() => expect(submenu.hidden).toBe(false));
        await waitFor(() => expect(document.activeElement).toBe(entry)); await capture();
        const style = submenu.getAttribute('style'); const revision = f.runtime.readInstanceSnapshot(submenu).dataRevision;
        await capture(); expect(document.activeElement).toBe(entry); expect(submenu.getAttribute('style')).toBe(style);
        expect(f.runtime.readInstanceSnapshot(submenu).dataRevision).toBe(revision);
        expect(input.value).toBe('Unsaved draft'); expect(input.selectionStart).toBe(2); expect(input.selectionEnd).toBe(8);
        const geometryCurrent = () => checkpointPopupGeometry(launcher, submenu, true, submenu, menu);
        expect(geometryCurrent()).toBe(true);
        const last = f.coordinator.lastCommitted()!.bytes;
        dock.style.transform = 'translateX(25px)';
        expect(geometryCurrent()).toBe(false);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        await waitFor(() => expect(geometryCurrent()).toBe(true)); await capture();
        targets.querySelector<HTMLElement>('[interaction-name=bounds]')!.style.width = '580px';
        expect(geometryCurrent()).toBe(false); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        await waitFor(() => expect(geometryCurrent()).toBe(true)); await capture();
        submenu.style.left = '13px'; expect(geometryCurrent()).toBe(false);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        await f.runtime.whenRenderSettled(submenu); window.dispatchEvent(new Event('resize')); await capture();
        dock.hidden = true; await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(submenu.hidden).toBe(false); // freeze keeps presentation, never stale geometry authority.
        dock.hidden = false; window.dispatchEvent(new Event('resize')); await capture();
        releasePopupGeometry(submenu);
        const foreign = createCemSurfaceGeometryLease(root, submenu, () => undefined);
        try {
            expect(foreign.fit(dock, undefined, 'block-end start')).toBe(true);
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        } finally { foreign.release(); }
        await userEvent.keyboard('{Escape}'); await waitFor(() => expect(submenu.hidden).toBe(true));
        await userEvent.click(launcher); await capture();
        await userEvent.keyboard('{Escape}'); await waitFor(() => expect(submenu.hidden).toBe(true));
        expect(document.activeElement).toBe(returnTo); await capture();
        // Closed panels keep target identity; eligibility and focus are reacquired on opening.
        entry.disabled = true; await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); entry.disabled = false; await capture();
        const unowned = document.createElement('button'); unowned.id = `unowned-${crypto.randomUUID()}`; root.append(unowned);
        for (const target of [`#${unowned.id}`, '#missing-target']) {
            submenu.setAttribute('anchor', target); await f.runtime.whenRenderSettled(submenu);
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        }
        unowned.remove(); submenu.setAttribute('anchor', '@dock'); await f.runtime.whenRenderSettled(submenu); await capture();
        const duplicate = document.createElement('button'); duplicate.setAttribute('interaction-name', 'dock'); root.append(duplicate);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); duplicate.remove(); await capture();
        submenu.setAttribute('focus-target', 'none'); submenu.setAttribute('return-focus', 'none'); submenu.setAttribute('boundary', 'viewport');
        await f.runtime.whenRenderSettled(submenu); await capture();
        expect(policyIsland()).toContain('none');
        await userEvent.click(launcher); expect(document.activeElement).toBe(launcher); await capture();
        await userEvent.keyboard('{Escape}'); await capture();
        const good = f.coordinator.lastCommitted()!.bytes;
        duringSeal = () => submenu.setAttribute('anchor', '#missing-during-seal');
        await expect(f.coordinator.capture()).rejects.toThrow('stale'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(good);
        submenu.setAttribute('anchor', '@dock'); await f.runtime.whenRenderSettled(submenu); await capture();
        if (peer) {
            const lastPeer = f.coordinator.lastCommitted()!.bytes;
            duringSeal = () => { input.value = 'Peer input during seal'; input.dispatchEvent(new InputEvent('input', { bubbles: true })); };
            await expect(f.coordinator.capture()).rejects.toThrow('stale');
            expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastPeer);
            await producer.runtime.whenRenderSettled(targets); await capture();
        }
        f.coordinator.setPolicy('revoked:submenu', () => false);
        for (const host of [targets, menu, submenu]) { host.setAttribute('title', 'New policy'); await (host === targets ? producer : f).runtime.whenRenderSettled(host); }
        await waitFor(async () => expect(f.coordinator.capture()).rejects.toThrow('privacy')); expect(f.coordinator.lastCommitted()).toBeUndefined();
    } finally { peer?.dispose(); f.dispose(); root.removeAttribute('interaction-scope'); }
}
export const ExplicitSubmenuGeometryAndFocusCheckpoint: Story = {
    render: () => '<section aria-label="Explicit submenu worker checkpoint"></section>',
    play: ({ canvasElement }) => explicitSubmenuCheckpointContract(canvasElement, false),
};
export const ExplicitSubmenuGeometryAndFocusCheckpointFallback: Story = {
    render: () => '<section aria-label="Explicit submenu fallback checkpoint"></section>',
    play: ({ canvasElement }) => explicitSubmenuCheckpointContract(canvasElement, true),
};

async function typedSubmenuCheckpointContract(canvasElement: HTMLElement, fallback: boolean) {
    if (import.meta.env.MODE !== 'test') return;
    const { userEvent } = await import('vitest/browser');
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    const f = fixture(root, fallback);
    try {
        const menu = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root,
            '<button part="control" type="button">More</button>', 'composite-menu', { keynav: 'on', direction: 'column' });
        await f.runtime.whenRenderSettled(menu);
        const launcher = menu.querySelector('button')!; launcher.id = `typed-launcher-${crypto.randomUUID()}`;
        const definition = await f.create(declarationTemplate(menuDeclaration), 'cem-ml', root, undefined, 'composite-menu');
        await f.runtime.whenRenderSettled(definition); const tag = definition.localName; definition.remove();
        // Native reference expressions publish the typed markers; the fixture does not author them.
        const producer = await f.create(`{cem:variable @name=entry @select='data:read("<button type=\\"button\\">Entry</button>", "xml").root.children'}{cem:variable @name=returner @select='data:read("<button type=\\"button\\">Return</button>", "xml").root.children'}{cem:variable @name=anchorNode @select='data:read("<div style=\\"width:80px;height:20px\\">Anchor</div>", "xml").root.children'}{cem:variable @name=bounds @select='data:read("<div style=\\"width:600px;height:300px\\">Boundary</div>", "xml").root.children'}{${tag} @parent-item="#${launcher.id}" @focus-target={#entry} @return-focus={#returner} @anchor={#anchorNode} @boundary={#bounds} | {$entry}}{$returner}{$anchorNode}{$bounds}`);
        await f.runtime.whenRenderSettled(producer);
        const submenu = producer.querySelector<HTMLElement>(tag)!;
        expect(submenu).not.toBeNull(); await f.runtime.whenRenderSettled(submenu);
        for (const name of ['anchor', 'boundary', 'focus-target', 'return-focus']) expect(submenu.hasAttribute(`data-cem-node-ref-${name}`)).toBe(true);
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture();
        await userEvent.click(launcher); await waitFor(() => expect(submenu.hidden).toBe(false)); await capture();
        expect(document.activeElement).toBe(submenu.querySelector('button'));
        const id = f.runtime.readInstanceSnapshot(submenu).instanceId;
        const edges = f.coordinator.current()!.receipt.relationships!.filter(edge => edge.requester.instanceId === id && edge.requester.nodeId === 'host');
        expect(edges.map(edge => edge.property).sort()).toEqual(['anchor', 'boundary', 'focus-target', 'return-focus']);
        await userEvent.keyboard('{Escape}'); await capture();
        expect(document.activeElement?.textContent).toBe('Return');
        producer.remove(); await capture();
        expect(f.coordinator.current()!.receipt.owners).toHaveLength(1);
    } finally { f.dispose(); }
}
export const TypedSubmenuGeometryAndFocusCheckpoint: Story = {
    render: () => '<section aria-label="Typed submenu worker checkpoint"></section>',
    play: ({ canvasElement }) => typedSubmenuCheckpointContract(canvasElement, false),
};
export const TypedSubmenuGeometryAndFocusCheckpointFallback: Story = {
    render: () => '<section aria-label="Typed submenu fallback checkpoint"></section>',
    play: ({ canvasElement }) => typedSubmenuCheckpointContract(canvasElement, true),
};

async function externalCheckpointSource(fallback: boolean, portable = true, captured?: CheckpointSource, datalist = false, withInputs = false) {
    const scope = createCemDeclarationScope({ document });
    const owner = cemProcessingHostForScope(scope, { workerScriptUrl: new URL('./internal/runtime-support/processing-worker.ts', import.meta.url),
        ...(fallback ? { workerFactory: () => { throw new Error('external source fallback'); } } : {}) });
    let source = captured;
    if (!source) {
        const id = wasm.parseReferenceSource(new TextEncoder().encode(datalist ? '{option @value=same @label=Alpha}{option @value=same @label=Another}' : '{cem-option @value=same @label=Alpha}{cem-option @value=same @label=Another}'), 'text/cem-ml', 'memory:external-options.cem', '');
        try { source = { version: 'cem-native-source/1', revision: crypto.randomUUID(), rowCount: 2, select: 'input.children', resolve: false, requesting: 0,
            sources: [{ codec: 'cemb', base64: btoa(String.fromCharCode(...wasm.exportReferenceReloadBundle(id, ''))), sourceUri: null, primarySourceId: 1, context: true }],
            bindings: [], crossings: [], labels: { option: null, group: null }, disposition: 'reacquire' }; }
        finally { wasm.disposeReferenceSource(id); }
    }
    const preparation = source.preparation;
    const nativeAttributes = preparation ? importNativeCemAttributes({ kind: 'cem-native-attributes-v1', artifacts: preparation.nativeBindings.artifacts,
        attributes: preparation.nativeBindings.bindings.filter(b => b.target === 'attribute').map(({name,artifact,index}) => ({name,artifact,index})) })
        : withInputs ? [{name:'native-count',value:nativeCheckpointFixtureValue()}] : [];
    const nativeSlices = preparation ? preparation.nativeBindings.bindings.filter(b => b.target === 'slice').map(b => ({
        name:b.name, attribute:b.attribute, value:importNativeCemAttributes({kind:'cem-native-attributes-v1',artifacts:preparation.nativeBindings.artifacts,
            attributes:[{name:b.name,artifact:b.artifact,index:b.index}]})[0].value }))
        : withInputs ? [{name:'count',attribute:'native-count',value:nativeAttributes[0].value}, {name:'raw',value:nativeAttributes[0].value}] : [];
    const session = await CemNativeCapabilitySession.prepare(owner, { action: 'prepare', adapter: datalist ? 'native-datalist-v1' : 'suggestions-v1',
        handle: { sessionKey: crypto.randomUUID(), instanceId: 'external-source', scopePolicyStamp: 'external-policy', sourceRevision: source.revision },
        sources: { kind: 'cem-native-session-sources-v1', requesting: source.requesting,
            sources: source.sources.map(input => ({ bundle: Uint8Array.from(atob(input.base64), c => c.charCodeAt(0)).buffer, primarySourceId: input.primarySourceId, context: input.context })),
            bindings: source.bindings, grants: source.crossings.map(route => [route.from, route.to] as const) },
        data: preparation ? JSON.parse(preparation.dataJson) : withInputs ? {datadom:{slices:{caption:'Original é😀',enabled:true}}} : {},
        nativeAttributes, nativeSlices, select: source.select, resolve: source.resolve,
        limits: preparation?.limits ?? { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }, () => true, undefined, portable);
    return { scope, session, async dispose() { await session.release(); await owner.dispose({ reason: 'scope-disposed' }).result; scope.dispose(); } };
}
async function nativePublicationCheckpointContract(canvasElement: HTMLElement, fallback: boolean, withInputs = false) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    let admitted = true, publication: CemNativeSuggestionsPublication | undefined, sealFence: (() => void) | undefined;
    const sources: Awaited<ReturnType<typeof externalCheckpointSource>>[] = [];
    const f = fixture(root, fallback, false, undefined, { nativeSuggestionsInputs(instance, snapshot) {
        const current = publication;
        return current ? [current.bind({ instanceId: snapshot.instanceId, scopePolicyStamp: snapshot.scopePolicyStamp, revision: snapshot.dataRevision,
            current: () => admitted && publication === current && instance.isConnected })] : [];
    } }, async (candidate, receipt) => { const sealed = wasm.sealCommittedCheckpoint(candidate, receipt); sealFence?.(); sealFence = undefined; await Promise.resolve(); return sealed; });
    try {
        const source = await externalCheckpointSource(fallback, true, undefined, false, withInputs); sources.push(source);
        publication = await source.session.publishSuggestions({ query: 'same', queryRevision: 1, filter: 'none' }, () => admitted);
        const frame = await f.create('{cem:for-each @select="datadom.slices.suggestions.children" @as=row | {span @role=option @suggestion-row={#row} | {$row.dom:attribute("label").value}}}');
        await f.runtime.whenRenderSettled(frame);
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture(); const saved = decode(f.coordinator).owners[0].island;
        expect(saved).toContain('nativePublication'); expect(saved).toContain('cemb'); expect(saved).not.toContain('sessionKey');
        const mapped = f.runtime.renderedSuggestionsFor(frame)!; expect(mapped.rows).toHaveLength(2);
        const copy = await externalCheckpointSource(fallback, true, source.session.checkpointSource()); sources.push(copy);
        if (withInputs) {
            expect(saved).toContain('cem-native-bindings/1'); expect(saved).toContain('Original é😀');
            expect(copy.session.checkpointSource()?.preparation).toEqual(source.session.checkpointSource()?.preparation);
            const view = await copy.session.render('{span | {$datadom.slices.count}}');
            expect(JSON.stringify(view.nodes)).toContain('42');
        }
        const copiedPublication = await copy.session.publishSuggestions({ query: 'same', queryRevision: 1, filter: 'none' }, () => true);
        const binding = copiedPublication.bind({ instanceId: 'fresh', scopePolicyStamp: 'fresh', revision: '1', current: () => true });
        try { const rows = await binding.rows(); expect(rows.map(row => row.value)).toEqual(['same', 'same']); expect(rows[1].source).not.toBe(mapped.rows[1].native.source); }
        finally { binding.release(); await copiedPublication.release(); await copy.dispose(); }
        const row = mapped.rows[0].element, nodeId = row.getAttribute('data-cem-render-node-id')!;
        row.setAttribute('data-cem-render-node-id', 'forged'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        row.setAttribute('data-cem-render-node-id', nodeId); await capture();
        const last = f.coordinator.lastCommitted()!.bytes;
        sealFence = () => { admitted = false; };
        await expect(f.coordinator.capture()).rejects.toThrow('cem.checkpoint.stale');
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        await source.dispose();
        const replacement = await externalCheckpointSource(fallback); sources.push(replacement); admitted = true;
        publication = await replacement.session.publishSuggestions({ query: '', queryRevision: 2, filter: 'none' }, () => admitted);
        f.runtime.refreshElementReferences(frame); await f.runtime.whenRenderSettled(frame); await capture();
        expect(frame.querySelectorAll('[role=option]')).toHaveLength(2);
        const opaque = await externalCheckpointSource(fallback, false); sources.push(opaque);
        publication = await opaque.session.publishSuggestions({ query: '', queryRevision: 3, filter: 'none' }, () => true);
        f.runtime.refreshElementReferences(frame); await f.runtime.whenRenderSettled(frame);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
    } finally { f.dispose(); for (const source of sources) await source.dispose(); }
}
export const ExternalNativePublicationCheckpoint: Story = {
    render: () => '<section aria-label="External native publication worker checkpoint"></section>',
    play: ({ canvasElement }) => nativePublicationCheckpointContract(canvasElement, false),
};
export const ExternalNativePublicationCheckpointFallback: Story = {
    render: () => '<section aria-label="External native publication fallback checkpoint"></section>',
    play: ({ canvasElement }) => nativePublicationCheckpointContract(canvasElement, true),
};

async function externalProviderCheckpointContract(canvasElement: HTMLElement, fallback: boolean, crossRuntime = false) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    let host: HTMLElement | undefined, options: CemSuggestionsControllerOptions | undefined, publication: CemNativeSuggestionsPublication | undefined;
    let admitted = true, latest = 0, failed = false, delay: Promise<void> | undefined;
    const sources: Awaited<ReturnType<typeof externalCheckpointSource>>[] = [];
    let source = await externalCheckpointSource(fallback); sources.push(source);
    const placements = new CemSuggestionsPlacementCoordinator(document);
    let leases: CemSuggestionsPlacementLease[] = [];
    const errors: unknown[] = [];
    const f = fixture(root, fallback, false, undefined, {
        suggestionsControllerInputs: instance => instance === host ? options : undefined,
        nativeSuggestionsInputs(instance, snapshot) {
            const current = publication;
            return instance === host && current ? [current.bind({ instanceId: snapshot.instanceId, scopePolicyStamp: snapshot.scopePolicyStamp,
                revision: snapshot.dataRevision, current: () => admitted && instance.isConnected && current === publication })] : [];
        },
    });
    const peerRoot = root.appendChild(document.createElement('div'));
    const peer = crossRuntime ? fixture(peerRoot, !fallback, false, undefined, {}, undefined, f.coordinator) : undefined;
    const editorRuntime = peer ?? f;
    try {
        const field = await editorRuntime.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control');
        await editorRuntime.runtime.whenRenderSettled(field); root.setAttribute('interaction-scope', ''); field.setAttribute('interaction-name', 'external-field');
        const input = field.querySelector('input')!, provider = getCemEditorProvider(field)!;
        host = await f.create(declarationTemplate(suggestionsDeclaration), 'cem-ml', root, undefined, 'suggestions', { 'editor-for': '@external-field', filter: 'none', 'require-selection': '' });
        await f.runtime.whenRenderSettled(host); const listbox = host.querySelector<HTMLElement>('[part~=surface]')!;
        options = { editorHost: field, listbox, current: () => admitted && source.session.valid,
            checkpointSource: () => source.session.checkpointSourceIntent(), onError: error => errors.push(error),
            async prepare(query, queryRevision) {
                latest = queryRevision; if (delay) await delay;
                if (failed) throw new Error('External source temporarily unavailable');
                for (const lease of leases) lease.dispose(); leases = [];
                const capturedSource = source.session, revision = provider.revision;
                const current = () => admitted && source.session === capturedSource && capturedSource.valid && latest === queryRevision && provider.revision === revision;
                publication = await capturedSource.publishSuggestions({ query, queryRevision, filter: 'none' }, current);
                f.runtime.refreshElementReferences(host!); await f.runtime.whenRenderSettled(host!);
                const mapped = f.runtime.renderedSuggestionsFor(host!); if (!mapped) throw new Error('External native row publication missing');
                const editor = placements.register({ producer: editorRuntime.runtime.readInstanceSnapshot(field).instanceId, revision: String(revision), current,
                    element: field, kind: 'editor' }); leases.push(editor);
                const panel = placements.register({ producer: f.runtime.readInstanceSnapshot(host!).instanceId, revision: String(queryRevision), current,
                    element: listbox, kind: 'listbox' }); leases.push(panel);
                placements.grant(f.runtime.readInstanceSnapshot(host!).instanceId, editor, ['editor-for']);
                placements.grant(editorRuntime.runtime.readInstanceSnapshot(field).instanceId, panel, ['aria-controls']);
                const rows = mapped.rows.map(row => {
                    const placed = placements.register({ producer: f.runtime.readInstanceSnapshot(host!).instanceId, revision: String(queryRevision),
                        current: () => current() && mapped.current(), element: row.element, kind: 'row', row: row.native }); leases.push(placed);
                    placements.grant(editorRuntime.runtime.readInstanceSnapshot(field).instanceId, placed, ['aria-activedescendant']); return placed;
                });
                return placements.prepare(mapped.binding, editor, panel, rows);
            },
        };
        f.runtime.setInstanceSlices(host, { externalReady: true }); await f.runtime.whenRenderSettled(host);
        const ready = () => waitFor(() => { expect(errors.filter(error => !(error instanceof Error) || error.message !== 'External source temporarily unavailable')).toEqual([]); expect(readySuggestionsCheckpoint(host!)).toBeDefined(); });
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await ready(); await capture();
        expect(f.coordinator.current()!.receipt.relationships?.some(edge => edge.kind === 'editor-provider')).toBe(true);
        expect(field.parentElement).toBe(root); expect(host.contains(field)).toBe(false);
        input.focus(); input.value = 'same'; input.dispatchEvent(new InputEvent('input', { bubbles: true })); await ready();
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
        input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true })); await ready(); await capture();
        expect(readySuggestionsCheckpoint(host)?.committedIndex).toBe(1);
        expect(source.session.checkpointSourceIntent()?.rowCount).toBe(0);
        const foreign = provider.lease({}); await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign.release();
        await ready(); await capture();
        failed = true; await cemSuggestionsControllerFor(host)!.refresh();
        const inactive = () => { const state = cemSuggestionsCheckpoint(host!); return state && 'phase' in state && state.phase === 'inactive' ? state : undefined; };
        await waitFor(() => expect(inactive()?.feedbackState).toBe('failed')); await capture();
        expect(inactive()?.proof?.index).toBe(1); expect(inactive()?.proof?.source).toEqual(source.session.checkpointSource());
        failed = false; await cemSuggestionsControllerFor(host)!.refresh(); await ready(); await capture();
        let resume!: () => void; delay = new Promise<void>(resolve => { resume = resolve; });
        const pending = cemSuggestionsControllerFor(host)!.refresh();
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); delay = undefined; resume(); await pending; await ready(); await capture();
        const last = f.coordinator.lastCommitted()!.bytes;
        await source.session.release(); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        await source.dispose();
        source = await externalCheckpointSource(fallback); sources.push(source);
        await cemSuggestionsControllerFor(host)!.refresh(); await ready(); await capture();
        expect(readySuggestionsCheckpoint(host)?.committedIndex).toBe(-1); expect(input.value).toBe('same');
        admitted = false; await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(errors.every(error => error instanceof Error && error.message === 'External source temporarily unavailable')).toBe(true);
    } finally { peer?.dispose(); f.dispose(); placements.dispose(); for (const source of sources) await source.dispose(); }
}
export const ExternalProviderCheckpoint: Story = {
    render: () => '<section aria-label="External provider worker checkpoint"></section>',
    play: ({ canvasElement }) => externalProviderCheckpointContract(canvasElement, false),
};
export const ExternalProviderCheckpointFallback: Story = {
    render: () => '<section aria-label="External provider fallback checkpoint"></section>',
    play: ({ canvasElement }) => externalProviderCheckpointContract(canvasElement, true),
};

export const StandaloneDelegateOwnership: Story = {
    render: () => '<section aria-label="Standalone delegate checkpoint ownership"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            let ready = true, race = false;
            const listeners = new Set<() => void>();
            const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
                const sealed = wasm.sealCommittedCheckpoint(candidate, receipt);
                if (race) ready = false;
                return sealed;
            });
            let controller: ReturnType<typeof connectCemManualListbox> | undefined;
            try {
                const field = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control', { value: 'Unsaved draft' });
                const host = await f.create('{div @role=listbox @popover=manual | {div @role=option | Choice}}');
                await f.runtime.whenRenderSettled(field); await f.runtime.whenRenderSettled(host);
                const panel = host.querySelector<HTMLElement>('[role=listbox]')!, input = field.querySelector('input')!;
                const provider = getCemEditorProvider(field)!;
                const lifecycle = { current: () => ready, ready: () => ready, subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); } };
                controller = connectCemManualListbox(panel, { host, editorHost: field, lifecycle });
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                controller.disconnect();
                controller = connectCemManualListbox(panel, { host, editorHost: field, lifecycle: { ...lifecycle, checkpoint: true } });
                await waitFor(async () => { await f.coordinator.capture(); });
                let saved = decode(f.coordinator); expect(saved.owners.some(owner => owner.island.includes('manualListbox'))).toBe(true);
                expect(saved.owners.some(owner => owner.island.includes('reset-on-resume'))).toBe(true);
                input.focus(); input.setSelectionRange(1, 5);
                expect(controller.open()).toBe(true);
                await waitFor(async () => { await f.coordinator.capture(); });
                expect(document.activeElement).toBe(input); expect(input.value).toBe('Unsaved draft');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 5]);
                const foreign = provider.lease({});
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign.release();
                await waitFor(async () => { await f.coordinator.capture(); });
                controller.dismiss('fixture');
                const pending = controller.prepare()!; expect(pending).toBeTruthy();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); controller.dismiss('cancel');
                await waitFor(async () => { await f.coordinator.capture(); });
                const lastGood = f.coordinator.lastCommitted()!.bytes;
                race = true;
                await expect(f.coordinator.capture()).rejects.toThrow('stale');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastGood);
                race = false;
                for (const listener of listeners) listener();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                ready = true;
                await waitFor(async () => { await f.coordinator.capture(); });
                controller.disconnect(); controller = undefined;
                await waitFor(async () => { await f.coordinator.capture(); });
                saved = decode(f.coordinator); expect(saved.owners.some(owner => owner.island.includes('manualListbox'))).toBe(false);
                expect(listeners.size).toBe(0);
            } finally { controller?.disconnect(); f.dispose(); }
        }
    },
};
export const DeferredBodyProjectionOwnership: Story = {
    render: () => '<section aria-label="Deferred body checkpoint projection"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            let raceTarget: HTMLElement | undefined;
            const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
                const sealed = wasm.sealCommittedCheckpoint(candidate, receipt);
                raceTarget?.setAttribute('title', 'Changed while sealing');
                return sealed;
            });
            try {
                const host = await f.create('{attribute @name=caption | Initial}{dialog @part=surface @aria-label=Deferred | {template @slot=body | {input @value={$caption}}{p | {$caption}}}}', 'cem-ml', root, undefined, 'native-surface');
                await f.runtime.whenRenderSettled(host);
                await waitFor(async () => { await f.coordinator.capture(); });
                let saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('rematerialize'); expect(host.querySelector('input')).toBeNull();
                const templateInput = host.querySelector<HTMLTemplateElement>('template[slot=body]')!.content.querySelector('input')!;
                const initial = f.coordinator.lastCommitted()!.bytes;
                templateInput.setAttribute('value', 'Forged projection');
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(initial);
                templateInput.setAttribute('value', 'Initial');
                await waitFor(async () => { await f.coordinator.capture(); });
                const dialog = host.querySelector('dialog')!; dialog.showModal();
                const input = await waitFor(() => { const value = dialog.querySelector('input'); expect(value).not.toBeNull(); return value!; });
                input.value = 'Unsaved retained é'; input.focus(); input.setSelectionRange(2, 6);
                await waitFor(async () => { await f.coordinator.capture(); });
                saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('Unsaved retained é'); expect(saved).toContain('materialized');
                expect([input.selectionStart, input.selectionEnd]).toEqual([2, 6]);
                host.setAttribute('title', 'Unrelated render'); await f.runtime.whenRenderSettled(host);
                expect(dialog.querySelector('input')).toBe(input); expect(input.value).toBe('Unsaved retained é');
                expect(document.activeElement).toBe(input);
                await waitFor(async () => { await f.coordinator.capture(); });
                const beforeRace = f.coordinator.lastCommitted()!.bytes;
                raceTarget = dialog.querySelector('p')!;
                await expect(f.coordinator.capture()).rejects.toThrow('stale');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(beforeRace);
                raceTarget.removeAttribute('title'); raceTarget = undefined;
                await waitFor(async () => { await f.coordinator.capture(); });
                dialog.close(); await waitFor(async () => { await f.coordinator.capture(); });
                expect(dialog.querySelector('input')).toBe(input);
                let lastGood = f.coordinator.lastCommitted()!.bytes;
                const foreign = document.createElement('span'); dialog.append(foreign);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastGood); foreign.remove();
                await waitFor(async () => { await f.coordinator.capture(); });
                lastGood = f.coordinator.lastCommitted()!.bytes;
                host.setAttribute('caption', 'Changed'); await f.runtime.whenRenderSettled(host);
                expect(dialog.querySelector('input')).toBe(input); expect(input.value).toBe('Unsaved retained é');
                await waitFor(async () => { await f.coordinator.capture(); });
                saved = decode(f.coordinator).owners[0].island;
                expect(saved).toContain('cem-render-projection/1'); expect(saved).toContain('Initial'); expect(saved).toContain('Changed');
                expect(saved).toContain('Unsaved retained é');
                host.setAttribute('materialize', 'dispose'); await f.runtime.whenRenderSettled(host);
                dialog.showModal(); await waitFor(() => expect(dialog.open).toBe(true)); dialog.close();
                await waitFor(() => expect(dialog.querySelector('input')).toBeNull());
                await waitFor(async () => { await f.coordinator.capture(); });
                dialog.showModal();
                await waitFor(() => expect(dialog.querySelector('input')!.value).toBe('Changed'));
                await waitFor(async () => { await f.coordinator.capture(); });
                dialog.close(); await waitFor(() => expect(dialog.querySelector('input')).toBeNull());
                const empty = await f.create('{dialog @part=surface @aria-label=Empty | {template @slot=body}}', 'cem-ml', root, undefined, 'native-surface');
                await f.runtime.whenRenderSettled(empty); empty.querySelector('dialog')!.showModal();
                await waitFor(async () => { await f.coordinator.capture(); });
                empty.querySelector('dialog')!.close();
                await waitFor(async () => { await f.coordinator.capture(); });
            } finally { f.dispose(); }
        }
    },
};

export const NestedRetainedBodyOwners: Story = {
    render: () => '<section aria-label="Nested retained body checkpoints"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            let raceTarget: HTMLInputElement | undefined;
            const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
                const sealed = wasm.sealCommittedCheckpoint(candidate, receipt);
                if (raceTarget) raceTarget.value = 'Changed while sealing';
                return sealed;
            });
            try {
                const fieldDefinition = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control');
                const fieldTag = fieldDefinition.localName; await f.runtime.whenRenderSettled(fieldDefinition); fieldDefinition.remove();
                const childDefinition = await f.create('{dialog @part=surface @aria-label=Inner | {template @slot=body | {input @value="Inner original"}}}', 'cem-ml', root, undefined, 'native-surface');
                const childTag = childDefinition.localName; await f.runtime.whenRenderSettled(childDefinition); childDefinition.remove();
                const host = await f.create(`{attribute @name=caption | Original}{attribute @name=shown | true}{dialog @part=surface @aria-label=Outer | {template @slot=body | {${fieldTag} @value={$caption}}{${childTag}}{cem:if @test='$shown == "true"' | {p | {$caption}}}}}`, 'cem-ml', root, undefined, 'native-surface');
                await f.runtime.whenRenderSettled(host); const outer = host.querySelector('dialog')!; outer.showModal();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                const field = await waitFor(() => { const child = outer.querySelector<HTMLElement>(fieldTag); expect(child?.querySelector('input')).toBeTruthy(); return child!; });
                const child = outer.querySelector<HTMLElement>(childTag)!;
                await f.runtime.whenRenderSettled(field); await f.runtime.whenRenderSettled(child);
                const input = field.querySelector('input')!; input.value = 'Independent draft é'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
                await f.runtime.whenRenderSettled(field); input.focus(); input.setSelectionRange(2, 7);
                await waitFor(async () => { await f.coordinator.capture(); });
                expect(decode(f.coordinator).owners).toHaveLength(3);
                const hostMarker = field.getAttribute('data-cem-render-node-id')!;
                field.setAttribute('data-cem-render-node-id', 'forged');
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); field.setAttribute('data-cem-render-node-id', hostMarker);
                await waitFor(async () => { await f.coordinator.capture(); });
                input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
                await f.runtime.whenRenderSettled(field); await waitFor(async () => { await f.coordinator.capture(); });
                expect(decode(f.coordinator).owners.some(owner => owner.island.includes('Independent draft é'))).toBe(true);
                host.setAttribute('caption', 'Latest template'); host.setAttribute('shown', 'false'); await f.runtime.whenRenderSettled(host);
                expect(outer.querySelector(fieldTag)).toBe(field); expect(outer.querySelector('p')!.textContent).toBe('Original');
                await waitFor(async () => { await f.coordinator.capture(); });
                expect(input.value).toBe('Independent draft é'); expect(document.activeElement).toBe(input);
                expect([input.selectionStart, input.selectionEnd]).toEqual([2, 7]);
                const inner = child.querySelector('dialog')!; inner.showModal();
                const innerInput = await waitFor(() => { const control = inner.querySelector('input'); expect(control).toBeTruthy(); return control!; });
                innerInput.value = 'Inner draft'; innerInput.focus();
                await waitFor(async () => { await f.coordinator.capture(); });
                const beforeRace = f.coordinator.lastCommitted()!.bytes; raceTarget = input;
                await expect(f.coordinator.capture()).rejects.toThrow('stale');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(beforeRace); raceTarget = undefined;
                input.value = 'Independent draft é'; await waitFor(async () => { await f.coordinator.capture(); });
                const foreign = document.createElement('span'); outer.append(foreign);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign.remove();
                await waitFor(async () => { await f.coordinator.capture(); });
                // An original produced host cannot be substituted by a same-tag island.
                const next = field.nextSibling; field.remove();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                const counterfeit = document.createElement(fieldTag); counterfeit.setAttribute('data-cem-render-node-id', field.getAttribute('data-cem-render-node-id')!);
                outer.insertBefore(counterfeit, next); await f.runtime.whenRenderSettled(counterfeit);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); counterfeit.remove(); outer.insertBefore(field, next);
                await f.runtime.whenRenderSettled(field); await waitFor(async () => { await f.coordinator.capture(); });
                inner.close(); outer.close(); await waitFor(async () => { await f.coordinator.capture(); });
                expect(outer.querySelector(fieldTag)).toBe(field); expect(inner.querySelector('input')).toBe(innerInput);
            } finally { f.dispose(); }
        }
    },
};

async function retainedNativeCapsulesContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector('section')!;
    let references = elementReferenceFixtureInputs('{option @value=alpha @label=Alpha}{option @value=beta @label=Beta}');
    let race: (() => void) | undefined;
    const f = fixture(root, fallback, false, undefined, { elementReferenceInputs: host => host.hasAttribute('capsule-source') ? references : undefined },
        async (candidate, receipt) => { const sealed = wasm.sealCommittedCheckpoint(candidate, receipt); race?.(); race = undefined; return sealed; });
    try {
        const childDefinition = await f.create('{input @value=Child}');
        await f.runtime.whenRenderSettled(childDefinition); const childTag = childDefinition.localName; childDefinition.remove();
        const host = await f.create(`{slice @name=relation}{slice @name=destination}{attribute @name=caption | Original}{dialog @part=surface @aria-label=Capsules | {template @slot=body | {div @native-count={42} @native-source={$destination}}{div @native-flag={false}}{input @value={$caption}}{p | {$caption}}{${childTag} @native-model={true}}}}`, 'cem-ml', root, undefined, 'native-surface', { 'capsule-source': '' });
        await f.runtime.whenRenderSettled(host);
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture(); const dialog = host.querySelector('dialog')!;
        const template = host.querySelector<HTMLTemplateElement>('template[slot=body]')!;
        const original = checkpointRenderedTemplateProjection(template)!;
        expect(original.nativeArtifacts).toHaveLength(1); // All roots share the native render artifact.
        const inertBinding = renderedNativeAttributeBindings(template.content.querySelector('div')!)[0];
        const inertIndex = inertBinding.value.index; inertBinding.value.index = 999;
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); inertBinding.value.index = inertIndex; await capture();
        const capsule = original.entries.find(entry => entry.kind === 'element' && entry.attributes.some(a => a.name === 'native-count'))!;
        if (capsule.kind !== 'element') throw new Error('missing capsule');
        const count = capsule.attributes.find(a => a.name === 'native-count')!.nativeValue!;
        const bytes = Uint8Array.from(atob(original.nativeArtifacts![count.artifact].base64), c => c.charCodeAt(0));
        expect(wasm.exportCemJsonValue(bytes, count.index, 'native-count', '')).toBe('42');
        const imported = wasm.importNativeValueArtifact(bytes, JSON.stringify({maxBytes:262144,maxValues:4096,maxDepth:64}));
        expect(wasm.disposeNativeValueArtifact(imported)).toBe(true);
        dialog.showModal(); const input = await waitFor(() => { const field = dialog.querySelector('input'); expect(field).not.toBeNull(); return field!; });
        const target = dialog.querySelector<HTMLElement>('div[native-count]')!;
        const child = await waitFor(() => { const nested = dialog.querySelector<HTMLElement>(childTag); expect(nested?.querySelector('input')).toBeTruthy(); return nested!; });
        await f.runtime.whenRenderSettled(child); const childInput = child.querySelector('input')!; childInput.value = 'Independent child draft';
        input.value = 'Unsaved capsule draft é'; input.focus(); input.setSelectionRange(2, 8); await capture();
        expect(decode(f.coordinator).owners).toHaveLength(2);
        expect(f.coordinator.current()!.receipt.relationships!.some(edge => edge.provider.instanceId === f.runtime.readInstanceSnapshot(child).instanceId)).toBe(true);
        expect(decode(f.coordinator).owners.find(owner => owner.instanceId === f.runtime.readInstanceSnapshot(host).instanceId)!.island).toContain('nativeArtifacts');
        expect(decode(f.coordinator).owners.some(owner => owner.island.includes('cem-native-source/1'))).toBe(true);
        host.setAttribute('caption', 'Current template'); await f.runtime.whenRenderSettled(host); await capture();
        expect(dialog.querySelector('input')).toBe(input); expect(input.value).toBe('Unsaved capsule draft é');
        expect(document.activeElement).toBe(input); expect([input.selectionStart, input.selectionEnd]).toEqual([2, 8]);
        references = elementReferenceFixtureInputs('{option @value=gamma @label=Gamma}{option @value=delta @label=Delta}');
        f.runtime.refreshElementReferences(host); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        await f.runtime.whenRenderSettled(host); await capture();
        const currentTemplate = host.querySelector<HTMLTemplateElement>('template[slot=body]')!;
        expect(checkpointRenderedTemplateProjection(currentTemplate)!.nativeArtifacts![0].contentHash).not.toBe(original.nativeArtifacts![0].contentHash);
        expect(decode(f.coordinator).owners.some(owner => owner.island.includes(original.nativeArtifacts![0].base64))).toBe(true);
        expect(childInput.value).toBe('Independent child draft');
        expect(input.value).toBe('Unsaved capsule draft é'); expect(document.activeElement).toBe(input);
        const childBindings = renderedNativeAttributeBindings(child);
        const oldChildIndex = childBindings[0].value.index; childBindings[0].value.index = 999;
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); childBindings[0].value.index = oldChildIndex; await capture();
        const originalBindings = renderedNativeAttributeBindings(target);
        const binding = originalBindings.find(b => b.name === 'native-count')!;
        const bad = { ...binding.value, artifact: binding.value.artifact.slice(0) };
        new Uint8Array(bad.artifact)[bad.artifact.byteLength - 1] ^= 1;
        const prior = f.coordinator.lastCommitted()!.bytes;
        restoreNativeAttributeBindings(target, originalBindings.map(b => b === binding ? { name:b.name, value:bad } : b));
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(f.coordinator.lastCommitted()!.bytes).toEqual(prior);
        restoreNativeAttributeBindings(target, originalBindings); await capture();
        // Mutation in place cannot be hidden behind a claimed unchanged content hash.
        const actual = new Uint8Array(binding.value.artifact), last = actual.length - 1, byte = actual[last]; actual[last] ^= 1;
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); actual[last] = byte; await capture();
        const good = f.coordinator.lastCommitted()!.bytes;
        race = () => { new Uint8Array(binding.value.artifact)[last] ^= 1; };
        await expect(f.coordinator.capture()).rejects.toThrow('stale'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(good);
        actual[last] = byte; await capture();
        // Caller changes to a returned checkpoint cannot mutate the retained original bytes.
        original.nativeArtifacts![0].base64 = 'forged'; await capture();
        expect(input.value).toBe('Unsaved capsule draft é'); expect(document.activeElement).toBe(input);
        host.setAttribute('materialize', 'dispose'); await f.runtime.whenRenderSettled(host); dialog.close();
        await waitFor(() => expect(dialog.querySelector('input')).toBeNull()); await capture();
        dialog.showModal(); await waitFor(() => expect(dialog.querySelector('input')!.value).toBe('Current template')); await capture();
        dialog.close(); await capture();
    } finally { f.dispose(); }
}
export const RetainedNativeAttributeAndSourceCapsules: Story = {
    render: () => '<section aria-label="Retained native capsules worker checkpoint"></section>',
    play: ({ canvasElement }) => retainedNativeCapsulesContract(canvasElement, false),
};
export const RetainedNativeAttributeAndSourceCapsulesFallback: Story = {
    render: () => '<section aria-label="Retained native capsules fallback checkpoint"></section>',
    play: ({ canvasElement }) => retainedNativeCapsulesContract(canvasElement, true),
};

export const NativeDynamicBodyProjection: Story = {
    render: () => '<section aria-label="Native dynamic body projection transport"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        const bounds = { start: document.createComment('start'), end: document.createComment('end') }; root.append(bounds.start,bounds.end);
        const plan = (text: string): RenderPlan => ({ producedTag: 'fixture', instanceId: 'fixture', templateArtifactId: 'body', dataRevision: text,
            outputTarget: 'light-dom', scopePolicyStamp: 'test', nodes: [ { kind: 'element', namespace: null, tag: 'div', renderNodeId: 'owner', attributes: [], children: [
                { kind: 'element', namespace: null, tag: 'template', renderNodeId: 'template', attributes: [{ name: 'slot', value: 'body' }], children: [
                    { kind: 'text', renderNodeId: 'value', text }, { kind: 'element', namespace: null, tag: 'input', renderNodeId: 'editor', attributes: [{name:'value',value:'Initial'}], children: [] },
                ] },
            ] } ] });
        applyRenderPlanToRange(bounds, plan('Original dynamic'), document, { dynamicTextRanges: true });
        const owner = root.querySelector('div')!, body = new CemSurfaceBody(owner, owner, () => undefined);
        try {
            expect(body.mount()).toBe(true); const input = owner.querySelector('input')!; input.value = 'Draft';
            const retainedRoots = new Set([...owner.childNodes].filter(node => node !== owner.querySelector('template')));
            const before = body.checkpoint()!; expect(before.projection!.entries.some(entry => entry.kind === 'range-start')).toBe(true);
            expect(before.projection!.origin.dataRevision).toBe('Original dynamic');
            applyRenderPlanToRange(bounds, plan('Current dynamic'), document, { dynamicTextRanges: true, preserveNode: node => retainedRoots.has(node as ChildNode) });
            const after = body.checkpoint()!; expect(after.projection).toEqual(before.projection); expect(input.value).toBe('Draft');
            const textEntry = before.projection!.entries.find(entry => entry.kind === 'text');
            if (textEntry?.kind === 'text') textEntry.text = 'Caller mutation';
            expect(body.checkpoint()!.projection!.entries.some(entry => entry.kind === 'text' && entry.text === 'Original dynamic')).toBe(true);
            const dto = { version: 'cem-checkpoint-runtime/1', resources: [], writers: [], writeDisposition: 'suppress-until-new-input',
                capability: { kind: 'native-surface', phase: 'closed', defaultsInitialized: true, state: { body: after,
                    returnValue: null, modal: false, focusWithin: false, closeReason: 'native', invocation: null, disposition: 'reacquire' } } };
            const saved = wasm.validateCheckpointRuntime(JSON.stringify(dto)); expect(wasm.validateCheckpointRuntime(saved)).toBe(saved);
            const marker = [...owner.childNodes].find(node => node.nodeType === 8)!; const old = marker.textContent;
            marker.textContent = 'cem-start:forged'; expect(body.checkpoint()).toBeUndefined(); marker.textContent = old;
            expect(body.checkpoint()).toBeDefined();
            const foreign = document.createComment('cem-end:forged'); owner.append(foreign); expect(body.valid()).toBe(true); expect(body.checkpoint()).toBeUndefined(); foreign.remove();
            const replacement = plan('Replacement template');
            if (replacement.nodes[0].kind === 'element' && replacement.nodes[0].children[0].kind === 'element') replacement.nodes[0].children[0].renderNodeId = 'replacement-template';
            applyRenderPlanToRange(bounds, replacement, document, { dynamicTextRanges: true, preserveNode: node => retainedRoots.has(node as ChildNode) });
            expect(body.checkpoint()!.reuseOnOpen).toBe(false); expect(input.value).toBe('Draft');
            body.mount(); expect(body.checkpoint()!.reuseOnOpen).toBe(true); expect(owner.querySelector('input')).not.toBe(input);
            body.dispose(); expect(body.checkpoint()!.materialized).toBe(false);
            body.mount(); expect(body.checkpoint()!.projection!.entries.some(entry => entry.kind === 'text' && entry.text === 'Replacement template')).toBe(true);
            body.dispose();
            const privatePlan = plan('Private input');
            const frame = privatePlan.nodes[0];
            if (frame.kind === 'element' && frame.children[0].kind === 'element' && frame.children[0].children[1].kind === 'element') frame.children[0].children[1].attributes.push({ name: 'type', value: 'password' });
            applyRenderPlanToRange(bounds, privatePlan, document, { dynamicTextRanges: true });
            body.mount(); expect(body.checkpoint()).toBeUndefined();
        } finally { body.dispose(); root.replaceChildren(); }
    },
};

async function standaloneDatalistCheckpointContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector('section')!;
    let ready = true, race = false, publication: CemNativeSuggestionsPublication | undefined;
    const listeners = new Set<() => void>(), sources: Awaited<ReturnType<typeof externalCheckpointSource>>[] = [];
    const f = fixture(root, fallback, false, undefined, { nativeSuggestionsInputs(instance, snapshot) {
        const current = publication;
        return current && instance.hasAttribute('native-options-frame') ? [current.bind({ instanceId: snapshot.instanceId,
            scopePolicyStamp: snapshot.scopePolicyStamp, revision: snapshot.dataRevision,
            current: () => ready && publication === current && instance.isConnected })] : [];
    } }, async (candidate, receipt) => { const sealed = wasm.sealCommittedCheckpoint(candidate, receipt); if (race) ready = false; return sealed; });
    let attachment: ReturnType<typeof connectCemStandaloneDatalist> | undefined;
    try {
        let source = await externalCheckpointSource(fallback, true, undefined, true); sources.push(source);
        publication = await source.session.publishDatalist({}, () => true);
        const field = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control', { value: 'Unsaved draft' });
        const host = await f.create('{datalist | {cem:for-each @select=datadom.slices.suggestions.children @as=row | {option @value={row.dom:attribute("value").value} @label={row.dom:attribute("label").value}}}}', 'cem-ml', root, undefined, undefined, { 'native-options-frame': '' });
        await f.runtime.whenRenderSettled(field); await f.runtime.whenRenderSettled(host);
        const input = field.querySelector('input')!, target = host.querySelector('datalist')!, provider = getCemEditorProvider(field)!;
        const lifecycle = { current: () => ready, ready: () => ready, subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); } };
        const connect = (checkpoint = true) => connectCemStandaloneDatalist({ runtime: f.runtime, host, editorHost: field, target, lifecycle: { ...lifecycle, checkpoint } });
        expect(() => connectCemStandaloneDatalist({ runtime: f.runtime, host, editorHost: field,
            target: document.createElement('datalist'), lifecycle })).toThrow('owned target');
        expect(() => connectCemStandaloneDatalist({ runtime: f.runtime, host, editorHost: field, target,
            lifecycle: { ...lifecycle, checkpoint: true, subscribe: () => { throw new Error('failed lifecycle'); } } })).toThrow('failed lifecycle');
        attachment = connect(false); await waitFor(() => expect(input.list).toBe(target));
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); attachment.disconnect();
        attachment = connect();
        expect(() => connect()).toThrow('Duplicate standalone');
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture(); const saved = decode(f.coordinator);
        expect(saved.owners.some(owner => owner.island.includes('standaloneDatalist'))).toBe(true);
        expect(saved.owners.some(owner => owner.island.includes('reset-on-resume'))).toBe(true);
        expect(saved.owners.some(owner => owner.island.includes('sessionKey'))).toBe(false);
        expect(f.coordinator.current()!.receipt.relationships?.filter(item => item.kind === 'editor-provider')).toHaveLength(1);
        expect(f.coordinator.current()!.receipt.relationships?.some(item => item.kind === 'placement' && item.property === 'interaction')).toBe(true);
        const capsuleHost = await f.create('{datalist @native-options={1} | {cem:for-each @select=datadom.slices.suggestions.children @as=row | {option @value={row.dom:attribute("value").value} @label={row.dom:attribute("label").value}}}}', 'cem-ml', root, undefined, undefined, { 'native-options-frame': '' });
        try {
            await f.runtime.whenRenderSettled(capsuleHost);
            const capsuleTarget = capsuleHost.querySelector('datalist')!;
            expect(renderedNativeAttributeBindings(capsuleTarget)).toHaveLength(1);
            expect(checkpointRenderedDatalistOrigin(capsuleTarget)).toBeUndefined();
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        } finally { capsuleHost.remove(); }
        await capture();
        input.focus(); input.value = 'Edited draft'; input.dispatchEvent(new Event('input', { bubbles: true }));
        await f.runtime.whenRenderSettled(field);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        input.setSelectionRange(2, 8); input.blur(); await capture(); expect(input.value).toBe('Edited draft'); expect(input.list).toBe(target);
        expect([input.selectionStart, input.selectionEnd]).toEqual([2, 8]);
        field.setAttribute('disabled', ''); await f.runtime.whenRenderSettled(field); await capture();
        expect(decode(f.coordinator).owners.some(owner => owner.island.includes('unavailable'))).toBe(true);
        field.removeAttribute('disabled'); await f.runtime.whenRenderSettled(field); attachment.reconcile(); await capture();
        const foreign = provider.lease({}); await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign.release();
        attachment.reconcile(); await capture();
        const option = target.options[0], label = option.label;
        option.label = 'Foreign label'; attachment.reconcile(); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        option.label = label; attachment.reconcile(); await capture();
        const forged = document.createElement('option'); forged.value = 'foreign'; target.append(forged);
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); forged.remove(); attachment.reconcile(); await capture();
        input.setAttribute('list', 'authored'); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        expect(input.getAttribute('list')).toBe('authored'); input.removeAttribute('list'); attachment.reconcile(); await capture();
        const copied = await externalCheckpointSource(fallback, true, source.session.checkpointSource(), true); sources.push(copied);
        const copiedPublication = await copied.session.publishDatalist({}, () => true);
        expect(copied.session.suggestions?.rows).toBe(2);
        const copiedBinding = copiedPublication.bind({ instanceId: 'fresh-datalist', scopePolicyStamp: 'fresh-policy', revision: '1', current: () => true });
        try {
            const output = await copiedBinding.render('{datalist | {cem:for-each @select=suggestions.children @as=row | {option @value={row.dom:attribute("value").value} @label={row.dom:attribute("label").value}}}}', {});
            expect(output.diagnostics).toEqual([]); expect(JSON.stringify(output.nodes)).toContain('Another');
        } finally { copiedBinding.release(); await copiedPublication.release(); await copied.dispose(); }
        const last = f.coordinator.lastCommitted()!.bytes; race = true;
        await expect(f.coordinator.capture()).rejects.toThrow('stale'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        race = false; await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        ready = true; for (const listener of listeners) listener();
        // A revoked native binding never revives: replace source/frame and reacquire its exact target owner.
        attachment.disconnect(); attachment = undefined; await source.dispose();
        source = await externalCheckpointSource(fallback, true, undefined, true); sources.push(source);
        publication = await source.session.publishDatalist({}, () => true);
        f.runtime.refreshElementReferences(host); await f.runtime.whenRenderSettled(host);
        const replacementOrigin = checkpointRenderedDatalistOrigin(host.querySelector('datalist')!);
        const replacementSnapshot = f.runtime.readInstanceSnapshot(host);
        expect(replacementOrigin).toMatchObject({ instanceId: replacementSnapshot.instanceId, templateArtifactId: replacementSnapshot.templateArtifactId, scopePolicyStamp: replacementSnapshot.scopePolicyStamp });
        expect(host.querySelector('datalist')).toBe(target);
        expect(replacementOrigin?.dataRevision).not.toBe(replacementSnapshot.dataRevision);
        attachment = connectCemStandaloneDatalist({ runtime: f.runtime, host, editorHost: field, target: host.querySelector('datalist')!, lifecycle: { ...lifecycle, checkpoint: true } });
        await capture(); expect(input.value).toBe('Edited draft');
        attachment.disconnect(); attachment = undefined; expect(input.hasAttribute('list')).toBe(false);
        expect(listeners.size).toBe(0); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        const opaque = await externalCheckpointSource(fallback, false, undefined, true); sources.push(opaque);
        publication = await opaque.session.publishDatalist({}, () => true); f.runtime.refreshElementReferences(host); await f.runtime.whenRenderSettled(host);
        attachment = connectCemStandaloneDatalist({ runtime: f.runtime, host, editorHost: field, target: host.querySelector('datalist')!, lifecycle: { ...lifecycle, checkpoint: true } });
        await waitFor(() => expect(input.list?.options.length).toBe(2)); await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        attachment.disconnect(); attachment = undefined; host.remove(); for (const source of sources) await source.dispose(); await capture();
    } finally { attachment?.disconnect(); f.dispose(); for (const source of sources) await source.dispose(); }
}
export const StandaloneDatalistOwnership: Story = {
    render: () => '<section aria-label="Standalone datalist checkpoint ownership"></section>',
    play: ({ canvasElement }) => standaloneDatalistCheckpointContract(canvasElement, false),
};
export const StandaloneDatalistOwnershipFallback: Story = {
    render: () => '<section aria-label="Standalone datalist fallback checkpoint ownership"></section>',
    play: ({ canvasElement }) => standaloneDatalistCheckpointContract(canvasElement, true),
};

function nativeCheckpointFixtureValue(): NativeCemValue {
    const compiled = JSON.parse(wasm.compileTemplate('{div @native-count={42}}', '[]'));
    try {
        const plan = JSON.parse(wasm.renderTemplateWithNativeValues(compiled.artifactId, 0, '{}', '[]', '[]', '', 'native-context-fixture', undefined, undefined));
        expect(plan.diagnostics).toEqual([]);
        return {kind:'cem-native-value-v1',artifact:wasm.takeRenderValueArtifact(plan.nativeValueArtifactId).slice().buffer,
            contentHash:plan.nativeValueContentHash,index:plan.nodes[0].attributes[0].nativeValueIndex};
    } finally { wasm.disposeTemplate(compiled.artifactId); }
}
export const NativePreparationAndBindingsCheckpoint: Story = {
    render: () => '<section aria-label="Native preparation and bindings worker checkpoint"></section>',
    play: ({ canvasElement }) => nativePublicationCheckpointContract(canvasElement, false, true),
};
export const NativePreparationAndBindingsCheckpointFallback: Story = {
    render: () => '<section aria-label="Native preparation and bindings fallback checkpoint"></section>',
    play: ({ canvasElement }) => nativePublicationCheckpointContract(canvasElement, true, true),
};
async function nativeContextCheckpointContract(canvasElement: HTMLElement, fallback: boolean) {
    await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
    let fence: (() => void) | undefined;
    const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
        const sealed = wasm.sealCommittedCheckpoint(candidate, receipt); fence?.(); fence = undefined; await Promise.resolve(); return sealed;
    });
    try {
        const host = await f.create('{dialog @part=surface @aria-label=Context | {input @value=Original}{button | Close}}', 'cem-ml', root, undefined, 'native-surface');
        await f.runtime.whenRenderSettled(host);
        const dialog = host.querySelector('dialog')!, input = dialog.querySelector('input')!;
        const controller = connectCemNativeSurface(dialog, {host});
        const context = nativeCheckpointFixtureValue();
        const originalBytes = context.artifact.slice(0), originalIndex = context.index;
        expect(controller.open({context,contextKey:'item:42'})).toBe(true);
        await waitFor(() => expect(dialog.open).toBe(true));
        input.focus(); input.value = 'Unsaved é'; input.setSelectionRange(1,4);
        const capture = () => waitFor(async () => { await f.coordinator.capture(); });
        await capture();
        const saved = decode(f.coordinator).owners[0].island;
        expect(saved).toContain('contentHash'); expect(saved).toContain('item:42'); expect(saved).toContain('Unsaved é'); expect(saved).not.toContain('sessionKey');
        expect(document.activeElement).toBe(input); expect([input.selectionStart,input.selectionEnd]).toEqual([1,4]);
        const last = f.coordinator.lastCommitted()!.bytes;
        context.index = 999;
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
        context.index = originalIndex; await capture();
        new Uint8Array(context.artifact)[0] ^= 1;
        await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
        new Uint8Array(context.artifact).set(new Uint8Array(originalBytes)); await capture();
        const beforeRace = f.coordinator.lastCommitted()!.bytes;
        fence = () => { context.index = 999; };
        await expect(f.coordinator.capture()).rejects.toThrow('stale'); expect(f.coordinator.lastCommitted()!.bytes).toEqual(beforeRace);
        context.index = originalIndex; await capture();
        expect(input.value).toBe('Unsaved é'); expect(document.activeElement).toBe(input);
        dialog.close(); await capture();
        expect(decode(f.coordinator).owners[0].island).not.toContain('item:42');
        const keeper = await f.create('{p | Remaining owner}'); await f.runtime.whenRenderSettled(keeper);
        host.remove(); await capture(); expect(f.coordinator.current()!.receipt.owners).toHaveLength(1);
        expect(decode(f.coordinator).owners[0].island).not.toContain('item:42');
    } finally { f.dispose(); }
}
export const NativeInvocationContextCheckpoint: Story = {
    render: () => '<section aria-label="Native invocation context worker checkpoint"></section>',
    play: ({ canvasElement }) => nativeContextCheckpointContract(canvasElement, false),
};
export const NativeInvocationContextCheckpointFallback: Story = {
    render: () => '<section aria-label="Native invocation context fallback checkpoint"></section>',
    play: ({ canvasElement }) => nativeContextCheckpointContract(canvasElement, true),
};

export const CrossRuntimeGeometryAndFocusCheckpoint: Story = {
    render: () => '<section aria-label="Cross runtime geometry and focus checkpoint"></section>',
    play: async ({ canvasElement }) => { for (const fallback of [false, true]) await explicitSubmenuCheckpointContract(canvasElement, fallback, true); },
};
export const CrossRuntimeSuggestionsProviderCheckpoint: Story = {
    render: () => '<section aria-label="Cross runtime suggestions provider checkpoint"></section>',
    play: async ({ canvasElement }) => { for (const fallback of [false, true]) await externalProviderCheckpointContract(canvasElement, fallback, true); },
};

export const CrossRuntimeCustomSourcePlacement: Story = {
    render: () => '<section aria-label="Cross runtime custom source placement checkpoint"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const placements = new CemElementPlacementCoordinator(document), references = elementReferenceFixtureInputs();
            const f = fixture(root, fallback, false, undefined, { placementCoordinator: placements, elementReferenceInputs: () => references });
            const peerRoot = root.appendChild(document.createElement('div'));
            const peer = fixture(peerRoot, !fallback, false, undefined, { placementCoordinator: placements }, undefined, f.coordinator);
            Object.assign(references.sources[0], { maxDepth: 128, maxWork: 100000, unresolved: 'warning' });
            Object.assign(references.sources[1], { maxDepth: 32, maxWork: 700, unresolved: 'ignore' });
            try {
                const producer = await peer.create(`{dialog @id=checkpoint-target-${crypto.randomUUID()} | Target}`); await peer.runtime.whenRenderSettled(producer);
                await waitFor(async () => f.coordinator.capture());
                const target = producer.querySelector('dialog')!, receipt = f.coordinator.current()!.receipt.owners[0];
                const lease = placements.register({ producer: receipt.instanceId, path: [0], revision: String(receipt.dataRevision), element: target,
                    source: references.sources[1], select: 'input.children', currentRevision: () => producer.isConnected ? String(receipt.dataRevision) : undefined });
                const consumer = await f.create(ELEMENT_REFERENCE_TEMPLATE.replace('{$destination}', '')); await f.runtime.whenRenderSettled(consumer);
                const revoke = placements.grant(f.runtime.snapshotInstance(consumer).instanceId, lease, ['commandfor']);
                f.runtime.refreshElementReferences(consumer); await f.runtime.whenRenderSettled(consumer);
                expect(consumer.querySelector('button')?.getAttribute('commandfor')).toBe(target.id);
                await waitFor(async () => f.coordinator.capture()); expect(f.coordinator.current()!.receipt.relationships).toHaveLength(1);
                expect(decode(f.coordinator).owners.find(owner => owner.island.includes('cem-native-source/1'))!.island).toContain('cemb');
                const saved = decode(f.coordinator).owners.find(owner => owner.island.includes('cem-native-source/1'))!.island;
                expect(saved).toContain('maxDepth'); expect(saved).toContain('100000'); expect(saved).toContain('warning');
                expect(f.coordinator.current()!.receipt.relationships![0].provider.instanceId).toBe(peer.runtime.readInstanceSnapshot(producer).instanceId);
                const last = f.coordinator.lastCommitted()!.bytes;
                producer.remove(); await expect(f.coordinator.capture()).rejects.toThrow();
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(last);
                revoke(); lease.dispose(); consumer.remove();
                const repaired = await f.create('{p | Portable owner after revocation}'); await f.runtime.whenRenderSettled(repaired);
                await waitFor(async () => { await f.coordinator.capture(); });
                const button = repaired.querySelector('p');
                if (button) { button.setAttribute('data-cem-placement-ref-commandfor', ''); await expect(f.coordinator.capture()).rejects.toThrow(); }
            } finally { peer.dispose(); f.dispose(); placements.dispose(); }
        }
    },
};

export const CrossRuntimeStandaloneDelegateOwnership: Story = {
    render: () => '<section aria-label="Cross runtime standalone delegate ownership"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            let ready = true, race = false;
            const listeners = new Set<() => void>();
            const f = fixture(root, fallback, false, undefined, {}, async (candidate, receipt) => {
                const sealed = wasm.sealCommittedCheckpoint(candidate, receipt);
                if (race) ready = false;
                return sealed;
            });
            const peerRoot = root.appendChild(document.createElement('div'));
            const peer = fixture(peerRoot, !fallback, false, undefined, {}, undefined, f.coordinator);
            let controller: ReturnType<typeof connectCemManualListbox> | undefined;
            try {
                const field = await f.create(declarationTemplate(fieldDeclaration), 'cem-ml', root, undefined, 'form-control', { value: 'Unsaved draft' });
                const host = await peer.create('{div @role=listbox @popover=manual | {div @role=option | Choice}}');
                await f.runtime.whenRenderSettled(field); await peer.runtime.whenRenderSettled(host);
                const panel = host.querySelector<HTMLElement>('[role=listbox]')!, input = field.querySelector('input')!;
                const provider = getCemEditorProvider(field)!;
                const lifecycle = { current: () => ready, ready: () => ready, subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); } };
                controller = connectCemManualListbox(panel, { host, editorHost: field, lifecycle });
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                controller.disconnect();
                controller = connectCemManualListbox(panel, { host, editorHost: field, lifecycle: { ...lifecycle, checkpoint: true } });
                await waitFor(async () => { await f.coordinator.capture(); });
                let saved = decode(f.coordinator); expect(saved.owners.some(owner => owner.island.includes('manualListbox'))).toBe(true);
                expect(saved.owners.some(owner => owner.island.includes('reset-on-resume'))).toBe(true);
                input.focus(); input.setSelectionRange(1, 5);
                expect(controller.open()).toBe(true);
                await waitFor(async () => { await f.coordinator.capture(); });
                expect(document.activeElement).toBe(input); expect(input.value).toBe('Unsaved draft');
                expect([input.selectionStart, input.selectionEnd]).toEqual([1, 5]);
                const foreign = provider.lease({});
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); foreign.release();
                await waitFor(async () => { await f.coordinator.capture(); });
                controller.dismiss('fixture');
                const pending = controller.prepare()!; expect(pending).toBeTruthy();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); controller.dismiss('cancel');
                await waitFor(async () => { await f.coordinator.capture(); });
                const lastGood = f.coordinator.lastCommitted()!.bytes;
                race = true;
                await expect(f.coordinator.capture()).rejects.toThrow('stale');
                expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastGood);
                race = false;
                for (const listener of listeners) listener();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                ready = true;
                await waitFor(async () => { await f.coordinator.capture(); });
                controller.disconnect(); controller = undefined;
                await waitFor(async () => { await f.coordinator.capture(); });
                saved = decode(f.coordinator); expect(saved.owners.some(owner => owner.island.includes('manualListbox'))).toBe(false);
                expect(listeners.size).toBe(0);
            } finally { controller?.disconnect(); peer.dispose(); f.dispose(); }
        }
    },
};

export const CrossRuntimeEndpointOwnershipBoundaries: Story = {
    render: () => '<section aria-label="Cross runtime endpoint ownership boundaries"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector<HTMLElement>('section')!;
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            const peerRoot = root.appendChild(document.createElement('div'));
            const peer = fixture(peerRoot, !fallback, false, undefined, {}, undefined, f.coordinator);
            const foreignRoot = root.appendChild(document.createElement('div'));
            const foreign = fixture(foreignRoot, fallback);
            try {
                const parent = await f.create('{button @type=button | First}'); await f.runtime.whenRenderSettled(parent);
                const other = await peer.create('{button @type=button | Second}'); await peer.runtime.whenRenderSettled(other);
                const outsider = await foreign.create('{button @type=button | Foreign}', 'cem-ml', parent); await foreign.runtime.whenRenderSettled(outsider);
                expect(f.coordinator.endpoint(outsider)).toBeUndefined();
                expect(f.coordinator.endpoint(outsider.querySelector('button')!)).toBeUndefined();
                expect(foreign.coordinator.endpoint(other)).toBeUndefined();
                const button = parent.querySelector('button')!;
                expect(f.coordinator.endpoint(button)?.instanceId).toBe(f.runtime.readInstanceSnapshot(parent).instanceId);
                other.append(button); expect(f.coordinator.endpoint(button)).toBeUndefined(); parent.prepend(button);
                const boundary = document.createElement('div'), inert = document.createElement('template');
                inert.setAttribute('data-cem-island', 'instance'); boundary.append(inert); parent.append(boundary); boundary.append(button);
                expect(f.coordinator.endpoint(button)).toBeUndefined(); parent.prepend(button); boundary.remove();
                const before = f.coordinator.endpoint(other); expect(before?.nodeId).toBe('host');
                peer.scope.dispose(); expect(f.coordinator.endpoint(other)).toBeUndefined();
                expect(f.coordinator.endpoint(other.querySelector('button')!)).toBeUndefined();
                expect(() => f.coordinator.register('duplicate-host', () => '<template/>', () => true, 0, () => [],
                    { host: parent, resolve: () => ({ ...before!, instanceId: 'duplicate-host' }) })).toThrow('owners');
                expect(f.coordinator.endpoint(parent)).toBeUndefined();
            } finally { foreign.dispose(); peer.dispose(); f.dispose(); }
        }
    },
};


export const PhysicalRuntimeClientCoverage: Story = {
    render: () => '<section aria-label="Physical runtime coverage"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) {
            const workerFactory = ({ scriptUrl, name, type }: { scriptUrl: string | URL; name: string; type: 'module' }) => new Worker(scriptUrl, { name, type });
            const f = fixture(root, fallback, false, undefined, { processingWorkerFactory: workerFactory,
                processingPoolPolicy: { workerCount: 1, maxWorkers: 1, queueSize: 32 } });
            const options = { workerScriptUrl: new URL('./internal/runtime-support/processing-worker.js', import.meta.url),
                workerFactory: fallback ? () => { throw new Error('standalone fallback'); } : workerFactory,
                poolPolicy: { workerCount: 1, maxWorkers: 1, queueSize: 32 } };
            let peer: ReturnType<typeof cemProcessingHostForScope> | undefined;
            const peerScope = createCemDeclarationScope({ document });
            try {
                const instance = await f.create(source); await f.runtime.whenRenderSettled(instance);
                await waitFor(async () => f.coordinator.capture());
                const first = decode(f.coordinator).receipt.nativeRuntimes!;
                expect(first).toHaveLength(1); expect(first[0].mode).toBe(fallback ? 'main-thread' : 'worker');
                expect(first[0].clients).toHaveLength(1);
                peer = cemProcessingHostForScope(peerScope, options); await peer.ready;
                expect(f.coordinator.current()).toBeUndefined();
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await peer.dispose({ reason: 'runtime-disposed' }).result;
                await waitFor(async () => f.coordinator.capture());
                const host = cemProcessingHostForScope(f.scope, options);
                // A second renderer using this same host must not disappear merely
                // because it did not opt in to checkpoint publication.
                const unmanaged = new CemElementRuntime({ declarationScope: f.scope, processingWorkerFactory: workerFactory });
                const unmanagedTag = `unmanaged-${crypto.randomUUID()}`;
                const declaration = document.createElement('div'); declaration.setAttribute('tag', unmanagedTag);
                const template = document.createElement('template'); template.type = 'text/cem-ml'; template.textContent = '{p | Unpublished native owner}';
                declaration.append(template); root.append(declaration); unmanaged.registerDeclaration(declaration);
                await unmanaged.whenDeclarationSettled(declaration);
                const outsider = document.createElement(unmanagedTag); root.append(outsider); await unmanaged.whenRenderSettled(outsider);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                outsider.remove(); declaration.remove();
                await waitFor(async () => f.coordinator.capture());
                const lastGood = f.coordinator.lastCommitted()!.bytes;
                // Stateless host work still invalidates current coverage synchronously.
                const work = host.value({ action: 'import', bytes: new TextEncoder().encode('{"a":1}').buffer,
                    contentType: 'application/json', sourceUri: 'https://example.test/host-only.json',
                    scopePolicyStamp: 'host-only', limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } });
                expect(f.coordinator.current()).toBeUndefined(); expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastGood);
                await work.result; await waitFor(async () => f.coordinator.capture());
                const handle = { instanceId: f.runtime.readInstanceSnapshot(instance).instanceId, documentKey: 'host-only', scopePolicyStamp: 'host-only' };
                await host.document({ action: 'retain', handle, bytes: new TextEncoder().encode('{"a":1}').buffer,
                    contentType: 'application/json', sourceUri: 'https://example.test/host-only.json' }).result;
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await host.document({ action: 'release', handle }).result;
                await waitFor(async () => f.coordinator.capture());
                const sessionHandle = { instanceId: handle.instanceId, sessionKey: 'host-only-session', scopePolicyStamp: 'host-only', sourceRevision: '1' };
                await host.nativeSession({ action: 'prepare', handle: sessionHandle, data: {}, select: 'input.children',
                    sources: { kind: 'cem-native-session-import-v1', bytes: new TextEncoder().encode('<data/>').buffer,
                        sourceUri: 'https://example.test/host-only.xml', contentType: 'application/xml' },
                    limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }).result;
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await host.nativeSession({ action: 'release', handle: sessionHandle }).result;
                await waitFor(async () => f.coordinator.capture());
                if (fallback) {
                    const direct = await retainCemMlTemplateSource('{p | Direct native client}');
                    try { await expect(f.coordinator.capture()).rejects.toThrow('unavailable'); }
                    finally { disposeRetainedCemMlTemplate(direct.artifactId); }
                    await waitFor(async () => f.coordinator.capture());
                }
                expect(decode(f.coordinator).receipt.nativeRuntimes![0].runtimeId).toBe(first[0].runtimeId);
                expect(decode(f.coordinator).receipt.nativeRuntimes![0].revision).toBeGreaterThan(first[0].revision);
            } finally { if (peer) await peer.dispose({}).result; peerScope.dispose(); f.dispose(); }
        }
    },
};

export const PhysicalWorkerGenerationLoss: Story = {
    render: () => '<section aria-label="Physical generation loss"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        let worker!: Worker;
        const f = fixture(root, false, false, undefined, { processingWorkerFactory: ({ scriptUrl, name, type }) => {
            worker = new Worker(scriptUrl, { name, type }); return worker;
        } });
        try {
            const instance = await f.create(source); await f.runtime.whenRenderSettled(instance);
            await waitFor(async () => f.coordinator.capture());
            const before = decode(f.coordinator).receipt.nativeRuntimes![0];
            const lastGood = f.coordinator.lastCommitted()!.bytes;
            worker.dispatchEvent(new ErrorEvent('error', { message: 'fixture generation lost', cancelable: true }));
            expect(f.coordinator.current()).toBeUndefined(); expect(f.coordinator.lastCommitted()!.bytes).toEqual(lastGood);
            const host = cemProcessingHostForScope(f.scope, { workerScriptUrl: new URL('./internal/runtime-support/processing-worker.js', import.meta.url) });
            await host.value({ action: 'import', bytes: new TextEncoder().encode('1').buffer, contentType: 'application/json',
                sourceUri: 'https://example.test/value.json', scopePolicyStamp: 'host-only', limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }).result;
            expect(host.mode).toBe('main-thread');
            await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
            instance.setAttribute('label', 'Fresh fallback publication'); await f.runtime.whenRenderSettled(instance);
            await waitFor(async () => f.coordinator.capture());
            const after = decode(f.coordinator).receipt.nativeRuntimes![0];
            expect(after.runtimeId).not.toBe(before.runtimeId); expect(after.mode).toBe('main-thread');
        } finally { f.dispose(); }
    },
};


export const SourceWorkerGenerationLossPreservesFallback: Story = {
    render: () => '<section aria-label="Source worker generation cleanup"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        const peer = fixture(root, true), scope = createCemDeclarationScope({ document });
        let worker!: Worker;
        const host = cemProcessingHostForScope(scope, { workerScriptUrl: new URL('./internal/runtime-support/processing-worker.js', import.meta.url),
            workerFactory: ({ scriptUrl, name, type }) => { worker = new Worker(scriptUrl, { name, type }); return worker; } });
        const input = () => ({ action: 'prepare' as const, handle: { sessionKey: crypto.randomUUID(), instanceId: 'source', sourceRevision: '1', scopePolicyStamp: 'policy' },
            sources: { kind: 'cem-native-session-import-v1' as const, bytes: new TextEncoder().encode('<data><item/></data>').buffer,
                contentType: 'application/xml' as const, sourceUri: 'https://example.test/source.xml' }, data: {}, select: 'input.children',
            limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } });
        let session: CemNativeCapabilitySession | undefined;
        try {
            const view = await peer.create(source); await peer.runtime.whenRenderSettled(view);
            session = await CemNativeCapabilitySession.prepare(host, input(), () => true);
            expect(session.valid).toBe(true); await waitFor(async () => peer.coordinator.capture());
            worker.dispatchEvent(new ErrorEvent('error', { message: 'source generation lost', cancelable: true }));
            await session.release(); expect(session.valid).toBe(false); expect(host.mode).toBe('main-thread');
            await expect(host.nativeSession({ action: 'view', handle: session.handle, expression: 'input' }).result).rejects.toThrow('fresh session');
            await expect(peer.coordinator.capture()).rejects.toThrow('unavailable');
            session = await CemNativeCapabilitySession.prepare(host, input(), () => true);
            expect(session.valid).toBe(true); await session.release();
            await host.dispose({}).result; scope.dispose();
            await waitFor(async () => peer.coordinator.capture());
            expect(peer.coordinator.current()!.receipt.nativeRuntimes![0].mode).toBe('main-thread');
        } finally { await session?.release(); await host.dispose({}).result; scope.dispose(); peer.dispose(); }
    },
};

/** Packaged runtime in a disposable realm: sticky pressure must never poison
 * the runner's shared fallback module or any user's saved workspace. */
async function isolatedNativePressure(base: string, fallback: boolean, load: (url: string) => Promise<any>, retirement?: 'success' | 'unmanaged' | 'stale'): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, native, domains, hosts] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href),
        load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href),
        load(`${support}vendor/cem_ql.js`),
        load(`${support}checkpoint-domain.js`),
        load(`${support}processing-host-runtime.js`),
    ]);
    const check = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
    await native.default();
    const original = JSON.parse(native.runtimeMemoryStatus()).config;
    let worker: Worker | undefined, blob: string | undefined;
    let terminated = 0; let invalidate: (() => void) | undefined;
    // Only this trusted fixture configures the worker's native budget. Normal
    // production requests and authored CEM data cannot configure native heaps.
    const workerFactory = () => {
        if (fallback) throw new Error('isolated pressure fallback');
        blob = URL.createObjectURL(new Blob([`
            import * as native from ${JSON.stringify(`${support}vendor/cem_ql.js`)};
            await native.default();
            ${retirement === 'unmanaged' ? "native.compileTemplate('{p | unmanaged}', '[]');" : ''}
            self.addEventListener('message', event => {
                if (!event.data.fixturePressure) return;
                native.configureRuntimeMemoryBudget(JSON.stringify({ ...JSON.parse(native.runtimeMemoryStatus()).config, softLimitBytes: 1 }));
                event.data.port.postMessage('configured');
            });
            await import(${JSON.stringify(`${support}processing-worker.js`)});
        `], { type: 'text/javascript' }));
        worker = new Worker(blob, { type: 'module' });
        const terminate = worker.terminate.bind(worker);
        worker.terminate = () => { terminated++; terminate(); };
        worker.addEventListener('message', event => {
            if (retirement === 'stale' && event.data?.protocol === 'cem-rendering-retirement-v2'
                && event.data.direction === 'response' && event.data.action === 'prepare' && event.data.ok) invalidate?.();
        });
        return worker;
    };
    const scope = createCemDeclarationScope({ document });
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1,
        policyStamp: 'private', allowOwner: () => true, seal: (candidate: string, receipt: string) => native.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: workerFactory,
        httpResourcePolicy: { allowCrossOrigin: true },
        loadHttpResource: async (request: { resolvedUrl: string }) => ({
            response: { url: request.resolvedUrl, status: 200, statusText: 'OK', ok: true, redirected: false,
                headers: { 'content-type': 'application/xml' }, contentType: 'application/xml' },
            body: (async function* () { yield new TextEncoder().encode('<catalog><entry>Portable source</entry></catalog>'); })(),
        }),
        processingPoolPolicy: { workerCount: 1, maxWorkers: 1, queueSize: 32 } });
    const host = hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory,
        poolPolicy: { workerCount: 1, maxWorkers: 1, queueSize: 32 } });
    try {
        const declaration = document.createElement('div'), template = document.createElement('template');
        const tag = `pressure-${crypto.randomUUID()}`; declaration.setAttribute('tag', tag);
        template.type = 'text/cem-ml';
        template.textContent = (retirement ? '{http-request @slice=remote @url="https://example.test/retirement.xml" @content-type="application/xml"}{p | {$datadom.slices.remote.state}}' : '')
            + '{slice @name=typed}{label | Draft {input @name=draft @slice=typed @slice-event=input @slice-value="$target.value"}}{output | {$typed}}';
        declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        const instance = document.createElement(tag); document.body.append(instance); await runtime.whenRenderSettled(instance);
        const input = instance.querySelector('input')!; input.focus(); input.value = 'Preserve Amsterdam draft';
        input.setSelectionRange(4, 12); input.dispatchEvent(new Event('input', { bubbles: true }));
        await runtime.whenRenderSettled(instance);
        for (let i = 0; ; i++) {
            try { await coordinator.capture(); break; }
            catch (error) { if (i >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
        const lastGood = [...coordinator.lastCommitted().bytes].join(',');
        const before = document.activeElement;
        if (retirement) {
            if (fallback) {
                let refused = false;
                try { await coordinator.closeRenderingGeneration(); } catch (error) { refused = String(error).includes('unsupported'); }
                check(refused, 'shared fallback memory acquired physical retirement authority');
                check(coordinator.current(), 'unsupported fallback retirement invalidated a good checkpoint');
                return 'fallback retirement refused';
            }
            const { CemNativeGenerationGroup } = await load(`${support}native-generation.js`);
            const group = retirement === 'success' ? new CemNativeGenerationGroup([coordinator.generationParticipant()]) : undefined;
            const proof = await coordinator.closeRenderingGeneration();
            await coordinator.capture();
            const sealed = [...coordinator.lastCommitted().bytes].join(',');
            invalidate = () => { input.value = 'New input during retirement'; input.dispatchEvent(new Event('input', { bubbles: true })); };
            let result: any, error: unknown;
            try { result = await coordinator.retireRenderingGeneration(proof); } catch (caught) { error = caught; }
            if (retirement === 'success') {
                check(!error && result && !result.replacementAllowed, `worker retirement failed: ${String(error)}`);
                check([...result.checkpoint].join(',') === sealed, 'retired bytes differ from the current complete checkpoint');
                check(new TextDecoder().decode(result.checkpoint).includes('reimport-and-read-again'), 'retirement omitted the retained document source contract');
                check(terminated === 1, 'physical rendering worker was not terminated exactly once');
                const admitted = await group.allocate([result]);
                check(admitted.generations[0].runtimeId !== admitted.generations[0].previousRuntimeId, 'worker reused its old identity');
                const fresh = admitted.generations[0].runtime;
                check(fresh.kind === 'cem-rendering-worker', 'wrong fresh worker runtime');
                const nextScope = createCemDeclarationScope({ document });
                const nextHost = hosts.createFreshCemProcessingHost(nextScope, fresh);
                check(nextHost !== host && nextHost.mode === 'worker' && domains.nativeCheckpointIdentity(nextHost.checkpointClient) === fresh.runtimeId,
                    'fresh processing host did not bind the original new worker');
                let copyRefused = false; try { hosts.createFreshCemProcessingHost(nextScope, { ...fresh }); } catch { copyRefused = true; }
                check(copyRefused, 'copied worker runtime obtained a processing binding');
                const source = { documentKey: crypto.randomUUID(), instanceId: 'fresh-owner', scopePolicyStamp: 'fresh-policy' };
                await nextHost.document({ action: 'retain', handle: source, bytes: new TextEncoder().encode('<data>Fresh source</data>').buffer,
                    contentType: 'application/xml', sourceUri: 'https://example.test/fresh.xml' }).result;
                const compiled = await nextHost.compile({ language: 'cem-ml', producedTag: 'cem-fresh-worker', templateArtifactId: 'fresh-template',
                    registrationIdentity: 'fresh-registration', source: { kind: 'text-chunks-v1', chunks: ['{p | Fresh worker evaluation}'] },
                    sourceRef: { kind: 'inline', value: 'fresh-template' }, resolverIdentity: 'fresh-policy',
                    scopePolicyStamp: 'fresh-policy', sourceMapMode: 'dev' }).result;
                check(compiled.artifact.artifactId === 'fresh-template', 'fresh worker compilation failed');
                await nextHost.document({ action: 'release', handle: source }).result;
                check(host === hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory }),
                    'an original scope lookup retargeted its old host');
                admitted.revoke(); nextScope.dispose();
                let hostRefused = false; try { await nextHost.compile({}).result; } catch { hostRefused = true; }
                check(hostRefused && nextHost.mode === 'worker', 'fresh worker revocation retried on fallback');
                let refusedFresh = false; try { await fresh.request({}); } catch (caught) { refusedFresh = String(caught).includes('closed'); }
                check(refusedFresh, 'revoked worker admitted work');

            } else {
                check(error && terminated === 0, 'unmanaged roots or newer input authorized physical retirement');
                check([...coordinator.lastCommitted().bytes].join(',') === sealed, 'failed retirement lost the host checkpoint');
            }
            check(!domains.nativeCheckpointDrainCurrent(proof), 'old generation retained drain authority');
            check(host.mode === 'worker', 'retirement selected fallback');
            check(input.isConnected && document.activeElement === before, 'retirement replaced edited DOM or focus');
            check(input.value === (retirement === 'stale' ? 'New input during retirement' : 'Preserve Amsterdam draft'), 'retirement lost edited control value');
            if (retirement !== 'stale') check(input.selectionStart === 4 && input.selectionEnd === 12, 'retirement lost selection');
            let refused = false;
            try { await host.value({ action: 'import', bytes: new TextEncoder().encode('{}').buffer, contentType: 'application/json',
                sourceUri: 'https://example.test/retired.json', scopePolicyStamp: 'retired', limits: { maxBytes: 1024, maxValues: 32, maxDepth: 8 } }).result; }
            catch (error) { refused = String(error).includes('retired'); }
            check(refused, 'retired handles admitted new native work');
            return `${retirement} retirement passed`;
        }
        const sessionHandle = { instanceId: runtime.readInstanceSnapshot(instance).instanceId, sessionKey: 'pressure-source',
            scopePolicyStamp: 'pressure', sourceRevision: '1' };
        await host.nativeSession({ action: 'prepare', handle: sessionHandle, data: {}, select: 'input.children',
            sources: { kind: 'cem-native-session-import-v1', bytes: new TextEncoder().encode('<data/>').buffer,
                sourceUri: 'https://example.test/source.xml', contentType: 'application/xml' },
            limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }).result;
        if (fallback) native.configureRuntimeMemoryBudget(JSON.stringify({ ...original, softLimitBytes: 1 }));
        else {
            const channel = new MessageChannel();
            await new Promise<void>((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error('worker pressure setup timeout')), 5000);
                channel.port1.onmessage = () => { clearTimeout(timer); channel.port1.close(); resolve(); };
                worker!.postMessage({ fixturePressure: true, port: channel.port2 }, [channel.port2]);
            });
        }
        let refused = false;
        try { await host.value({ action: 'import', bytes: new TextEncoder().encode('{}').buffer, contentType: 'application/json',
            sourceUri: 'https://example.test/pressure.json', scopePolicyStamp: 'pressure', limits: { maxBytes: 1024, maxValues: 32, maxDepth: 8 } }).result; }
        catch (error) { refused = String(error).includes('cem.runtime.memory.closed'); }
        check(refused, 'new native work was not refused');
        const incomplete = await domains.nativeCheckpointDrain(host.checkpointClient);
        const bindings = new Map([[host.checkpointClient, [runtime.readInstanceSnapshot(instance).instanceId]]]);
        check(!domains.nativeCheckpointClosedCoverage(bindings, [], [incomplete]), 'unknown source session disappeared from coverage');
        await host.nativeSession({ action: 'release', handle: sessionHandle }).result;
        check(!domains.nativeCheckpointDrainCurrent(incomplete), 'cleanup did not fence earlier drain');
        const proof = await domains.nativeCheckpointDrain(host.checkpointClient);
        check(domains.nativeCheckpointDrainCurrent(proof), 'closed generation did not drain');
        check(domains.nativeCheckpointClosedCoverage(bindings, [], [proof])?.length === 1, 'closed client coverage was incomplete');
        check(!domains.nativeCheckpointClosedCoverage(bindings, [], [{ ...proof }]), 'copied drain proof was accepted');
        check(host.mode === (fallback ? 'main-thread' : 'worker'), 'pressure replayed work in fallback');
        check(input.isConnected && input.value === 'Preserve Amsterdam draft' && document.activeElement === before, 'pressure lost edits or focus');
        check(input.selectionStart === 4 && input.selectionEnd === 12, 'pressure lost selection');
        check([...coordinator.lastCommitted().bytes].join(',') === lastGood, 'pressure overwrote last-good bytes');
        await coordinator.capture();
        check(coordinator.current(), 'complete closed runtime cannot checkpoint');
        const closedBytes = [...coordinator.lastCommitted().bytes].join(',');
        input.value = 'New edit after closure'; input.dispatchEvent(new Event('input', { bubbles: true }));
        await runtime.whenRenderSettled(instance);
        check(input.isConnected && input.value === 'New edit after closure', 'refused rendering lost a newer edit');
        check(!coordinator.current(), 'native drain authorized rollback over newer edits');
        let stale = false;
        try { await coordinator.capture(); } catch { stale = true; }
        check(stale && [...coordinator.lastCommitted().bytes].join(',') === closedBytes, 'dirty pressure state replaced last-good bytes');
        await host.dispose({ reason: 'runtime-disposed' }).result;
        check(!domains.nativeCheckpointDrainCurrent(proof), 'disposed generation retained drain authority');
        return fallback ? 'fallback pressure passed' : 'worker pressure passed';
    } finally {
        document.body.replaceChildren(); scope.dispose(); coordinator.dispose();
        if (worker) worker.terminate(); if (blob) URL.revokeObjectURL(blob);
    }
}

export const NativePressureClosureAndDrain: Story = {
    render: () => '<section aria-label="Native pressure closure"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!;
        const base = new URL('../../dist/', import.meta.url).href;
        for (const fallback of [false, true]) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID();
            frame.title = 'Isolated native pressure fixture'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error('isolated pressure fixture timed out')), 15000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer);
                        if (event.data.error) reject(new Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive);
                    stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                frame.srcdoc = `<script type="module">(${isolatedNativePressure.toString()})(${JSON.stringify(base)}, ${fallback}, url => import(url))
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(fallback ? 'fallback pressure passed' : 'worker pressure passed');
            } finally { stop(); frame.remove(); }
        }
    },
};


export const SharedRenderingRetirement: Story = {
    render: () => '<section aria-label="Shared rendering retirement"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!;
        const base = new URL('../../dist/', import.meta.url).href;
        for (const [fallback, mode] of [[false, 'success'], [false, 'unmanaged'], [false, 'stale'], [true, 'success']] as const) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID();
            frame.title = 'Isolated rendering retirement fixture'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error('isolated rendering retirement timed out')), 15000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer);
                        if (event.data.error) reject(new Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive);
                    stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                frame.srcdoc = `<script type="module">(${isolatedNativePressure.toString()})(${JSON.stringify(base)}, ${fallback}, url => import(url), ${JSON.stringify(mode)})
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(fallback ? 'fallback retirement refused' : `${mode} retirement passed`);
            } finally { stop(); frame.remove(); }
        }
    },
};

/** An owned main-thread instance in a disposable realm, independent of the
 * runner's legacy native clients and of any user's workspace storage. */
async function isolatedOwnedFallback(base: string, load: (url: string) => Promise<any>): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const owner = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, hosts, render, query, xpath, legacy] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(`${support}processing-host-runtime.js`), load(`${support}cem-ql-render.js`), load(`${support}cem-ql-query.js`),
        load(`${support}xpath-function-library.js`), load(`${support}vendor/cem_ql.js`),
    ]);
    const check = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
    const refuses = async (operation: () => unknown | Promise<unknown>, code: string) => {
        let failed = false; try { await operation(); } catch (error) { failed = String(error).includes(code); }
        check(failed, `expected refusal: ${code}`);
    };
    await legacy.default();
    const legacyTemplate = JSON.parse(legacy.compileTemplate('{p | Legacy heap remains independent}', '[]')).artifactId;
    const count = (inventory: string, name: string) => JSON.parse(inventory).registries.find((entry: { name: string }) => entry.name === name).live;
    check(count(legacy.commandNativeResourceInventory(), 'templates') === 1, 'legacy template missing');
    await render.ensureRuntimeReady();
    check(count(render.renderingNativeResourceInventory(), 'templates') === 0, 'owned helper used the legacy heap');
    const result = await query.evaluateCemQlQuery('1 + 1'); check(result.items[0].value === 2, 'owned query failed');
    const libraries = new xpath.CemXPathFunctionLibraries();
    const library = await xpath.identifyXPathFunctionLibrary(`@doc cem-ml 1
@ns t = "https://cem.dev/ns/transform/cem/1"
@default t
{module | {function @name=value.text @visibility=public @returns=string |
{param @name=node @type=any @required=true}
{body | {xpath @context=node @sequence-type="xs:string" | {expression | string(.)}}}}}`, 'https://example.test/owned.cemt', 'owned');
    const libraryLease = await libraries.acquire(library);
    check(count(render.renderingNativeResourceInventory(), 'xpath-companions') === 1, 'XPath helper was not in the owned generation');
    check(count(legacy.commandNativeResourceInventory(), 'xpath-companions') === 0, 'XPath helper changed the legacy generation');
    await refuses(() => generation.disposeEmpty([owner]), 'peers'); libraryLease.release(); libraries.dispose();
    const scope = createCemDeclarationScope({ document });
    const workerFactory = () => { throw new Error('owned fallback fixture'); };
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `declaration-${crypto.randomUUID()}`, processingWorkerFactory: workerFactory });
    const host = hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory });
    try {
        const declaration = document.createElement('div'), template = document.createElement('template'), tag = `owned-${crypto.randomUUID()}`;
        declaration.setAttribute('tag', tag); template.type = 'text/cem-ml';
        template.textContent = '{label | Draft {input @value="Preserve owned draft"}}'; declaration.append(template);
        document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const instance = document.createElement(tag); document.body.append(instance); await runtime.whenRenderSettled(instance);
        const input = instance.querySelector('input')!; input.value = 'Edited owned fallback'; input.focus(); input.setSelectionRange(1, 6);
        check(host.mode === 'main-thread', 'fixture did not use fallback');
        check(count(render.renderingNativeResourceInventory(), 'templates') > 0, 'render helper used another heap');
        await refuses(() => generation.disposeEmpty([owner]), 'peers');
        scope.dispose(); await host.dispose({ reason: 'runtime-disposed' }).result;
        const extra = generation.claimOwnership();
        await refuses(() => generation.disposeEmpty([{ ...owner }, extra]), 'ownership'); generation.releaseOwnership(extra);
        const alias = binding.cemQlVersion;
        const disposed = await generation.disposeEmpty([owner]);
        check(disposed.releasedOwnedReferences && !disposed.replacementAllowed, 'owned disposal did not finish');
        await refuses(() => alias(), 'retired'); await refuses(() => render.ensureRuntimeReady(), 'retired');
        check(!render.isRuntimeReady(), 'disposed readiness was retained');
        check(input.isConnected && input.value === 'Edited owned fallback' && document.activeElement === input, 'disposal replaced edited DOM or focus');
        check(input.selectionStart === 1 && input.selectionEnd === 6, 'disposal lost selection');
        check(legacy.disposeTemplate(legacyTemplate), 'owned disposal touched the legacy heap');
        const fresh = JSON.parse(legacy.compileTemplate('{p | Legacy still works}', '[]')).artifactId;
        check(fresh > 0, 'owned disposal closed the legacy heap'); legacy.disposeTemplate(fresh);
        return 'owned fallback generation passed';
    } finally { scope.dispose(); document.body.replaceChildren(); }
}

export const OwnedFallbackGenerationAndOwnership: Story = {
    render: () => '<section aria-label="Owned fallback generation"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!, frame = document.createElement('iframe'), id = crypto.randomUUID();
        frame.title = 'Isolated owned fallback fixture'; root.append(frame);
        const base = new URL('../../dist/', import.meta.url).href; let stop = () => undefined;
        try {
            const completed = new Promise<string>((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error('owned fallback fixture timed out')), 15000);
                const receive = (event: MessageEvent) => {
                    if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                    clearTimeout(timer); if (event.data.error) reject(new Error(event.data.error)); else resolve(event.data.result);
                };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            // Vitest instruments lazy imports in served modules, including
            // modules loaded by this otherwise independent iframe realm.
            const importHook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${importHook}(${isolatedOwnedFallback.toString()})(${JSON.stringify(base)}, url => import(url))
                .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                    error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
            expect(await completed).toBe('owned fallback generation passed');
        } finally { stop(); frame.remove(); }
    },
};

async function isolatedActiveFallback(base: string, load: (url: string) => Promise<any>, scenario: string, commandUrl: string): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const owner = generation.claimOwnership(), extra = generation.claimOwnership();
    const { CemNativeGenerationGroup } = await load(`${support}native-generation.js`);
    const commands = scenario === 'success' ? await load(commandUrl) : undefined;
    const commandClient = commands ? await commands.createBrowserCommandServiceClient({ host: {
        currentRevision: ({ project }: any) => ({ project, resourceVersions: {} }),
        readResource: () => { throw new Error('unexpected read'); }, prepareWrite: () => { throw new Error('unexpected write'); },
        commitWrite: () => { throw new Error('unexpected commit'); }, rollbackWrite: () => undefined,
    } }) : undefined;
    const group = commandClient ? new CemNativeGenerationGroup([generation.generationParticipant(), commandClient.generationParticipant()]) : undefined;

    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, hosts, legacy] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(`${support}processing-host-runtime.js`), load(`${support}vendor/cem_ql.js`),
    ]);
    const check = (condition: unknown, message: string) => { if (!condition) throw new Error(message); };
    const refuses = async (operation: () => unknown | Promise<unknown>, code?: string) => {
        let failed = false; try { await operation(); } catch (error) { failed = !code || String(error).includes(code); }
        check(failed, `expected refusal: ${code ?? scenario}`);
    };
    await legacy.default();
    const legacyTemplate = JSON.parse(legacy.compileTemplate('{p | Independent legacy heap}', '[]')).artifactId;
    const scope = createCemDeclarationScope({ document }), workerFactory = () => { throw new Error('owned active fallback'); };
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => legacy.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: workerFactory,
        httpResourcePolicy: { allowCrossOrigin: true }, loadHttpResource: async (request: { resolvedUrl: string }) => ({
            response: { url: request.resolvedUrl, status: 200, statusText: 'OK', ok: true, redirected: false,
                headers: { 'content-type': 'application/xml' }, contentType: 'application/xml' },
            body: (async function* () { yield new TextEncoder().encode('<catalog><entry>Owned portable source</entry></catalog>'); })(),
        }) });
    const host = hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory });
    const peerScope = createCemDeclarationScope({ document });
    const peerRuntime = new CemElementRuntime({ declarationScope: peerScope, declarationTag: `declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: workerFactory });
    try {
        const peerDeclaration = document.createElement('div'), peerTemplate = document.createElement('template'), peerTag = `peer-${crypto.randomUUID()}`;
        peerDeclaration.setAttribute('tag', peerTag); peerTemplate.type = 'text/cem-ml'; peerTemplate.textContent = '{p | Another covered fallback owner}';
        peerDeclaration.append(peerTemplate); document.body.append(peerDeclaration); peerRuntime.registerDeclaration(peerDeclaration);
        await peerRuntime.whenDeclarationSettled(peerDeclaration);
        const peer = document.createElement(peerTag); document.body.append(peer); await peerRuntime.whenRenderSettled(peer);
        const declaration = document.createElement('div'), template = document.createElement('template'), tag = `active-${crypto.randomUUID()}`;
        declaration.setAttribute('tag', tag); template.type = 'text/cem-ml';
        template.textContent = '{style | ``` :scope { color: inherit; } ```}{http-request @slice=remote @url="https://example.test/active.xml" @content-type="application/xml"}'
            + '{p | {$datadom.slices.remote.state}}{slice @name=typed}{label | Draft {input @name=draft @slice=typed @slice-event=input @slice-value="$target.value"}}{output | {$typed}}';
        declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const instance = document.createElement(tag); document.body.append(instance); await runtime.whenRenderSettled(instance);
        const input = instance.querySelector('input')!; input.focus(); input.value = 'Owned Amsterdam draft'; input.setSelectionRange(2, 9); input.dispatchEvent(new Event('input', { bubbles: true }));
        await runtime.whenRenderSettled(instance);
        for (let attempt = 0; ; attempt++) {
            try { await coordinator.capture(); break; }
            catch (error) { if (attempt >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
        check(instance.textContent?.includes('loaded'), 'HTTP source did not settle');
        check(coordinator.lastCommitted().receipt.owners.length === 2 && host.mode === 'main-thread', 'fallback peer was not covered');
        const styles = [...document.querySelectorAll('style')];
        check(styles.length > 0, 'native stylesheet was not installed');
        const consent = generation.retirementConsent([owner, extra]);
        await refuses(() => coordinator.closeRenderingGeneration(5000, { ...consent }), 'ownership');
        if (scenario === 'unmanaged') binding.compileTemplate('{p | Unmanaged owned root}', '[]');
        const proof = await coordinator.closeRenderingGeneration(5000, consent);
        await coordinator.capture();
        const bytes = coordinator.lastCommitted().bytes, before = [...bytes].join(',');
        if (scenario === 'ownership') generation.releaseOwnership(extra);
        if (scenario === 'input') {
            input.value = 'Newer unsaved owned draft'; input.dispatchEvent(new Event('input', { bubbles: true }));
            await runtime.whenRenderSettled(instance); input.focus(); input.setSelectionRange(2, 9);
        }
        if (scenario === 'success') {
            const id = coordinator.lastCommitted().receipt.owners[0].instanceId;
            const operation = coordinator.operation(id); await coordinator.capture();
            await refuses(() => coordinator.retireRenderingGeneration(proof, 5000, consent), 'operations.unknown');
            check(binding.nativeRuntimeUsable(), 'unknown outcome released the generation');
            operation.acknowledge(); await coordinator.capture();
            const current = coordinator.lastCommitted().bytes;
            const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
            check([...retired.checkpoint].join(',') === [...current].join(',') && !retired.replacementAllowed, 'checkpoint/journal bytes were lost');
            check(new TextDecoder().decode(retired.checkpoint).includes('reimport-and-read-again'), 'portable HTTP source policy was omitted');
            check(!binding.nativeRuntimeUsable() && !coordinator.current(), 'retired fallback still has authority');
            check(coordinator.lastCommitted(), 'retirement discarded last-good host bytes');
            await refuses(() => binding.cemQlVersion(), 'retired');
            await refuses(() => generation.ready(), 'retired');
            const commandOwner = commandClient.claimNativeEmbedding();
            const commandDrain = await commandClient.closeNativeAdmission([commandOwner]);
            const commandRetired = await commandClient.retireNativeGeneration(commandDrain, [commandOwner], {
                current: () => true, retain: () => new Uint8Array(retired.checkpoint),
            });
            await refuses(() => group.allocate([retired]), 'coverage');
            const admitted = await group.allocate([commandRetired, retired]);
            const freshCommand = admitted.generations[1].runtime;
            const freshOwner = freshCommand.claimNativeEmbedding(); freshCommand.releaseNativeEmbedding(freshOwner);
            await refuses(() => commandClient.claimNativeEmbedding(), 'closed');
            const fresh = admitted.generations[0].runtime;
            check(fresh.runtimeId !== generation.runtimeId && fresh.kind === 'cem-fallback', 'fresh fallback reused old identity');
            const template = JSON.parse(fresh.invoke('compileTemplate', ['{p | Fresh owned binding}', '[]'])).artifactId;
            check(fresh.invoke('disposeTemplate', [template]), 'fresh fallback did not execute independently');
            await refuses(() => binding.cemQlVersion(), 'retired');
            admitted.revoke(); await refuses(() => fresh.invoke('cemQlVersion', []), 'closed');
            await refuses(() => freshCommand.claimNativeEmbedding(), 'closed');

        } else {
            await refuses(() => coordinator.retireRenderingGeneration(proof, 5000, consent));
            check([...coordinator.lastCommitted().bytes].join(',') === before, 'failure replaced host checkpoint bytes');
            check(binding.nativeRuntimeUsable() === (scenario !== 'unmanaged'), 'incorrect failure fencing');
        }
        check(styles.every(style => style.isConnected), 'retirement removed installed stylesheets');
        check(input.isConnected && document.activeElement === input && input.selectionStart === 2 && input.selectionEnd === 9, 'retirement lost DOM/focus/selection');
        check(input.value === (scenario === 'input' ? 'Newer unsaved owned draft' : 'Owned Amsterdam draft'), 'retirement lost edits');
        check(legacy.disposeTemplate(legacyTemplate), 'owned retirement affected legacy memory');
        const fresh = JSON.parse(legacy.compileTemplate('{p | Legacy remains open}', '[]')).artifactId; legacy.disposeTemplate(fresh);
        return `${scenario} active fallback passed`;
    } finally { await commandClient?.close(); scope.dispose(); peerScope.dispose(); coordinator.dispose(); document.body.replaceChildren(); }
}

export const ActiveFallbackRetirement: Story = {
    render: () => '<section aria-label="Active fallback retirement"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
        for (const scenario of ['success', 'unmanaged', 'ownership', 'input']) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated active fallback retirement'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error(`active fallback timed out: ${scenario}`)), 15000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer); if (event.data.error) reject(new Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
                frame.srcdoc = `<script type="module">${hook}(${isolatedActiveFallback.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify(new URL('../../../cem-ml-cli-npm/dist/browser-commands.js', import.meta.url).href)})
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(`${scenario} active fallback passed`);
            } finally { stop(); frame.remove(); }
        }
    },
};

/** Isolated trusted-host adapter contract: deliberately not a built-in DCE
 * adapter or automatic Studio recovery. Native control DTOs remain named DTOs;
 * the original island is reimported natively, never converted to a JS AST. */
async function isolatedOwnerResume(base: string, load: (url: string) => Promise<any>, scenario: string): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const embedding = generation.claimOwnership();
    const domains = await load(`${support}checkpoint-domain.js`), domain = domains.cemMainThreadCheckpointDomain;
    const { CemNativeGenerationGroup } = await load(`${support}native-generation.js`);
    const { CemCheckpointPublicationCoordinator } = await load(new URL('lib/checkpoint-publication.js', base).href);
    const { resumeCemCheckpointOwners } = await load(new URL('lib/checkpoint-resume.js', base).href);
    const { prepareCemCheckpointProcessing } = await load(new URL('lib/checkpoint-processing.js', base).href);
    const { createCemDeclarationScope } = await load(new URL('lib/declaration-scope.js', base).href);
    const { captureCheckpointControls } = await load(new URL('lib/checkpoint-controls.js', base).href);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const input = document.createElement('input'); input.setAttribute('data-cem-render-node-id', 'draft.1');
    const tree = document.createElement('section'); document.body.append(input, tree);
    input.value = 'Unsaved Amsterdam é😀'; input.focus(); input.setSelectionRange(2, 9, 'backward');
    const controls = binding.validateCheckpointControls(JSON.stringify(captureCheckpointControls([input])));
    const state = binding.validateCheckpointRuntime(JSON.stringify({ version: 'cem-checkpoint-runtime/1',
        capability: { kind: 'tree-view', focusValue: 'samples', typeahead: 's', typeaheadAt: 1 },
        resources: [{ name: 'catalog', kind: 'http', disposition: 'reimport-and-read-again', revision: 2, cursor: 0, live: false, state: 'loaded',
            url: 'https://example.test/catalog.xml', method: 'GET', document: { base64: btoa('<catalog><entry>Portable source</entry></catalog>'),
                contentType: 'application/xml', sourceUri: 'https://example.test/catalog.xml', digest: null } }],
        writers: [{ index: 0, trigger: 'saved:1', implicit: false }], writeDisposition: 'suppress-until-new-input' }));
    const bytes = new TextEncoder().encode('<catalog><entry>Portable source</entry></catalog>');
    const documentHandle = binding.retainCemDocument(bytes, 'application/xml', 'https://example.test/catalog.xml');
    const client = domain.client(); domain.retain('document', documentHandle); domain.adopt('document', documentHandle, client);
    domains.nativeCheckpointRetirementCleanup(client, () => { binding.disposeCemDocument(documentHandle); domain.release('document', documentHandle); });
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const contexts: any[] = [], discarded: string[] = [];
    // One inert source capsule per owner; no projection or operation callback
    // is serialized. Fixture controls/resources use the native named validators.
    const encode = (text: string) => btoa(String.fromCharCode(...new TextEncoder().encode(text)));
    const decode = (text: string) => new TextDecoder().decode(Uint8Array.from(atob(text), c => c.charCodeAt(0)));
    const island = `<template controls="${encode(controls)}" runtime="${encode(state)}"></template>`;
    let accepted = 0;
    const register = (id: string, host: HTMLElement) => coordinator.register(id, () => island, () => true, 0, () => [], {
        host, nativeClient: client, resolve: () => undefined,
        resume: { witness: () => {
            const value = input.value, start = input.selectionStart, end = input.selectionEnd;
            return () => input.isConnected && input.value === value && input.selectionStart === start && input.selectionEnd === end;
        }, prepare: async (context: any) => {
            contexts.push(context); check(!context.active(), 'prepared owner became active early');
            const envelope = document.createElement('template'); envelope.innerHTML = context.island;
            const source = envelope.content.firstElementChild;
            if (!source) throw Error('missing source capsule');
            const scope = createCemDeclarationScope({ document });
            let copiedRefused = false;
            const { createFreshCemProcessingHost } = await load(`${support}processing-host-runtime.js`);
            try { createFreshCemProcessingHost(scope, { ...context.runtime }); } catch { copiedRefused = true; }
            check(copiedRefused, 'copied native runtime obtained a processing binding');
            const prepared = await prepareCemCheckpointProcessing(context, {
                scope, sourceUri: 'https://example.test/owner', scopePolicyStamp: 'fresh-policy',
                controls: decode(source.getAttribute('controls') ?? ''), runtime: decode(source.getAttribute('runtime') ?? ''),
                acceptedEventSequence: () => accepted,
                allowSource: (resource: any) => resource.url === 'https://example.test/catalog.xml' && resource.method === 'GET',
                compilations: [{ language: 'cem-ml', producedTag: 'cem-resumed', templateArtifactId: 'resumed-template',
                    registrationIdentity: 'resumed-registration', hostBindings: ['label', 'datadom'], source: { kind: 'text-chunks-v1', chunks: ['{p | {$label}}{output | {$datadom.slices.catalog.data.children.children.children.value}}'] },
                    sourceRef: { kind: 'inline', value: 'resumed-template' }, resolverIdentity: 'fresh-policy',
                    scopePolicyStamp: 'fresh-policy', sourceMapMode: 'dev' }],
            });
            let inactive = false; try { void prepared.owner.host; } catch { inactive = true; }
            check(inactive, 'processing host exposed before complete owner admission');
            if (scenario === 'newer-input' && id === 'tree') input.value = 'Newer property-only draft';
            return { ...prepared, discard: () => { discarded.push(id); prepared.discard(); scope.dispose(); } };
        } },
    });
    const a = register('draft', input), b = register('tree', tree);
    a.published({ instanceId: 'draft', declarationIdentity: 'draft:1', dataRevision: '2' });
    b.published({ instanceId: 'tree', declarationIdentity: 'tree:1', dataRevision: '3' });
    const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
    const consent = generation.retirementConsent([embedding]);
    const proof = await coordinator.closeRenderingGeneration(5000, consent); await coordinator.capture();
    const ticket = coordinator.prepareResume(), retained = coordinator.lastCommitted().bytes;
    const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
    const admission = await group.allocate([retired]);
    try {
        if (scenario === 'newer-input') {
            let refused = false; try { await resumeCemCheckpointOwners(admission, [ticket]); } catch (error) { refused = String(error).includes('stale'); }
            check(refused && discarded.length === 2, 'newer input did not discard the complete resume');
            check(contexts.every(context => !context.active()), 'failed resume admitted an owner');
        } else {
            const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
            check(contexts.every(context => context.active()), 'complete owners did not resume together');
            for (const owner of resumed.owners) {
                const value = owner.owner;
                check(value.runtimeState.capability.focusValue === 'samples', 'widget state was lost');
                check(value.sources.length === 1 && value.runtimeState.writers[0].trigger === 'saved:1', 'source import or writer intent was lost');
                check(!value.consumeWrite() && !value.consumeWrite(0, 'saved:2') && !value.consumeWrite(7, 'new'), 'first evaluation replayed a write');
                const compiled = await value.host.compile({ language: 'cem-ml', producedTag: 'cem-resumed', templateArtifactId: 'resumed-template',
                    registrationIdentity: 'resumed-registration', hostBindings: ['label', 'datadom'], source: { kind: 'text-chunks-v1', chunks: ['{p | {$label}}{output | {$datadom.slices.catalog.data.children.children.children.value}}'] },
                    sourceRef: { kind: 'inline', value: 'resumed-template' }, resolverIdentity: 'fresh-policy',
                    scopePolicyStamp: 'fresh-policy', sourceMapMode: 'dev' }).result;
                const snapshot = { instanceId: owner.instanceId, producedTag: 'cem-resumed', declarationTag: 'cem-element',
                    templateArtifactId: 'resumed-template', dataRevision: 'fresh:1', outputTarget: 'light-dom', scopePolicyStamp: 'fresh-policy',
                    privacyPolicyStamp: 'private', sourceMapMode: 'dev', hostAttributes: {}, dataset: {}, slices: {}, validationState: {}, eventPayloads: {},
                    payload: { roots: [], byKey: {}, choices: [], options: [], data: [], dataByValue: {}, optionsByValue: {}, elementsByAttribute: {}, slots: {}, text: '' } };
                const rendered = await value.host.renderDiff({ artifact: compiled.artifact, revision: {
                    instanceId: owner.instanceId, templateArtifactId: 'resumed-template', dataRevision: 'fresh:1', outputTarget: 'light-dom', scopePolicyStamp: 'fresh-policy' },
                    snapshot, data: { label: input.value, datadom: { slices: { catalog: { state: 'loaded', data: null } } } }, scopeUid: 'resumed-scope', documents: value.sources.map((source: any) => ({ slice: source.name, handle: source.handle })) }).result;
                check(JSON.stringify(rendered).includes('Unsaved Amsterdam') && JSON.stringify(rendered).includes('Portable source'), `fresh engine did not evaluate with restored inputs: ${JSON.stringify(rendered)}`);
            }
            accepted++;
            for (const owner of resumed.owners) {
                check(!owner.owner.consumeWrite(0, 'saved:1') && owner.owner.consumeWrite(0, 'saved:2'), 'new input lost consumed token suppression');
                check(owner.owner.consumeWrite() && owner.owner.consumeWrite(7, 'new'), 'new input did not admit new writes');
            }
            resumed.revoke(); check(discarded.length === 2 && contexts.every(context => !context.active()), 'revocation left owners live');
        }
        check(!binding.nativeRuntimeUsable() && retained.length > 0 && coordinator.lastCommitted(), 'old authority revived or host bytes were lost');
        check(input.isConnected && document.activeElement === input, 'resume changed live DOM or focus');
        if (scenario === 'success') check(input.value === 'Unsaved Amsterdam é😀' && input.selectionStart === 2 && input.selectionEnd === 9, 'resume lost edits or selection');
        else check(input.value === 'Newer property-only draft', 'failed resume rolled back a newer edit');
        return `${scenario} owner resume passed`;
    } finally { admission.revoke(); coordinator.dispose(); document.body.replaceChildren(); }
}
export const FreshOwnerResume: Story = {
    render: () => '<section aria-label="Fresh owner resume"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section'), base = new URL('../../dist/', import.meta.url).href;
        if (!root) throw Error('missing fresh owner resume fixture');
        for (const scenario of ['success', 'newer-input']) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated fresh owner resume'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error(`owner resume timed out: ${scenario}`)), 15000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer); if (event.data.error) reject(new Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
                frame.srcdoc = `<script type="module">${hook}(${isolatedOwnerResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)})
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(`${scenario} owner resume passed`);
            } finally { stop(); frame.remove(); }
        }
    },
};

/** Exercise production semantic adapters in independent physical generations. */
async function isolatedBuiltinResume(base: string, load: (url: string) => Promise<any>, scenario: string): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const embedding = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, hosts] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href),
        load(`${support}native-generation.js`), load(`${support}processing-host-runtime.js`),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const fallback = scenario !== 'worker', scope = createCemDeclarationScope({ document });
    let loads = 0, alter: (() => void) | undefined;
    const factory = () => { if (fallback) throw Error('owned fallback fixture'); return new Worker(`${support}processing-worker.js`, { type: 'module' }); };
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: factory, httpResourcePolicy: { allowCrossOrigin: true },
        resolveResourceUrl: (request: any) => { alter?.(); return { authoredUrl: request.authoredUrl, resolvedUrl: new URL(request.authoredUrl, request.baseUrl).href,
            resolverIdentity: 'fixture', resourcePolicyStamp: scenario === 'policy-change' && alter ? 'changed-policy' : 'fixture-policy' }; },
        loadHttpResource: async (request: any) => { loads++; return {
            response: { url: request.resolvedUrl, status: 200, statusText: 'OK', ok: true, redirected: false,
                headers: { 'content-type': 'application/xml' }, contentType: 'application/xml' },
            body: (async function* () { yield new TextEncoder().encode('<catalog><entry>Portable Amsterdam source</entry></catalog>'); })(),
        }; } });
    const host = hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory: factory });
    let admission: any, stage = 'create';
    const capture = async () => {
        for (let attempt = 0; ; attempt++) {
            try { return await coordinator.capture(); }
            catch (error) { if (attempt >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
    };
    try {
        const declaration = document.createElement('div'), template = document.createElement('template'), tag = `builtin-${crypto.randomUUID()}`;
        declaration.setAttribute('tag', tag); template.type = 'text/cem-ml';
        template.setAttribute('xpath-functions', new URL('../demo/http-data.cemt', base).href);
        template.textContent = '{style | ``` :scope { color: inherit; } ```}{attribute @name=label | Before}'
            + '{attribute @name=source | https://example.test/data.xml}{http-request @slice=remote @url="{$source}" @content-type="application/xml"}'
            + '{slice @name=typed}{label | Draft {input @name=draft @slice=typed @slice-event=input @slice-value="$target.value"}}'
            + `{p | {$label}}{output | {$typed}}{p | {$datadom.slices.remote.state}}{cem:if @test='datadom.slices.remote.state == "loaded"' | {cem:for-each @select='native:call("http.rows", datadom.slices.remote.data)' @as=entry | {output | {$native:call("http.text", entry)}}}}`;
        declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const instances = [document.createElement(tag), document.createElement(tag)];
        for (const element of instances) {
            const payload = document.createElement('template'); payload.innerHTML = '<input disabled value="inert payload"><span>Text&nbsp;&amp;é😀</span>'; element.append(payload);
        }
        document.body.append(...instances);
        for (const instance of instances) await runtime.whenRenderSettled(instance);
        const instance = instances[0], input = instance.querySelector('input')!;
        check(input, `missing input ${JSON.stringify(runtime.diagnosticsFor(declaration))} ${JSON.stringify(runtime.diagnosticsFor(instance))}`);
        input.focus(); input.value = 'Unsaved Amsterdam é😀'; input.setSelectionRange(2, 9, 'backward'); input.dispatchEvent(new Event('input', { bubbles: true }));
        await runtime.whenRenderSettled(instance); await capture();
        check(instance.textContent?.includes('Portable Amsterdam source'), `missing source: ${instance.textContent} ${JSON.stringify(runtime.diagnosticsFor(instance))}`);
        const styles = [...document.querySelectorAll('style')], loadCount = loads, diagnosticCounts = instances.map(element => runtime.diagnosticsFor(element).length);
        const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        stage = 'close'; const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture();
        stage = 'ticket'; const ticket = coordinator.prepareResume(), before = coordinator.lastCommitted();
        stage = 'retire'; const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
        stage = 'allocate'; admission = await group.allocate([retired]);
        if (scenario === 'newer-input') alter = () => { input.value = 'Newer property-only draft'; };
        if (scenario === 'declaration-change') alter = () => { template.textContent += ' '; };
        if (scenario === 'policy-change') alter = () => undefined;
        if (['newer-input', 'declaration-change', 'policy-change'].includes(scenario)) {
            let refusal = ''; try { await resumeCemCheckpointOwners(admission, [ticket]); } catch (error) { refusal = String(error); }
            check(/stale|source-policy/.test(refusal) && input.value === (scenario === 'newer-input' ? 'Newer property-only draft' : 'Unsaved Amsterdam é😀'), `changed host authority was not preserved/refused: ${refusal}, value=${input.value}`);
            check(coordinator.lastCommitted().bytes.length === before.bytes.length, 'failed resume discarded last-good checkpoint');
            return `${scenario} built-in resume passed`;
        }
        stage = 'prepare'; const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
        stage = 'activate'; for (const owner of resumed.owners) await owner.owner.resume();
        check(!instances.some((element, index) => runtime.diagnosticsFor(element).slice(diagnosticCounts[index]).some((entry: any) => entry.severity === 'error')), `activation diagnostics: ${JSON.stringify(instances.map(element => runtime.diagnosticsFor(element)))}`);
        await capture();
        check(loads === loadCount, 'resume refetched a source');
        check(instance.querySelector('input') === input && document.activeElement === input && input.value === 'Unsaved Amsterdam é😀'
            && input.selectionStart === 2 && input.selectionEnd === 9 && input.selectionDirection === 'backward', 'resume lost retained control/focus/selection');
        check(instance.textContent?.includes('Unsaved Amsterdam é😀') && instance.textContent?.includes('Portable Amsterdam source'), 'fresh evaluation lost canonical state/source');
        check(styles.every(style => style.isConnected), 'resume replaced installed styles');
        check(coordinator.lastCommitted().receipt.owners.every((owner: any, index: number) => owner.acceptedEventSequence === before.receipt.owners[index].acceptedEventSequence), 'activation manufactured user input');
        input.value = 'Property-only retained'; input.setSelectionRange(1, 7, 'forward');
        instance.setAttribute('label', 'Fresh binding'); await runtime.whenRenderSettled(instance); await capture();
        check(instance.textContent?.includes('Fresh binding') && instance.querySelector('input') === input && input.value === 'Property-only retained'
            && input.selectionStart === 1 && input.selectionEnd === 7, 'fresh attribute rerender lost binding or a property-only edit');
        instance.setAttribute('source', 'https://example.test/refreshed.xml'); await runtime.whenRenderSettled(instance); await capture();
        check(loads === loadCount + 1 && instance.textContent?.includes('Portable Amsterdam source'), 'fresh source refresh did not use renewed native ownership');
        input.value = 'New accepted draft'; input.dispatchEvent(new Event('input', { bubbles: true })); await runtime.whenRenderSettled(instance); await capture();
        check(instance.textContent?.includes('New accepted draft'), 'new input did not evaluate in fresh runtime');
        check(coordinator.lastCommitted().receipt.owners.some((owner: any, index: number) => owner.acceptedEventSequence > before.receipt.owners[index].acceptedEventSequence), 'accepted input counter was not preserved');
        // Native recovery validation/sealing remains available after fresh ordinary
        // admission closes; its read-only work must not spoil the closed proof.
        const fresh = admission.generations[0].runtime;
        const freshEmbedding = fallback ? fresh.claimOwnership() : undefined;
        const nextConsent = fallback ? fresh.retirementConsent([freshEmbedding]) : undefined;
        const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent); await capture();
        coordinator.prepareResume();
        await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent);
        check(instance.querySelector('input') === input && input.value === 'New accepted draft', 'second retirement lost edited DOM');
        return `${scenario} built-in resume passed`;
    } catch (error: any) { throw Error(`${scenario}/${stage}: ${String(error)} ${JSON.stringify(error.diagnostics ?? [...document.body.children].filter(element => element.localName.startsWith('builtin-')).map(element => ({ html: element.outerHTML.slice(0, 150), diagnostics: runtime.diagnosticsFor(element) })))}`, { cause: error }); } finally {
        alter = undefined;
        admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren();
    }
}
export const BuiltInOwnerResume: Story = {
    render: () => '<section aria-label="Built-in owner fresh generation resume"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
        for (const scenario of ['worker', 'fallback', 'newer-input', 'declaration-change', 'policy-change']) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated built-in owner resume'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(Error(`built-in owner resume timed out: ${scenario}`)), 20000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer); if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
                frame.srcdoc = `<script type="module">${hook}(${isolatedBuiltinResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)})
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(`${scenario} built-in resume passed`);
            } finally { stop(); frame.remove(); }
        }
    },
};


export const BuiltInOwnerUnsupportedScopes: Story = {
    render: () => '<section aria-label="Unsupported built-in resume scopes"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        for (const fallback of [false, true]) for (const legacy of [false, true]) {
            const f = fixture(root, fallback), key = `unsupported-${crypto.randomUUID()}`;
            try {
                const plain = await f.create('{p | Covered plain owner}'); await f.runtime.whenRenderSettled(plain);
                const owner = legacy
                    ? await f.create(`{local-storage @slice=draft @key="${key}" @type=json @value='{}'}{p | Unsupported JSON storage owner}`)
                    : await f.create('<p>Legacy DOM-mode owner</p>', 'dom');
                await f.runtime.whenRenderSettled(owner); await waitFor(() => f.coordinator.capture());
                expect(decode(f.coordinator).owners).toHaveLength(2);
                expect(() => f.coordinator.prepareResume()).toThrow('unsupported');
                expect(f.coordinator.current()).toBeDefined();
            } finally { f.dispose(); localStorage.removeItem(key); }
        }
    },
};

/** Keep native editing/paint in the original DOM while replacing the actual heap. */
async function isolatedColoredEditorResume(base: string, load: (url: string) => Promise<any>, scenario: string, source: string): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const embedding = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, hosts] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href),
        load(`${support}native-generation.js`), load(`${support}processing-host-runtime.js`),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const wait = async (predicate: () => unknown) => {
        for (let attempt = 0; !predicate(); attempt++) {
            if (attempt > 200) throw Error('editor condition did not settle');
            await new Promise(resolve => setTimeout(resolve, 10));
        }
    };
    const fallback = scenario !== 'worker', scope = createCemDeclarationScope({ document });
    const factory = () => { if (fallback) throw Error('owned editor fallback'); return new Worker(`${support}processing-worker.js`, { type: 'module' }); };
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `editor-declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: factory });
    const host = hosts.cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory: factory });
    const capture = async () => {
        for (let attempt = 0; ; attempt++) {
            try { return await coordinator.capture(); }
            catch (error) { if (attempt >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
    };
    const painted = (element: HTMLElement): Range[] => [...CSS.highlights.entries()]
        .filter(([name]) => name.startsWith('cem-source-')).flatMap(([, paint]) => [...paint])
        .filter(range => element.contains(range.startContainer));
    let admission: any, releaseOld = () => undefined as void, stage = 'create';
    try {
        const parsed = new DOMParser().parseFromString(source, 'application/xml'), authored = parsed.querySelector('template')!;
        const declaration = document.createElement('div'), template = document.createElement('template'), tag = `colored-${crypto.randomUUID()}`;
        declaration.setAttribute('tag', tag); declaration.setAttribute('capability', 'plaintext-editor'); template.type = 'text/cem-ml';
        template.textContent = (authored as HTMLTemplateElement).content?.textContent || authored.textContent;
        declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        const editor = document.createElement(tag) as any, other = document.createElement(tag) as any;
        const original = '\t<p title="é😀">Amsterdam</p>\r\n\nend';
        for (const [element, value] of [[editor, original], [other, '<b>Independent</b>']]) {
            element.setAttribute('content-type', 'text/html'); element.setAttribute('value', value);
            element.setAttribute('source-id', crypto.randomUUID()); element.setAttribute('selection-request', 'consumed');
            element.setAttribute('selection-start', '0'); element.setAttribute('selection-end', '1');
            document.body.append(element); await runtime.whenRenderSettled(element);
        }
        other.setAttribute('readonly', ''); await runtime.whenRenderSettled(other);
        const control = editor.querySelector('[part=control]') as any, peerControl = other.querySelector('[part=control]');
        await wait(() => painted(editor).length && painted(other).length);
        const firstPaint = painted(editor), highlight = host.highlight.bind(host);
        let held = false, heldSource = '';
        host.highlight = (input: any) => {
            const job = highlight(input);
            const gate = new Promise<void>(resolve => { releaseOld = resolve; });
            return { ...job, result: job.result.then(async (result: any) => { heldSource = input.source; held = true; await gate; return result; }) };
        };
        control.focus(); control.setSelectionRange(editor.value.length, editor.value.length);
        let inputs = 0; editor.addEventListener('input', () => inputs++);
        check(document.execCommand('insertText', false, '<i>edited</i>'), 'native edit was refused');
        const edited = editor.value, text = control.firstChild;
        check(edited === original + '<i>edited</i>' && inputs > 0, `native source edit was not accepted: ${JSON.stringify({ original, edited, inputs, html: control.innerHTML })}`);
        control.setSelectionRange(11, 14, 'backward'); await wait(() => held);
        check(heldSource === edited && painted(editor).length === 0, 'old paint was not held after native editing');
        await capture();
        // Neither ranges nor native paint job identities belong to the saved island.
        const before = coordinator.lastCommitted(), saved = new TextDecoder().decode(before.bytes);
        check(!saved.includes('syntax.') && !saved.includes('cem-source-name'), 'paint entered the checkpoint');
        const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        stage = 'close'; const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture();
        stage = 'ticket'; const ticket = coordinator.prepareResume();
        stage = 'retire'; const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
        check(painted(editor).length === 0 && painted(other).length === 0, 'retired paint survived');
        stage = 'allocate'; admission = await group.allocate([retired]);
        if (scenario === 'newer-value') editor.value = 'Newer property-only draft';
        if (scenario === 'newer-selection') control.setSelectionRange(0, 2, 'forward');
        if (scenario === 'composition') control.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
        if (['newer-value', 'newer-selection', 'composition'].includes(scenario)) {
            let refusal = ''; try { await resumeCemCheckpointOwners(admission, [ticket]); } catch (error) { refusal = String(error); }
            check(/stale|coverage|ticket/.test(refusal), `changed live editor was not refused: ${refusal}`);
            check(editor.value === (scenario === 'newer-value' ? 'Newer property-only draft' : edited), 'failed resume rewrote live text');
            check(control.isConnected && document.activeElement === control, 'failed resume replaced editor/focus');
            return `${scenario} colored editor resume passed`;
        }
        stage = 'prepare'; const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
        if (scenario === 'late-value') {
            editor.value = 'Newer admitted draft';
            let refusal = ''; try { await resumed.owners[0].owner.resume(); } catch (error) { refusal = String(error); }
            check(refusal.includes('editor-stale') && editor.value === 'Newer admitted draft' && document.activeElement === control,
                `activation overwrote a later live edit: ${refusal}`);
            return `${scenario} colored editor resume passed`;
        }
        const fresh = hosts.createFreshCemProcessingHost(scope, admission.generations[0].runtime), freshHighlight = fresh.highlight.bind(fresh);
        let freshPaint = 0;
        fresh.highlight = (input: any) => { freshPaint++; return freshHighlight(input); };
        stage = 'activate'; const inputCount = inputs;
        for (const owner of resumed.owners) await owner.owner.resume();
        await capture(); await wait(() => painted(editor).length && painted(other).length);
        check(freshPaint >= 2, 'decoration did not use fresh processing');
        check(editor.querySelector('[part=control]') === control && control.firstChild === text && other.querySelector('[part=control]') === peerControl, 'resume replaced native editing DOM');
        check(editor.value === edited && control.textContent === edited && inputs === inputCount, 'resume changed text or manufactured input');
        check(document.activeElement === control && control.selectionStart === 11 && control.selectionEnd === 14 && control.selectionDirection === 'backward', 'resume lost UTF-16 selection/focus or replayed a selection request');
        check(painted(editor).every(range => !firstPaint.includes(range)), 'old ranges were reused');
        check(coordinator.lastCommitted().receipt.owners.every((owner: any, index: number) => owner.acceptedEventSequence === before.receipt.owners[index].acceptedEventSequence), 'resume advanced input/write authority');
        const freshRanges = painted(editor); releaseOld(); await new Promise(resolve => setTimeout(resolve, 100));
        check(painted(editor).every(range => freshRanges.includes(range)), 'late retired decoration replaced fresh ranges');
        check(document.execCommand('undo') && editor.value === original, 'resume destroyed native undo');
        check(document.execCommand('redo') && editor.value === edited, 'resume destroyed native redo');
        await capture();
        check(coordinator.lastCommitted().receipt.owners.some((owner: any, index: number) => owner.acceptedEventSequence > before.receipt.owners[index].acceptedEventSequence), 'new input did not advance fresh authority');
        stage = 'second retirement'; const next = admission.generations[0].runtime, nextEmbedding = fallback ? next.claimOwnership() : undefined;
        const nextConsent = fallback ? next.retirementConsent([nextEmbedding]) : undefined;
        const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent); await capture(); coordinator.prepareResume();
        await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent);
        check(editor.value === edited && control.isConnected && painted(editor).length === 0, 'second retirement lost text or retained paint');
        return `${scenario} colored editor resume passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${error instanceof Error ? error.stack : String(error)}`, { cause: error }); }
    finally { releaseOld(); admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren(); }
}
export const ColoredEditorFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Colored editor fresh runtime resume"></section>',
    play: async ({ canvasElement }) => {
        const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
        for (const scenario of ['worker', 'fallback', 'newer-value', 'newer-selection', 'composition', 'late-value']) {
            const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated colored editor recovery'; root.append(frame);
            let stop = () => undefined;
            try {
                const completed = new Promise<string>((resolve, reject) => {
                    const timer = setTimeout(() => reject(Error(`colored editor resume timed out: ${scenario}`)), 15000);
                    const receive = (event: MessageEvent) => {
                        if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                        clearTimeout(timer); if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result);
                    };
                    window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
                });
                const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
                frame.srcdoc = `<script type="module">${hook}(${isolatedColoredEditorResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify(sourceEditorDeclaration)})
                    .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                        error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
                expect(await completed).toBe(`${scenario} colored editor resume passed`);
            } finally { stop(); frame.remove(); }
        }
    },
};

/** Retain real form owners while replacing their physical native generation. */
async function isolatedFormResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[]): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const embedding = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, hosts, providers] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href),
        load(`${support}native-generation.js`), load(`${support}processing-host-runtime.js`), load(new URL('lib/form-control-capability.js', base).href),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const fallback = scenario !== 'worker', scope = createCemDeclarationScope({ document });
    const factory = () => { if (fallback) throw Error('owned form fallback'); return new Worker(`${support}processing-worker.js`, { type: 'module' }); };
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `form-declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: factory });
    const capture = async () => {
        for (let attempt = 0; ; attempt++) {
            try { return await coordinator.capture(); }
            catch (error) { if (attempt >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
    };
    const refused = async (action: () => unknown, pattern: RegExp) => {
        try { await action(); } catch (error) { check(pattern.test(String(error)), `unexpected refusal: ${String(error)}`); return; }
        throw Error('unsafe form resume was admitted');
    };
    let admission: any, stage = 'create';
    try {
        const form = document.createElement('form'), outside = document.createElement('button');
        document.body.append(form, outside);
        const owners: any[] = [], kinds = ['form-control', 'checkable-control', 'choice-select', 'editable-choice'];
        for (const [index, source] of sources.entries()) {
            const declaration = document.createElement('div'), template = document.createElement('template'), tag = `form-owner-${crypto.randomUUID()}`;
            declaration.setAttribute('tag', tag); declaration.setAttribute('capability', kinds[index]); template.type = 'text/cem-ml';
            template.textContent = new DOMParser().parseFromString(source, 'text/html').querySelector('template')!.content.textContent;
            const sourceOwner = new DOMParser().parseFromString(source, 'text/html').querySelector('cem-element');
            for (const name of ['payload-item', 'payload-group', 'payload-topology']) {
                const value = sourceOwner?.getAttribute(name);
                if (value != null) declaration.setAttribute(name, value);
            }
            declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
            const owner = document.createElement(tag) as any; owner.setAttribute('name', `control-${index}`);
            if (index === 0) { owner.setAttribute('value', 'Default field'); owner.setAttribute('required', ''); owner.setAttribute('value-request', 'consumed'); owner.setAttribute('selection-request', 'consumed'); owner.setAttribute('selection-start', '0'); owner.setAttribute('selection-end', '1'); }
            if (index === 1) { owner.setAttribute('checked', ''); owner.setAttribute('indeterminate', ''); }
            if (index >= 2) {
                const payload = document.createElement('template');
                payload.innerHTML = '<cem-option value="a" selected>Alpha</cem-option><cem-option value="b">Beta</cem-option><cem-option value="c">Gamma</cem-option>';
                owner.append(payload); owner.setAttribute('value-request', 'consumed');
            }
            if (index === 2 && scenario === 'multiple') owner.setAttribute('multiple', '');
            form.append(owner); await runtime.whenRenderSettled(owner); owners.push(owner);
        }
        const [field, checkable, select, editable] = owners;
        const input = field.querySelector('input') as HTMLInputElement, checkbox = checkable.querySelector('input') as HTMLInputElement;
        const editor = editable.querySelector('input') as HTMLInputElement;
        const controls = owners.map(owner => owner.querySelector('[part~=control]'));
        checkbox.checked = false; checkbox.indeterminate = false; select.value = 'b';
        if (scenario === 'multiple') select.selectedValues = ['b', 'c'];
        editor.value = 'Unsaved choice é😀'; editor.dispatchEvent(new InputEvent('input', { bubbles: true }));
        editor.setSelectionRange(2, 8, 'backward'); editable.setAttribute('readonly', '');
        await Promise.all(owners.map(owner => runtime.whenRenderSettled(owner)));
        input.focus(); input.setSelectionRange(input.value.length, input.value.length);
        check(document.execCommand('insertText', false, ' native draft'), 'native form editing failed');
        const provider = providers.getCemEditorProvider(field), lease = provider.lease({});
        check(lease.commit('Committed é😀', { revision: provider.revision }), 'provider commit failed'); lease.release();
        field.setCustomValidity('Review the draft'); input.setSelectionRange(1, 6, 'backward');
        await runtime.whenRenderSettled(field); await capture();
        const before = coordinator.lastCommitted();
        check(before.receipt.owners.length === 4 && JSON.parse(new TextDecoder().decode(before.bytes)).owners.some((owner: any) => owner.island.includes('suppress-once')), 'missing control/suppression checkpoint');
        check(providers.cemFormControlCheckpoint(field)?.valueRequest === 'consumed', 'missing consumed field value request');
        let inputs = 0, changes = 0, trustedChanges = 0; form.addEventListener('input', () => inputs++); form.addEventListener('change', () => changes++);
        document.addEventListener('change', event => { if (event.target === input && event.isTrusted) trustedChanges++; }, true);
        if (scenario === 'composition' || scenario === 'provider') {
            const held = scenario === 'provider' ? provider.lease({}) : undefined;
            if (!held) input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
            await refused(() => coordinator.capture(), /unavailable/); held?.release(); return `${scenario} form resume passed`;
        }
        stage = 'retire'; const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture(); const ticket = coordinator.prepareResume();
        const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
        if (scenario === 'newer-value') input.value = 'Newer property-only draft';
        if (scenario === 'newer-check') checkbox.indeterminate = true;
        admission = await group.allocate([retired]); stage = 'prepare';
        if (scenario.startsWith('newer-')) {
            await refused(() => resumeCemCheckpointOwners(admission, [ticket]), /stale|coverage|ticket/);
            check(scenario === 'newer-value' ? input.value === 'Newer property-only draft' : checkbox.indeterminate, 'refusal overwrote a live edit');
            return `${scenario} form resume passed`;
        }
        const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
        if (scenario.startsWith('late-')) {
            if (scenario === 'late-value') editor.value = 'Late unreported draft';
            if (scenario === 'late-value-request') field.setAttribute('value-request', 'newer-request');
            if (scenario === 'late-composition') input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
            if (scenario === 'late-default') checkable.removeAttribute('checked');
            const held = scenario === 'late-provider' ? provider.lease({}) : undefined;
            await refused(async () => { for (const owner of resumed.owners) await owner.owner.resume(); }, /form-stale|resume.stale/);
            held?.release();
            if (scenario === 'late-value') check(editor.value === 'Late unreported draft', 'activation overwrote late choice edit');
            if (scenario === 'late-value-request') check(input.value === 'Committed é😀' && document.activeElement === input
                && inputs === 0 && changes === 0, 'late request refusal reset the live field or manufactured events');
            return `${scenario} form resume passed`;
        }
        stage = 'activate'; for (const owner of resumed.owners) await owner.owner.resume(); await capture();
        check(owners.every((owner, index) => owner.querySelector('[part~=control]') === controls[index]), 'native control was replaced');
        check(input.value === 'Committed é😀' && document.activeElement === input && input.selectionStart === 1 && input.selectionEnd === 6
            && input.selectionDirection === 'backward', 'field edit/focus/selection was replayed or lost');
        check(field.getAttribute('value-request') === 'consumed' && providers.cemFormControlCheckpoint(field)?.valueRequest === 'consumed',
            'fresh field lost its consumed value request');
        check(!checkbox.checked && !checkbox.indeterminate && checkbox.defaultChecked, 'checkable live/default state was replayed');
        check(select.value === 'b' && editor.value === 'Unsaved choice é😀', 'choice edit or consumed value request was replayed');
        check(editor.readOnly && editor.selectionStart === 2 && editor.selectionEnd === 8 && editor.selectionDirection === 'backward', 'choice readonly/selection state lost');
        if (scenario === 'multiple') check(JSON.stringify(select.selectedValues) === '["b","c"]'
            && JSON.stringify(new FormData(form).getAll('control-2')) === '["b","c"]', 'multiple choice state/submission lost');
        check(field.validationMessage === 'Review the draft' && !field.validity.valid, 'custom validity lost');
        check(new FormData(form).get('control-0') === 'Committed é😀' && new FormData(form).get('control-2') === 'b'
            && new FormData(form).get('control-3') === 'Unsaved choice é😀' && !new FormData(form).has('control-1'), 'fresh form submission incorrect');
        check(inputs === 0 && changes === 0, 'resume manufactured input/change');
        check(coordinator.lastCommitted().receipt.owners.every((owner: any, index: number) => owner.acceptedEventSequence === before.receipt.owners[index].acceptedEventSequence), 'resume advanced input authority');
        field.setAttribute('value-request', 'consumed'); await runtime.whenRenderSettled(field);
        check(input.value === 'Committed é😀' && input.selectionStart === 1 && input.selectionEnd === 6 && input.selectionDirection === 'backward'
            && inputs === 0 && changes === 0, 'repeating the consumed request after resume replayed its authored default');
        stage = 'consumed change'; outside.focus();
        check(trustedChanges === 1 && changes === 0 && !providers.cemFormControlCheckpoint(field)?.changeSuppression,
            'already-consumed trusted native change was not suppressed exactly once');
        input.focus(); input.setSelectionRange(input.value.length, input.value.length); document.execCommand('insertText', false, ' fresh'); outside.focus();
        check(inputs === 1 && changes === 1, 'new native change was suppressed'); await runtime.whenRenderSettled(field); await capture();
        check(coordinator.lastCommitted().receipt.owners.some((owner: any, index: number) => owner.acceptedEventSequence > before.receipt.owners[index].acceptedEventSequence), 'fresh input did not renew publication');
        stage = 'reset'; form.reset(); await Promise.all(owners.map(owner => runtime.whenRenderSettled(owner)));
        check(input.value === 'Default field' && checkbox.checked && !checkbox.indeterminate && select.value === 'a'
            && editable.value === 'a' && editor.value === 'Alpha', 'reset defaults were replaced by checkpoint edits');
        field.setCustomValidity(''); field.setAttribute('disabled', ''); await runtime.whenRenderSettled(field);
        check(!new FormData(form).has('control-0') && input.disabled, 'fresh disabled state not reflected');
        field.removeAttribute('disabled'); await runtime.whenRenderSettled(field); field.value = ''; await runtime.whenRenderSettled(field);
        check(field.validity.valueMissing, 'fresh required validity not synchronized'); await capture();
        stage = 'second retirement'; const next = admission.generations[0].runtime, nextEmbedding = fallback ? next.claimOwnership() : undefined;
        const nextConsent = fallback ? next.retirementConsent([nextEmbedding]) : undefined;
        const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent); await capture(); coordinator.prepareResume();
        await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent);
        check(owners.every((owner, index) => owner.querySelector('[part~=control]') === controls[index]), 'second retirement replaced controls');
        return `${scenario} form resume passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${String(error)}`, { cause: error }); }
    finally { admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren(); }
}
/** Run against the packaged runtime in an isolated realm, including physical retirement. */
async function isolatedTypedChoiceResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[]): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready();
    const embedding = generation.claimOwnership(), fallback = scenario !== 'worker';
    const module = (name: string) => load(new URL(`lib/${name}.js`, base).href);
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator },
        { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, { cemChoiceSelectCheckpoint }, projection] = await Promise.all([
        module('cem-elements'), module('declaration-scope'), module('checkpoint-publication'), module('checkpoint-resume'),
        load(`${support}native-generation.js`), module('choice-select-capability'), module('projection'),
    ]);
    const scope = createCemDeclarationScope({ document });
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `typed-declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: () => {
            if (fallback) throw Error('owned typed fallback');
            return new Worker(`${support}processing-worker.js`, { type: 'module' });
        } });
    const check = (ok: unknown, message: string) => { if (!ok) throw Error(message); };
    const refused = async (action: () => unknown, pattern: RegExp) => {
        try { await action(); } catch (error) { check(pattern.test(String(error)), `unexpected refusal: ${String(error)}`); return; }
        throw Error('unsafe typed checkpoint admitted');
    };
    const capture = async () => {
        for (let attempt = 0; ; attempt++) {
            try { return await coordinator.capture(); }
            catch (error) {
                if (attempt >= 100 || !/unavailable|stale/.test(String(error))) throw error;
                await new Promise(resolve => setTimeout(resolve, 10));
            }
        }
    };
    const register = async (tag: string, source: string, original?: Element) => {
        const declaration = document.createElement('div'), template = document.createElement('template');
        declaration.setAttribute('tag', tag);
        for (const name of ['capability', 'payload-item', 'payload-group', 'payload-topology']) {
            const value = original?.getAttribute(name);
            if (value != null) declaration.setAttribute(name, value);
        }
        template.type = 'text/cem-ml'; template.textContent = source;
        declaration.append(template); document.body.append(declaration);
        runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
    };
    let admission: any, stage = 'create';
    try {
        const original = new DOMParser().parseFromString(sources[2], 'text/html').querySelector('cem-element')!;
        const choiceTag = `typed-choice-${crypto.randomUUID()}`, ownerTag = `typed-owner-${crypto.randomUUID()}`;
        await register(choiceTag, original.querySelector('template')!.content.textContent!, original);
        await register(ownerTag, `{form @slice=people @slice-event=reset @slice-value={dom:reference(("a"))} |
            {${choiceTag} @name=people @multiple=true @required=true @value-request="{$datadom.slices.request}"
              @slice=people @slice-event=change @slice-value="$target.selectedValues"
              @selected-values={if datadom.slices.bound { dom:reference(datadom.slices.people.targets) } else { null }} |
              {cem-option @value=a @selected=true | Alpha}{cem-option @value=b | Beta}{cem-option @value=c | Gamma}}}`);
        const owner = document.createElement(ownerTag), editor = document.createElement('input');
        runtime.setInstanceSlices(owner, { bound: true, request: 'consumed' });
        document.body.append(owner, editor); await runtime.whenRenderSettled(owner);
        const choice = owner.querySelector(choiceTag) as any, form = owner.querySelector('form')!;
        const settle = async () => { await runtime.whenRenderSettled(owner); await runtime.whenRenderSettled(choice); };
        const set = async (data: object) => { runtime.setInstanceSlices(owner, data); await settle(); };
        const selected = (...values: string[]) => JSON.stringify(choice.selectedValues) === JSON.stringify(values)
            && JSON.stringify(new FormData(form).getAll('people')) === JSON.stringify(values);
        const change = (...values: string[]) => {
            choice.selectedValues = values;
            choice.dispatchEvent(new Event('change', { bubbles: true }));
        };
        await settle();
        const control = choice.querySelector('[part~=control]');
        check(control && selected() && choice.validity.valueMissing, 'initial empty request missing');
        stage = 'capture pending';
        const empty = scenario === 'empty';
        change(...(empty ? [] : ['b', 'c']));
        await refused(() => coordinator.capture(), /unavailable/);
        await settle();
        check(selected(...(empty ? [] : ['b', 'c'])), 'parent change capture lost');
        const focused = scenario === 'fallback';
        const press = async (key: string) => {
            for (const type of ['keydown', 'keyup']) control.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
            await settle();
        };
        if (focused) {
            // Only a toggle establishes a new range anchor. Restore the same
            // authored set before making a divergent silent edit.
            control.focus();
            for (const key of ['Home', 'ArrowDown', ' ', ' ']) await press(key);
            check(selected('b', 'c'), 'range setup changed the authored request');
        }
        choice.selectedValues = ['c']; await settle();
        if (focused) {
            await press('Home');
            const baseline = cemChoiceSelectCheckpoint(choice);
            check(baseline?.focusedPart === 'control' && baseline.activeIndex === 0 && baseline.rangeAnchor === 1,
                'missing distinct active option, range anchor and live selection before capture');
        } else {
            editor.value = 'outside draft'; editor.focus(); editor.setSelectionRange(2, 7, 'backward');
        }
        stage = 'capture edited';
        await capture();
        const before = coordinator.lastCommitted(), saved = cemChoiceSelectCheckpoint(choice);
        const islands = JSON.parse(new TextDecoder().decode(before.bytes)).owners.map((item: any) => item.island);
        check(before.receipt.owners.length === 2 && saved?.authoredSelection && saved.valueRequest === 'consumed'
            && islands.some((island: string) => island.includes('authoredSelection') && island.includes(saved.authoredSelection.artifact.base64))
            && islands.some((island: string) => island.includes('cem-native-slices-v1')), 'missing request or parent native slice');
        check(selected('c'), 'checkpoint replayed consumed request');
        let events = 0;
        for (const type of ['input', 'change']) form.addEventListener(type, () => events++);
        const result = `${scenario} form resume passed`;
        const corrupt = () => {
            const bound = projection.renderedNativeAttributeBindings(choice).find((item: any) => item.name === 'selected-values');
            const bytes = new Uint8Array(bound.value.artifact); bytes[bytes.length - 1] ^= 1;
        };
        if (scenario === 'credential') {
            choice.setAttribute('autocomplete', 'section-a one-time-code'); await settle();
            await refused(() => coordinator.capture(), /unavailable/);
            check(!coordinator.current() && selected('c'), 'credential change cleared value or retained authority');
            return result;
        }
        stage = 'retire';
        const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        const proof = await coordinator.closeRenderingGeneration(5000, consent);
        await capture(); const ticket = coordinator.prepareResume();
        const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
        if (scenario === 'newer-bytes') corrupt();
        admission = await group.allocate([retired]); stage = 'prepare';
        if (scenario === 'newer-bytes') {
            await refused(() => resumeCemCheckpointOwners(admission, [ticket]), /stale|coverage|ticket/);
            check(selected('c') && events === 0, 'stale preparation overwrote selection'); return result;
        }
        const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
        const activate = async () => { for (const entry of resumed.owners) await entry.owner.resume(); };
        stage = 'activate';
        if (scenario.startsWith('late-')) {
            if (scenario === 'late-token') choice.setAttribute('value-request', 'changed');
            if (scenario === 'late-bytes') corrupt();
            if (scenario === 'late-edit') choice.selectedValues = ['a', 'b'];
            if (scenario === 'late-roundtrip') {
                choice.selectedValues = ['a'];
                check(selected('a'), 'intermediate silent edit was lost');
                choice.selectedValues = ['c'];
            }
            if (scenario === 'late-disconnect') choice.remove();
            if (scenario === 'late-scope') scope.dispose();
            await refused(activate, /stale|inactive|revoked|unavailable/);
            check(events === 0 && (scenario === 'late-scope' ? scope.disposed : scenario === 'late-disconnect' ? !choice.isConnected
                : scenario === 'late-edit' ? selected('a', 'b') : selected('c')), 'failed activation overwrote live state');
            return result;
        }
        await activate(); await settle(); await capture();
        check(owner.querySelector(choiceTag) === choice && choice.querySelector('[part~=control]') === control,
            'fresh generation replaced retained select or control');
        check(selected('c') && !choice.validity.valueMissing && events === 0, 'resume replayed default, request or events');
        if (focused) {
            const current = cemChoiceSelectCheckpoint(choice);
            check(document.activeElement === control && current.focusedPart === 'control' && current.activeIndex === 0
                && current.rangeAnchor === 1 && document.getElementById(control.getAttribute('aria-activedescendant'))?.textContent === 'Alpha',
                'resume changed listbox focus, active row or range anchor');
        } else {
            check(document.activeElement === editor && editor.selectionStart === 2 && editor.selectionEnd === 7
                && editor.selectionDirection === 'backward', 'resume changed outside native selection');
        }
        check(coordinator.lastCommitted().receipt.owners.every((entry: any, index: number) =>
            entry.acceptedEventSequence === before.receipt.owners[index].acceptedEventSequence), 'resume invented input authority');
        stage = 'replay';
        await set({ request: 'consumed', unrelated: true });
        check(selected('c'), 'equal request replayed on fresh host');
        await set({ request: 'replay' });
        check(selected(...(empty ? [] : ['b', 'c'])) && choice.validity.valueMissing === empty, 'explicit replay lost typed request');
        choice.selectedValues = ['a']; await settle(); await set({ request: 'replay', unrelated: false });
        check(selected('a') && events === 0, 'same token replayed twice');
        await set({ bound: false }); await capture();
        check(!cemChoiceSelectCheckpoint(choice)?.authoredSelection && selected('a'), 'removal retained authority or lost live edit');
        await set({ bound: true });
        check(selected(...(empty ? [] : ['b', 'c'])), 'reattachment failed');
        stage = 'fresh capture';
        change('b'); await settle(); await capture();
        check(selected('b') && events === 1 && runtime.snapshotInstance(owner).nativeSlices?.length === 1,
            'post-resume native capture failed');
        form.reset(); await refused(() => coordinator.capture(), /unavailable/);
        await settle(); await capture();
        check(selected('a') && events === 1, 'post-resume reset lost defaults or emitted events');
        stage = 'second retirement';
        const next = admission.generations[0].runtime, nextConsent = fallback ? next.retirementConsent([next.claimOwnership()]) : undefined;
        const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent);
        await capture(); coordinator.prepareResume(); await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent);
        check(choice.querySelector('[part~=control]') === control, 'second retirement replaced control');
        return result;
    } catch (error) { throw Error(`${scenario}/${stage}: ${String(error)}`, { cause: error }); }
    finally { admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren(); }
}

export const TypedChoiceFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Typed choice fresh generation"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['worker', 'fallback', 'empty'], isolatedTypedChoiceResume),
};
export const TypedChoiceFreshRuntimeRefusals: Story = {
    render: () => '<section aria-label="Typed choice checkpoint refusals"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['credential', 'newer-bytes', 'late-bytes'], isolatedTypedChoiceResume),
};
export const TypedChoiceFreshRuntimeLateChanges: Story = {
    render: () => '<section aria-label="Typed choice activation after late changes"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['late-token', 'late-edit', 'late-roundtrip', 'late-disconnect', 'late-scope'], isolatedTypedChoiceResume),
};

async function formResumeStory(canvasElement: HTMLElement, scenarios: string[], driver = isolatedFormResume) {
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated form recovery'; root.append(frame);
        let stop = () => undefined;
        try {
            const completed = new Promise<string>((resolve, reject) => {
                const timer = setTimeout(() => reject(Error(`form resume timed out: ${scenario}`)), 15000);
                const receive = (event: MessageEvent) => {
                    if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                    clearTimeout(timer); if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result);
                };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${hook}(${driver.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify([fieldDeclaration, checkboxDeclaration, selectDeclaration, autocompleteDeclaration])})
                .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                    error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
            expect(await completed).toBe(`${scenario} form resume passed`);
        } finally { stop(); frame.remove(); }
    }
}
export const FormFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Form fresh runtime resume"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['worker', 'fallback', 'multiple']),
};
export const FormFreshRuntimeRefusals: Story = {
    render: () => '<section aria-label="Form fresh runtime refusal"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['newer-value', 'newer-check', 'late-value', 'composition', 'provider']),
};
export const FormFreshRuntimeLateAuthorityRefusals: Story = {
    render: () => '<section aria-label="Form late authority refusal"></section>',
    play: async ({ canvasElement }) => formResumeStory(canvasElement, ['late-composition', 'late-provider', 'late-default', 'late-value-request']),
};

/** Complete retained browser widgets plus native source/placement reacquisition. */
async function isolatedWidgetResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[], bundles: string[]): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); const embedding = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href),
        load(`${support}native-generation.js`),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const fallback = scenario !== 'worker', scope = createCemDeclarationScope({ document });
    const factory = () => { if (fallback) throw Error('owned form fallback'); return new Worker(`${support}processing-worker.js`, { type: 'module' }); };
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const { CemElementPlacementCoordinator } = await load(new URL('lib/element-placement-coordinator.js', base).href);
    const placements = new CemElementPlacementCoordinator(document);
    let consumer: HTMLElement | undefined, references: any;
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `form-declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, processingWorkerFactory: factory, placementCoordinator: placements,
        elementReferenceInputs: (instance: HTMLElement) => instance === consumer ? references : undefined });
    const capture = async () => {
        for (let attempt = 0; ; attempt++) {
            try { return await coordinator.capture(); }
            catch (error) { if (attempt >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
        }
    };
    const refused = async (action: () => unknown, pattern: RegExp) => {
        try { await action(); } catch (error) { check(pattern.test(String(error)), `unexpected refusal: ${String(error)}`); return; }
        throw Error('unsafe form resume was admitted');
    };
    let admission: any, stage = 'create', diagnostic = () => '';
    try {
        const create = async (source: string, capability?: string, payload?: string, attributes: Record<string, string> = {}, sourceDeclaration?: string) => {
            const declaration = document.createElement('div'), template = document.createElement('template'), tag = `widget-${crypto.randomUUID()}`;
            declaration.setAttribute('tag', tag); if (capability) declaration.setAttribute('capability', capability);
            template.type = 'text/cem-ml'; template.textContent = source;
            if (sourceDeclaration) {
                const owner = new DOMParser().parseFromString(sourceDeclaration, 'text/html').querySelector('cem-element');
                for (const name of ['payload-item', 'payload-group', 'payload-topology']) {
                    const value = owner?.getAttribute(name);
                    if (value != null) declaration.setAttribute(name, value);
                }
            }
            declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
            const owner = document.createElement(tag);
            for (const [name, value] of Object.entries(attributes)) owner.setAttribute(name, value);
            if (payload) { const inert = document.createElement('template'); inert.innerHTML = payload; owner.append(inert); }
            document.body.append(owner); await runtime.whenRenderSettled(owner); return owner;
        };
        const template = (source: string) => new DOMParser().parseFromString(source, 'text/html').querySelector('template')!.content.textContent!;
        const tree = await create(template(sources[0]), 'tree-view', '<cem-tree-item value="a" label="Alpha"></cem-tree-item><cem-tree-item value="b" label="Beta"></cem-tree-item>', { label: 'Resources', selection: 'single', 'selected-values': 'b' }, sources[0]);
        const tabs = await create(template(sources[1]), 'tab-panels', '<cem-tab value="one" label="One">First</cem-tab><cem-tab value="two" label="Two">Second</cem-tab>', { 'selected-index': '1', label: 'Views' }, sources[1]);
        const nav = await create(template(sources[2]), 'navigation-landmark', '<a href="#current" aria-current="page">Current</a>');
        const menu = await create(template(sources[3]), 'composite-menu', '<button type="button">First</button><button type="button">Second</button>');
        const popup = await create(template(sources[4]), 'popup', '<input id="widget-popup-focus" value="Popup content">', { open: 'true', 'focus-target': '#widget-popup-focus' });
        const surface = await create(template(sources[5]), 'native-surface', '<input value="Dialog default" aria-label="Draft">');
        const producer = await create('{dialog | Placement target}'), target = producer.querySelector('dialog')!;
        references = { kind: 'cem-element-reference-inputs-v1', requesting: 0,
            sources: bundles.map(encoded => ({ bundle: Uint8Array.from(atob(encoded), char => char.charCodeAt(0)).buffer, primarySourceId: 1, context: true })),
            bindings: [{ source: 0, name: 'relation', select: 'input.children' }, { source: 1, name: 'destination', select: 'input.children' }], grants: [[0, 1]] };
        consumer = await create(`{slice @name=relation}{slice @name=destination}{${popup.localName} @anchor={#relation} @boundary=viewport @open=false | Anchored content}{button @type=button @commandfor={#relation} @command=show-modal | Open}`);
        runtime.refreshElementReferences(consumer); await runtime.whenRenderSettled(consumer);
        const producerId = runtime.readInstanceSnapshot(producer).instanceId, consumerId = runtime.readInstanceSnapshot(consumer).instanceId;
        const revision = runtime.readInstanceSnapshot(producer).dataRevision;
        const lease = placements.register({ producer: producerId, revision, path: [0], element: target,
            source: references.sources[1], select: 'input.children', currentRevision: () => producer.isConnected ? runtime.readInstanceSnapshot(producer).dataRevision : undefined });
        const revoke = placements.grant(consumerId, lease, ['commandfor', 'anchor']);
        diagnostic = () => JSON.stringify({ revision, currentRevision: runtime.readInstanceSnapshot(producer).dataRevision, target: target.id, consumerRevision: runtime.readInstanceSnapshot(consumer!).dataRevision });
        runtime.refreshElementReferences(consumer); await runtime.whenRenderSettled(consumer);
        const button = consumer.querySelector<HTMLButtonElement>('button[command]')!;
        check(button.getAttribute('commandfor') === target.id, 'initial placement did not publish');
        const boundPopup = consumer.querySelector<HTMLElement>(popup.localName)!;
        check(boundPopup.getAttribute('anchor') === target.id && boundPopup.hasAttribute('data-cem-node-ref-anchor'), 'native popup anchor not published');
        const menuControl = menu.querySelectorAll('button')[1]; menuControl.focus();
        menuControl.dispatchEvent(new KeyboardEvent('keydown', { key: 's', bubbles: true }));
        menuControl.dispatchEvent(new KeyboardEvent('keyup', { key: 's', bubbles: true }));
        await runtime.whenRenderSettled(menu);
        const dialog = surface.querySelector('dialog')!, input = surface.querySelector('input')!;
        const shown = new Promise<void>(resolve => dialog.addEventListener('toggle', () => resolve(), { once: true }));
        const selected = new Promise<void>(resolve => input.addEventListener('select', () => resolve(), { once: true }));
        dialog.showModal(); input.focus(); input.value = 'Unsubmitted é😀'; input.setSelectionRange(2, 8, 'backward');
        // Await actual native events; a timer cannot prove select/toggle tasks settled.
        await Promise.all([shown, selected]);
        check(!popup.querySelector('[popover]')?.matches(':popover-open'), 'unrelated modal must dismiss the auto-popup');
        await runtime.whenRenderSettled(surface); await capture();
        const owners = [tree, tabs, nav, menu, popup, surface, producer, consumer];
        const nodes = owners.map(owner => [...owner.querySelectorAll('[data-cem-render-node-id]')]);
        const before = coordinator.lastCommitted(), beforeSequence = before.receipt.owners.map((owner: any) => owner.acceptedEventSequence);
        const sealed = owners.map(owner => owner.querySelector('template[data-cem-island=instance]')!.outerHTML);
        owners.forEach(owner => runtime.readInstanceSnapshot(owner));
        check(owners.every((owner, index) => owner.querySelector('template[data-cem-island=instance]')?.outerHTML === sealed[index]), 'inspection rewrote a sealed island');
        const admitted = placements.checkpoint(consumerId, consumer, (node: HTMLElement) => coordinator.endpoint(node), () => true)!;
        check(admitted.length === 2, 'missing popup/command placement receipts');
        let actions = 0; surface.addEventListener('cem-open', () => actions++); surface.addEventListener('cem-before-open', () => actions++);
        const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        stage = 'retire'; const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture(); const ticket = coordinator.prepareResume();
        const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent); admission = await group.allocate([retired]);
        if (scenario === 'revoked') revoke();
        if (scenario === 'source-change') references.sources[1].maxWork = 128;
        if (scenario === 'source-bytes') new Uint8Array(references.sources[1].bundle)[0] ^= 1;
        if (scenario === 'authority-missing') references = undefined;
        if (scenario === 'endpoint-change') target.id = 'changed-target';
        stage = 'prepare';
        if (['revoked', 'source-change', 'source-bytes', 'authority-missing', 'endpoint-change'].includes(scenario)) {
            await refused(() => resumeCemCheckpointOwners(admission, [ticket]), /source|stale|coverage|ticket|bundle|digest/);
            check(input.value === 'Unsubmitted é😀' && dialog.open && actions === 0, 'refusal changed live widget state');
            return `${scenario} widget resume passed`;
        }
        const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
        if (scenario.startsWith('late-')) {
            if (scenario === 'late-source') references.sources[1].maxWork = 128;
            if (scenario === 'late-revoked') revoke();
            if (scenario === 'late-widget') input.value = 'Newer unreported modal draft';
            await refused(async () => { for (const owner of resumed.owners) await owner.owner.resume(); }, /source|publication|stale/);
            check(input.value === (scenario === 'late-widget' ? 'Newer unreported modal draft' : 'Unsubmitted é😀') && actions === 0, 'late refusal changed edits or replayed actions');
            return `${scenario} widget resume passed`;
        }
        stage = 'activate'; for (const owner of resumed.owners) { stage = 'activate-' + owners.indexOf(owner.owner.element); await owner.owner.resume(); } await capture();
        check(owners.every((owner, i) => nodes[i].every(node => owner.contains(node))), 'resume replaced retained widget DOM');
        check(input.value === 'Unsubmitted é😀' && dialog.open && dialog.matches(':modal') && document.activeElement === input
            && input.selectionStart === 2 && input.selectionEnd === 8 && input.selectionDirection === 'backward', 'resume lost modal/edit/focus/selection');
        check(tree.getAttribute('selected-values') === 'b' && (tabs as any).selectedIndex === 1 && nav.querySelector('[aria-current="page"]'), 'tree/tabs/navigation state lost');
        check(popup.getAttribute('open') === 'false' && !popup.querySelector('[popover]')?.matches(':popover-open') && actions === 0, 'native auto-popup dismissal lost or lifecycle action replayed');
        check(coordinator.lastCommitted().receipt.owners.every((owner: any, index: number) => owner.acceptedEventSequence === beforeSequence[index]
            && owner.dataRevision === before.receipt.owners[index].dataRevision), 'resume manufactured input or a canonical revision');
        const fresh = placements.checkpoint(consumerId, consumer, (node: HTMLElement) => coordinator.endpoint(node), () => true)!;
        check(fresh.length === 2 && fresh[0].source.sources.length === admitted[0].source.sources.length && boundPopup.getAttribute('anchor') === target.id, 'fresh native popup/source/placement publication missing');
        stage = 'second retirement'; const next = admission.generations[0].runtime, nextEmbedding = fallback ? next.claimOwnership() : undefined;
        const nextGroup = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
        const nextConsent = fallback ? next.retirementConsent([nextEmbedding]) : undefined;
        const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent); await capture(); const nextTicket = coordinator.prepareResume();
        const nextRetired = await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent);
        const previousAdmission = admission; admission = await nextGroup.allocate([nextRetired]);
        const nextOwners = await resumeCemCheckpointOwners(admission, [nextTicket]);
        for (const owner of nextOwners.owners) await owner.owner.resume();
        previousAdmission.revoke(); await capture();
        check(input.value === 'Unsubmitted é😀' && dialog.open && document.activeElement === input && actions === 0, 'second handoff lost live state');
        stage = 'fresh relationship'; dialog.close(); await runtime.whenRenderSettled(surface); button.click(); check(target.open, 'fresh native command route failed'); target.close();
        revoke(); check(!button.hasAttribute('commandfor'), 'original grant revocation did not fence renewed route');
        await refused(() => coordinator.capture(), /unavailable/);
        return `${scenario} widget resume passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${String(error)} ${diagnostic()}`, { cause: error }); }
    finally { admission?.revoke(); coordinator.dispose(); scope.dispose(); placements.dispose(); document.body.replaceChildren(); }
}
async function widgetResumeStory(canvasElement: HTMLElement, scenarios: string[]) {
    await init();
    const bundles = elementReferenceFixtureInputs('{dialog | Placement target}').sources.map(source => btoa(String.fromCharCode(...new Uint8Array(source.bundle))));
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated widget recovery'; root.append(frame);
        let stop = () => undefined;
        try {
            const completed = new Promise<string>((resolve, reject) => {
                const timer = setTimeout(() => reject(Error(`widget resume timed out: ${scenario}`)), 15000);
                const receive = (event: MessageEvent) => {
                    if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                    clearTimeout(timer); if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result);
                };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${hook}(${isolatedWidgetResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify([treeDeclaration, tabsDeclaration, navDeclaration, menuDeclaration, dropdownDeclaration, dialogDeclaration])}, ${JSON.stringify(bundles)})
                .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'),
                    error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
            expect(await completed).toBe(`${scenario} widget resume passed`);
        } finally { stop(); frame.remove(); }
    }
}
export const WidgetFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Widget fresh runtime resume"></section>',
    play: async ({ canvasElement }) => widgetResumeStory(canvasElement, ['worker', 'fallback']),
};
export const WidgetFreshRuntimeRefusals: Story = {
    render: () => '<section aria-label="Widget fresh runtime refusal"></section>',
    play: async ({ canvasElement }) => widgetResumeStory(canvasElement, ['revoked', 'source-change', 'source-bytes', 'authority-missing', 'endpoint-change', 'late-source', 'late-revoked', 'late-widget']),
};

async function isolatedProviderResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[]): Promise<string> {
    parent.postMessage({ progress: 'boot', scenario }, '*');
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); parent.postMessage({ progress: 'runtime ready', scenario }, '*'); const embedding = generation.claimOwnership();
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, suggestions, forms] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href), load(`${support}native-generation.js`),
        load(new URL('lib/suggestions-capability.js', base).href), load(new URL('lib/form-control-capability.js', base).href),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const fallback = !scenario.startsWith('worker'), datalist = scenario.includes('datalist'), standalone = scenario.includes('standalone'), external = scenario.includes('external'), scope = createCemDeclarationScope({ document });
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private',
        allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    let policyAllowed = true;
    let externalPublication: any, externalOptions: any, sourceSession: any, externalOwner: HTMLElement | undefined, detached: any;
    const sessions: any[] = [];
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `provider-declaration-${crypto.randomUUID()}`,
        checkpointPublication: coordinator, localSuggestions: true,
        suggestionsControllerInputs: (instance: HTMLElement) => instance === externalOwner ? externalOptions : undefined,
        nativeSuggestionsInputs: (instance: HTMLElement, snapshot: any) => instance === externalOwner && externalPublication
            ? [externalPublication.bind({ instanceId: snapshot.instanceId, scopePolicyStamp: snapshot.scopePolicyStamp,
                revision: snapshot.dataRevision, current: () => instance.isConnected })] : [], processingWorkerFactory: () => {
            if (fallback) throw Error('owned provider fallback'); return new Worker(`${support}processing-worker.js`, { type: 'module' });
        } });
    const until = async (action: () => any) => {
        for (let attempt = 0; ; attempt++) { try { const value = await action(); if (value) return value; }
            catch (error) { if (attempt >= 100) throw error; }
            if (attempt >= 100) throw Error('provider did not settle'); await new Promise(resolve => setTimeout(resolve, 10)); }
    };
    const capture = () => until(async () => { await coordinator.capture(); return true; });
    let admission: any, stage = 'create';
    const progress = setInterval(() => parent.postMessage({ progress: stage, scenario }, '*'), 1000);
    try {
        const declare = async (text: string, capability?: string) => {
            const declaration = document.createElement('div'), template = document.createElement('template'), tag = `provider-${crypto.randomUUID()}`;
            declaration.setAttribute('tag', tag); if (capability) declaration.setAttribute('capability', capability);
            template.type = 'text/cem-ml'; template.textContent = new DOMParser().parseFromString(text, 'text/html').querySelector('template')!.content.textContent;
            declaration.append(template); document.body.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration); return tag;
        };
        const fieldTag = await declare(sources[0], 'form-control');
        const standaloneSource = datalist
            ? '{datalist | {cem:for-each @select=datadom.slices.suggestions.children @as=row | {option @value={row.dom:attribute("value").value} @label={row.dom:attribute("label").value}}}}'
            : '{div @role=listbox @popover=manual | {cem:for-each @select=datadom.slices.suggestions.children @as=row | {div @role=option | {row.dom:attribute("label").value}}}}';
        const tag = await declare(standalone ? `<template>${standaloneSource}</template>` : sources[1], standalone ? undefined : 'suggestions');
        const host = document.createElement(tag), payload = document.createElement('template');
        if (!standalone && datalist) host.setAttribute('profile', 'native-datalist'); else if (!standalone) { host.setAttribute('filter', 'none'); host.setAttribute('require-selection', ''); }
        payload.innerHTML = `<${fieldTag} slot="editor" name="choice" label="Choice"></${fieldTag}><template slot="options"><option value="same">Alpha</option><option value="same">Another</option><option value="b">Beta</option></template>`;
        if (!standalone) host.append(payload);
        document.body.append(host); await runtime.whenRenderSettled(host);
        const field = standalone ? document.createElement(fieldTag) : host.querySelector<HTMLElement>(fieldTag)!;
        if (standalone) document.body.append(field);
        await runtime.whenRenderSettled(field); const input = field.querySelector('input')!;
        let standaloneCapture: (() => any) | undefined;
        if (standalone || external) {
            const [{ CemNativeCapabilitySession }, { cemProcessingHostForScope }, manual, nativeList] = await Promise.all([
                load(new URL('lib/native-capability-session.js', base).href), load(`${support}processing-host-runtime.js`),
                load(new URL('lib/manual-listbox.js', base).href), load(new URL('lib/standalone-datalist.js', base).href),
            ]);
            externalOwner = host;
            const sourceRevision = crypto.randomUUID(), sourceText = datalist
                ? '<root><option value="same" label="Alpha"/><option value="same" label="Another"/></root>'
                : '<root><cem-option value="same" label="Alpha"/><cem-option value="same" label="Another"/></root>';
            const prepare = async (owner: any) => {
                if (!policyAllowed) throw Error('cem.checkpoint.resume.source-authority');
                const session = await CemNativeCapabilitySession.prepare(owner, { action: 'prepare', adapter: datalist ? 'native-datalist-v1' : 'suggestions-v1',
                    handle: { sessionKey: crypto.randomUUID(), instanceId: runtime.readInstanceSnapshot(host).instanceId,
                        scopePolicyStamp: runtime.readInstanceSnapshot(host).scopePolicyStamp, sourceRevision },
                    sources: { kind: 'cem-native-session-import-v1', bytes: new TextEncoder().encode(sourceText).buffer,
                        contentType: 'application/xml', sourceUri: document.baseURI }, data: {}, select: 'input.children.children',
                    limits: { maxBytes: 256 * 1024, maxValues: 1024, maxDepth: 64 } }, () => policyAllowed, undefined, true);
                sessions.push(session); sourceSession = session;
                externalPublication = datalist ? await session.publishDatalist({}, () => true)
                    : await session.publishSuggestions({ query: '', queryRevision: 1, filter: 'none' }, () => true);
            };
            await prepare(cemProcessingHostForScope(scope, { workerScriptUrl: `${support}processing-worker.js`, workerFactory: () => {
                if (fallback) throw Error("owned standalone fallback"); return new Worker(`${support}processing-worker.js`, { type: "module" });
            } }));
            if (external) {
                const { CemSuggestionsPlacementCoordinator } = await load(new URL('lib/suggestions-placements.js', base).href);
                const placements = new CemSuggestionsPlacementCoordinator(document), leases: any[] = [];
                externalOptions = { editorHost: field, listbox: host.querySelector('[part~=surface]'), current: () => policyAllowed && sourceSession.valid,
                    checkpointSource: () => sourceSession.checkpointSourceIntent(),
                    resume: async (owner: any) => { await prepare(owner); return externalOptions; },
                    async prepare(query: string, queryRevision: number) {
                        for (const lease of leases.splice(0)) lease.dispose();
                        const session = sourceSession, provider = forms.getCemEditorProvider(field), revision = provider.revision;
                        const current = () => policyAllowed && sourceSession === session && session.valid && provider.revision === revision;
                        externalPublication = await session.publishSuggestions({ query, queryRevision, filter: 'none' }, current);
                        runtime.refreshElementReferences(host); await runtime.whenRenderSettled(host);
                        const mapped = runtime.renderedSuggestionsFor(host); if (!mapped?.current()) throw Error('Missing external source publication');
                        const producer = runtime.readInstanceSnapshot(host).instanceId, editorProducer = runtime.readInstanceSnapshot(field).instanceId;
                        const editorLease = placements.register({ producer: editorProducer, revision: String(revision), current, kind: 'editor', element: field });
                        const panel = placements.register({ producer, revision: String(queryRevision), current, kind: 'listbox', element: externalOptions.listbox });
                        leases.push(editorLease, panel); placements.grant(producer, editorLease, ['editor-for']); placements.grant(editorProducer, panel, ['aria-controls']);
                        const rows = mapped.rows.map((row: any) => {
                            const lease = placements.register({ producer, revision: String(queryRevision), current: () => current() && mapped.current(), kind: 'row', element: row.element, row: row.native });
                            leases.push(lease); placements.grant(editorProducer, lease, ['aria-activedescendant']); return lease;
                        });
                        return placements.prepare(mapped.binding, editorLease, panel, rows);
                    } };
                suggestions.refreshCemSuggestionsAuthorization(host);
                detached = { disconnect: () => placements.dispose() };
            } else {
            runtime.refreshElementReferences(host); await runtime.whenRenderSettled(host);
            const listeners = new Set<() => void>();
            const lifecycle: any = { checkpoint: true, current: () => host.isConnected && policyAllowed, ready: () => true,
                subscribe: (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener); },
                resume: async (owner: any) => { await prepare(owner); if (scenario.includes('during-renewal')) input.value = 'Newer unsaved draft'; return lifecycle; } };
            if (datalist) {
                detached = nativeList.connectCemStandaloneDatalist({ runtime, host, editorHost: field, target: host.querySelector('datalist'), lifecycle });
                standaloneCapture = () => nativeList.cemStandaloneDatalistCheckpoint(host, (node: HTMLElement) => coordinator.endpoint(node));
            } else {
                detached = manual.connectCemManualListbox(host.querySelector('[role=listbox]'), { runtime, host, editorHost: field, lifecycle });
                standaloneCapture = () => manual.cemManualListboxCheckpoint(host, (node: HTMLElement) => coordinator.endpoint(node));
            }
            }
        }
        const checkpoint = () => standaloneCapture ? standaloneCapture() : suggestions.cemSuggestionsCheckpoint(host);
        await until(checkpoint); stage = 'edit';
        input.focus(); input.value = 'same'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        stage = 'focused'; if (!datalist) await until(checkpoint); stage = 'move';
        if (!datalist && !standalone) {
            input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
            input.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown', bubbles: true }));
            await until(checkpoint);
            if (scenario.includes('proof')) {
                input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
                input.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true })); await until(checkpoint);
                if (scenario.includes('readonly')) { input.blur(); field.setAttribute('readonly', ''); await runtime.whenRenderSettled(field); await until(checkpoint); }
            }
        } else if (datalist) { input.blur(); await until(checkpoint); }
        else check(detached.open(), 'standalone listbox did not open');
        stage = 'initial capture'; await capture(); const saved = checkpoint(), provider = forms.getCemEditorProvider(field), revision = provider.revision;
        const oldSource = suggestions.cemSuggestionsControllerFor(host)?.active ?? suggestions.cemSuggestionsControllerFor(host)?.committed;
        const suppression = forms.cemFormControlCheckpoint(field, (consumer: HTMLElement) => runtime.readInstanceSnapshot(consumer).instanceId)?.changeSuppression;
        const nodes = [...host.querySelectorAll('[data-cem-render-node-id]')]; let inputs = 0, changes = 0;
        input.addEventListener('input', () => inputs++); input.addEventListener('change', () => changes++);
        const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]), consent = fallback ? generation.retirementConsent([embedding]) : undefined;
        stage = 'close'; const proof = await coordinator.closeRenderingGeneration(5000, consent); stage = 'closed capture'; await capture(); stage = 'ticket'; const ticket = coordinator.prepareResume();
        stage = 'retire'; const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent); admission = await group.allocate([retired]); stage = 'prepare';
        const resumed = await resumeCemCheckpointOwners(admission, [ticket]); stage = 'activate';
        let foreign: any;
        if (scenario.includes('late-value')) input.value = 'Newer unsaved draft';
        if (scenario.includes('late-disconnect')) host.remove();
        if (scenario.includes('late-lease')) foreign = provider.lease({});
        if (scenario.includes('policy')) policyAllowed = false;
        if (scenario.includes('late-source')) {
            const island = host.querySelector<HTMLTemplateElement>('template[data-cem-island=instance]')!;
            island.content.querySelector('template[slot=options]')!.content.textContent = 'Changed source';
        }
        if (scenario.includes('late-') || scenario.includes('policy') || scenario.includes('during-renewal')) {
            let refused = false;
            try { for (const owner of resumed.owners) await owner.owner.resume(); }
            catch (error) { refused = /stale|source|provider|revoked/.test(String(error)); }
            foreign?.release();
            check(refused && input.value === (scenario.includes('late-value') || scenario.includes('during-renewal') ? 'Newer unsaved draft' : 'same') && inputs === 0 && changes === 0,
                'stale pair admitted or edit/action replayed');
            return `${scenario} provider resume passed`;
        }
        for (const owner of [...resumed.owners].reverse()) { stage = owner.owner.element === host ? "activate-consumer" : "activate-editor"; await owner.owner.resume(); }
        await until(checkpoint); await capture(); stage = 'verify'; const fresh = checkpoint();
        check(input.value === 'same' && forms.getCemEditorProvider(field) === provider && provider.revision === revision, 'provider/edit/revision changed');
        check(nodes.every(node => host.contains(node)) && inputs === 0 && changes === 0, 'DOM replaced or edits replayed');
        if (standalone) {
            check(datalist ? input.list === host.querySelector('datalist') : !detached.visible, 'standalone picker was not reset/renewed');
        } else if (!datalist) {
            check('phase' in saved ? fresh.proof?.index === saved.proof?.index : fresh.activeIndex === saved.activeIndex && fresh.committedIndex === saved.committedIndex, 'native active/proof index not restored');
            const source = suggestions.cemSuggestionsControllerFor(host)?.active ?? suggestions.cemSuggestionsControllerFor(host)?.committed;
            check(source && source !== oldSource && source.valid && !oldSource.valid, 'old source reused or no fresh proof');
            check(scenario.includes('readonly') ? document.activeElement !== input : document.activeElement === input, 'focus lost');
        } else check(input.list === host.querySelector('datalist') && !input.hasAttribute('aria-activedescendant'), 'fresh datalist relationship missing');
        check(JSON.stringify(forms.cemFormControlCheckpoint(field, (consumer: HTMLElement) => runtime.readInstanceSnapshot(consumer).instanceId)?.changeSuppression) === JSON.stringify(suppression), 'consumed change suppression lost');
        if (scenario.includes('twice')) {
            stage = 'second retirement';
            const next = admission.generations[0].runtime, nextEmbedding = fallback ? next.claimOwnership() : undefined;
            const nextGroup = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
            const nextConsent = fallback ? next.retirementConsent([nextEmbedding]) : undefined;
            const nextProof = await coordinator.closeRenderingGeneration(5000, nextConsent); await capture(); const nextTicket = coordinator.prepareResume();
            const nextRetired = await coordinator.retireRenderingGeneration(nextProof, 5000, nextConsent), previous = admission;
            admission = await nextGroup.allocate([nextRetired]);
            const again = await resumeCemCheckpointOwners(admission, [nextTicket]);
            for (const owner of again.owners) await owner.owner.resume(); previous.revoke(); await capture();
            check(input.value === 'same' && inputs === 0 && changes === 0 && nodes.every(node => host.contains(node)), 'second handoff lost edits or replayed actions');
        }
        if (!datalist && !standalone && !scenario.includes('readonly')) {
            stage = 'fresh editing'; input.value = 'b'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
            await until(() => { const value = checkpoint(); return value && value.query === 'b'; }); await capture();
            check(provider.revision > revision && inputs === 1 && changes === 0, 'fresh editor stopped publishing');
        }
        return `${scenario} provider resume passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${error instanceof Error ? error.stack : String(error)}`, { cause: error }); }
    finally { clearInterval(progress); detached?.disconnect(); admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren(); }
}
async function providerResumeStory(canvasElement: HTMLElement, scenarios: string[]) {
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); frame.title = 'Isolated paired provider recovery'; root.append(frame);
        let stop = () => undefined, lastStage = 'no script';
        try {
            const completed = new Promise<string>((resolve, reject) => {
                const timer = setTimeout(() => reject(Error(`provider resume timed out: ${scenario}/${lastStage}`)), 15000);
                const receive = (event: MessageEvent) => { if (event.source === frame.contentWindow && event.data?.progress) { lastStage = event.data.progress; return; }
                    if (event.source !== frame.contentWindow || event.data?.id !== id) return;
                    clearTimeout(timer); if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result); };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script>addEventListener("error", e => parent.postMessage({id: ${JSON.stringify(id)}, error: e.message}, "*"));</script><script type="module">${hook}(${isolatedProviderResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify([fieldDeclaration, suggestionsDeclaration])})
                .then(result => parent.postMessage({ id: ${JSON.stringify(id)}, result }, '*'), error => parent.postMessage({ id: ${JSON.stringify(id)}, error: error.stack || String(error) }, '*'));</script>`;
            expect(await completed).toBe(`${scenario} provider resume passed`);
        } finally { stop(); frame.remove(); }
    }
}
export const PairedProviderFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Paired provider fresh runtime resume"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['worker', 'fallback', 'fallback-proof', 'fallback-datalist']),
};

export const PairedStandaloneProviderFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Paired standalone provider fresh runtime resume"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['worker-standalone', 'fallback-standalone', 'worker-standalone-datalist', 'fallback-standalone-datalist']),
};

export const PairedProviderFreshRuntimeRefusals: Story = {
    render: () => '<section aria-label="Paired provider stale authority refusal"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['fallback-late-value', 'fallback-late-lease', 'fallback-late-source', 'fallback-standalone-policy']),
};

export const PairedProviderRepeatedRuntimeResume: Story = {
    render: () => '<section aria-label="Repeated paired provider fresh runtime resume"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['worker-twice', 'fallback-twice']),
};

export const PairedProviderNativeProfilesResume: Story = {
    render: () => '<section aria-label="Paired native datalist and retained proof resume"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['worker-datalist', 'fallback-proof-readonly']),
};

export const PairedProviderRenewalEditRefusal: Story = {
    render: () => '<section aria-label="Paired provider edit during renewal refusal"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['fallback-standalone-during-renewal', 'fallback-late-disconnect']),
};

export const PairedExternalProviderFreshRuntimeResume: Story = {
    render: () => '<section aria-label="Paired external suggestions source fresh runtime resume"></section>',
    play: async ({ canvasElement }) => providerResumeStory(canvasElement, ['worker-external', 'fallback-external-proof']),
};

async function isolatedRetainedGuardResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[]): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), generation = binding.isolateCemFallbackGeneration();
    await generation.ready(); let heap = generation, embedding = generation.claimOwnership(), admission: any;
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }, actions] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href),
        load(`${support}native-generation.js`), load(new URL('lib/action-command-capability.js', base).href),
    ]);
    const actionControls = await load(new URL('lib/action-control-capability.js', base).href);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const fallback = scenario.startsWith('fallback'), scope = createCemDeclarationScope({ document });
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1,
        policyStamp: 'retained-controls', allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `guard-declaration-${crypto.randomUUID()}`, checkpointPublication: coordinator,
        processingWorkerFactory: () => { if (fallback) throw Error('owned fallback'); return new Worker(`${support}processing-worker.js`, { type: 'module' }); } });
    const capture = async () => { for (let n = 0; ; n++) { try { await coordinator.capture(); return; }
        catch (error) { if (n >= 100) throw error; await new Promise(resolve => setTimeout(resolve, 10)); } } };
    const refused = async (work: () => unknown) => { try { await work(); } catch (error) { check(/stale|unsupported|unavailable|ticket|unknown|cem\.checkpoint\.resume\.coverage/.test(String(error)), String(error)); return; } throw Error('unsafe retained owner admitted'); };
    let stage = 'create'; const progress = setInterval(() => parent.postMessage({ progress: stage }, '*'), 250);
    try {
        const create = async (index: number, capability: string, attributes: Record<string, string> = {}, payload = '', container = document.body) => {
            stage = `create ${capability}`;
            const source = new DOMParser().parseFromString(sources[index], 'text/html').querySelector('template')!.content.textContent;
            const declaration = document.createElement('div'), template = document.createElement('template'), tag = `guard-${crypto.randomUUID()}`;
            declaration.setAttribute('tag', tag); declaration.setAttribute('capability', capability); template.type = 'text/cem-ml'; template.textContent = source;
            const sourceOwner = new DOMParser().parseFromString(sources[index], 'text/html').querySelector('cem-element');
            for (const name of ['payload-item', 'payload-group', 'payload-topology']) {
                const value = sourceOwner?.getAttribute(name);
                if (value != null) declaration.setAttribute(name, value);
            }
            declaration.append(template); document.head.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
            const element = document.createElement(tag); for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
            if (payload) { const inert = document.createElement('template'); inert.innerHTML = payload; element.append(inert); }
            container.append(element); await runtime.whenRenderSettled(element); return element;
        };
        const surface = await create(4, 'native-surface', { 'surface-id': `guard-dialog-${crypto.randomUUID()}` }), dialog = surface.querySelector('dialog')!;
        const action = await create(0, 'action-command', { type: 'button', commandfor: dialog.id, command: 'show-modal', label: 'Open' });
        const button = action.querySelector('button')!;
        const plain = await create(0, 'action-command', { type: 'button', label: 'Plain' });
        const link = await create(3, 'action-control', { href: '#section', label: 'Resource' });
        const anchor = link.querySelector('a')!; anchor.addEventListener('click', event => event.preventDefault());
        const descriptorId = `guard-descriptor-${crypto.randomUUID()}`;
        const disclosure = await create(1, 'disclosure-panel', { expanded: '', label: 'Project' }, `<input value="Original" aria-label="Draft"><cem-interaction id="${descriptorId}" command-target="#${dialog.id}" command="show-modal"></cem-interaction>`);
        const routed = await create(0, 'action-command', { type: 'button', interaction: `#${descriptorId}`, label: 'Open by descriptor' });
        const submenu = await create(3, 'action-control', { label: 'More' }, '<div slot="submenu" hidden>Nested resources</div>');
        const header = disclosure.querySelector('button')!, panel = disclosure.querySelector<HTMLElement>('[part~=panel]')!, draft = disclosure.querySelector('input')!;
        const list = await create(2, 'native-list', { selectable: '', size: '4' }, Array.from({ length: 20 }, (_, i) => `<cem-list-option value="${i}">Item ${i}</cem-list-option>`).join(''));
        const passive = await create(2, 'native-list', {}, '<li>Resources</li>');
        const select = list.querySelector('select')!;
        const form = document.createElement('form'); document.body.append(form);
        let submits = 0, clicks = 0, changes = 0, links = 0;
        form.addEventListener('submit', event => { event.preventDefault(); submits++; });
        const submit = await create(0, 'action-command', { type: 'submit', label: 'Save' }, '', form);
        stage = 'initial command';
        check(button.getAttribute('commandfor') === dialog.id && dialog.id.length > 0, 'initial command target not wired');
        const changed = new Promise<void>(resolve => dialog.addEventListener('toggle', () => resolve(), { once: true }));
        button.click(); await changed;
        check(dialog.open && dialog.isConnected, 'initial command did not retain an open connected dialog');
        stage = 'initial close';
        const closed = new Promise<void>(resolve => dialog.addEventListener('close', () => resolve(), { once: true })); dialog.close(); await closed;
        check(!dialog.open, 'initial close failed');
        await runtime.whenRenderSettled(surface); await runtime.whenRenderSettled(action);
        const invocation = actions.getCemActionInvocation(button);
        button.addEventListener('click', () => clicks++); anchor.addEventListener('click', () => links++); select.addEventListener('change', () => changes++);
        draft.value = 'Retained é😀'; select.selectedIndex = 5; select.dispatchEvent(new Event('change', { bubbles: true }));
        await runtime.whenRenderSettled(list); changes = 0; const options = [...select.options];
        select.selectedIndex = 7; select.focus();
        await new Promise(requestAnimationFrame); select.scrollTop = 24;
        await new Promise(requestAnimationFrame);
        stage = 'initial capture';
        const scroll = select.scrollTop, nodes = [button, anchor, header, panel, draft, select, ...options], headingId = header.id;
        const refusedState = () => { check(draft.value === 'Retained é😀' && select.selectedIndex === 7 && !dialog.open, 'refusal changed retained edits/visibility');
            check(clicks === 0 && changes === 0 && links === 0 && submits === 0, 'refusal replayed an external action'); };
        await capture();
        check(select.scrollTop === scroll, 'initial native scrolling did not settle before capture');
        const receipts = coordinator.lastCommitted().receipt;
        check(receipts.relationships.some((edge: any) => edge.property === 'command-target' && edge.provider.instanceId === runtime.readInstanceSnapshot(surface).instanceId), 'action target omitted from coverage');
        check(receipts.relationships.filter((edge: any) => edge.property === 'interaction').length >= 2, 'descriptor/submenu coverage omitted');
        if (scenario.includes('unowned')) {
            const foreign = document.createElement('dialog'); foreign.id = 'outside-domain'; document.body.append(foreign); action.setAttribute('commandfor', foreign.id);
            await runtime.whenRenderSettled(action); await refused(() => coordinator.capture()); refusedState(); return `${scenario} retained guards passed`;
        }
        if (scenario.includes('picker')) { list.setAttribute('size', '1'); await runtime.whenRenderSettled(list); await refused(() => coordinator.capture()); refusedState(); return `${scenario} retained guards passed`; }
        for (let cycle = 0; cycle < (scenario === 'worker' || scenario === 'fallback' ? 2 : 1); cycle++) {
            stage = `retire ${cycle}`; const before = coordinator.lastCommitted();
            const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
            const consent = fallback ? heap.retirementConsent([embedding]) : undefined;
            const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture(); const ticket = coordinator.prepareResume();
            const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent);
            const previous = admission; admission = await group.allocate([retired]);
            const mutate = () => {
                if (scenario.endsWith('target')) { const replacement = dialog.cloneNode(true); dialog.replaceWith(replacement); }
                if (scenario.endsWith('option') || scenario.endsWith('list')) select.options[0].replaceWith(select.options[0].cloneNode(true));
                if (scenario.endsWith('disclosure')) disclosure.removeAttribute('expanded');
                if (scenario.endsWith('form')) form.action = 'https://example.test/changed';
                if (scenario.endsWith('controller')) { actions.CEM_ACTION_COMMAND_CAPABILITY.disconnected(action); actions.CEM_ACTION_COMMAND_CAPABILITY.connected(action); }
                if (scenario.endsWith('descriptor')) { const node = disclosure.querySelector('cem-interaction')!; node.replaceWith(node.cloneNode(true)); }
                if (scenario.endsWith('submenu')) { const node = submenu.querySelector('[slot=submenu]')!; node.replaceWith(node.cloneNode(true)); }
                if (scenario.endsWith('link')) anchor.replaceWith(anchor.cloneNode(true));
                if (scenario.endsWith('control')) { actionControls.CEM_ACTION_CONTROL_CAPABILITY.disconnected(link); actionControls.CEM_ACTION_CONTROL_CAPABILITY.connected(link); }
                if (scenario.endsWith('panel')) panel.replaceWith(panel.cloneNode(true));
            };
            const negative = scenario !== 'worker' && scenario !== 'fallback';
            if (negative && !scenario.includes('late-')) mutate();
            stage = `prepare ${cycle}`;
            if (negative && !scenario.includes('late-')) { await refused(() => resumeCemCheckpointOwners(admission, [ticket])); refusedState(); return `${scenario} retained guards passed`; }
            const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
            if (negative) { mutate(); await refused(async () => { for (const owner of resumed.owners) await owner.owner.resume(); }); refusedState(); return `${scenario} retained guards passed`; }
            stage = `activate ${cycle}`;
            for (const owner of resumed.owners) await owner.owner.resume(); previous?.revoke(); await capture();
            heap = admission.generations[0].runtime; if (fallback) embedding = heap.claimOwnership();
            check(nodes.every(node => node.isConnected) && options.every((node, i) => select.options[i] === node), 'retained nodes replaced');
            check(document.activeElement === select && select.selectedIndex === 7 && select.scrollTop === scroll && draft.value === 'Retained é😀', `selection/focus/scroll/draft lost: ${JSON.stringify({ focused: document.activeElement === select, selected: select.selectedIndex, scroll: select.scrollTop, expectedScroll: scroll, draft: draft.value })}`);
            check(disclosure.hasAttribute('expanded') && !panel.hidden && header.id === headingId, 'disclosure IDs/intent lost');
            check(actions.getCemActionInvocation(button) === invocation && !dialog.open && clicks === 0 && changes === 0 && links === 0 && submits === 0, 'invocation or user action replayed');
            check(coordinator.lastCommitted().receipt.owners.every((owner: any, i: number) => owner.acceptedEventSequence === before.receipt.owners[i].acceptedEventSequence), 'resume manufactured input');
        }
        stage = 'new explicit actions';
        const opened = new Promise<void>(resolve => dialog.addEventListener('toggle', () => resolve(), { once: true })); button.click(); await opened;
        check(dialog.open && clicks === 1, 'fresh command route did not execute exactly once'); dialog.close();
        header.click(); await runtime.whenRenderSettled(disclosure); check(!disclosure.hasAttribute('expanded') && panel.hidden, 'fresh disclosure listener failed');
        select.selectedIndex = 9; select.dispatchEvent(new Event('change', { bubbles: true })); await runtime.whenRenderSettled(list);
        check(select.value === '9' && changes === 1, 'fresh list changes failed'); anchor.click(); check(links === 1, 'fresh link failed');
        submit.querySelector('button')!.click(); check(submits === 1, 'fresh form action failed');
        check(plain.isConnected && passive.isConnected && routed.isConnected && submenu.isConnected, 'passive/routed owners disappeared');
        return `${scenario} retained guards passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${error instanceof Error ? error.stack : String(error)}`, { cause: error }); }
    finally { clearInterval(progress); admission?.revoke(); coordinator.dispose(); scope.dispose(); document.body.replaceChildren(); }
}
async function retainedGuardResumeStory(canvasElement: HTMLElement, scenarios: string[]) {
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); root.append(frame); let stop = () => undefined;
        try {
            const result = new Promise<string>((resolve, reject) => {
                let stage = 'load'; const timer = setTimeout(() => reject(Error(`${scenario}/${stage}: retained guards timed out`)), 15000);
                const receive = (event: MessageEvent) => { if (event.source !== frame.contentWindow) return;
                    if (event.data?.progress) { stage = event.data.progress; return; } if (event.data?.id !== id) return;
                    if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result); };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${hook}(${isolatedRetainedGuardResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify([actionDeclaration, expansionDeclaration, listDeclaration, menuItemDeclaration, dialogDeclaration])})
                .then(result => parent.postMessage({id:${JSON.stringify(id)},result},'*'), error => parent.postMessage({id:${JSON.stringify(id)},error:error.stack||String(error)},'*'));</script>`;
            expect(await result).toBe(`${scenario} retained guards passed`);
        } finally { stop(); frame.remove(); }
    }
}
export const RetainedActionDisclosureAndListResume: Story = { render: () => '<section aria-label="Retained action disclosure list resume"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['worker', 'fallback']) };
export const RetainedActionDisclosureAndListRefusals: Story = { render: () => '<section aria-label="Retained controller guard refusals"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['fallback-target', 'worker-option', 'fallback-controller', 'worker-disclosure']) };
export const RetainedActionDisclosureAndListLateRefusals: Story = { render: () => '<section aria-label="Late retained controller guard refusals"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['fallback-late-target', 'worker-late-list', 'fallback-late-disclosure', 'worker-late-controller']) };
export const RetainedActionAndListCoverageRefusals: Story = { render: () => '<section aria-label="Unowned action and unknown picker refusal"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['worker-unowned', 'fallback-picker', 'worker-form', 'fallback-late-form']) };

export const RetainedActionRelationshipRefusals: Story = { render: () => '<section aria-label="Retained descriptor and submenu guard refusals"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['worker-descriptor', 'fallback-late-descriptor', 'worker-submenu', 'fallback-late-submenu']) };

export const RetainedActionControlAndDisclosureRefusals: Story = { render: () => '<section aria-label="Retained link controller and disclosure node refusals"></section>',
    play: async ({ canvasElement }) => retainedGuardResumeStory(canvasElement, ['worker-link', 'fallback-late-link', 'worker-control', 'fallback-late-panel']) };

async function isolatedTextStorageResume(base: string, load: (url: string) => Promise<any>, scenario: string, sources: string[], allocation: ReturnType<typeof createWorkerAllocationDiagnostics>): Promise<string> {
    const support = new URL('lib/internal/runtime-support/', base).href;
    const binding = await load(`${support}native-runtime.js`), initial = binding.isolateCemFallbackGeneration();
    await initial.ready(); let heap = initial, embedding = initial.claimOwnership(), admission: any;
    const [{ CemElementRuntime }, { createCemDeclarationScope }, { CemCheckpointPublicationCoordinator }, { resumeCemCheckpointOwners }, { CemNativeGenerationGroup }] = await Promise.all([
        load(new URL('lib/cem-elements.js', base).href), load(new URL('lib/declaration-scope.js', base).href),
        load(new URL('lib/checkpoint-publication.js', base).href), load(new URL('lib/checkpoint-resume.js', base).href), load(`${support}native-generation.js`),
    ]);
    const check = (value: unknown, message: string) => { if (!value) throw Error(message); };
    const scope = createCemDeclarationScope({ document }), fallback = scenario.startsWith('fallback');
    const coordinator = new CemCheckpointPublicationCoordinator({ runtimeId: crypto.randomUUID(), generation: 1,
        policyStamp: 'text-storage', allowOwner: () => true, seal: (candidate: string, receipt: string) => binding.sealCommittedCheckpoint(candidate, receipt) });
    const runtime = new CemElementRuntime({ declarationScope: scope, declarationTag: `storage-declaration-${crypto.randomUUID()}`, checkpointPublication: coordinator,
        processingWorkerFactory: (request: { name: string }) => {
            if (fallback) throw Error('owned fallback');
            const worker = new Worker(`${support}processing-worker.js`, { type: 'module' });
            allocation.observe(worker, request.name.endsWith('-fresh')); return worker;
        } });
    const prefix = `cem-storage-resume-${crypto.randomUUID()}`, keys = [prefix, `${prefix}-example`, `${prefix}-write`, `${prefix}-next`];
    const originalSet = Storage.prototype.setItem, originalGet = Storage.prototype.getItem, storage = localStorage,
        storageProperty = Object.getOwnPropertyDescriptor(window, 'localStorage')!;
    const add = window.addEventListener, remove = window.removeEventListener, subscriptions = new Set<EventListenerOrEventListenerObject>();
    window.addEventListener = function(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions) {
        if (type === 'storage') subscriptions.add(listener); add.call(this, type, listener, options);
    };
    window.removeEventListener = function(type: string, listener: EventListenerOrEventListenerObject, options?: boolean | EventListenerOptions) {
        if (type === 'storage') subscriptions.delete(listener); remove.call(this, type, listener, options);
    };
    let writes = 0, stage = 'create';
    const progress = setInterval(() => parent.postMessage({ progress: stage, allocation: allocation.snapshot() }, '*'), 250);
    const capture = async () => { for (let n = 0; ; n++) { try { await coordinator.capture(); return; }
        catch (error) { if (n >= 100) throw Error(`${String(error)}: ${JSON.stringify(coordinator.inspectRecovery())}`, { cause: error }); await new Promise(resolve => setTimeout(resolve, 10)); } } };
    const settle = async () => {
        for (let n = 0; n < 3; n++) {
            for (const owner of document.querySelectorAll('cem-theme-switch,cem-icon-button,cem-icon,cem-dropdown,cem-menu,cem-menu-item,cem-action,storage-writer')) await runtime.whenRenderSettled(owner);
            await new Promise(requestAnimationFrame);
        }
    };
    const refused = async (work: () => unknown) => { try { await work(); } catch (error) {
        check(/stale|unsupported|unavailable|ticket|unknown|coverage|storage-authority/.test(String(error)), String(error)); return;
    } throw Error('changed storage owner admitted'); };
    try {
        // The theme choices are an inert dropdown payload. Every lane needs the
        // production dropdown/menu declarations to materialize its control inventory.
        for (const source of sources) {
            const parsed = new DOMParser().parseFromString(source, 'text/html').querySelector('cem-element')!;
            const declaration = document.createElement('div');
            for (const attribute of [...parsed.attributes]) declaration.setAttribute(attribute.name, attribute.value);
            declaration.append(document.importNode(parsed.querySelector('template')!, true)); document.head.append(declaration);
            runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        }
        const declaration = document.createElement('div'), template = document.createElement('template'); declaration.setAttribute('tag', 'storage-writer');
        template.type = 'text/cem-ml'; template.textContent = `{slice @name=edit}{local-storage @slice=stored @key="${keys[2]}" @type=text @value={datadom.slices.edit ?? "seed"}}{input @id=storage-focus @slice=edit @slice-event=input @slice-value="$target.value" @value=seed}{output | {datadom.slices.stored}}`;
        declaration.append(template); document.head.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
        localStorage.setItem(keys[0], 'cem-theme-dark'); localStorage.setItem(keys[1], 'cem-theme-contrast-light');
        const theme = document.createElement('cem-theme-switch'), example = document.createElement('cem-theme-switch'), writer = document.createElement('storage-writer');
        theme.setAttribute('storage-key', keys[0]); example.setAttribute('storage-key', keys[1]); document.body.append(theme, example, writer);
        stage = 'initial rendering'; await settle();
        check(subscriptions.size === 2, 'independent storage listeners not installed');
        check(theme.getAttribute('data-theme') === 'cem-theme-dark' && example.getAttribute('data-theme') === 'cem-theme-contrast-light', 'independent theme storage not read');
        const input = writer.querySelector('input')!; input.value = 'Edited é😀'; input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        await settle(); input.focus(); input.setSelectionRange(2, 7, 'backward'); await settle();
        check(localStorage.getItem(keys[2]) === 'Edited é😀', 'initial storage edit not persisted');
        // The public inventory has six choices, including Presentation, plus
        // one trigger. Retain every original control through owner handoff.
        const choices = [
            ['light', 'Light'], ['dark', 'Dark'], ['contrast-light', 'Contrast light'],
            ['contrast-dark', 'Contrast dark'], ['projector', 'Presentation'], ['native', 'System'],
        ] as const;
        const themeControls = (host: HTMLElement) => {
            const triggers = [...host.querySelectorAll<HTMLButtonElement>('cem-icon-button[part=trigger] button')];
            const items = [...host.querySelectorAll<HTMLButtonElement>('cem-menu cem-icon-button button')];
            check(triggers.length === 1 && triggers[0].getAttribute('aria-label') === 'Change theme', 'theme trigger inventory changed');
            check(items.length === choices.length, `theme choice inventory changed: ${items.length}`);
            for (const [index, [mode, label]] of choices.entries()) {
                const button = items[index];
                check(button.value === `cem-theme-${mode}` && button.closest('cem-icon-button')?.getAttribute('value') === button.value
                    && button.getAttribute('aria-label') === label && button.getAttribute('role') === 'menuitemradio', `theme choice changed: ${mode}`);
            }
            const controls = [...triggers, ...items], buttons = [...host.querySelectorAll('button')];
            check(buttons.length === controls.length && buttons.every((button, index) => button === controls[index]), 'unexpected theme control');
            return controls;
        };
        const currentNodes = () => {
            const editor = writer.querySelector('input');
            if (!editor) throw Error('storage editor input missing');
            return [...themeControls(theme), ...themeControls(example), editor];
        };
        const nodes = currentNodes();
        check(nodes.at(-1) === input, 'storage editor input replaced');
        const popupModule = scenario.includes('-popup') ? await load(new URL('lib/popup-capability.js', base).href) : undefined;
        const popup = scenario.includes('-popup') ? theme.querySelector<HTMLElement>('cem-dropdown') : null, trigger = theme.querySelector<HTMLButtonElement>('cem-icon-button[part=trigger] button');
        let panel: HTMLElement | null = null;
        if (scenario.includes('-popup')) {
            check(popup && trigger, 'production external popup not rendered');
            if (scenario.endsWith('unowned')) {
                const unowned = document.createElement('button'); unowned.id = 'unowned-trigger'; document.body.append(unowned);
                popup!.setAttribute('trigger-for', '#unowned-trigger'); await settle();
                await refused(() => coordinator.capture()); await refused(() => coordinator.prepareResume());
                check(!coordinator.lastCommitted(), 'partial external owner checkpoint'); return `${scenario} text storage passed`;
            }
            if (scenario.endsWith('reference')) {
                writer.id = 'theme-boundary'; writer.style.cssText = 'display:block;position:fixed;inset:0;width:280px;height:140px;pointer-events:none'; popup!.setAttribute('anchor', '@theme-trigger'); popup!.setAttribute('boundary', '#theme-boundary');
                popup!.setAttribute('focus-target', 'none'); popup!.setAttribute('return-focus', '#storage-focus');
            }
            popup!.setAttribute('open', 'true'); await settle(); panel = popup!.querySelector<HTMLElement>(':scope > [part~=popup]');
            check(panel && !panel.hidden && trigger!.getAttribute('aria-expanded') === 'true', 'external popup not open');
        }
        const retainedFocus = scenario.includes('-popup') ? theme.querySelector<HTMLButtonElement>('cem-icon-button[value=cem-theme-light] button')! : input;
        retainedFocus.focus(); await settle();
        const negative = scenario !== 'worker' && scenario !== 'fallback' && !scenario.endsWith('-popup') && !scenario.endsWith('-popup-reference');
        const operation = coordinator.operation.bind(coordinator);
        coordinator.operation = (owner: string) => { writes++; return operation(owner); };
        await capture();
        check(coordinator.inspectRecovery().owners.filter((owner: any) => owner.tag === 'cem-theme-switch').every((owner: any) => owner.adapterAvailable), 'theme adapter not available');
        for (let cycle = 0; cycle < (negative ? 1 : 2); cycle++) {
            stage = `retire ${cycle}`; const before = coordinator.lastCommitted().receipt;
            const group = new CemNativeGenerationGroup([coordinator.generationParticipant()]);
            const consent = fallback ? heap.retirementConsent([embedding]) : undefined;
            const proof = await coordinator.closeRenderingGeneration(5000, consent); await capture(); const ticket = coordinator.prepareResume();
            check(subscriptions.size === 0, 'old storage listeners not parked');
            const retired = await coordinator.retireRenderingGeneration(proof, 5000, consent), previous = admission;
            stage = `allocate ${cycle}`; allocation.phase('allocation-start');
            try { admission = await group.allocate([retired]); allocation.phase('allocation-admitted'); }
            catch (error) { allocation.phase('allocation-refused'); throw error; }
            const mutate = () => {
                if (scenario.endsWith('raw')) {
                    originalSet.call(localStorage, keys[0], 'cem-theme-native');
                    window.dispatchEvent(new StorageEvent('storage', { key: keys[0], storageArea: localStorage }));
                    check(runtime.readInstanceSnapshot(theme).slices.selection === 'cem-theme-dark', 'parked storage event changed canonical selection');
                }
                if (scenario.endsWith('key')) theme.setAttribute('storage-key', keys[3]);
                if (scenario.endsWith('source')) template.textContent += '{p | changed}';
                if (scenario.endsWith('authority')) Object.defineProperty(window, 'localStorage', { configurable: true, value: { getItem: (key: string) => storage.getItem(key) } });
                if (scenario.endsWith('method')) Storage.prototype.getItem = function(key: string) { return originalGet.call(this, key); };
                if (scenario.endsWith('trigger')) trigger!.replaceWith(trigger!.cloneNode(true));
                if (scenario.endsWith('policy')) popup!.setAttribute('anchor-lost', 'freeze');
                if (scenario.endsWith('controller')) { popupModule.CEM_POPUP_CAPABILITY.disconnected(popup); popupModule.CEM_POPUP_CAPABILITY.connected(popup); popupModule.CEM_POPUP_CAPABILITY.rendered(popup); }
                if (scenario.endsWith('geometry')) {
                    const rect = trigger!.getBoundingClientRect.bind(trigger);
                    trigger!.getBoundingClientRect = () => { const value = rect(); return new DOMRect(value.x + 7, value.y, value.width, value.height); };
                }
                if (scenario.endsWith('viewport')) Object.defineProperty(window, 'innerWidth', { configurable: true, value: window.innerWidth + 40 });
            };
            if (negative && !scenario.includes('late-')) mutate();
            stage = `prepare ${cycle}`;
            if (negative && !scenario.includes('late-')) {
                await refused(() => resumeCemCheckpointOwners(admission, [ticket]));
            } else {
                const resumed = await resumeCemCheckpointOwners(admission, [ticket]);
                if (negative) { mutate(); await refused(async () => { for (const owner of resumed.owners) await owner.owner.resume(); }); }
                else {
                    stage = `resume ${cycle}`; for (const owner of resumed.owners) await owner.owner.resume(); previous?.revoke(); await settle(); await capture();
                    heap = admission.generations[0].runtime; if (fallback) embedding = heap.claimOwnership();
                    check(subscriptions.size === 2, 'fresh storage listeners missing or duplicated');
                    if (popup) {
                        check(popup.querySelector(':scope > [part~=popup]') === panel && panel && !panel.hidden
                            && trigger!.getAttribute('aria-expanded') === 'true', 'popup intent/DOM not retained');
                        check(coordinator.lastCommitted().receipt.relationships.some((edge: any) => edge.property === 'trigger-for'), 'external trigger endpoint omitted');
                    }
                    check(coordinator.lastCommitted().receipt.owners.every((owner: any, index: number) => owner.acceptedEventSequence === before.owners[index].acceptedEventSequence), 'resume manufactured input');
                }
            }
            const nativeWithdrawal = negative && (scenario.endsWith('trigger') || scenario.endsWith('controller'));
            if (nativeWithdrawal) check(panel?.hidden && !panel.matches(':popover-open'), 'revoked native popup still visible');
            check(writes === 0 && input.value === 'Edited é😀' && input.selectionStart === 2 && input.selectionEnd === 7
                && input.selectionDirection === 'backward' && document.activeElement === (nativeWithdrawal ? input : retainedFocus), 'storage replay or lost draft/focus/selection');
            if (!scenario.endsWith('trigger')) {
                check(nodes.every(node => node.isConnected), 'theme/editor nodes replaced');
                check(currentNodes().every((node, index) => node === nodes[index]), 'theme/editor control identities changed');
            }
            if (negative) return `${scenario} text storage passed`;
            if (popup && cycle === 0) {
                trigger!.style.marginLeft = '12px'; window.dispatchEvent(new Event('resize')); await settle(); await capture();
                check(!panel!.hidden && document.activeElement === retainedFocus, 'settled viewport reflow lost popup/focus');
            }
        }
        stage = 'fresh storage and selection';
        originalSet.call(localStorage, keys[0], 'cem-theme-native');
        window.dispatchEvent(new StorageEvent('storage', { key: keys[0], storageArea: localStorage, newValue: 'cem-theme-native' })); await settle();
        check(theme.getAttribute('data-theme') === 'cem-theme-native' && example.getAttribute('data-theme') === 'cem-theme-contrast-light', 'fresh independent live subscription failed');
        const openThemeMenu = async () => {
            const surface = theme.querySelector<HTMLElement>('cem-dropdown > [part~=popup]');
            if (!surface || !trigger) throw Error('fresh theme menu missing');
            if (surface.hidden) { trigger.click(); await settle(); }
            check(!surface.hidden && trigger.getAttribute('aria-expanded') === 'true', 'fresh theme trigger did not open its menu');
        };
        // With production menu controllers mounted, activate choices only through
        // an open menu, as the user would; hidden-choice clicks are not interaction.
        await openThemeMenu();
        theme.querySelector<HTMLButtonElement>('cem-icon-button[value=cem-theme-light] button')!.click(); await settle();
        check(localStorage.getItem(keys[0]) === 'cem-theme-light' && localStorage.getItem(keys[1]) === 'cem-theme-contrast-light', 'new theme selection not persisted independently');
        await openThemeMenu();
        const presentation = theme.querySelector<HTMLButtonElement>('cem-icon-button[value=cem-theme-projector] button');
        if (!presentation) throw Error('Presentation control missing after repeated handoff');
        presentation.click(); await settle();
        check(theme.getAttribute('data-theme') === 'cem-theme-projector' && presentation.getAttribute('aria-checked') === 'true'
            && localStorage.getItem(keys[0]) === 'cem-theme-projector' && localStorage.getItem(keys[1]) === 'cem-theme-contrast-light'
            && example.getAttribute('data-theme') === 'cem-theme-contrast-light', 'Presentation selection not persisted independently');
        check(currentNodes().every((node, index) => node === nodes[index]) && input.value === 'Edited é😀', 'Presentation selection replaced controls or draft');
        input.value = 'Fresh é😀'; input.dispatchEvent(new InputEvent('input', { bubbles: true })); await settle();
        check(localStorage.getItem(keys[2]) === 'Fresh é😀' && writes > 0, 'new explicit storage edit blocked');
        stage = 'new key'; theme.setAttribute('storage-key', keys[3]); await settle();
        originalSet.call(localStorage, keys[3], 'cem-theme-dark'); window.dispatchEvent(new StorageEvent('storage', { key: keys[3], storageArea: localStorage })); await settle();
        check(theme.getAttribute('data-theme') === 'cem-theme-dark', 'new key subscription not installed');
        return `${scenario} text storage passed`;
    } catch (error) { throw Error(`${scenario}/${stage}: ${error instanceof Error ? error.stack : String(error)} allocation=${JSON.stringify(allocation.snapshot())}`, { cause: error }); }
    finally { clearInterval(progress); Object.defineProperty(window, 'localStorage', storageProperty); Storage.prototype.getItem = originalGet; admission?.revoke(); coordinator.dispose(); scope.dispose();
        window.addEventListener = add; window.removeEventListener = remove;
        for (const key of keys) localStorage.removeItem(key); document.body.replaceChildren(); }
}
async function textStorageResumeStory(canvasElement: HTMLElement, scenarios: string[]) {
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); root.append(frame); let stop = () => undefined;
        let allocation: unknown;
        try {
            const result = new Promise<string>((resolve, reject) => {
                let stage = 'load'; const timer = setTimeout(() => reject(Error(`${scenario}/${stage}: text storage timed out; allocation=${JSON.stringify(allocation)}`)), 25000);
                const receive = (event: MessageEvent) => { if (event.source !== frame.contentWindow) return;
                    if (event.data?.progress) { stage = event.data.progress; allocation = event.data.allocation; return; } if (event.data?.id !== id) return;
                    if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result); };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${hook}(${isolatedTextStorageResume.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify([iconDeclaration, iconButtonDeclaration, actionDeclaration, menuItemDeclaration, menuDeclaration, dropdownDeclaration, themeSwitchDeclaration])}, (${createWorkerAllocationDiagnostics.toString()})())
                .then(result => parent.postMessage({id:${JSON.stringify(id)},result},'*'), error => parent.postMessage({id:${JSON.stringify(id)},error:error.stack||String(error)},'*'));</script>`;
            expect(await result).toBe(`${scenario} text storage passed`);
        } finally { stop(); frame.remove(); }
    }
}
export const ThemeTextStorageRepeatedRuntimeResume: Story = { render: () => '<section aria-label="Theme text storage fresh runtime resume"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker', 'fallback']) };
export const ThemeTextStorageAuthorityRefusals: Story = { render: () => '<section aria-label="Theme storage authority refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-raw', 'fallback-key', 'worker-source', 'fallback-authority']) };
export const ThemeTextStorageLateRefusals: Story = { render: () => '<section aria-label="Late theme storage refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['fallback-late-raw', 'worker-late-key', 'fallback-late-source', 'worker-late-authority']) };

export const ThemeExternalPopupRepeatedResume: Story = { render: () => '<section aria-label="Production theme external popup recovery"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup', 'fallback-popup']) };

export const ThemeTextStorageCallbackRefusals: Story = { render: () => '<section aria-label="Changed theme storage callback refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-method', 'fallback-late-method']) };

export const ThemePopupReferenceGeometryResume: Story = { render: () => '<section aria-label="Owned popup reference geometry recovery"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup-reference', 'fallback-popup-reference']) };
export const ThemePopupEndpointRefusals: Story = { render: () => '<section aria-label="Popup endpoint ownership refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup-unowned', 'fallback-popup-unowned', 'worker-popup-trigger', 'fallback-popup-late-trigger']) };
export const ThemePopupPolicyRefusals: Story = { render: () => '<section aria-label="Changed popup policy refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup-policy', 'fallback-popup-late-policy']) };
export const ThemePopupGeometryRefusals: Story = { render: () => '<section aria-label="Stale popup layout refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup-geometry', 'fallback-popup-late-geometry', 'worker-popup-viewport', 'fallback-popup-late-viewport']) };

export const ThemePopupControllerRefusals: Story = { render: () => '<section aria-label="Replaced popup controller refusal"></section>',
    play: async ({ canvasElement }) => textStorageResumeStory(canvasElement, ['worker-popup-controller', 'fallback-popup-late-controller']) };

export const ParentKeepsUnchangedChildInputs: Story = {
    render: () => '<section aria-label="Retained child inputs"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        const f = fixture(root, false);
        try {
            const child = await f.create('{button @type=button | Content}', 'cem-ml');
            const parent = await f.create(`{attribute @name=tick | 0}{attribute @name=setting | false}{p | {$tick}}{${child.localName} @open={if $setting == "remove" { null } else { $setting }} @data-choice=original}`);
            await f.runtime.whenRenderSettled(parent);
            const nested = parent.querySelector<HTMLElement>(child.localName)!; await f.runtime.whenRenderSettled(nested);
            const button = nested.querySelector<HTMLButtonElement>('button')!;
            nested.setAttribute('open', 'true'); nested.removeAttribute('data-choice'); button.focus();
            await f.runtime.whenRenderSettled(nested);
            parent.setAttribute('tick', '1'); await f.runtime.whenRenderSettled(parent);
            expect(nested.getAttribute('open')).toBe('true'); expect(nested.hasAttribute('data-choice')).toBe(false);
            expect(nested.querySelector('button')).toBe(button); expect(document.activeElement).toBe(button);
            parent.setAttribute('setting', 'changed'); await f.runtime.whenRenderSettled(parent);
            expect(nested.getAttribute('open')).toBe('changed');
            nested.setAttribute('open', 'live'); await f.runtime.whenRenderSettled(nested);
            parent.setAttribute('setting', 'remove'); await f.runtime.whenRenderSettled(parent);
            expect(nested.hasAttribute('open')).toBe(false);
            parent.setAttribute('setting', 'false'); await f.runtime.whenRenderSettled(parent);
            expect(nested.getAttribute('open')).toBe('false');
        } finally { f.dispose(); }
    },
};


async function mediaResumeStory(canvasElement: HTMLElement, scenarios: string[], driver = isolatedMediaResume) {
    const root = canvasElement.querySelector('section')!, base = new URL('../../dist/', import.meta.url).href;
    for (const scenario of scenarios) {
        const frame = document.createElement('iframe'), id = crypto.randomUUID(); root.append(frame); let stop = () => undefined;
        let allocation: unknown;
        try {
            const result = new Promise<string>((resolve, reject) => {
                let stage = 'load'; const timer = setTimeout(() => reject(Error(`${scenario}/${stage}: retained media timed out; allocation=${JSON.stringify(allocation)}`)), 25000);
                const receive = (event: MessageEvent) => { if (event.source !== frame.contentWindow) return;
                    if (event.data?.progress) { stage = event.data.progress; allocation = event.data.allocation; return; } if (event.data?.id !== id) return;
                    if (event.data.allocation) allocation = event.data.allocation;
                    if (event.data.error) reject(Error(event.data.error)); else resolve(event.data.result); };
                window.addEventListener('message', receive); stop = () => { clearTimeout(timer); window.removeEventListener('message', receive); };
            });
            const hook = import.meta.env.MODE === 'test' ? 'globalThis.__vitest_browser_runner__ = { wrapDynamicImport: f => f() };' : '';
            frame.srcdoc = `<script type="module">${hook}const allocation = (${createWorkerAllocationDiagnostics.toString()})();
                (${driver.toString()})(${JSON.stringify(base)}, url => import(url), ${JSON.stringify(scenario)}, ${JSON.stringify(mediaPreviewDeclaration)}, undefined, allocation)
                .then(result => parent.postMessage({id:${JSON.stringify(id)},result,allocation:allocation.snapshot()},'*'), error => parent.postMessage({id:${JSON.stringify(id)},error:error.stack||String(error)},'*'));</script>`;
            expect(await result).toBe(`${scenario} media passed`);
            if (scenario === 'worker-static-change') {
                const trace = allocation as ReturnType<ReturnType<typeof createWorkerAllocationDiagnostics>['snapshot']>;
                expect(trace.workers.some(worker => worker.fresh && worker.events.some(event => event.phase === 'headroom-ready'))).toBe(true);
                console.warn('cem.worker-allocation', JSON.stringify(trace));
            }
        } finally { stop(); frame.remove(); }
    }
}
export const RetainedMediaControllerRepeatedResume: Story = { render: () => '<section aria-label="Retained live and artifact preview controllers"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker', 'fallback']) };
export const RetainedMediaControllerRefusals: Story = { render: () => '<section aria-label="Stale preview controller refusals"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker-refuse', 'fallback-release', 'worker-frame']) };

export const StaticPreviewRepeatedResume: Story = { render: () => '<section aria-label="Static preview retained presentations"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker-static', 'fallback-static']) };
export const StaticPreviewRefusals: Story = { render: () => '<section aria-label="Changed static preview refusals"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker-static-change', 'fallback-static-frame']) };
export const RestrictedHttpPreviewRepeatedResume: Story = { render: () => '<section aria-label="Restricted HTTP native source receipts"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker-http', 'fallback-http', 'worker-http-refuse']) };

export const NestedWidgetControlOwnership: Story = {
    render: () => '<section aria-label="Nested control ownership"><button data-cem-render-node-id="local">Parent</button><div><button data-cem-render-node-id="local">Child</button></div></section>',
    play: async ({ canvasElement }) => {
        const host = canvasElement.querySelector('section')!, parent = host.querySelector('button')!, child = host.querySelector('div')!;
        const owns = (node: HTMLElement) => node.parentElement === host;
        const read = () => captureCheckpointControls([...host.querySelectorAll('button')].filter(owns));
        const capability = { kind: 'native-list' as const, selectable: false, scrollTop: 0, scrollLeft: 0 };
        const guard = () => prepareCemRetainedWidgetResume(host, capability, read()!, read, () => capability, owns);
        const initial = guard(); expect(initial.current()).toBe(true);
        child.append(parent); expect(initial.current()).toBe(false);
        host.prepend(parent); const retained = guard(); parent.replaceWith(parent.cloneNode(true)); expect(retained.current()).toBe(false);
        const current = host.querySelector('button')!; host.append(current.cloneNode(true));
        expect(guard).toThrow('widget-stale');
    },
};

export const RetainedMediaLoadAcknowledgment: Story = {
    render: () => '<section aria-label="Current live document publication acknowledgments"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker-load', 'fallback-load']),
};

export const ReplacedOwnerFreshSealing: Story = {
    render: () => '<section aria-label="Fresh sealing after complete owner replacement"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['worker', 'fallback'], isolatedOwnerReplacement),
};

export const LateNativeSelectionRecovery: Story = { render: () => '<section aria-label="Delayed native selection recovery"></section>',
    play: async ({ canvasElement }) => mediaResumeStory(canvasElement, ['fallback-select', 'worker-select', 'fallback-select-change', 'worker-select-synthetic']),
};

export const SuggestionsLateNativeSelectionCapture: Story = { render: () => '<section aria-label="Suggestions native selection acknowledgment"></section>',
    play: async ({ canvasElement }) => activeSuggestionsCheckpointContract(canvasElement, false, true),
};

export const NativePopupProviderActionProof: Story = {
    render: () => '<section aria-label="Native popup provider action proof"></section>',
    play: async ({ canvasElement }) => {
        await init(); const root = canvasElement.querySelector('section')!;
        root.setAttribute('interaction-scope', 'provider-popup');
        for (const fallback of [false, true]) {
            const f = fixture(root, fallback);
            try {
                const action = await f.create(declarationTemplate(actionDeclaration), 'cem-ml', root, 'Open provider popup', 'action-command', { 'interaction-name': 'provider' });
                await f.runtime.whenRenderSettled(action);
                const popup = await f.create(declarationTemplate(dropdownDeclaration), 'cem-ml', root, '<input aria-label="Provider note" value="Retained">', 'popup', { 'trigger-for': '@provider', open: 'false' });
                await f.runtime.whenRenderSettled(popup);
                const button = action.querySelector('button')!;
                const panel = popup.querySelector<HTMLElement>('[part=popup]')!;
                await waitFor(() => expect(button.popoverTargetElement).toBe(panel));
                await waitFor(async () => f.coordinator.capture());
                button.click();
                expect(panel.matches(':popover-open')).toBe(true);
                await Promise.all([f.runtime.whenRenderSettled(action), f.runtime.whenRenderSettled(popup)]);
                await waitFor(async () => f.coordinator.capture());
                const guard = prepareCemActionCommandGuard(action);
                expect(guard()).toBe(true);
                button.setAttribute('popovertarget', 'forged-provider-target');
                expect(guard()).toBe(false);
                await expect(f.coordinator.capture()).rejects.toThrow('unavailable');
                await waitFor(() => expect(panel.matches(':popover-open')).toBe(false));
            } finally { f.dispose(); }
        }
    },
};
