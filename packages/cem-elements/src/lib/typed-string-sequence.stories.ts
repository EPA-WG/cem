import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { expect } from 'storybook/test';
import { createCemDeclarationScope } from './declaration-scope.js';
import type { DataIslandSnapshot } from './cem-elements.js';
import { DEFAULT_CEM_VALUE_ARTIFACT_LIMITS, exportNativeCemSlices, importNativeCemSlices, type NativeCemValue, type NativeCemSliceBinding } from './native-values.js';
import { edgeContentAddress, preparePatchFramesForRange, renderedNativeAttributeBindings } from './projection.js';
import { cemProcessingHostForScope } from './internal/runtime-support/processing-host-runtime.js';
import { createCemProcessingTextSource, type CemProcessingRenderDiffInput } from './internal/runtime-support/processing-host.js';

export default { title: 'CEM Elements/Typed String Sequence Transport', tags: ['test'] } satisfies Meta;
type Story = StoryObj;
let sequence = 0;
const fixtures = [
    { url: new URL('../../../cem_ql/tests/fixtures/typed-string-sequence/empty.cemv', import.meta.url), values: [] },
    { url: new URL('../../../cem_ql/tests/fixtures/typed-string-sequence/single-empty.cemv', import.meta.url), values: [''] },
    { url: new URL('../../../cem_ql/tests/fixtures/typed-string-sequence/strings.cemv', import.meta.url), values: ['', ' a,b ', '"<&', 'line\r\nnext', '👩🏽‍💻', 'same', 'same'] },
];

function scenario(fallback: boolean): Story {
    return {
        render: () => '<section aria-label="Typed native string transport fixture"></section>',
        play: async ({ canvasElement }) => {
            const canvas = canvasElement.querySelector('section')!;
            const scope = createCemDeclarationScope({ document });
            const host = cemProcessingHostForScope(scope, {
                workerScriptUrl: new URL('./internal/runtime-support/processing-worker.js', import.meta.url),
                workerFactory: request => { if (fallback) throw new Error('fixture selects fallback'); return new Worker(request.scriptUrl, { type: request.type, name: request.name }); },
                poolPolicy: { workerCount: 1, maxWorkers: 1 },
            });
            const tag = `cem-string-transport-${++sequence}`, templateArtifactId = `${tag}-template`;
            let revision = 0;
            let previousRenderPlan: CemProcessingRenderDiffInput['previousRenderPlan'];
            const source = '{output @selected-values={dom:reference(datadom.slices.people.targets)} | {cem:for-each @select=datadom.slices.people.targets @as=value | {span | {$value}}}}';
            const bounds = { start: document.createComment('start'), end: document.createComment('end') };
            canvas.append(bounds.start, bounds.end);
            try {
                const compiled = await host.compile({ language: 'cem-ml', producedTag: tag, templateArtifactId, registrationIdentity: `registration:${tag}`,
                    source: createCemProcessingTextSource(source), sourceRef: { kind: 'inline', value: tag }, resolverIdentity: 'typed-string-test', scopePolicyStamp: 'policy', sourceMapMode: 'dev' }).result;
                const snapshot: DataIslandSnapshot = { instanceId: `${tag}-instance`, producedTag: tag, declarationTag: 'cem-element', templateArtifactId,
                    dataRevision: '0', outputTarget: 'light-dom', scopePolicyStamp: 'policy', privacyPolicyStamp: 'privacy', sourceMapMode: 'dev',
                    hostAttributes: {}, dataset: {}, slices: { people: null }, validationState: {}, eventPayloads: {},
                    payload: { roots: [], byKey: {}, choices: [], options: [], data: [], dataByValue: {}, optionsByValue: {}, elementsByAttribute: {}, slots: {}, text: '' } };
                const request = (bindings: NativeCemSliceBinding[]): CemProcessingRenderDiffInput => {
                    const dataRevision = String(++revision);
                    return { artifact: compiled.artifact, snapshot: { ...snapshot, dataRevision, nativeSlices: bindings },
                        revision: { instanceId: snapshot.instanceId, templateArtifactId, dataRevision, scopePolicyStamp: 'policy', outputTarget: 'light-dom' },
                        data: { people: null }, scopeUid: tag, nativeSlices: bindings, nativeValueLimits: DEFAULT_CEM_VALUE_ARTIFACT_LIMITS, previousRenderPlan };
                };
                const render = async (bindings: NativeCemSliceBinding[]) => {
                    const result = await host.renderDiff(request(bindings)).result;
                    expect(result.diagnostics).toEqual([]);
                    expect(preparePatchFramesForRange(bounds, result.frames, result.revision, document).commit(result.revision).status).toBe('applied');
                    previousRenderPlan = result.nextRenderPlan;
                };
                for (const fixture of fixtures) {
                    const response = await fetch(fixture.url); expect(response.ok).toBe(true);
                    const artifact = await response.arrayBuffer();
                    const value: NativeCemValue = { kind: 'cem-native-value-v1', artifact, index: 0, contentHash: edgeContentAddress('sanitized-snapshot', artifact).digest };
                    // JSON is only the explicit saved-state envelope: payload remains opaque bytes.
                    const saved = JSON.parse(JSON.stringify(exportNativeCemSlices([{ name: 'people', value }])));
                    const restored = importNativeCemSlices(saved);
                    expect(new Uint8Array(restored[0].value.artifact)).toEqual(new Uint8Array(artifact));
                    await render(restored);
                    expect([...canvas.querySelectorAll('output span')].map(n => n.textContent)).toEqual(fixture.values);
                    const nativeAttribute = renderedNativeAttributeBindings(canvas.querySelector('output')!).find(a => a.name === 'selected-values')!;
                    expect(nativeAttribute).toBeDefined();
                    const wrapped = importNativeCemSlices(JSON.parse(JSON.stringify(exportNativeCemSlices([{ name: 'people', value: nativeAttribute.value, attribute: 'selected-values' }]))));
                    await render(wrapped);
                    expect([...canvas.querySelectorAll('output span')].map(n => n.textContent)).toEqual(fixture.values);
                    const refused = await host.renderDiff(request([{ ...wrapped[0], attribute: 'wrong-name' }])).result;
                    expect(refused.diagnostics).toEqual([expect.objectContaining({
                        code: 'cem.value.binding', severity: 'error', message: 'Native event attribute does not match its binding',
                    })]);
                    // Error plans are not published; the owner-level publication guard is MV-04.
                    const corrupted = artifact.slice(0); new Uint8Array(corrupted)[5] ^= 1;
                    await expect(host.renderDiff(request([{ name: 'people', value: { ...value, artifact: corrupted } }])).result).rejects.toThrow();
                    await expect(host.renderDiff({ ...request(restored), nativeValueLimits: { ...DEFAULT_CEM_VALUE_ARTIFACT_LIMITS, maxBytes: 1 } }).result).rejects.toThrow();
                    // A refusal must not poison the next ordinary transport request.
                    await render(restored);
                    expect([...canvas.querySelectorAll('output span')].map(n => n.textContent)).toEqual(fixture.values);
                }
                expect(host.mode).toBe(fallback ? 'main-thread' : 'worker');
            } finally { await host.dispose({ reason: 'scope-disposed' }).result; scope.dispose(); canvas.replaceChildren(); }
        },
    };
}
export const WorkerNativeValues: Story = scenario(false);
export const FallbackNativeValues: Story = scenario(true);
