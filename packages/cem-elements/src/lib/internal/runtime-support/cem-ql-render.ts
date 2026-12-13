import { hostAttributeCommitControl, type NativeHostAttributeCommit } from './host-attribute-publication.js';
import { isStructuralContainer } from '../../structural-container.js';
import { cemMainThreadCheckpointDomain, nativeCheckpointWorkInDomain, type CemCheckpointNativeClient } from './checkpoint-domain.js';
import { resolveAriaReferenceProfile, type CemAriaReferenceProfile } from '../../aria-reference-profile.js';
import { assertElementReferenceInputs, type CemElementReferenceInputs, type CemElementPlacementUse } from '../../element-reference-inputs.js';
import { CemProcessingDiagnosticError, type CemProcessingRenderReuse, type CemProcessingDiagnostic, type CemProcessingStylesheetInput, type CemProcessingStylesheetResult, type CemProcessingNativeSessionInput, type CemProcessingNativeSessionResult } from './processing-host.js';
import { DEFAULT_CEM_VALUE_ARTIFACT_LIMITS, type NativeCemValue, type NativeCemAttributeBinding, type NativeCemSliceBinding, type CemValueArtifactLimits } from "../../native-values.js";
import {
    edgeContentAddress,
    assertProcessingBoundaryValue,
    diffRenderPlansToPatchFrames,
    isRenderMetadataAttribute,
    projectSlotsInRenderPlan,
    type EdgePatchOptions,
    type PatchFrame,
    type RenderPlan,
    type RenderPlanNode,
    type SourceMapRef,
} from '../../projection.js';
import type { CemBrowserModuleUrlMap } from './module-url-resolution.js';
import type { CemControlInputPolicy } from '../../declaration-scope.js';
import * as defaultNative from './native-runtime.js';
import type { CemQlNativeBindingContext } from './native-runtime.js';

/** Host-independent native rendering boundary. Each physical generation owns
 * its helper/cache scope; projection and DOM publication remain with the caller. */
export interface RuntimeSupportDiagnostic {
    code: string;
    severity: 'info' | 'warning' | 'error' | 'fatal';
    message: string;
    byteOffset?: number;
    sourceMapRef?: SourceMapRef;
}

export interface CemQlHostAttributeUpdate {
    name: string;
    value: string;
}

export interface CemQlRenderResult {
    renderReuse?: CemProcessingRenderReuse;
    suggestionPlacements?: { handle: string; renderNodeId: string }[];
    elementPlacementUses?: CemElementPlacementUse[];
    nodes: RenderPlanNode[];
    hostAttributeUpdates: CemQlHostAttributeUpdate[];
    hostAttributeCommit?: NativeHostAttributeCommit;
    diagnostics: RuntimeSupportDiagnostic[];
}

export interface CemQlStylesheetArtifact {
    css: string;
    scope: string | null;
}

export interface CemDomStylesheetSource extends CemQlStylesheetArtifact {
    contentType?: string | null;
}

export interface CemMlTemplateCompileResult {
    /** Conservative native host-routing policy; never an AST or admission grant. */
    legacyRuntimeResources?: boolean;
    stylesheets: CemQlStylesheetArtifact[];
    moduleMap: CemBrowserModuleUrlMap | null;
    diagnostics: RuntimeSupportDiagnostic[];
}

export interface CemQlRenderOptions {
    /** Shared processing-host admission; unavailable to authored data/templates. */
    retainedRenderAdmission?: { owner: string; scopePolicyStamp: string };
    nativeSuggestions?: { sessionId: number; publication: string };
    ariaReferenceProfile?: CemAriaReferenceProfile;
    /** Enable native relationship ID projection for this persisted producer identity. */
    elementReferenceInstanceId?: string;
    elementReferenceInputs?: CemElementReferenceInputs;
    nativeAttributes?: readonly NativeCemAttributeBinding[];
    nativeSlices?: readonly NativeCemSliceBinding[];
    nativePayload?: NativeCemValue;
    nativeValueLimits?: CemValueArtifactLimits;
    /** Prefix for deterministic source/parent/occurrence render-node ids (typically the produced tag). */
    renderNodeIdPrefix?: string;
    /** Resolver/loader for static CEMT imports. Omit when the source has no module imports. */
    moduleLoader?: CemMlTemplateModuleLoader;
}

export interface CemMlTemplateModuleLoader {
    /** Absolute URL of the root inline or external template; relative imports resolve from it. */
    rootUrl: string;
    /** Stable identity of the active scope/import-map policy. */
    resolverPolicyStamp: string;
    /** Resolve one authored import through the host's scope-aware module URL service. */
    resolve(
        specifier: string,
        referrerUrl: string,
        referrerModuleMap: CemBrowserModuleUrlMap | null
    ): string | Promise<string>;
    /** Load one resolved module URL. Defaults to an HTTP `fetch()` when omitted. */
    load?(resolvedUrl: string): string | Promise<string>;
}

export interface CemMlTemplateModuleSource {
    alias: string;
    parentUri?: string;
    uri: string;
    contentHash: string;
    source: string;
}

export interface CemXsltComponentOptions {
    entrypoint?: string;
    parameters: Array<{ name: string; select: string }>;
    modules?: Array<{ parentUri: string; href: string; uri: string; source: string; contentHash: string }>;
}

export interface CemMlTemplateModuleClosure {
    rootUri: string;
    rootContentHash: string;
    resolverPolicyStamp: string;
    entrypoint: 'body';
    parameterContract: string[];
    cemMlVersion: string;
    cemQlVersion: string;
    modules: CemMlTemplateModuleSource[];
}

export interface CemMlTemplateProcessingIdentity {
    ariaReferenceProfile?: CemAriaReferenceProfile;
    producedTag: string;
    instanceId: string;
    templateArtifactId: string;
    dataRevision: string;
    renderAttempt?: number;
    outputTarget: 'light-dom';
    scopePolicyStamp: string;
}

export interface CemMlTemplateProcessingInput {
    retainedRenderAdmission?: { owner: string; scopePolicyStamp: string };
    nativeSuggestions?: { sessionId: number; publication: string };
    elementReferenceInputs?: CemElementReferenceInputs;
    /** Opt-in ordinary HTML navigation base, captured from the owning declaration. */
    linkBaseUrl?: string;
    nativeAttributes?: readonly NativeCemAttributeBinding[];
    nativeSlices?: readonly NativeCemSliceBinding[];
    nativePayload?: NativeCemValue;
    nativeValueLimits?: CemValueArtifactLimits;
    source: string;
    data: Record<string, unknown>;
    identity: CemMlTemplateProcessingIdentity;
    payload?: unknown;
    previousRenderPlan?: RenderPlan | null;
    patchOptions?: EdgePatchOptions;
    renderNodeIdPrefix?: string;
    moduleClosure?: CemMlTemplateModuleClosure;
}

export interface CemMlTemplateArtifactPayloadKey {
    contentType: 'cem-template-artifact';
    sourceHash: string;
    cemMlVersion: string;
    cemQlVersion: string;
    sourceMapMode: 'dev' | 'prod';
}

/** Native-validated build control metadata; contains no template/data AST. */
export interface CemCompiledDeclarationMetadata {
    payloadContract?: import('../../retained-payload-contract.js').CemRetainedPayloadContract;
    contract: 'cem-declaration-metadata/1';
    tag: string;
    declaredTag: string;
    version: string | null;
    capability: string | null;
    scope: string | null;
    linkBase: 'document' | 'source';
    sourceUri: string;
    resourceBaseUrl: string;
    declarationSourceHash: string;
    templateFormat: 'cem-template-artifact/1' | 'cem-template-artifact/2' | 'cem-template-artifact/3';
    template: {
        contentHash: string; sourceHash: string; cemMlVersion: string; cemQlVersion: string;
        hostBindings: string[]; sourceMapMode: 'dev' | 'prod';
    };
    moduleMap: CemBrowserModuleUrlMap | null;
}

export interface RetainedCemMlTemplate {
    artifactId: number;
    stylesheets: CemQlStylesheetArtifact[];
    moduleMap: CemBrowserModuleUrlMap | null;
    diagnostics: RuntimeSupportDiagnostic[];
    contentHash?: string;
    formatVersion?: string;
}

export interface CemMlTemplateProcessingResult {
    renderReuse?: CemProcessingRenderReuse;
    suggestionPlacements?: { handle: string; renderNodeId: string }[];
    elementPlacementUses?: CemElementPlacementUse[];
    renderPlan: RenderPlan;
    hostAttributeUpdates: CemQlHostAttributeUpdate[];
    hostAttributeCommit?: NativeHostAttributeCommit;
    diagnostics: RuntimeSupportDiagnostic[];
    patchFrames?: PatchFrame[];
    stylesheets?: CemQlStylesheetArtifact[];
}

export interface LegacyConvertResult {
    /** Canonical CEM-ML source text for the cem_ql render boundary. */
    source: string;
    diagnostics: RuntimeSupportDiagnostic[];
}

interface WasmRenderPlan {
    renderReuse?: CemProcessingRenderReuse;
    suggestionPlacements?: { path: number[]; handle: string }[];
    ariaReferenceProfile?: CemAriaReferenceProfile;
    elementPlacementUses?: (Omit<CemElementPlacementUse, 'renderNodeId'> & { path: number[] })[];
    referenceProjectionComplete?: boolean;
    referenceProjectionCode?: string;
    referenceProjectionMessage?: string;
    domSliceOrigins?: [number[], string][];
    nativeValueArtifactId?: number | null;
    nativeValueContentHash?: string;
    nodes?: WasmRenderNode[];
    hostAttributeUpdates?: CemQlHostAttributeUpdate[];
    hostAttributeCommit?: NativeHostAttributeCommit;
    diagnostics?: WasmDiagnostic[];
}

interface WasmStylesheetArtifact {
    css?: string;
    scope?: string | null;
}

// An authored projection directive, consumed before HTML or patch serialization.
const RENDER_KEY = 'data-cem-render-key';

type WasmRenderNode = (
    | { kind: 'text'; text: string; byteOffset?: number | null }
    | { kind: 'comment'; text: string; byteOffset?: number | null }
    | {
          kind: 'element';
          tag: string;
          namespace?: string | null;
          attributes?: WasmRenderAttribute[];
          children?: WasmRenderNode[];
          byteOffset?: number | null;
      }) & { sourceMap?: unknown };

interface WasmRenderAttribute {
    nativeValueIndex?: number | null;
    name: string;
    namespace?: string | null;
    value: string;
}

interface WasmDiagnostic {
    code?: string;
    severity?: string;
    message?: string;
    byteOffset?: number | null;
}

export interface RetainedXsltComponent {
    readonly stylesheets: CemQlStylesheetArtifact[];
    readonly diagnostics: RuntimeSupportDiagnostic[];
    bindCheckpointClient(client: CemCheckpointNativeClient): void;
    render(data: Record<string, unknown>, options: CemQlRenderOptions & { documents?: { slice: string; documentId: number }[] }): Promise<CemQlRenderResult>;
    dispose(): void;
}
export interface CemRetainedXsltConstructor {
    new(source: string, uri: string, optionsJson: string, hostBindingsJson: string, controlPolicyJson?: string): RetainedXsltComponent;
    readonly prototype: RetainedXsltComponent;
}

/** One lexical helper/cache scope per physical native generation; no ambient heap switching. */
export function createCemQlRenderBindings(context: CemQlNativeBindingContext) {
    const { domain, native, initialize, usable } = context;
    const nativeCheckpointWork = <Args extends unknown[], Result>(operation: (...args: Args) => Promise<Result>, cleanup = false) =>
        nativeCheckpointWorkInDomain(domain, operation, cleanup);
    const {
        cemQlVersion,
        runtimeMemoryStatus,
        validateCheckpointControls,
        validateCheckpointRuntime,
        compileTemplate,
        adoptDomStylesheets,
        adoptInstanceStylesheets,
        beginTemplateStylesheet,
        deliverTemplateStylesheet,
        failTemplateStylesheet,
        releaseTemplateStylesheets,
        compileTemplateArtifact,
        compileTemplateModuleClosure,
        convertLegacyCustomElementTemplate,
        disposeTemplate,
        importTemplateArtifact,
        importPinnedTemplateArtifact,
        admitDeclarationMetadata,
        renderTemplateWithNativeValues,
        renderTemplateWithNativeValuesAndAdmission,
        beginDomPayloadCapture, appendDomPayloadNode, finishDomPayloadCapture, disposeDomPayloadCapture,
        finishDomLiteralNamespaceCapture, admitCapturedCanonicalSsrHost, verifyCanonicalSsrDeclaration,
        importCemDocumentValue,
        exportCemJsonValue,
        importNativeValueArtifact,
        encodeNativeStringSequence,
        decodeNativeStringSequence,
        importReferenceReloadBundle,
        parseReferenceSource,
        prepareNativeCapabilitySession,
        prepareNativeDatalist,
        publishNativeDatalist,
        nativeCapabilitySessionLength,
        nativeSuggestionRowControls,
        exportNativeCapabilityView,
        renderNativeCapabilityTemplate,
        disposeNativeCapabilitySession,
        prepareNativeSuggestions,
        configureNativeSuggestionLabels,
        exportNativeSuggestionsView,
        renderNativeSuggestionTemplate,
        publishNativeSuggestions,
        releaseNativeSuggestions,
        renderNativeSuggestionsFrame,
        disposeReferenceSource,
        disposeNativeValueArtifact,
        takeRenderValueArtifact,
        retainCemDocument,
        disposeCemDocument,
        renderTemplateSource,
        resolveModuleUrl: resolveModuleUrlWasm,
        resolveNavigationLinks: resolveNavigationLinksWasm,
        resolveResourceBase: resolveResourceBaseWasm,
        remapArtifactCss: remapArtifactCssWasm,
        templateArtifactPayloadKey,
        templateModuleImports,
        retainXsltComponent,
        renderXsltComponentWithNativeValues,
        disposeXsltComponent,
        xsltStylesheetImports,
    } = new Proxy({} as CemQlNativeBindingContext['native'], { get: (_target, key) => (...args: unknown[]) =>
        Reflect.apply(native[key as keyof CemQlNativeBindingContext['native']], undefined, args) });
    /** Retain native CSS owners from a named authored source batch; never a CSS AST. */
    const retainStylesheetSources = nativeCheckpointWork(retainStylesheetSourcesOperation);

    async function retainStylesheetSourcesOperation(sourceJson: string, instanceIdentity?: string): Promise<RetainedCemMlTemplate> {
        await ensureRuntimeReady();
        const result = JSON.parse(instanceIdentity === undefined ? adoptDomStylesheets(sourceJson)
            : adoptInstanceStylesheets(sourceJson, instanceIdentity)) as {
            artifactId?: number; stylesheets?: WasmStylesheetArtifact[]; diagnostics?: WasmDiagnostic[];
        };
        if (!Number.isSafeInteger(result.artifactId) || (result.artifactId ?? 0) < 1) {
            throw new Error(result.diagnostics?.[0]?.message ?? 'stylesheet adoption did not retain an artifact');
        }
        domain.retain('template', result.artifactId as number);
        return { artifactId: result.artifactId as number,
            stylesheets: (result.stylesheets ?? []).map(mapStylesheet), moduleMap: null,
            diagnostics: (result.diagnostics ?? []).map(mapDiagnostic) };
    }

    function releaseRetainedTemplateStylesheets(artifactId: number, consumer: string, loadId = 0): CemProcessingStylesheetResult<number> {
        domain.changed();
        return stylesheetResult(releaseTemplateStylesheets(artifactId, consumer, loadId));
    }

    const processRetainedTemplateStylesheet = (...args: Parameters<typeof processRetainedTemplateStylesheetOperation>) =>
        nativeCheckpointWork(processRetainedTemplateStylesheetOperation, args[1].action !== 'begin')(...args);

    async function processRetainedTemplateStylesheetOperation(
        artifactId: number, input: CemProcessingStylesheetInput, consumer: string,
        declarationIdentity: string, loadId = 0, portableOwner?: string,
    ): Promise<CemProcessingStylesheetResult<number>> {
        await ensureRuntimeReady();
        if (input.action === 'release') return releaseRetainedTemplateStylesheets(artifactId, consumer, loadId);
        if (input.action === 'deliver' || input.action === 'fail') {
            if (!Number.isInteger(input.requestId) || input.requestId < 1 || input.requestId > 0xffffffff) {
                throw new Error('invalid stylesheet request identity');
            }
            if (input.action === 'fail') return stylesheetResult(failTemplateStylesheet(artifactId, loadId, consumer, input.requestId, input.message));
            return stylesheetResult(deliverTemplateStylesheet(artifactId, loadId, consumer, input.requestId,
                new Uint8Array(input.bytes), input.finalUrl, input.contentType ?? ''));
        }
        return stylesheetResult(beginTemplateStylesheet(artifactId, JSON.stringify({ consumer,
            index: input.index, baseUrl: input.baseUrl, context: input.context, scope: input.scope, declarationIdentity, portableOwner })));
    }

    function stylesheetResult(json: string): CemProcessingStylesheetResult<number> {
        const result = JSON.parse(json) as CemProcessingStylesheetResult<number> | { status: 'error'; message: string; diagnostics: CemProcessingDiagnostic[] };
        if (result.status === 'error') {
            if (result.diagnostics.length) throw new CemProcessingDiagnosticError(result.diagnostics, result.message);
            throw new Error(result.message);
        }
        return result;
    }

    // Shared by engines using this WASM instance, including main-thread fallback.
    // Leases survive native cache eviction; their next render recompiles the same
    // immutable authoring inputs. A synchronous WASM render cannot be evicted midway.
    const xsltResidents = new Map<RetainedXsltComponent, number>();

    class RetainedXsltComponentImpl {
        readonly stylesheets: CemQlStylesheetArtifact[];
        readonly diagnostics: RuntimeSupportDiagnostic[];
        private disposed = false;
        private checkpointClient = domain.client();
        private ownsCheckpointClient = true;
        bindCheckpointClient(client: CemCheckpointNativeClient): void {
            const id = xsltResidents.get(this);
            if (id !== undefined) domain.transfer('xslt', id, this.checkpointClient, client);
            if (this.ownsCheckpointClient) domain.remove(this.checkpointClient);
            this.checkpointClient = client; this.ownsCheckpointClient = false;
        }

        constructor(private readonly source: string, private readonly uri: string,
            private readonly optionsJson: string, private readonly hostBindingsJson: string,
            private readonly controlPolicyJson?: string) {
            try {
                const compiled = this.ensureNative();
                this.stylesheets = (compiled.stylesheets ?? []).map(mapStylesheet);
                this.diagnostics = (compiled.diagnostics ?? []).map(mapDiagnostic);
            } catch (error) { domain.remove(this.checkpointClient); throw error; }
        }

        private ensureNative(): { artifactId: number; stylesheets?: WasmStylesheetArtifact[]; diagnostics?: WasmDiagnostic[] } {
            if (this.disposed) throw new Error('XSLT component lease is disposed');
            const retained = xsltResidents.get(this);
            if (retained !== undefined) {
                xsltResidents.delete(this);
                xsltResidents.set(this, retained);
                return { artifactId: retained };
            }
            const evict = (): boolean => {
                const oldest = xsltResidents.entries().next().value;
                if (!oldest) return false;
                xsltResidents.delete(oldest[0]);
                disposeXsltComponent(oldest[1]);
                domain.release('xslt', oldest[1]);
                return true;
            };
            if (xsltResidents.size >= 16) evict();
            for (;;) {
                try {
                    const compiled = JSON.parse(retainXsltComponent(this.source, this.uri, this.optionsJson, this.hostBindingsJson, this.controlPolicyJson)) as {
                        artifactId: number; stylesheets?: WasmStylesheetArtifact[]; diagnostics?: WasmDiagnostic[];
                    };
                    xsltResidents.set(this, compiled.artifactId);
                    domain.retain('xslt', compiled.artifactId);
                    if (this.checkpointClient) domain.adopt('xslt', compiled.artifactId, this.checkpointClient);
                    return compiled;
                } catch (error) {
                    // Native byte capacity may be reached before the handle bound.
                    const message = String(error);
                    if ((message === 'XSLT component byte limit exceeded' || message === 'XSLT component handle limit exceeded') && evict()) continue;
                    throw error;
                }
            }
        }

        async render(data: Record<string, unknown>, options: CemQlRenderOptions & { documents?: { slice: string; documentId: number }[] }): Promise<CemQlRenderResult> {
            return nativeCheckpointWork(() => this.renderOperation(data, options))();
        }
        private async renderOperation(data: Record<string, unknown>, options: CemQlRenderOptions & { documents?: { slice: string; documentId: number }[] }): Promise<CemQlRenderResult> {
            assertProcessingBoundaryValue(data, 'XSLT component control data');
            await ensureRuntimeReady();
            const { artifactId } = this.ensureNative();
            return withNativeAttributes(options, bindings => withElementReferences(options, references => mapWasmRenderPlan(renderXsltComponentWithNativeValues(
                artifactId, JSON.stringify(data), JSON.stringify(options.documents ?? []), undefined, bindings,
                JSON.stringify(options.nativeValueLimits ?? DEFAULT_CEM_VALUE_ARTIFACT_LIMITS), options.elementReferenceInstanceId, references, options.ariaReferenceProfile), options)));
        }

        dispose(): void {
            const id = xsltResidents.get(this);
            if (id !== undefined) { disposeXsltComponent(id); domain.release('xslt', id); }
            xsltResidents.delete(this);
            this.disposed = true;
            if (this.ownsCheckpointClient) domain.remove(this.checkpointClient);
        }
    }

    const retainXsltComponentSource = nativeCheckpointWork(retainXsltComponentSourceOperation);

    async function retainXsltComponentSourceOperation(source: string, uri: string, options: CemXsltComponentOptions,
        hostBindings: readonly string[], controlPolicy?: CemControlInputPolicy): Promise<RetainedXsltComponent> {
        const optionsJson = JSON.stringify(options);
        const hostBindingsJson = JSON.stringify(hostBindings);
        const controlPolicyJson = controlPolicy === undefined ? undefined : JSON.stringify(controlPolicy);
        await ensureRuntimeReady();
        return new RetainedXsltComponentImpl(source, uri, optionsJson, hostBindingsJson, controlPolicyJson);
    }

    /** Host URL resolution over typed authoring import/include edges. */
    const preflightXsltModules = nativeCheckpointWork(preflightXsltModulesOperation);

    async function preflightXsltModulesOperation(source: string, loader: CemMlTemplateModuleLoader): Promise<NonNullable<CemXsltComponentOptions['modules']>> {
        await ensureRuntimeReady();
        const root = absoluteModuleUrl(loader.rootUrl, 'root stylesheet');
        const modules: NonNullable<CemXsltComponentOptions['modules']> = [];
        const loaded = new Map<string, { source: string; contentHash: string }>();
        const expanded = new Set<string>();
        const active = new Set<string>();
        const visit = async (source: string, uri: string, depth: number): Promise<void> => {
            if (active.has(uri)) throw new Error(`cyclic XSLT import: ${uri}`);
            if (expanded.has(uri)) return;
            if (depth > 32 || expanded.size >= 64) throw new Error('XSLT import closure exceeds limits');
            active.add(uri);
            const imports = JSON.parse(xsltStylesheetImports(source, uri)) as string[];
            for (const href of new Set(imports)) {
                if (modules.length >= 128) throw new Error('XSLT import edge limit exceeded');
                const resolved = absoluteModuleUrl(await loader.resolve(href, uri, null), 'imported stylesheet');
                if (active.has(resolved)) throw new Error(`cyclic XSLT import: ${resolved}`);
                let member = loaded.get(resolved);
                if (!member) {
                    if (loaded.size >= 63) throw new Error('XSLT source count exceeds limits');
                    const text = loader.load ? await loader.load(resolved) : await fetchModuleSource(resolved);
                    if (new TextEncoder().encode(text).byteLength > 128 * 1024) throw new Error('XSLT source exceeds byte limit');
                    member = { source: text, contentHash: (await cemMlTemplateArtifactPayloadKey(text, 'dev')).sourceHash };
                    loaded.set(resolved, member);
                }
                modules.push({ parentUri: uri, href, uri: resolved, ...member });
                await visit(member.source, resolved, depth + 1);
            }
            active.delete(uri);
            expanded.add(uri);
        };
        await visit(source, root, 0);
        return modules;
    }

    let initPromise: Promise<void> | undefined;

    let ready = false;

    /** Named JSON control serialization boundary. Native code validates scalar
     * shapes, identities, limits and UTF-16 positions; no JS AST is reconstructed. */
    async function validatePortableCheckpointControls(state: string): Promise<void> {
        await ensureRuntimeReady();
        validateCheckpointControls(state);
    }

    /** Named lifecycle control DTO; native validation retains original source bytes. */
    async function validatePortableCheckpointRuntime(state: string): Promise<string> {
        await ensureRuntimeReady();
        return validateCheckpointRuntime(state);
    }

    /** Named recovery controls allocate no persistent source handles and remain
     * available after ordinary native admission closes. */
    async function processCheckpointControl(input: import('./processing-host.js').CemProcessingCheckpointControlInput): Promise<string> {
        if (typeof input.text !== 'string' || new TextEncoder().encode(input.text).byteLength > (input.action === 'seal' ? 4 : 1) * 1024 * 1024
            || input.receipt !== undefined && (typeof input.receipt !== 'string' || new TextEncoder().encode(input.receipt).byteLength > 1024 * 1024))
            throw new Error('cem.checkpoint.limit');
        await ensureRuntimeReady();
        if (input.action === 'controls') return native.validateCheckpointControls(input.text);
        if (input.action === 'runtime') return native.validateCheckpointRuntime(input.text);
        if (input.action !== 'seal' || typeof input.receipt !== 'string') throw new Error('cem.checkpoint.control');
        return native.sealCommittedCheckpoint(input.text, input.receipt);
    }

    /** Reuse native lossless color roles; only bounded presentation metadata leaves WASM. */
    const highlightSource = nativeCheckpointWork(async (input: import('./processing-host.js').CemSourceHighlightInput) => {
        if (input.source.length > 262144 || new TextEncoder().encode(input.source).byteLength > 262144
            || input.contentType.length > 128) throw new Error('cem.source_highlight.limit');
        await ensureRuntimeReady();
        const text = native.sourceHighlightPaintV1(JSON.stringify({ source: input.source, contentType: input.contentType }));
        if (text.length > 4 * 1024 * 1024) throw new Error('cem.source_highlight.limit');
        // Named paint-range DTO, never a source AST/token stream.
        const result = JSON.parse(text) as import('./processing-host.js').CemSourceHighlightResult;
        if (result.schemaVersion !== 1 || !['painted', 'unsupported', 'limited', 'invalid'].includes(result.status)
            || !Array.isArray(result.ranges) || result.ranges.length > 16384) throw new Error('cem.source_highlight.response');
        let end = 0;
        for (const range of result.ranges) {
            if (!Number.isSafeInteger(range.start) || !Number.isSafeInteger(range.end) || range.start < end
                || range.end <= range.start || range.end > input.source.length
                || !/^syntax\.(name|attribute|property|value|function|string|number|keyword|comment|text|raw|punctuation)$/.test(range.role))
                throw new Error('cem.source_highlight.response');
            end = range.end;
        }
        return result;
    });

    /** Validate scalar XML Base metadata through the shared native URL boundary. */
    const resolveDeclarationResourceBase = nativeCheckpointWork(resolveDeclarationResourceBaseOperation);

    async function resolveDeclarationResourceBaseOperation(documentUrl: string, bases: string[]): Promise<string> {
        await ensureRuntimeReady();
        return resolveResourceBaseWasm(documentUrl, JSON.stringify(bases));
    }

    /** Resolve authored navigation attributes before slot insertion and patch comparison. */
    const resolveRenderPlanLinks = nativeCheckpointWork(resolveRenderPlanLinksOperation);

    async function resolveRenderPlanLinksOperation(nodes: RenderPlanNode[], sourceUrl?: string | null): Promise<RenderPlanNode[]> {
        if (sourceUrl == null) return nodes;
        const hrefs: string[] = [];
        const collect = (nodes: RenderPlanNode[]): void => {
            for (const node of nodes) {
                if (node.kind !== 'element' || node.renderNodeId.startsWith('payload-')) continue;
                const html = node.namespace === null || node.namespace === 'http://www.w3.org/1999/xhtml';
                if (html && node.tag === 'template') continue;
                if (html && (node.tag === 'a' || node.tag === 'area')) {
                    for (const attribute of node.attributes) if (attribute.name === 'href') hrefs.push(attribute.value);
                }
                collect(node.children);
            }
        };
        collect(nodes);
        if (!hrefs.length) return nodes;
        await ensureRuntimeReady();
        const resolved = JSON.parse(resolveNavigationLinksWasm(sourceUrl, JSON.stringify(hrefs))) as string[];
        let index = 0;
        const rewrite = (nodes: RenderPlanNode[]): RenderPlanNode[] => nodes.map(node => {
            if (node.kind !== 'element' || node.renderNodeId.startsWith('payload-')) return node;
            const html = node.namespace === null || node.namespace === 'http://www.w3.org/1999/xhtml';
            if (html && node.tag === 'template') return node;
            const attributes = html && (node.tag === 'a' || node.tag === 'area')
                ? node.attributes.map(attribute => attribute.name === 'href'
                    ? { ...attribute, value: resolved[index++] } : attribute) : node.attributes;
            return { ...node, attributes, children: rewrite(node.children) };
        });
        return rewrite(nodes);
    }

    /**
     * Lazily instantiate the `cem_ql` WASM module once per host. Safe to call
     * repeatedly; concurrent callers share one initialization promise.
     */
    function ensureRuntimeReady(): Promise<void> {
        if (!usable()) return Promise.reject(new Error('cem.runtime.generation.retired'));
        if (!initPromise) {
            initPromise = Promise.resolve()
                .then(() => initialize())
                .then(() => {
                    ready = true;
                    domain.sampleWith(() => {
                        const telemetry = runtimeMemoryStatus();
                        if (telemetry.length > 2048) throw new Error('Native memory telemetry exceeds bounds');
                        // Explicit native telemetry DTO, never a CEM-tree handoff.
                        return JSON.parse(telemetry) as { softPressure: boolean; hardPressure: boolean };
                    });
                });
        }
        return initPromise;
    }

    /** Synchronous readiness probe so callers can choose a fallback before awaiting. */
    function isRuntimeReady(): boolean {
        return ready && usable();
    }

    /** The `cem_ql` engine version; only meaningful after {@link ensureRuntimeReady}. */
    function runtimeVersion(): string {
        return cemQlVersion();
    }

    /** Original CSS source and scalar URL replacements cross this explicit boundary. */
    const remapCemArtifactCss = nativeCheckpointWork(remapCemArtifactCssOperation);

    async function remapCemArtifactCssOperation(source: string, inline: boolean, replacements?: Record<string, string>): Promise<{
        resources: { specifier: string; import: boolean }[]; css: string;
    }> {
        await ensureRuntimeReady();
        return JSON.parse(remapArtifactCssWasm(source, inline, JSON.stringify(replacements ?? null)));
    }

    /**
     * Resolve one immutable module-context request through the Rust-owned resolver
     * compiled into the shared CEM-QL WASM runtime.
     */
    const resolveCemModuleUrl = nativeCheckpointWork(resolveCemModuleUrlOperation);

    async function resolveCemModuleUrlOperation(request: unknown): Promise<unknown> {
        await ensureRuntimeReady();
        return JSON.parse(resolveModuleUrlWasm(JSON.stringify(request))) as unknown;
    }

    /**
     * Compile a CEM-ML template through the `cem_ql` WASM boundary to surface
     * **declaration-time** diagnostics, returning only structural (`cem.tokenizer.*`)
     * well-formedness errors. cem-ql expression diagnostics (`cem.ql.*`) are intentionally
     * dropped here: host bindings are unknown at declaration time, so every `{$x}` would
     * otherwise report `unknown_variable`. Those surface at render instead. Awaits WASM init.
     */
    const compileCemMlTemplate = nativeCheckpointWork(compileCemMlTemplateOperation);

    async function compileCemMlTemplateOperation(source: string): Promise<CemMlTemplateCompileResult> {
        await ensureRuntimeReady();
        const result = JSON.parse(compileTemplate(source, '[]')) as {
            artifactId?: number;
            stylesheets?: WasmStylesheetArtifact[];
            moduleMap?: CemBrowserModuleUrlMap | null;
            legacyRuntimeResources?: boolean;
            diagnostics?: WasmDiagnostic[];
        };
        if (Number.isSafeInteger(result.artifactId) && (result.artifactId ?? 0) > 0) {
            disposeTemplate(result.artifactId as number);
        }
        return {
            legacyRuntimeResources: result.legacyRuntimeResources !== false,
            stylesheets: (result.stylesheets ?? []).map(mapStylesheet),
            moduleMap: result.moduleMap ?? null,
            diagnostics: (result.diagnostics ?? [])
                .filter((diagnostic) => {
                    const code = diagnostic.code ?? '';
                    return code.startsWith('cem.tokenizer.')
                        || code.startsWith('cem.ql.template.stylesheet_')
                        || code.startsWith('cem.ql.template.module_map_');
                })
                .map(mapDiagnostic),
        };
    }

    /** Compute the portable registry key without compiling the template. */
    const cemMlTemplateArtifactPayloadKey = nativeCheckpointWork(cemMlTemplateArtifactPayloadKeyOperation);

    async function cemMlTemplateArtifactPayloadKeyOperation(
        source: string,
        sourceMapMode: 'dev' | 'prod'
    ): Promise<CemMlTemplateArtifactPayloadKey> {
        await ensureRuntimeReady();
        const parsed = JSON.parse(templateArtifactPayloadKey(source, sourceMapMode)) as
            Partial<CemMlTemplateArtifactPayloadKey> & { diagnostics?: WasmDiagnostic[] };
        if (
            parsed.contentType !== 'cem-template-artifact'
            || typeof parsed.sourceHash !== 'string'
            || typeof parsed.cemMlVersion !== 'string'
            || typeof parsed.cemQlVersion !== 'string'
            || (parsed.sourceMapMode !== 'dev' && parsed.sourceMapMode !== 'prod')
        ) {
            throw new Error(parsed.diagnostics?.[0]?.message ?? 'CEM template artifact key creation failed');
        }
        return parsed as CemMlTemplateArtifactPayloadKey;
    }

    /** Build portable binary template IR for build pipelines and registry write-through. */
    const compileCemMlTemplateArtifact = nativeCheckpointWork(compileCemMlTemplateArtifactOperation);

    async function compileCemMlTemplateArtifactOperation(
        source: string,
        hostBindings: readonly string[] = [],
        sourceMapMode: 'dev' | 'prod' = 'dev'
    ): Promise<Uint8Array> {
        await ensureRuntimeReady();
        return compileTemplateArtifact(source, JSON.stringify([...hostBindings]), sourceMapMode);
    }

    /** Retain a source-compiled template for compile-once/render-many execution. */
    const retainCemMlTemplateSource = nativeCheckpointWork(retainCemMlTemplateSourceOperation);

    async function retainCemMlTemplateSourceOperation(
        source: string,
        hostBindings: readonly string[] = []
    ): Promise<RetainedCemMlTemplate> {
        await ensureRuntimeReady();
        const result = JSON.parse(compileTemplate(source, JSON.stringify([...hostBindings]))) as {
            artifactId?: number;
            stylesheets?: WasmStylesheetArtifact[];
            moduleMap?: CemBrowserModuleUrlMap | null;
            diagnostics?: WasmDiagnostic[];
        };
        if (!Number.isSafeInteger(result.artifactId) || (result.artifactId ?? 0) < 1) {
            throw new Error(result.diagnostics?.[0]?.message ?? 'CEM template compilation did not retain an artifact');
        }
        domain.retain('template', result.artifactId as number);
        return {
            artifactId: result.artifactId as number,
            stylesheets: (result.stylesheets ?? []).map(mapStylesheet),
            moduleMap: result.moduleMap ?? null,
            diagnostics: (result.diagnostics ?? []).map(mapDiagnostic),
        };
    }

    /**
     * Resolve, load, hash, and inspect the complete static CEMT import graph. I/O and URL policy stay
     * in the host; the returned immutable closure is the same JSON boundary consumed by WASM and SSR.
     */
    const preflightCemMlTemplateModules = nativeCheckpointWork(preflightCemMlTemplateModulesOperation);

    async function preflightCemMlTemplateModulesOperation(
        source: string,
        loader: CemMlTemplateModuleLoader,
        hostBindings: readonly string[] = []
    ): Promise<CemMlTemplateModuleClosure> {
        await ensureRuntimeReady();
        const rootUri = absoluteModuleUrl(loader.rootUrl, 'root template');
        const rootIdentity = await cemMlTemplateArtifactPayloadKey(source, 'dev');
        const modules: CemMlTemplateModuleSource[] = [];
        const loaded = new Map<string, { source: string; contentHash: string }>();
        const expanded = new Set<string>();
        const active = new Set<string>();

        const visit = async (moduleSource: string, moduleUri: string, depth: number): Promise<void> => {
            const inspected = JSON.parse(templateModuleImports(moduleSource, moduleUri)) as {
                imports?: Array<{ alias?: string; uri?: string }>;
                maxImportDepth?: number;
                moduleMap?: CemBrowserModuleUrlMap | null;
                diagnostics?: WasmDiagnostic[];
            };
            const fatal = (inspected.diagnostics ?? []).find(
                (diagnostic) => diagnostic.severity === 'error' || diagnostic.severity === 'fatal'
            );
            if (fatal) {
                throw new Error(`${fatal.code ?? 'cem.transform_template.module_invalid'}: ${fatal.message ?? ''}`);
            }
            const maxDepth = inspected.maxImportDepth ?? 32;
            if (depth > maxDepth) {
                throw new Error(
                    `cem.transform_template.import_depth: module import depth ${depth} exceeds ${maxDepth} at ${moduleUri}`
                );
            }
            for (const imported of inspected.imports ?? []) {
                const alias = imported.alias?.trim() ?? '';
                const specifier = imported.uri?.trim() ?? '';
                if (!alias || !specifier) {
                    throw new Error(`cem.transform_template.import_invalid: ${moduleUri} has an invalid static import`);
                }
                const resolvedUrl = absoluteModuleUrl(
                    await loader.resolve(specifier, moduleUri, inspected.moduleMap ?? null),
                    `resolved module ${specifier}`
                );
                if (active.has(resolvedUrl)) {
                    throw new Error(
                        `cem.transform_template.import_cycle: ${moduleUri} imports active module ${resolvedUrl}`
                    );
                }
                let loadedModule = loaded.get(resolvedUrl);
                if (!loadedModule) {
                    const importedSource = loader.load
                        ? await loader.load(resolvedUrl)
                        : await fetchModuleSource(resolvedUrl);
                    const contentHash = (await cemMlTemplateArtifactPayloadKey(importedSource, 'dev')).sourceHash;
                    loadedModule = { source: importedSource, contentHash };
                    loaded.set(resolvedUrl, loadedModule);
                }
                modules.push({
                    alias,
                    ...(moduleUri === rootUri ? {} : { parentUri: moduleUri }),
                    uri: resolvedUrl,
                    contentHash: loadedModule.contentHash,
                    source: loadedModule.source,
                });
                if (!expanded.has(resolvedUrl)) {
                    active.add(resolvedUrl);
                    await visit(loadedModule.source, resolvedUrl, depth + 1);
                    active.delete(resolvedUrl);
                    expanded.add(resolvedUrl);
                }
            }
        };

        active.add(rootUri);
        await visit(source, rootUri, 0);
        active.delete(rootUri);
        return {
            rootUri,
            rootContentHash: rootIdentity.sourceHash,
            resolverPolicyStamp: loader.resolverPolicyStamp,
            entrypoint: 'body',
            parameterContract: [...new Set(hostBindings)].sort(),
            cemMlVersion: rootIdentity.cemMlVersion,
            cemQlVersion: rootIdentity.cemQlVersion,
            modules,
        };
    }

    /** Compile and retain a resolver-preflighted CEMT module closure. */
    const retainCemMlTemplateModuleClosure = nativeCheckpointWork(retainCemMlTemplateModuleClosureOperation);

    async function retainCemMlTemplateModuleClosureOperation(
        source: string,
        closure: CemMlTemplateModuleClosure,
        hostBindings: readonly string[] = []
    ): Promise<RetainedCemMlTemplate> {
        await ensureRuntimeReady();
        const result = JSON.parse(
            compileTemplateModuleClosure(source, JSON.stringify(closure), JSON.stringify([...hostBindings]))
        ) as {
            artifactId?: number;
            stylesheets?: WasmStylesheetArtifact[];
            moduleMap?: CemBrowserModuleUrlMap | null;
            diagnostics?: WasmDiagnostic[];
        };
        if (!Number.isSafeInteger(result.artifactId) || (result.artifactId ?? 0) < 1) {
            throw new Error(result.diagnostics?.[0]?.message ?? 'CEM template module closure did not retain an artifact');
        }
        domain.retain('template', result.artifactId as number);
        return {
            artifactId: result.artifactId as number,
            stylesheets: (result.stylesheets ?? []).map(mapStylesheet),
            moduleMap: result.moduleMap ?? null,
            diagnostics: (result.diagnostics ?? []).map(mapDiagnostic),
        };
    }

    /** Validate binary identity against the active source/context and retain it. */
    const retainCemMlTemplateArtifact = nativeCheckpointWork(retainCemMlTemplateArtifactOperation);

    async function retainCemMlTemplateArtifactOperation(
        bytes: ArrayBuffer,
        expectedContentHash: string,
        source: string,
        hostBindings: readonly string[] = [],
        sourceMapMode: 'dev' | 'prod' = 'dev'
    ): Promise<RetainedCemMlTemplate> {
        await ensureRuntimeReady();
        return adoptTemplateImport(importTemplateArtifact(
            new Uint8Array(bytes),
            expectedContentHash,
            source,
            JSON.stringify([...hostBindings]),
            sourceMapMode
        ));
    }

    /** Strict deployment admission; never compiles or obtains original source. */
    const retainPinnedCemMlTemplateArtifact = nativeCheckpointWork(async (
        bytes: ArrayBuffer,
        expectedContentHash: string,
        payloadKey: CemMlTemplateArtifactPayloadKey,
        hostBindings: readonly string[] = []
    ): Promise<RetainedCemMlTemplate> => {
        await ensureRuntimeReady();
        return adoptTemplateImport(importPinnedTemplateArtifact(new Uint8Array(bytes), JSON.stringify({
            contentHash: expectedContentHash,
            sourceHash: payloadKey.sourceHash,
            cemMlVersion: payloadKey.cemMlVersion,
            cemQlVersion: payloadKey.cemQlVersion,
            hostBindings: [...hostBindings],
            sourceMapMode: payloadKey.sourceMapMode,
        })));
    });

    const admitCompiledDeclarationMetadata = nativeCheckpointWork(async (
        json: string, expectedHash: string
    ): Promise<CemCompiledDeclarationMetadata> => {
        await ensureRuntimeReady();
        const result = JSON.parse(admitDeclarationMetadata(json, expectedHash)) as {
            metadata?: CemCompiledDeclarationMetadata; diagnostics?: WasmDiagnostic[];
        };
        if (!result.metadata) throw new Error(`cem.declaration_artifact.invalid: ${result.diagnostics?.[0]?.message ?? 'invalid compiled declaration metadata'}`);
        return result.metadata;
    });

    function adoptTemplateImport(json: string): RetainedCemMlTemplate {
        const result = JSON.parse(json) as {
            artifactId?: number | null;
            contentHash?: string;
            formatVersion?: string;
            stylesheets?: WasmStylesheetArtifact[];
            moduleMap?: CemBrowserModuleUrlMap | null;
            diagnostics?: WasmDiagnostic[];
        };
        if (!Number.isSafeInteger(result.artifactId) || (result.artifactId ?? 0) < 1) {
            const diagnostic = result.diagnostics?.[0];
            throw new Error(`${diagnostic?.code ?? 'cem.ql.template_artifact_unsupported'}: ${
                diagnostic?.message ?? 'CEM template artifact import failed'
            }`);
        }
        domain.retain('template', result.artifactId as number);
        return {
            artifactId: result.artifactId as number,
            stylesheets: (result.stylesheets ?? []).map(mapStylesheet),
            moduleMap: result.moduleMap ?? null,
            contentHash: result.contentHash,
            formatVersion: result.formatVersion,
            diagnostics: (result.diagnostics ?? []).map(mapDiagnostic),
        };
    }

    function disposeRetainedCemMlTemplate(artifactId: number): boolean {
        const disposed = disposeTemplate(artifactId);
        domain.release('template', artifactId);
        return disposed;
    }

    /**
     * Lower a legacy `<custom-element>` HTML+XSLT template to canonical CEM-ML through the CEM-owned
     * engine (`cem_ml::legacy_custom_element`, exposed on the cem_ql WASM module). This is the single
     * legacy compiler shared by the browser runtime, CLI, and tests. Awaits WASM init on first use.
     */
    const convertLegacyTemplate = nativeCheckpointWork(convertLegacyTemplateOperation);

    async function convertLegacyTemplateOperation(source: string): Promise<LegacyConvertResult> {
        await ensureRuntimeReady();
        const result = JSON.parse(convertLegacyCustomElementTemplate(source)) as {
            source?: string;
            diagnostics?: Array<{ code?: string; message?: string }>;
        };
        return {
            source: result.source ?? '',
            // Engine conversion diagnostics carry no severity; they are advisory (unsupported
            // function / Tier-3 construct) — surface them as warnings.
            diagnostics: (result.diagnostics ?? []).map((diagnostic) => ({
                code: diagnostic.code ?? 'legacy_xslt.unknown',
                severity: 'warning' as const,
                message: diagnostic.message ?? '',
            })),
        };
    }

    /**
     * Render a canonical CEM-ML template against host/data bindings through the
     * `cem_ql` WASM render boundary, returning a serializable render plan plus
     * diagnostics. Awaits WASM initialization on first use.
     */
    const renderCemMlTemplate = nativeCheckpointWork(renderCemMlTemplateOperation);

    async function renderCemMlTemplateOperation(
        source: string,
        data: Record<string, unknown>,
        options: CemQlRenderOptions = {}
    ): Promise<CemQlRenderResult> {
        assertProcessingBoundaryValue(data, 'CEM-ML render data');
        await ensureRuntimeReady();
        if (options.moduleLoader) {
            const hostBindings = Object.keys(data ?? {});
            const closure = await preflightCemMlTemplateModules(source, options.moduleLoader, hostBindings);
            const retained = await retainCemMlTemplateModuleClosure(source, closure, hostBindings);
            try {
                const rendered = await renderRetainedCemMlTemplate(retained.artifactId, data, options);
                return {
                    ...rendered,
                    diagnostics: [...retained.diagnostics, ...rendered.diagnostics],
                };
            } finally {
                disposeTemplate(retained.artifactId);
            }
        }
        if (options.nativeAttributes?.length || options.nativeSlices?.length || options.nativePayload || options.nativeValueLimits) {
            const retained = await retainCemMlTemplateSource(source, Object.keys(data));
            try { return await renderRetainedCemMlTemplate(retained.artifactId, data, options); }
            finally { disposeTemplate(retained.artifactId); }
        }
        const planJson = renderTemplateSource(source, JSON.stringify(data ?? {}));
        return mapWasmRenderPlan(planJson, options);
    }

    function absoluteModuleUrl(value: string, label: string): string {
        try {
            return new URL(value).href;
        } catch (error) {
            throw new TypeError(`${label} URL \`${value}\` is not absolute`, { cause: error });
        }
    }

    async function fetchModuleSource(resolvedUrl: string): Promise<string> {
        const response = await fetch(resolvedUrl);
        if (!response.ok) {
            throw new Error(`template module fetch failed (${response.status}) for ${resolvedUrl}`);
        }
        return response.text();
    }

    /** Render already-compiled template IR without parsing source again. */
    const renderRetainedCemMlTemplate = nativeCheckpointWork(renderRetainedCemMlTemplateOperation);

    async function renderRetainedCemMlTemplateOperation(
        artifactId: number,
        data: Record<string, unknown>,
        // A host-local capability belongs only to the explicit retained render path.
        options: CemQlRenderOptions & { xpathCompanionId?: number; documents?: { slice: string; documentId: number }[] } = {}
    ): Promise<CemQlRenderResult> {
        assertProcessingBoundaryValue(data, 'CEM-ML render data');
        await ensureRuntimeReady();
        return withNativeAttributes(options, bindings => withElementReferences(options, references => {
            const args = [artifactId, options.xpathCompanionId ?? 0, JSON.stringify(data ?? {}),
                JSON.stringify(options.documents ?? []), bindings,
                JSON.stringify(options.nativeValueLimits ?? DEFAULT_CEM_VALUE_ARTIFACT_LIMITS), options.elementReferenceInstanceId, references, options.ariaReferenceProfile] as const;
            const json = options.retainedRenderAdmission
                ? renderTemplateWithNativeValuesAndAdmission(...args, JSON.stringify(options.retainedRenderAdmission))
                : renderTemplateWithNativeValues(...args);
            return mapWasmRenderPlan(json, options);
        }));
    }

    function withNativeAttributes<T>(options: CemQlRenderOptions, render: (bindings: string) => T): T {
        const imported = new Map<ArrayBuffer, number>();
        const limits = options.nativeValueLimits ?? DEFAULT_CEM_VALUE_ARTIFACT_LIMITS;
        let totalBytes = 0;
        try {
            const inputs = [...(options.nativeAttributes ?? []).map(b => ({ ...b, target: 'attribute', attribute: undefined })),
                ...(options.nativeSlices ?? []).map(b => ({ ...b, target: 'slice' })),
                ...(options.nativePayload ? [{ name: 'payload', value: options.nativePayload, target: 'payload', attribute: undefined }] : [])];
            const bindings = inputs.map(({ name, value, target, attribute }) => {
                if (value.kind !== 'cem-native-value-v1' || !Number.isSafeInteger(value.index) || value.index < 0) throw new TypeError('Invalid native CEM value binding');
                let artifactId = imported.get(value.artifact);
                if (artifactId === undefined) {
                    totalBytes += value.artifact.byteLength;
                    if (totalBytes > limits.maxBytes) throw new RangeError('Native CEM artifact input byte limit exceeded');
                    artifactId = importNativeValueArtifact(new Uint8Array(value.artifact), JSON.stringify(limits));
                    imported.set(value.artifact, artifactId);
                }
                return { name, artifactId, index: value.index, target, attribute };
            });
            return render(JSON.stringify(options.nativeSuggestions ? [...bindings, options.nativeSuggestions] : bindings));
        } finally {
            for (const id of imported.values()) disposeNativeValueArtifact(id);
        }
    }

    function withElementReferences<T>(options: CemQlRenderOptions, render: (metadata?: string) => T, sourceOnly = false): T {
        resolveAriaReferenceProfile(options.ariaReferenceProfile);
        if (options.ariaReferenceProfile !== undefined && !options.elementReferenceInstanceId) throw new TypeError('An explicit ARIA profile requires a producer instance');
        const input = options.elementReferenceInputs;
        if (!input) return render();
        if (!sourceOnly && !options.elementReferenceInstanceId) throw new TypeError('Reference lifecycle consumption needs a producer identity');
        const limits = options.nativeValueLimits ?? DEFAULT_CEM_VALUE_ARTIFACT_LIMITS;
        assertElementReferenceInputs(input, limits);
        const handles: number[] = [];
        try {
            const sources = input.sources.map(({ bundle, primarySourceId, ...source }) => {
                const sourceId = importReferenceReloadBundle(new Uint8Array(bundle), primarySourceId,
                    JSON.stringify({ maxBytes: limits.maxBytes, maxNodes: limits.maxValues }));
                handles.push(sourceId);
                return { ...source, sourceId };
            });
            return render(JSON.stringify({ requesting: input.requesting, sources, bindings: input.bindings, grants: input.grants, ...(input.placements ? { placements: input.placements } : {}) }));
        } finally {
            for (const id of handles) disposeReferenceSource(id);
        }
    }

    /** Session handles are local to the processing engine; JSON carries control only. */
    function nativeSessionCall<T>(call: () => T): T {
        try { return call(); }
        catch (error) {
            if (typeof error !== 'string') throw error;
            let diagnostic: { code?: unknown; message?: unknown; sourceMap?: unknown };
            try { diagnostic = JSON.parse(error); }
            catch { throw new Error(error, { cause: error }); }
            if (typeof diagnostic?.code === 'string' && typeof diagnostic.message === 'string') {
                throw new CemProcessingDiagnosticError([{ code: diagnostic.code, message: diagnostic.message, severity: 'error',
                    ...(diagnostic.sourceMap ? { sourceMapRef: { fidelity: 'author-byte-exact', frame: `native-source:${JSON.stringify(diagnostic.sourceMap)}` } as SourceMapRef } : {}) }]);
            }
            throw new Error(error, { cause: error });
        }
    }

    const prepareRetainedNativeSession = nativeCheckpointWork(prepareRetainedNativeSessionOperation);

    async function prepareRetainedNativeSessionOperation(input: Extract<CemProcessingNativeSessionInput, { action: 'prepare' }>): Promise<{ id: number; length: number; suggestions?: Extract<CemProcessingNativeSessionResult, { status: 'ready' }>['suggestions'] }> {
        assertProcessingBoundaryValue(input.data, 'native session control frame');
        await ensureRuntimeReady();
        const options: CemQlRenderOptions = { nativeAttributes: input.nativeAttributes, nativeSlices: input.nativeSlices, nativeValueLimits: input.limits };
        const prepare = (sources: string | undefined): { id: number; length: number; suggestions?: Extract<CemProcessingNativeSessionResult, { status: 'ready' }>['suggestions'] } =>
            nativeSessionCall(() => withNativeAttributes(options, bindings => {
                const id = nativeSessionCall(() => prepareNativeCapabilitySession(JSON.stringify(input.data), sources ?? '', input.select, input.resolve !== false, bindings, JSON.stringify(input.limits)));
                try {
                    if (input.labelTemplates) {
                        if (input.adapter !== 'suggestions-v1') throw new TypeError('Label templates require the suggestions adapter');
                        nativeSessionCall(() => configureNativeSuggestionLabels(id, JSON.stringify(input.labelTemplates)));
                    }
                    const prepared = input.adapter ? JSON.parse(nativeSessionCall(() => input.adapter === 'native-datalist-v1' ? prepareNativeDatalist(id) : prepareNativeSuggestions(id))) as { identity: string; rows: number; groups: number; diagnostics: { code: string; message: string; severity: 'warning'; sourceMap: unknown }[] } : undefined;
                    const suggestions = prepared ? { ...prepared, diagnostics: prepared.diagnostics.map(d => ({ code: d.code, message: d.message, severity: d.severity,
                        sourceMapRef: { fidelity: 'author-byte-exact', frame: `native-source:${JSON.stringify(d.sourceMap)}` } as SourceMapRef })) } : undefined;
                    const length = nativeSessionCall(() => nativeCapabilitySessionLength(id));
                    domain.retain('session', id);
                    return { id, length, ...(suggestions ? { suggestions } : {}) };
                } catch (error) { disposeNativeCapabilitySession(id); throw error; }
            }));
        if (input.sources.kind === 'cem-native-session-import-v1') {
            const source = input.sources;
            if (!(source.bytes instanceof ArrayBuffer) || source.contentType !== 'application/xml' || typeof source.sourceUri !== 'string'
                || !source.sourceUri || source.sourceUri.length > 4096 || source.bytes.byteLength > input.limits.maxBytes
                || 'grants' in source || 'bindings' in source || 'placements' in source) throw new TypeError('Invalid bounded native source import');
            const id = nativeSessionCall(() => parseReferenceSource(new Uint8Array(source.bytes), source.contentType, source.sourceUri,
                JSON.stringify({ maxBytes: input.limits.maxBytes, maxNodes: input.limits.maxValues })));
            try { return prepare(JSON.stringify({ requesting: 0, sources: [{ sourceId: id, context: true }], bindings: [], grants: [] })); }
            finally { disposeReferenceSource(id); }
        }
        if (input.sources.kind !== 'cem-native-session-sources-v1' || 'placements' in input.sources) throw new TypeError('Invalid native session source authority');
        options.elementReferenceInputs = { ...input.sources, kind: 'cem-element-reference-inputs-v1' };
        return withElementReferences(options, prepare, true);
    }

    function releaseRetainedNativeSession(id: number): void { disposeNativeCapabilitySession(id); domain.release('session', id); }

    const processRetainedSuggestionsPublication = (...args: Parameters<typeof processRetainedSuggestionsPublicationOperation>) =>
        nativeCheckpointWork(processRetainedSuggestionsPublicationOperation, args[1].action === 'release-suggestions')(...args);

    async function processRetainedSuggestionsPublicationOperation(id: number, input: Extract<CemProcessingNativeSessionInput,
        { action: 'publish-suggestions' | 'publish-datalist' | 'release-suggestions' | 'render-suggestions-frame' | 'suggestions-rows' }>): Promise<CemProcessingNativeSessionResult> {
        if (input.action === 'publish-datalist') {
            nativeSessionCall(() => publishNativeDatalist(id, input.publication, JSON.stringify(input.controls)));
            return { status: 'published', handle: input.handle, publication: input.publication };
        }
        if (input.action === 'publish-suggestions') {
            nativeSessionCall(() => publishNativeSuggestions(id, input.publication, JSON.stringify(input.suggestions)));
            return { status: 'published', handle: input.handle, publication: input.publication };
        }
        if (input.action === 'suggestions-rows') {
            const rows = JSON.parse(nativeSessionCall(() => nativeSuggestionRowControls(id, input.publication))) as Extract<CemProcessingNativeSessionResult, { status: 'rows' }>['rows'];
            return { status: 'rows', handle: input.handle, rows };
        }
        if (input.action === 'release-suggestions') {
            nativeSessionCall(() => releaseNativeSuggestions(id, input.publication));
            return { status: 'released', handle: input.handle };
        }
        assertProcessingBoundaryValue(input.data, 'native consumer control frame');
        const template = await retainCemMlTemplateSource(input.template, [...Object.keys(input.data), 'datadom', 'suggestions']);
        try {
            const result = mapWasmRenderPlan(nativeSessionCall(() => renderNativeSuggestionsFrame(id, input.publication, template.artifactId, JSON.stringify(input.data))),
                { renderNodeIdPrefix: `native-consumer-${input.consumer.instanceId}-${input.consumer.revision}` });
            if (result.diagnostics.some(d => d.severity === 'error' || d.severity === 'fatal')) throw new CemProcessingDiagnosticError(result.diagnostics);
            return { status: 'rendered', handle: input.handle, nodes: result.nodes, diagnostics: result.diagnostics };
        } finally { disposeRetainedCemMlTemplate(template.artifactId); }
    }

    function exportRetainedNativeSessionView(id: number, input: Extract<CemProcessingNativeSessionInput, { action: 'view' }>): CemProcessingNativeSessionResult {
        domain.assertAdmission();
        const result = JSON.parse(nativeSessionCall(() => input.suggestions ? exportNativeSuggestionsView(id, JSON.stringify(input.suggestions), input.expression, input.index)
            : exportNativeCapabilityView(id, input.expression, input.index))) as { length: number; artifactId: number | null; contentHash: string | null };
        const artifact = result.artifactId == null ? undefined : takeRenderValueArtifact(result.artifactId).slice().buffer as ArrayBuffer;
        return { status: 'view', handle: input.handle, values: artifact ? Array.from({ length: result.length }, (_, index) => ({
            kind: 'cem-native-value-v1' as const, artifact, contentHash: result.contentHash as string, index })) : [] };
    }

    const renderRetainedNativeSessionLabel = nativeCheckpointWork(renderRetainedNativeSessionLabelOperation);

    async function renderRetainedNativeSessionLabelOperation(id: number, input: Extract<CemProcessingNativeSessionInput, { action: 'render' }>): Promise<CemProcessingNativeSessionResult> {
        const template = await retainCemMlTemplateSource(input.template, input.suggestions ? ['input', 'suggestion', 'group', 'suggestions'] : ['input']);
        try {
            const result = mapWasmRenderPlan(nativeSessionCall(() => input.suggestions ? renderNativeSuggestionTemplate(id, template.artifactId, JSON.stringify(input.suggestions), input.index, input.groupLabel === true)
                : renderNativeCapabilityTemplate(id, template.artifactId, input.index)), { renderNodeIdPrefix: `native-label-${input.handle.sessionKey}-${input.groupLabel ? 'group' : 'row'}-${input.index ?? 'all'}` });
            if (result.diagnostics.some(d => d.severity === 'error' || d.severity === 'fatal')) throw new CemProcessingDiagnosticError(result.diagnostics);
            return { status: 'rendered', handle: input.handle, nodes: result.nodes, diagnostics: result.diagnostics };
        } finally { disposeRetainedCemMlTemplate(template.artifactId); }
    }

    function mapWasmRenderPlan(planJson: string, options: CemQlRenderOptions): CemQlRenderResult {
        const plan = JSON.parse(planJson) as WasmRenderPlan;
        if (plan.referenceProjectionComplete === false) {
            throw new CemProcessingDiagnosticError((plan.diagnostics ?? []).map(mapDiagnostic),
                `${plan.referenceProjectionCode}: ${plan.referenceProjectionMessage}`);
        }
        if (options.elementReferenceInstanceId && resolveAriaReferenceProfile(plan.ariaReferenceProfile) !== resolveAriaReferenceProfile(options.ariaReferenceProfile)) {
            throw new TypeError('Native ARIA reference export profile does not match its request');
        }
        const artifact = plan.nativeValueArtifactId == null ? undefined : {
            artifact: takeRenderValueArtifact(plan.nativeValueArtifactId).slice().buffer as ArrayBuffer,
            contentHash: plan.nativeValueContentHash!,
        };

        const prefix = options.renderNodeIdPrefix ?? 'cem-node';
        const sourceSites = new Map<string, string>();
        const domSliceOrigins = new Map((plan.domSliceOrigins ?? []).map(([path, key]) => [path.join('/'), key]));
        const mapNodes = (nodes: WasmRenderNode[], parent: string, path: string): RenderPlanNode[] => {
            const occurrences = new Map<string, number>();
            let keyed: { keys: Set<string>; sites: Set<string> } | undefined;
            return nodes.map((node, index) => {
                const nodePath = domSliceOrigins.size ? (path ? `${path}/${index}` : String(index)) : '';
                // Native provenance identifies the emitting site, not a unique
                // occurrence. Scope repeated sites to their parent and local
                // ordinal so conditional output elsewhere cannot renumber them.
                const source = [node.kind, node.sourceMap ?? node.byteOffset ?? null,
                    node.kind === 'element' ? [node.namespace ?? null,
                        (node.sourceMap != null || node.byteOffset != null) && isStructuralContainer(node.tag, node.namespace)
                            ? '#structural-container' : node.tag] : null];
                const key = JSON.stringify(source);
                let site = sourceSites.get(key);
                if (site === undefined) {
                    site = edgeContentAddress('render-plan', source).digest;
                    sourceSites.set(key, site);
                }
                const candidate = node.kind === 'element'
                    ? node.attributes?.find(attribute => attribute.name === RENDER_KEY && !attribute.namespace) : undefined;
                const directive = candidate && !isProjectedDomNode(node) ? candidate : undefined;
                const occurrence = occurrences.get(site) ?? 0;
                occurrences.set(site, occurrence + 1);
                let identity: number | [string, string] = occurrence;
                if (directive) {
                    if (occurrence && !keyed?.sites.has(site)) rejectRenderKey('missing', node);
                    const value = directive.value;
                    if (typeof value !== 'string' || !value.trim() || value.length > 256 || directive.nativeValueIndex != null)
                        rejectRenderKey('invalid', node);
                    keyed ??= { keys: new Set(), sites: new Set() };
                    if (keyed.keys.has(value)) rejectRenderKey('duplicate', node);
                    keyed.keys.add(value);
                    keyed.sites.add(site);
                    identity = ['key', value];
                } else if (keyed?.sites.has(site)) {
                    rejectRenderKey('missing', node);
                }
                const id = `${prefix}-${edgeContentAddress('render-plan', [parent, site, identity]).digest}`;
                const origin = domSliceOrigins.get(nodePath);
                return mapNode(node, id, children => mapNodes(children, id, nodePath), artifact, origin);
            });
        };

        const nodes = mapNodes(plan.nodes ?? [], `${prefix}:root`, '');
        const uses = (plan.elementPlacementUses ?? []).map(({ path, ...use }) => {
            let children = nodes, target: RenderPlanNode | undefined;
            for (const index of path) { target = children[index]; children = target?.kind === 'element' ? target.children : []; }
            if (target?.kind !== 'element') throw new TypeError('Invalid native placement consumer path');
            return { ...use, renderNodeId: target.renderNodeId };
        });
        const suggestionPlacements = (plan.suggestionPlacements ?? []).map(({ path, handle }) => {
            let children = nodes, target: RenderPlanNode | undefined;
            for (const index of path) { target = children[index]; children = target?.kind === 'element' ? target.children : []; }
            if (target?.kind !== 'element') throw new TypeError('Invalid native suggestion placement path');
            return { handle, renderNodeId: target.renderNodeId };
        });
        return {
            renderReuse: plan.renderReuse,
            nodes,
            suggestionPlacements,
            elementPlacementUses: uses,
            ...(plan.hostAttributeCommit ? { hostAttributeCommit: hostAttributeCommitControl(plan.hostAttributeCommit) } : {}),
            hostAttributeUpdates: (plan.hostAttributeUpdates ?? []).map((update) => ({
                name: update.name,
                value: update.value,
            })),
            diagnostics: (plan.diagnostics ?? []).map(mapDiagnostic),
        };
    }

    /**
     * First explicit template-processing path: compile/render CEM-ML through WASM,
     * return a serializable light-DOM render plan, and optionally produce patch frames.
     * DOM materialization/application remains the caller's main-thread UI-adapter work.
     */
    const processCemMlTemplate = nativeCheckpointWork(processCemMlTemplateOperation);

    async function processCemMlTemplateOperation(
        input: CemMlTemplateProcessingInput
    ): Promise<CemMlTemplateProcessingResult> {
        if (input.identity.ariaReferenceProfile !== undefined || input.elementReferenceInputs || input.moduleClosure || input.nativeAttributes?.length || input.nativeSlices?.length || input.nativePayload || input.nativeValueLimits) {
            const retained = input.moduleClosure
                ? await retainCemMlTemplateModuleClosure(input.source, input.moduleClosure, Object.keys(input.data))
                : await retainCemMlTemplateSource(input.source, Object.keys(input.data));
            try {
                const result = await processRetainedCemMlTemplate(retained.artifactId, input);
                return { ...result, diagnostics: [...retained.diagnostics, ...result.diagnostics], stylesheets: retained.stylesheets };
            } finally {
                disposeRetainedCemMlTemplate(retained.artifactId);
            }
        }
        assertProcessingBoundaryValue(input.data, 'CEM-ML processing data');
        assertProcessingBoundaryValue(input.identity, 'CEM-ML processing identity');
        if (input.payload !== undefined) {
            assertProcessingBoundaryValue(input.payload, 'CEM-ML processing payload');
        }
        if (input.previousRenderPlan !== undefined && input.previousRenderPlan !== null) {
            assertProcessingBoundaryValue(input.previousRenderPlan, 'previous render plan');
        }

        const declaration = await compileCemMlTemplate(input.source);
        const rendered = await renderCemMlTemplate(input.source, input.data, {
            renderNodeIdPrefix: input.renderNodeIdPrefix ?? input.identity.producedTag,
        });
        const renderPlan = projectSlotsInRenderPlan(
            {
                ...input.identity,
                ariaReferenceProfile: resolveAriaReferenceProfile(input.identity.ariaReferenceProfile),
                nodes: await resolveRenderPlanLinks(rendered.nodes, input.linkBaseUrl),
            },
            input.payload
        );
        assertProcessingBoundaryValue(renderPlan, 'CEM-ML render plan');

        return {
            renderPlan,
            renderReuse: rendered.renderReuse,
            hostAttributeUpdates: rendered.hostAttributeUpdates,
            hostAttributeCommit: rendered.hostAttributeCommit,
            suggestionPlacements: rendered.suggestionPlacements,
            elementPlacementUses: rendered.elementPlacementUses,
            diagnostics: [...declaration.diagnostics, ...rendered.diagnostics],
            patchFrames:
                input.previousRenderPlan === undefined
                    ? undefined
                    : diffRenderPlansToPatchFrames(input.previousRenderPlan, renderPlan, input.patchOptions),
        };
    }

    /** Processing path for a validated, retained component-template artifact. */
    const processRetainedCemMlTemplate = nativeCheckpointWork(processRetainedCemMlTemplateOperation);

    async function processRetainedCemMlTemplateOperation(
        artifactId: number,
        input: CemMlTemplateProcessingInput & { xslt?: RetainedXsltComponent; xpathCompanionId?: number; documents?: { slice: string; documentId: number }[] }
    ): Promise<CemMlTemplateProcessingResult> {
        assertProcessingBoundaryValue(input.data, 'CEM-ML processing data');
        assertProcessingBoundaryValue(input.identity, 'CEM-ML processing identity');
        if (input.payload !== undefined) {
            assertProcessingBoundaryValue(input.payload, 'CEM-ML processing payload');
        }
        if (input.previousRenderPlan !== undefined && input.previousRenderPlan !== null) {
            assertProcessingBoundaryValue(input.previousRenderPlan, 'previous render plan');
        }

        const renderOptions = {
            retainedRenderAdmission: input.retainedRenderAdmission,
            nativeSuggestions: input.nativeSuggestions,
            elementReferenceInstanceId: input.identity.instanceId,
            ariaReferenceProfile: resolveAriaReferenceProfile(input.identity.ariaReferenceProfile),
            elementReferenceInputs: input.elementReferenceInputs,
            nativeAttributes: input.nativeAttributes,
            nativeSlices: input.nativeSlices, nativePayload: input.nativePayload,
            nativeValueLimits: input.nativeValueLimits,
            xpathCompanionId: input.xpathCompanionId,
            documents: input.documents,
            renderNodeIdPrefix: input.renderNodeIdPrefix ?? input.identity.producedTag,
        };
        const rendered = input.xslt ? await input.xslt.render(input.data, renderOptions)
            : await renderRetainedCemMlTemplate(artifactId, input.data, renderOptions);
        const renderPlan = projectSlotsInRenderPlan(
            {
                ...input.identity,
                ariaReferenceProfile: resolveAriaReferenceProfile(input.identity.ariaReferenceProfile),
                nodes: await resolveRenderPlanLinks(rendered.nodes, input.linkBaseUrl),
            },
            input.payload
        );
        assertProcessingBoundaryValue(renderPlan, 'CEM-ML render plan');
        return {
            renderPlan,
            renderReuse: rendered.renderReuse,
            hostAttributeUpdates: rendered.hostAttributeUpdates,
            hostAttributeCommit: rendered.hostAttributeCommit,
            suggestionPlacements: rendered.suggestionPlacements,
            elementPlacementUses: rendered.elementPlacementUses,
            diagnostics: rendered.diagnostics,
            patchFrames:
                input.previousRenderPlan === undefined
                    ? undefined
                    : diffRenderPlansToPatchFrames(input.previousRenderPlan, renderPlan, input.patchOptions),
        };
    }

    function mapStylesheet(stylesheet: WasmStylesheetArtifact): CemQlStylesheetArtifact {
        return {
            css: stylesheet.css ?? '',
            scope: typeof stylesheet.scope === 'string' ? stylesheet.scope : null,
        };
    }

    function mapNode(node: WasmRenderNode, renderNodeId: string, mapChildren: (nodes: WasmRenderNode[]) => RenderPlanNode[], artifact?: { artifact: ArrayBuffer; contentHash: string }, origin?: string): RenderPlanNode {
        const fromDom = isProjectedDomNode(node);
        if (fromDom) renderNodeId = origin ? `payload-${origin}:${renderNodeId}` : `payload-${renderNodeId}`;
        const sourceMapRef: SourceMapRef | undefined = fromDom ? {fidelity: 'dom-canonical', frame: `native-source:${JSON.stringify(node.sourceMap)}`} : frameFrom(node.byteOffset);
        if (node.kind === 'text') {
            return { kind: 'text', text: node.text, renderNodeId, sourceMapRef };
        }
        if (node.kind === 'comment') {
            return { kind: 'comment', text: node.text, renderNodeId, sourceMapRef };
        }
        return {
            kind: 'element',
            namespace: fromDom && node.namespace === 'http://www.w3.org/1999/xhtml' ? null : node.namespace ?? null,
            tag: node.tag,
            attributes: (node.attributes ?? []).filter(attribute => attribute.name !== RENDER_KEY
                && (!fromDom || !isRenderMetadataAttribute(attribute.name))).map((attribute) => ({
                name: attribute.namespace === 'http://www.w3.org/1999/xlink'
                    ? `xlink:${attribute.name.slice(attribute.name.lastIndexOf(':') + 1)}`
                    : attribute.name,
                value: attribute.value,
                ...(attribute.nativeValueIndex != null && artifact ? { nativeValue: { kind: 'cem-native-value-v1' as const, ...artifact, index: attribute.nativeValueIndex } } : {}),
            })),
            renderNodeId,
            children: mapChildren(node.children ?? []),
            sourceMapRef,
        };
    }

    function isProjectedDomNode(node: WasmRenderNode): boolean {
        const source = node.sourceMap as { frames?: { transform?: { kind?: string; uri?: string } }[] } | undefined;
        return source?.frames?.some(frame => frame.transform?.kind === 'SourceBoundary' && frame.transform.uri?.startsWith('cem-dom://')) === true;
    }

    function rejectRenderKey(reason: 'missing' | 'invalid' | 'duplicate', node: WasmRenderNode): never {
        const messages = {
            missing: 'All sibling outputs from a keyed template site require a render key.',
            invalid: 'A render key must be nonempty text of at most 256 UTF-16 units.',
            duplicate: 'Render keys must be unique among siblings.',
        };
        throw new CemProcessingDiagnosticError([{ code: `cem.render.key_${reason}`, severity: 'error',
            message: messages[reason], sourceMapRef: frameFrom(node.byteOffset) }]);
    }

    function frameFrom(byteOffset: number | null | undefined): SourceMapRef | undefined {
        if (typeof byteOffset !== 'number') {
            return undefined;
        }
        return { fidelity: 'author-byte-exact', frame: `cem:${byteOffset}` };
    }

    function mapDiagnostic(diagnostic: WasmDiagnostic): RuntimeSupportDiagnostic {
        const byteOffset = typeof diagnostic.byteOffset === 'number' ? diagnostic.byteOffset : undefined;
        return {
            code: diagnostic.code ?? 'cem.ql.wasm.diagnostic',
            severity: coerceSeverity(diagnostic.severity),
            message: diagnostic.message ?? 'cem_ql render diagnostic',
            byteOffset,
            sourceMapRef: frameFrom(byteOffset),
        };
    }

    function coerceSeverity(severity: string | undefined): RuntimeSupportDiagnostic['severity'] {
        switch (severity) {
            case 'fatal':
            case 'error':
            case 'warning':
            case 'info':
                return severity;
            default:
                return 'error';
        }
    }

    /** Byte ingress into cem-ml. The response document never enters JavaScript. */
    const retainLoadedCemDocument = nativeCheckpointWork(retainLoadedCemDocumentOperation);

    async function retainLoadedCemDocumentOperation(bytes: ArrayBuffer, contentType: string, uri: string): Promise<number> {
        await ensureRuntimeReady();
        const id = retainCemDocument(new Uint8Array(bytes), contentType, uri);
        domain.retain('document', id);
        return id;
    }

    function disposeLoadedCemDocument(id: number): void {
        disposeCemDocument(id);
        domain.release('document', id);
    }

    /** Opaque bytes in/out; native CEM-ML owns all format semantics. */
    const processNativeCemValue = nativeCheckpointWork(processNativeCemValueOperation);

    async function processNativeCemValueOperation(input: import('./processing-host.js').CemProcessingValueInput): Promise<import('./processing-host.js').CemProcessingValueResult> {
        await ensureRuntimeReady();
        const limits = JSON.stringify(input.limits);
        if (input.action === 'import') {
            const artifact = importCemDocumentValue(new Uint8Array(input.bytes), input.contentType, input.sourceUri, limits).slice().buffer as ArrayBuffer;
            return { value: { kind: 'cem-native-value-v1', artifact, index: 0,
                contentHash: edgeContentAddress('sanitized-snapshot', artifact).digest } };
        }
        return { text: exportCemJsonValue(new Uint8Array(input.value.artifact), input.value.index, input.attribute ?? '', limits) ?? null };
    }

    const domKeys = new WeakMap<Node, string>();
    // A worker can return an origin key, but only this capture registry can
    // resolve it to the original DOM control in the host realm.
    const domSliceControls = new Map<string, WeakRef<Element>>();
    const releaseDomSliceControl = new FinalizationRegistry<string>(key => domSliceControls.delete(key));
    const capturedSliceControl = (key: string) => domSliceControls.get(key)?.deref();
    let domSequence = 0;
    const domSourceUri = `cem-dom://runtime/${crypto.randomUUID()}`;
    function domKey(node: Node): string {
        let key = domKeys.get(node);
        if (!key) { key = `dom-${++domSequence}`; domKeys.set(node, key); }
        return key;
    }
    const readStringSequence = nativeCheckpointWork(async (value: NativeCemValue, attribute: string,
        limits: CemValueArtifactLimits): Promise<readonly string[]> => {
        if (!Number.isSafeInteger(value.index) || value.index < 0 || value.index > 0xffffffff)
            throw Error('Invalid native string sequence root index');
        await ensureRuntimeReady();
        return decodeNativeStringSequence(new Uint8Array(value.artifact), value.index, attribute, JSON.stringify(limits));
    });
    const captureStringSequence = nativeCheckpointWork(async (units: Uint16Array, lengths: Uint32Array,
        limits: CemValueArtifactLimits, current: () => boolean): Promise<NativeCemValue> => {
        if (!current()) throw Error('Native string capture retired');
        await ensureRuntimeReady();
        if (!current()) throw Error('Native string capture retired');
        const artifact = encodeNativeStringSequence(units, lengths, JSON.stringify(limits)).slice().buffer as ArrayBuffer;
        return { kind: 'cem-native-value-v1', artifact, index: 0, contentHash: edgeContentAddress('sanitized-snapshot', artifact).digest };
    });
    const captureDomPayload = nativeCheckpointWork((container: Element, limits: CemValueArtifactLimits) =>
        captureDomPayloadOperation(container, limits));
    async function captureDomPayloadOperation(container: Element, limits: CemValueArtifactLimits, literalNamespaces = false): Promise<NativeCemValue> {
        return withDomCapture(container, limits, (handle, policy) => {
            const artifact = (literalNamespaces ? finishDomLiteralNamespaceCapture(handle, policy) : finishDomPayloadCapture(handle, policy)).slice().buffer as ArrayBuffer;
            return {kind: 'cem-native-value-v1', artifact, index: 0, contentHash: edgeContentAddress('sanitized-snapshot', artifact).digest};
        });
    }
    async function withDomCapture<T>(
        container: Element, limits: CemValueArtifactLimits, finish: (handle: number, policy: string) => T,
    ): Promise<T> {
        await ensureRuntimeReady();
        const policy = JSON.stringify(limits);
        const handle = beginDomPayloadCapture(domSourceUri, container.ownerDocument.documentURI, container.baseURI, policy);
        try {
            const documentRoot = appendDomPayloadNode(handle, 0, `capture-document:${domKey(container)}`, 'document', '', '', '');
            const root = appendDomPayloadNode(handle, documentRoot, domKey(container), 'element', container.namespaceURI ?? '', container.localName, '');
            for (const attribute of container.attributes) appendDomPayloadNode(handle, root, domKey(attribute), 'attribute', attribute.namespaceURI ?? '', attribute.localName, attribute.value);
            const pending = [{ children: container.childNodes.values(), parent: root }];
            while (pending.length) {
                const current = pending[pending.length - 1];
                const next = current.children.next();
                if (next.done) { pending.pop(); continue; }
                const node = next.value;
                const parent = current.parent;
                const kind = node.nodeType === 1 ? 'element' : node.nodeType === 3 ? 'text' : node.nodeType === 8 ? 'comment' : 'unsupported';
                const element = node.nodeType === 1 ? node as Element : undefined;
                const id = appendDomPayloadNode(handle, parent, domKey(node), kind, element?.namespaceURI ?? '', element?.localName ?? '', element ? '' : node.nodeValue ?? '');
                if (element) {
                    if (element.hasAttribute('slice') && element.matches('input, textarea, select')) {
                        const key = domKey(element);
                        if (!domSliceControls.has(key)) {
                            domSliceControls.set(key, new WeakRef(element));
                            releaseDomSliceControl.register(element, key);
                        }
                    }
                    for (const attribute of element.attributes) appendDomPayloadNode(handle, id, domKey(attribute), 'attribute', attribute.namespaceURI ?? '', attribute.localName, attribute.value);
                    const children = element.namespaceURI === 'http://www.w3.org/1999/xhtml' && element.localName === 'template' ? (element as HTMLTemplateElement).content.childNodes : element.childNodes;
                    pending.push({children: children.values(), parent: id});
                }
            }
            return finish(handle, policy);
        } finally { disposeDomPayloadCapture(handle); }
    }

    const admitCanonicalSsrInstance = nativeCheckpointWork(async (
        host: HTMLElement, tag: string, version: string, source: string, limits: CemValueArtifactLimits,
        members: readonly HTMLElement[], nested: readonly { tag: string; version: string; source: string }[],
        declarations: readonly HTMLElement[],
        payloads: readonly { host: HTMLElement; bytes: Uint8Array }[],
        stylesheets?: [string, Uint8Array, true?][],
        modules?: [string, Uint8Array][],
    ) => {
        const styleInputs: Uint8Array[] = [];
        let declarationBytes = 0;
        for (const declaration of declarations) {
            const { artifact } = await captureDomPayloadOperation(declaration, limits, true);
            declarationBytes += artifact.byteLength;
            if (declarationBytes > limits.maxBytes) throw new Error('cem.ssr.resume_declaration_bounds');
            styleInputs.push(new Uint8Array(artifact));
        }
        const proof = await withDomCapture(host, limits, handle =>
            admitCapturedCanonicalSsrHost(handle, tag, version, source, JSON.stringify(nested), styleInputs,
                payloads.map(({host, bytes}) => [domKey(host), bytes]), stylesheets, modules));
        type ControlProof = { sourceKey: string; formKey: string | null; payloadKey?: string; sliceOwner?: string };
        const { participants } = JSON.parse(proof) as { participants: { decision: 'adopt' | 'render-on-load'; instanceId: string; declarationVersion: string | null; sourceKey: string; instanceStylesheets: boolean; stateful: boolean; reflectedDefaults?: Record<string, string>; controls?: ControlProof[] }[] };
        if (participants.length !== members.length || participants.some((decision, index) => decision.sourceKey !== domKey(members[index]))) {
            throw new Error('cem.ssr.resume_participants');
        }
        const elements = new Map(Array.from(host.querySelectorAll('form, input, textarea, select, button, fieldset'),
            element => [domKey(element), element]));
        return participants.map(decision => ({
            ...decision,
            controls: (decision.controls ?? []).map(({ sourceKey, formKey, ...binding }) => {
                const element = elements.get(sourceKey);
                const form = formKey === null ? null : elements.get(formKey);
                if (!element || form === undefined) throw new Error('cem.ssr.resume_form_owner');
                return { element, form, ...binding };
            }),
        }));
    });
    const verifyCanonicalSsrSource = nativeCheckpointWork(async (
        receipt: string, bytes: Uint8Array, tag: string, version: string, scope?: string,
    ) => {
        await ensureRuntimeReady();
        return verifyCanonicalSsrDeclaration(receipt, bytes, tag, version, scope);
    });
    return { domain, native, processCheckpointControl, readStringSequence, captureStringSequence, captureDomPayload, capturedSliceControl, admitCanonicalSsrInstance, verifyCanonicalSsrSource,
        highlightSource,
        retainStylesheetSources,
        releaseRetainedTemplateStylesheets,
        processRetainedTemplateStylesheet,
        RetainedXsltComponent: RetainedXsltComponentImpl as CemRetainedXsltConstructor,
        retainXsltComponentSource,
        preflightXsltModules,
        validatePortableCheckpointControls,
        validatePortableCheckpointRuntime,
        resolveDeclarationResourceBase,
        resolveRenderPlanLinks,
        ensureRuntimeReady,
        isRuntimeReady,
        runtimeVersion,
        remapCemArtifactCss,
        resolveCemModuleUrl,
        compileCemMlTemplate,
        cemMlTemplateArtifactPayloadKey,
        compileCemMlTemplateArtifact,
        retainCemMlTemplateSource,
        preflightCemMlTemplateModules,
        retainCemMlTemplateModuleClosure,
        retainCemMlTemplateArtifact,
        retainPinnedCemMlTemplateArtifact,
        admitCompiledDeclarationMetadata,
        disposeRetainedCemMlTemplate,
        convertLegacyTemplate,
        renderCemMlTemplate,
        renderRetainedCemMlTemplate,
        prepareRetainedNativeSession,
        releaseRetainedNativeSession,
        processRetainedSuggestionsPublication,
        exportRetainedNativeSessionView,
        renderRetainedNativeSessionLabel,
        processCemMlTemplate,
        processRetainedCemMlTemplate,
        retainLoadedCemDocument,
        disposeLoadedCemDocument,
        processNativeCemValue,
    };
}
export type CemQlRenderBindings = ReturnType<typeof createCemQlRenderBindings>;

const defaultBindings = createCemQlRenderBindings({ domain: cemMainThreadCheckpointDomain, native: defaultNative,
    initialize: defaultNative.default, usable: defaultNative.nativeRuntimeUsable });
export const retainStylesheetSources = defaultBindings.retainStylesheetSources;
export const releaseRetainedTemplateStylesheets = defaultBindings.releaseRetainedTemplateStylesheets;
export const processRetainedTemplateStylesheet = defaultBindings.processRetainedTemplateStylesheet;
export const RetainedXsltComponent = defaultBindings.RetainedXsltComponent;
export const retainXsltComponentSource = defaultBindings.retainXsltComponentSource;
export const preflightXsltModules = defaultBindings.preflightXsltModules;
export const validatePortableCheckpointControls = defaultBindings.validatePortableCheckpointControls;
export const validatePortableCheckpointRuntime = defaultBindings.validatePortableCheckpointRuntime;
export const resolveDeclarationResourceBase = defaultBindings.resolveDeclarationResourceBase;
export const resolveRenderPlanLinks = defaultBindings.resolveRenderPlanLinks;
export const captureDomPayload = defaultBindings.captureDomPayload;
export const captureStringSequence = defaultBindings.captureStringSequence;
export const readStringSequence = defaultBindings.readStringSequence;
export const capturedSliceControl = defaultBindings.capturedSliceControl;
export const admitCanonicalSsrInstance = defaultBindings.admitCanonicalSsrInstance;
export const verifyCanonicalSsrSource = defaultBindings.verifyCanonicalSsrSource;
export const ensureRuntimeReady = defaultBindings.ensureRuntimeReady;
export const isRuntimeReady = defaultBindings.isRuntimeReady;
export const runtimeVersion = defaultBindings.runtimeVersion;
export const remapCemArtifactCss = defaultBindings.remapCemArtifactCss;
export const resolveCemModuleUrl = defaultBindings.resolveCemModuleUrl;
export const compileCemMlTemplate = defaultBindings.compileCemMlTemplate;
export const cemMlTemplateArtifactPayloadKey = defaultBindings.cemMlTemplateArtifactPayloadKey;
export const compileCemMlTemplateArtifact = defaultBindings.compileCemMlTemplateArtifact;
export const retainCemMlTemplateSource = defaultBindings.retainCemMlTemplateSource;
export const preflightCemMlTemplateModules = defaultBindings.preflightCemMlTemplateModules;
export const retainCemMlTemplateModuleClosure = defaultBindings.retainCemMlTemplateModuleClosure;
export const retainCemMlTemplateArtifact = defaultBindings.retainCemMlTemplateArtifact;
export const retainPinnedCemMlTemplateArtifact = defaultBindings.retainPinnedCemMlTemplateArtifact;
export const admitCompiledDeclarationMetadata = defaultBindings.admitCompiledDeclarationMetadata;
export const disposeRetainedCemMlTemplate = defaultBindings.disposeRetainedCemMlTemplate;
export const convertLegacyTemplate = defaultBindings.convertLegacyTemplate;
export const renderCemMlTemplate = defaultBindings.renderCemMlTemplate;
export const renderRetainedCemMlTemplate = defaultBindings.renderRetainedCemMlTemplate;
export const prepareRetainedNativeSession = defaultBindings.prepareRetainedNativeSession;
export const releaseRetainedNativeSession = defaultBindings.releaseRetainedNativeSession;
export const processRetainedSuggestionsPublication = defaultBindings.processRetainedSuggestionsPublication;
export const exportRetainedNativeSessionView = defaultBindings.exportRetainedNativeSessionView;
export const renderRetainedNativeSessionLabel = defaultBindings.renderRetainedNativeSessionLabel;
export const processCemMlTemplate = defaultBindings.processCemMlTemplate;
export const processRetainedCemMlTemplate = defaultBindings.processRetainedCemMlTemplate;
export const retainLoadedCemDocument = defaultBindings.retainLoadedCemDocument;
export const disposeLoadedCemDocument = defaultBindings.disposeLoadedCemDocument;
export const processNativeCemValue = defaultBindings.processNativeCemValue;

// Trusted lifecycle controls share this exact module instance with rendering.
export function closeRenderingNativeAdmission(): void { defaultNative.closeCommandNativeAdmission(); }
export function renderingNativeResourceInventory(): string { return defaultNative.commandNativeResourceInventory(); }
// Keep the generated owned class private; package declarations must not import
// the workspace's raw-WASM path. The worker still retains the original object.
export function prepareRenderingNativeRetirement(revision: number): { confirmation(): string; free(): void } {
    return defaultNative.prepareCommandNativeRetirement(revision);
}

export const processCheckpointControl = defaultBindings.processCheckpointControl;

export const highlightSource = defaultBindings.highlightSource;
