import type { NativeHostAttributeCommit } from './host-attribute-publication.js';
import type { CemNativeSessionHandle, CemNativeSessionSources, CemNativeSessionImport, CemNativeSuggestionsConfig } from '../../native-capability-session.js';
import { CemNativeAdmissionClosedError, type CemNativePressureReason } from './checkpoint-domain.js';
import type { CemElementReferenceInputs, CemElementPlacementUse } from '../../element-reference-inputs.js';
import type { CemModuleUrlContextWire } from './module-url-resolution.js';
import type { NativeCemAttributeBinding, NativeCemSliceBinding, NativeCemValue, CemValueArtifactLimits } from "../../native-values.js";
import type { CemXPathFunctionLibrarySource } from './xpath-function-library.js';
import type { DataIslandSnapshot, SourceMapMode } from '../../cem-elements.js';
import type { CemMlTemplateModuleClosure, CemQlStylesheetArtifact, CemXsltComponentOptions } from './cem-ql-render.js';
import {
    assertProcessingBoundaryValue,
    type PatchFrame,
    type RenderRevision,
    type RenderPlanNode,
    type SourceMapRef,
} from '../../projection.js';
import {
    assertCemDeclarationScopeActive,
    type CemDeclarationScope,
    type CemControlInputPolicy,
} from '../../declaration-scope.js';

/** @internal Phase 3A worker/main-thread protocol. Not a public package export. */
export const CEM_PROCESSING_HOST_PROTOCOL_VERSION = 'cem-processing-host-v31' as const;

export const CEM_PROCESSING_HOST_CAPABILITIES = [
    'compile',
    'render-diff',
    'document',
    'stylesheet',
    'value',
    'highlight',
    'checkpoint',
    'native-session',
    'cancel',
    'dispose',
] as const;

export type CemProcessingHostMode = 'worker' | 'main-thread';
export type CemProcessingOperation = typeof CEM_PROCESSING_HOST_CAPABILITIES[number];
export type CemProcessingJobId = number;

export interface CemProcessingDiagnostic {
    code: string;
    severity: 'info' | 'warning' | 'error' | 'fatal';
    message: string;
    sourceMapRef?: SourceMapRef;
}

/** Structured native diagnostics survive both worker and fallback failures. */
export class CemProcessingDiagnosticError extends Error {
    constructor(readonly diagnostics: Array<CemProcessingDiagnostic | CemProcessingStylesheetDiagnostic>, message = diagnostics.map(d => d.message).join('; ')) {
        super(message);
        this.name = 'CemProcessingDiagnosticError';
    }
}

export function cemProcessingFailureDiagnostics(error: unknown): Array<CemProcessingDiagnostic | CemProcessingStylesheetDiagnostic> {
    if (error instanceof CemNativeAdmissionClosedError) return [{ code: 'cem.runtime.memory.closed', severity: 'error', message: error.message }];
    if (error instanceof CemProcessingDiagnosticError) return error.diagnostics;
    return [{ code: 'cem.processing_host.execution_failed', severity: 'error',
        message: error instanceof Error ? error.message : 'the CEM processing job failed' }];
}

export interface CemProcessingSourceRef {
    kind: 'inline' | 'url' | 'specifier' | 'fragment';
    value: string;
}

/** Clone-safe text chunks consumed as one Phase 3A compile source. */
export interface CemProcessingTextSource {
    kind: 'text-chunks-v1';
    chunks: string[];
}

export interface CemTemplateArtifactPayloadKey {
    contentType: 'cem-template-artifact';
    sourceHash: string;
    cemMlVersion: string;
    cemQlVersion: string;
    sourceMapMode: SourceMapMode;
}

export interface CemProcessingArtifactBinaryTransfer {
    kind: 'template-artifact';
    payloadKey: CemTemplateArtifactPayloadKey;
    /** CEM-Hash of the complete immutable artifact envelope. */
    cacheKey: string;
    formatVersion: string;
    policyStamp: string;
    bytes: ArrayBuffer;
    sourceMapSidecarHash?: string;
}

/** Deployment input: pinned binary IR, with no source text or source fallback. */
export interface CemProcessingPinnedTemplateSource {
    kind: 'pinned-template-artifact-v1';
    artifact: CemProcessingArtifactBinaryTransfer;
}

export interface CemArtifactRegistryNamespace {
    namespace: 'cem-template-artifacts';
    registryContractVersion: 'cem-artifact-registry-v1';
    artifactFormatVersion: string;
}

export interface CemArtifactRegistryHooks {
    getArtifact?(
        namespace: CemArtifactRegistryNamespace,
        key: CemTemplateArtifactPayloadKey
    ): Promise<CemProcessingArtifactBinaryTransfer | undefined>;
    putArtifact?(
        namespace: CemArtifactRegistryNamespace,
        artifact: CemProcessingArtifactBinaryTransfer
    ): Promise<void>;
    invalidateNamespace?(namespace: CemArtifactRegistryNamespace): Promise<void>;
}

/**
 * Adapt local text or a materialized Phase 1 remote stream to the same worker
 * source shape. Chunk boundaries are transport details and do not participate in
 * artifact identity.
 */
export function createCemProcessingTextSource(
    source: string,
    chunkSize = 16_384
): CemProcessingTextSource {
    if (!Number.isSafeInteger(chunkSize) || chunkSize < 1) {
        throw new RangeError('a CEM processing source chunk size must be a positive safe integer');
    }
    const chunks: string[] = [];
    for (let offset = 0; offset < source.length; offset += chunkSize) {
        chunks.push(source.slice(offset, offset + chunkSize));
    }
    if (chunks.length === 0) {
        chunks.push('');
    }
    return { kind: 'text-chunks-v1', chunks };
}

export interface CemProcessingCompileInput {
    /** Source URL for opt-in ordinary HTML navigation. Omitted means host-document links. */
    linkBaseUrl?: string;
    /** css carries an authored stylesheet source/control batch, not CEM AST JSON. */
    language: 'cem-ml' | 'xslt' | 'css';
    /** CSS-only: bind an inert payload owner to its persisted instance ID. */
    instanceStylesheetIdentity?: string;
    producedTag: string;
    templateArtifactId: string;
    registrationIdentity: string;
    source: CemProcessingTextSource | CemProcessingPinnedTemplateSource;
    sourceRef: CemProcessingSourceRef;
    resolverIdentity: string;
    scopePolicyStamp: string;
    sourceMapMode: SourceMapMode;
    hostBindings?: string[];
    xslt?: { sourceUri: string; options: CemXsltComponentOptions; controlPolicy?: CemControlInputPolicy };
    /** Resolved and content-hashed source modules; no DOM or executable callbacks. */
    moduleClosure?: CemMlTemplateModuleClosure;
    /** Separately resolved executable dependency; never accepted through render data. */
    xpathFunctionLibrary?: CemXPathFunctionLibrarySource;
    precompiledArtifact?: CemProcessingArtifactBinaryTransfer;
    /** Request binary write-through after a registry miss. Omitted on the normal source path. */
    exportCompiledArtifact?: true;
}

/** Validate before allocating an owned binary copy at a shared host boundary. */
export function ownCemProcessingCompileInput(input: CemProcessingCompileInput): CemProcessingCompileInput {
    if (input.source.kind !== 'pinned-template-artifact-v1') return input;
    assertPinnedSource(input);
    return structuredClone(input);
}

export function assertPinnedSource(input: CemProcessingCompileInput): void {
    if (input.source.kind !== 'pinned-template-artifact-v1') return;
    if (input.language !== 'cem-ml' || input.xslt || input.moduleClosure || input.xpathFunctionLibrary
        || input.precompiledArtifact || input.exportCompiledArtifact || input.instanceStylesheetIdentity !== undefined
        || 'chunks' in input.source) throw new Error('pinned template input cannot include source compilation or dependency overrides');
    const artifact = input.source.artifact;
    if (!artifact || artifact.kind !== 'template-artifact' || !['cem-template-artifact/1', 'cem-template-artifact/2', 'cem-template-artifact/3'].includes(artifact.formatVersion)
        || typeof input.scopePolicyStamp !== 'string' || !input.scopePolicyStamp || artifact.policyStamp !== input.scopePolicyStamp || artifact.payloadKey?.contentType !== 'cem-template-artifact'
        || artifact.payloadKey.sourceMapMode !== input.sourceMapMode) throw new Error('pinned template format, scope or source-map policy mismatch');
    if (!(artifact.bytes instanceof ArrayBuffer) || artifact.bytes.byteLength === 0 || artifact.bytes.byteLength > 64 * 1024 * 1024)
        throw new RangeError('pinned template requires bounded ArrayBuffer bytes');
    for (const hash of [artifact.cacheKey, artifact.payloadKey.sourceHash]) {
        if (typeof hash !== 'string' || !/^cem-bin\/1\+blake3:[0-9a-f]{64}$/.test(hash)) throw new Error('pinned template requires complete build hashes');
    }
    for (const version of [artifact.payloadKey.cemMlVersion, artifact.payloadKey.cemQlVersion]) {
        if (typeof version !== 'string' || !version || version.length > 256) throw new Error('pinned template requires build versions');
    }
}

/** A stable reference to an artifact retained by one root-scope processing host. */
export interface CemProcessingArtifactHandle {
    kind: 'template-artifact-handle';
    artifactId: string;
    cacheKey: string;
    registrationIdentity: string;
    scopePolicyStamp: string;
    sourceMapMode: SourceMapMode;
}

/** A stable reference to a render plan retained by one root-scope processing host. */
export interface CemProcessingRenderPlanHandle {
    kind: 'render-plan-handle';
    renderPlanId: string;
    templateArtifactId: string;
    revision: RenderRevision;
    renderEngineVersion: string;
    sourceMapMode: SourceMapMode;
}

export interface CemProcessingCompileResult {
    artifact: CemProcessingArtifactHandle;
    declaredAttributes: string[];
    observedAttributes: string[];
    invalidationScopes: string[];
    diagnostics: CemProcessingDiagnostic[];
    stylesheets?: CemQlStylesheetArtifact[];
    /** Present only after source compilation so a host registry can write through. */
    compiledArtifact?: CemProcessingArtifactBinaryTransfer;
}

/** Native document ownership is separate from serializable data-island metadata. */
export interface CemProcessingDocumentHandle {
    documentKey: string;
    instanceId: string;
    scopePolicyStamp: string;
}
export type CemProcessingDocumentInput =
    | { action: 'retain'; handle: CemProcessingDocumentHandle; bytes: ArrayBuffer; contentType: string; sourceUri: string }
    | { action: 'release'; handle: CemProcessingDocumentHandle };
export interface CemProcessingDocumentResult {
    handle: CemProcessingDocumentHandle;
    retained: boolean;
}
export interface CemProcessingDocumentBinding {
    slice: string;
    handle: CemProcessingDocumentHandle;
}

/** Stateless native value I/O; document syntax remains inside CEM-ML. */
export type CemProcessingValueInput = { scopePolicyStamp: string; limits: CemValueArtifactLimits } & (
    | { action: 'import'; bytes: ArrayBuffer; contentType: string; sourceUri: string }
    | { action: 'export-json'; value: NativeCemValue; attribute?: string }
);
export type CemProcessingValueResult = { value: NativeCemValue } | { text: string | null };

/** Retained executable sources and live publications stay on the original owner. */
export type CemProcessingNativeSessionInput = { handle: CemNativeSessionHandle } & (
    | { action: 'prepare'; sources: CemNativeSessionSources | CemNativeSessionImport; data: Record<string, unknown>;
        select: string; resolve?: boolean; limits: CemValueArtifactLimits; adapter?: 'suggestions-v1' | 'native-datalist-v1';
        labelTemplates?: { option?: string; group?: string };
        nativeAttributes?: readonly NativeCemAttributeBinding[]; nativeSlices?: readonly NativeCemSliceBinding[] }
    | { action: 'view'; expression: string; index?: number; suggestions?: CemNativeSuggestionsConfig }
    | { action: 'render'; template: string; index?: number; suggestions?: CemNativeSuggestionsConfig; groupLabel?: boolean }
    | { action: 'publish-datalist'; publication: string; controls: Record<string, never> }
    | { action: 'publish-suggestions'; publication: string; suggestions: CemNativeSuggestionsConfig }
    | { action: 'render-suggestions-frame'; publication: string; template: string; data: Record<string, unknown>;
        consumer: { instanceId: string; scopePolicyStamp: string; revision: string } }
    | { action: 'suggestions-rows'; publication: string }
    | { action: 'release-suggestions'; publication: string }
    | { action: 'release' }
);
export type CemProcessingNativeSessionResult = { handle: CemNativeSessionHandle } & (
    | { status: 'ready'; length: number; suggestions?: { identity: string; rows: number; groups: number; diagnostics: CemProcessingDiagnostic[] } }
    | { status: 'view'; values: NativeCemValue[] }
    | { status: 'rendered'; nodes: RenderPlanNode[]; diagnostics: CemProcessingDiagnostic[] }
    | { status: 'released' }
    | { status: 'published'; publication: string }
    | { status: 'rows'; rows: readonly { handle: string; value: string; eligible: boolean; available: boolean }[] }
);

export interface CemProcessingRenderDiffInput {
    /** One original live owner; materialized inputs remain in their ordinary channel. */
    nativeSuggestions?: { handle: CemNativeSessionHandle; publication: string };
    elementReferenceInputs?: CemElementReferenceInputs;
    /** Native payload CSS is installed separately on the consuming host. */
    payloadStylesInstalled?: boolean;
    nativeAttributes?: readonly NativeCemAttributeBinding[];
    nativeSlices?: readonly NativeCemSliceBinding[];
    nativePayload?: import('../../native-values.js').NativeCemValue;
    nativeValueLimits?: CemValueArtifactLimits;
    documents?: CemProcessingDocumentBinding[];
    artifact: CemProcessingArtifactHandle;
    revision: RenderRevision;
    snapshot: DataIslandSnapshot;
    /** Host-neutral bindings derived from the complete data-island snapshot. */
    data: Record<string, unknown>;
    /** Deterministic render/keyframe identity applied before the retained-plan diff. */
    scopeUid: string;
    previousRenderPlan?: CemProcessingRenderPlanHandle | null;
    patchBatchSize?: number;
}

/**
 * Browser-owned resource work lowered out of a worker render plan before DOM
 * diffing. It contains only interpolated, clone-safe declaration data; URL
 * resolution, policy, transport streams, and AbortSignals stay on the host.
 */
export interface CemProcessingHttpRequestControl {
    kind: 'http-request';
    renderNodeId: string;
    sliceName: string;
    authoredUrl: string;
    method: string;
    headers: Record<string, string>;
    expectedContentType?: string;
    credentials?: string;
    cache?: string;
    sourceMapRef?: SourceMapRef;
}

export interface CemProcessingModuleUrlControl {
    kind: 'module-url';
    renderNodeId: string;
    sliceName: string;
    authoredSpecifier: string;
    referrer?: string;
    referrerSelector?: string;
    sourceMapRef?: SourceMapRef;
}

export interface CemProcessingRepositoryQueryControl {
    kind: 'repository-query';
    renderNodeId: string;
    sliceName: string;
    repository: string;
    operation: string;
    parameters?: string;
    live: boolean;
    cursor?: string;
    sourceMapRef?: SourceMapRef;
}

export interface CemProcessingStorageStatusControl {
    kind: 'storage-status';
    renderNodeId: string;
    sliceName: string;
    repository: string;
    live: boolean;
    cursor?: string;
    sourceMapRef?: SourceMapRef;
}

export type CemProcessingResourceControl =
    | { kind: 'local-storage'; renderNodeId: string; sliceName: string; key: string;
        storageType: 'text'; live: boolean; initialValue?: string; sourceMapRef?: SourceMapRef }
    | CemProcessingModuleUrlControl
    | CemProcessingHttpRequestControl
    | CemProcessingRepositoryQueryControl
    | CemProcessingStorageStatusControl;

/** Native counters only; never freshness or permission to publish. */
export interface CemProcessingRenderReuse {
    hit: boolean;
    evaluations: number;
    admissions: number;
    runtimeGeneration: number;
}
export interface CemProcessingRenderDiffResult {
    renderReuse?: CemProcessingRenderReuse;
    suggestionPlacements?: { handle: string; renderNodeId: string }[];
    elementPlacementUses?: CemElementPlacementUse[];
    revision: RenderRevision;
    nextRenderPlan: CemProcessingRenderPlanHandle;
    frames: PatchFrame[];
    hostAttributeUpdates: CemProcessingHostAttributeUpdate[];
    hostAttributeCommit?: NativeHostAttributeCommit;
    resourceControls: CemProcessingResourceControl[];
    diagnostics: CemProcessingDiagnostic[];
}

export interface CemProcessingHostAttributeUpdate {
    name: string;
    value: string;
}

export interface CemProcessingCancelInput {
    targetJobId: CemProcessingJobId;
    reason: 'superseded' | 'declaration-disposed' | 'scope-disposed' | 'host-disposed';
}

export interface CemProcessingCancelResult {
    targetJobId: CemProcessingJobId;
    accepted: boolean;
}

export interface CemProcessingDisposeInput {
    reason: 'scope-disposed' | 'runtime-disposed' | 'worker-failed';
}

export interface CemProcessingDisposeResult {
    disposed: true;
}

/** Control metadata and loader bytes only; native CSS trees stay with the artifact. */
export type CemProcessingStylesheetInput = {
    artifact: CemProcessingArtifactHandle;
    consumer: string;
} & (
    | { action: 'begin'; index: number; baseUrl: string; context: CemModuleUrlContextWire; portableClosed?: boolean;
        scope: { kind: 'private'; tag: string } | { kind: 'shared'; name: string } | { kind: 'instance' } }
    | { action: 'deliver'; loadId: string; requestId: number; bytes: ArrayBuffer;
        finalUrl: string; contentType?: string }
    | { action: 'fail'; loadId: string; requestId: number; message: string }
    | { action: 'release'; loadId?: string }
);

/** Native warning location. Host transition diagnostics have no source location. */
export interface CemProcessingStylesheetDiagnostic extends CemProcessingDiagnostic {
    sourceUri: string;
    stylesheetUrl: string;
    sheet?: number;
    line: number;
    column: number;
    offset: number;
    length: number;
}

export type CemProcessingStylesheetResult<TLoadId = string> =
    | { status: 'pending'; loadId: TLoadId;
        request: { id: number; url: string; contentType: string | null; integrity: string | null } }
    | { status: 'ready'; loadId: TLoadId; css: string;
        identity: { ownerKey: string; cacheKey: string; contextMarker: string | null };
        diagnostics: Array<CemProcessingDiagnostic | CemProcessingStylesheetDiagnostic> }
    | { status: 'released'; count: number };

/** Native presentation metadata only: UTF-16 ranges and semantic paint roles.
 * Contains no parser tree, tokens, source substrings or executable markup. */
export interface CemSourceHighlightInput { source: string; contentType: string; scopePolicyStamp: string }
export interface CemSourceHighlightResult {
    schemaVersion: 1;
    status: 'painted' | 'unsupported' | 'limited' | 'invalid';
    ranges: { start: number; end: number; role: string }[];
}
/** Named lifecycle controls plus opaque native source, never a projected DOM/AST. */
export interface CemProcessingCheckpointControlInput {
    action: 'controls' | 'runtime' | 'seal';
    text: string;
    receipt?: string;
}
export interface CemProcessingCheckpointInput {
    islandContentType?: 'application/xml';
    controls: string;
    runtime: string;
    island: string;
    sourceUri: string;
    scopePolicyStamp: string;
}
export interface CemProcessingCheckpointResult { runtime: string }

interface CemProcessingRequestPayloads {
    stylesheet: CemProcessingStylesheetInput;
    document: CemProcessingDocumentInput;
    value: CemProcessingValueInput;
    highlight: CemSourceHighlightInput;
    checkpoint: CemProcessingCheckpointInput;
    'native-session': CemProcessingNativeSessionInput;
    compile: CemProcessingCompileInput;
    'render-diff': CemProcessingRenderDiffInput;
    cancel: CemProcessingCancelInput;
    dispose: CemProcessingDisposeInput;
}

interface CemProcessingSuccessResults {
    stylesheet: CemProcessingStylesheetResult;
    document: CemProcessingDocumentResult;
    value: CemProcessingValueResult;
    highlight: CemSourceHighlightResult;
    checkpoint: CemProcessingCheckpointResult;
    'native-session': CemProcessingNativeSessionResult;
    compile: CemProcessingCompileResult;
    'render-diff': CemProcessingRenderDiffResult;
    cancel: CemProcessingCancelResult;
    dispose: CemProcessingDisposeResult;
}

export type CemProcessingRequestEnvelope<
    TOperation extends CemProcessingOperation = CemProcessingOperation,
> = TOperation extends CemProcessingOperation
    ? {
          protocolVersion: typeof CEM_PROCESSING_HOST_PROTOCOL_VERSION;
          direction: 'request';
          jobId: CemProcessingJobId;
          operation: TOperation;
          payload: CemProcessingRequestPayloads[TOperation];
      }
    : never;

export type CemProcessingSuccessEnvelope<
    TOperation extends CemProcessingOperation = CemProcessingOperation,
> = TOperation extends CemProcessingOperation
    ? {
          protocolVersion: typeof CEM_PROCESSING_HOST_PROTOCOL_VERSION;
          direction: 'response';
          jobId: CemProcessingJobId;
          operation: TOperation;
          outcome: 'success';
          result: CemProcessingSuccessResults[TOperation];
      }
    : never;

export interface CemProcessingFailureEnvelope {
    protocolVersion: typeof CEM_PROCESSING_HOST_PROTOCOL_VERSION;
    direction: 'response';
    jobId: CemProcessingJobId;
    operation: CemProcessingOperation;
    outcome: 'failure' | 'cancelled';
    diagnostics: CemProcessingDiagnostic[];
}

export type CemProcessingResponseEnvelope =
    | CemProcessingSuccessEnvelope
    | CemProcessingFailureEnvelope;

export interface CemProcessingReadyEnvelope {
    protocolVersion: typeof CEM_PROCESSING_HOST_PROTOCOL_VERSION;
    direction: 'ready';
    mode: CemProcessingHostMode;
    capabilities: typeof CEM_PROCESSING_HOST_CAPABILITIES;
}

/** A monotonic refusal signal from the actual worker, never replacement authority. */
export interface CemProcessingPressureEnvelope {
    protocolVersion: typeof CEM_PROCESSING_HOST_PROTOCOL_VERSION;
    direction: 'pressure';
    reason: CemNativePressureReason;
}
export function createCemProcessingPressureEnvelope(reason: CemNativePressureReason): CemProcessingPressureEnvelope {
    return { protocolVersion: CEM_PROCESSING_HOST_PROTOCOL_VERSION, direction: 'pressure', reason };
}

export type CemProcessingEnvelope =
    | CemProcessingRequestEnvelope
    | CemProcessingResponseEnvelope
    | CemProcessingPressureEnvelope
    | CemProcessingReadyEnvelope;

/** Host-owned positive safe-integer IDs. Response IDs echo their request ID. */
export class CemProcessingJobSequence {
    private nextJobId = 1;

    next(): CemProcessingJobId {
        if (!Number.isSafeInteger(this.nextJobId)) {
            throw new RangeError('the CEM processing-host job sequence is exhausted');
        }
        const jobId = this.nextJobId;
        this.nextJobId += 1;
        return jobId;
    }
}

/**
 * Tracks the bounded lifetime of host jobs so worker and fallback cancellation
 * have the same acceptance and late-result suppression semantics.
 */
export class CemProcessingCancellationRegistry {
    private readonly activeJobs = new Set<CemProcessingJobId>();
    private readonly cancelledJobs = new Set<CemProcessingJobId>();

    start(jobId: CemProcessingJobId): void {
        this.activeJobs.add(jobId);
    }

    cancel(jobId: CemProcessingJobId): boolean {
        if (!this.activeJobs.has(jobId)) {
            return false;
        }
        this.cancelledJobs.add(jobId);
        return true;
    }

    isCancelled(jobId: CemProcessingJobId): boolean {
        return this.cancelledJobs.has(jobId);
    }

    finish(jobId: CemProcessingJobId): void {
        this.activeJobs.delete(jobId);
        this.cancelledJobs.delete(jobId);
    }
}

export function createCemProcessingReadyEnvelope(
    mode: CemProcessingHostMode
): CemProcessingReadyEnvelope {
    const envelope: CemProcessingReadyEnvelope = {
        protocolVersion: CEM_PROCESSING_HOST_PROTOCOL_VERSION,
        direction: 'ready',
        mode,
        capabilities: CEM_PROCESSING_HOST_CAPABILITIES,
    };
    assertCemProcessingEnvelope(envelope);
    return envelope;
}

export function createCemProcessingRequestEnvelope<TOperation extends CemProcessingOperation>(
    sequence: CemProcessingJobSequence,
    operation: TOperation,
    payload: CemProcessingRequestPayloads[TOperation]
): CemProcessingRequestEnvelope<TOperation> {
    const envelope = {
        protocolVersion: CEM_PROCESSING_HOST_PROTOCOL_VERSION,
        direction: 'request' as const,
        jobId: sequence.next(),
        operation,
        payload,
    } as CemProcessingRequestEnvelope<TOperation>;
    assertCemProcessingEnvelope(envelope);
    return envelope;
}

export function createCemProcessingSuccessEnvelope<TOperation extends CemProcessingOperation>(
    request: CemProcessingRequestEnvelope<TOperation>,
    result: CemProcessingSuccessResults[TOperation]
): CemProcessingSuccessEnvelope<TOperation> {
    const envelope = {
        protocolVersion: CEM_PROCESSING_HOST_PROTOCOL_VERSION,
        direction: 'response' as const,
        jobId: request.jobId,
        operation: request.operation,
        outcome: 'success' as const,
        result,
    } as CemProcessingSuccessEnvelope<TOperation>;
    assertCemProcessingEnvelope(envelope);
    return envelope;
}

export function createCemProcessingFailureEnvelope(
    request: CemProcessingRequestEnvelope,
    outcome: CemProcessingFailureEnvelope['outcome'],
    diagnostics: CemProcessingDiagnostic[]
): CemProcessingFailureEnvelope {
    const envelope: CemProcessingFailureEnvelope = {
        protocolVersion: CEM_PROCESSING_HOST_PROTOCOL_VERSION,
        direction: 'response',
        jobId: request.jobId,
        operation: request.operation,
        outcome,
        diagnostics,
    };
    assertCemProcessingEnvelope(envelope);
    return envelope;
}

/** Reject malformed versions/IDs and all non-plain structured-clone values at either host. */
export function assertCemProcessingEnvelope(envelope: unknown): asserts envelope is CemProcessingEnvelope {
    assertProcessingBoundaryValue(envelope, 'CEM processing-host envelope');
    if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
        throw new TypeError('a CEM processing-host envelope must be a plain record');
    }
    const candidate = envelope as Record<string, unknown>;
    if (candidate.protocolVersion !== CEM_PROCESSING_HOST_PROTOCOL_VERSION) {
        throw new TypeError(`unsupported CEM processing-host protocol ${String(candidate.protocolVersion)}`);
    }
    if (candidate.direction === 'pressure') {
        if (!['soft-pressure', 'hard-pressure', 'telemetry-unavailable'].includes(candidate.reason as string)
            || Object.keys(candidate).some(key => !['protocolVersion', 'direction', 'reason'].includes(key))) {
            throw new TypeError('invalid CEM processing-host pressure signal');
        }
        return;
    }
    if (candidate.direction !== 'request' && candidate.direction !== 'response' && candidate.direction !== 'ready') {
        throw new TypeError(`unsupported CEM processing-host envelope direction ${String(candidate.direction)}`);
    }
    if (candidate.direction === 'ready') {
        if (candidate.mode !== 'worker' && candidate.mode !== 'main-thread') {
            throw new TypeError(`unsupported CEM processing-host ready mode ${String(candidate.mode)}`);
        }
        if (
            !Array.isArray(candidate.capabilities)
            || candidate.capabilities.length !== CEM_PROCESSING_HOST_CAPABILITIES.length
            || candidate.capabilities.some(
                (capability, index) => capability !== CEM_PROCESSING_HOST_CAPABILITIES[index]
            )
        ) {
            throw new TypeError('the CEM processing-host ready envelope has incompatible capabilities');
        }
        return;
    }
    if (!CEM_PROCESSING_HOST_CAPABILITIES.includes(candidate.operation as CemProcessingOperation)) {
        throw new TypeError(`unsupported CEM processing-host operation ${String(candidate.operation)}`);
    }
    if (!Number.isSafeInteger(candidate.jobId) || (candidate.jobId as number) < 1) {
        throw new TypeError('a CEM processing-host request/response requires a positive safe-integer job ID');
    }
}

/** Resolve the one owner key shared by an explicit root and every logical child scope. */
export function cemProcessingHostOwnerScope(scope: CemDeclarationScope): CemDeclarationScope {
    assertCemDeclarationScopeActive(scope);
    let owner = scope;
    while (owner.parent) {
        owner = owner.parent;
    }
    return owner;
}

export interface CemProcessingJob<TResult> {
    /** Host-issued execution witness; never serialized or supplied by authored data. */
    readonly nativeCurrent?: () => boolean;
    readonly jobId: CemProcessingJobId;
    readonly result: Promise<TResult>;
}

/**
 * One semantic interface implemented by the worker primary and main-thread fallback.
 * A provider MUST return one host per {@link cemProcessingHostOwnerScope} identity.
 */
export interface CemProcessingHost {
    /** Privately issued physical runtime client; absent on unmanaged hosts. */
    readonly checkpointClient?: import('./checkpoint-domain.js').CemCheckpointNativeClient;
    readonly mode: CemProcessingHostMode;
    readonly ownerScope: CemDeclarationScope;
    readonly ready: Promise<CemProcessingReadyEnvelope>;
    /** Track all live native consumers, including consumers without checkpoint opt-in. */
    checkpointInstance?(instanceId: string): () => void;
    witnessCheckpointDocument?(handle: CemProcessingDocumentHandle, source: object): void;
    witnessCheckpointSource?(handle: CemProcessingNativeSessionInput['handle'], source: object): void;
    /** Synchronous revocation of transient native authority after owner loss/disposal. */
    onNativeAuthorityLost?(invalidate: () => void): () => void;
    checkpoint?(input: CemProcessingCheckpointInput): CemProcessingJob<CemProcessingCheckpointResult>;
    highlight?(input: CemSourceHighlightInput): CemProcessingJob<CemSourceHighlightResult>;
    value(input: CemProcessingValueInput): CemProcessingJob<CemProcessingValueResult>;
    nativeSession(input: CemProcessingNativeSessionInput): CemProcessingJob<CemProcessingNativeSessionResult>;
    stylesheet(input: CemProcessingStylesheetInput, current?: () => void): CemProcessingJob<CemProcessingStylesheetResult>;
    /** The host-only guard throws if authority has expired before dispatch or delivery. */
    document(input: CemProcessingDocumentInput, current?: () => void): CemProcessingJob<CemProcessingDocumentResult>;
    compile(input: CemProcessingCompileInput, current?: () => void): CemProcessingJob<CemProcessingCompileResult>;
    renderDiff(input: CemProcessingRenderDiffInput, current?: () => void): CemProcessingJob<CemProcessingRenderDiffResult>;
    cancel(input: CemProcessingCancelInput): CemProcessingJob<CemProcessingCancelResult>;
    dispose(input: CemProcessingDisposeInput): CemProcessingJob<CemProcessingDisposeResult>;
}

export interface CemProcessingHostProvider {
    forScope(scope: CemDeclarationScope): CemProcessingHost;
}

export interface CemProcessingWorkerFactoryInput {
    scriptUrl: string | URL;
    name: string;
    type: 'module';
}

/** Package-private injection seam; CSP/bundler/test hosts inject construction, not a worker instance. */
export type CemProcessingWorkerFactory = (input: CemProcessingWorkerFactoryInput) => Worker;

/** Package default. The processing host supplies its bundler-resolved module URL. */
export const defaultCemProcessingWorkerFactory: CemProcessingWorkerFactory = ({ scriptUrl, name }) =>
    new Worker(scriptUrl, { name, type: 'module' });

export type CemProcessingWorkerFailurePhase = 'startup' | 'execution';
export type CemProcessingPatchTransactionState = 'not-started' | 'begun' | 'committed';

interface CemProcessingWorkerFailureBase {
    phase: CemProcessingWorkerFailurePhase;
    fallbackAlreadySelected?: boolean;
}

export type CemProcessingWorkerFailure =
    | (CemProcessingWorkerFailureBase & { operation: 'compile' })
    | (CemProcessingWorkerFailureBase & {
          operation: 'render-diff';
          transactionState: CemProcessingPatchTransactionState;
          revision: RenderRevision;
      })
    | (CemProcessingWorkerFailureBase & { operation: 'stylesheet'; action: 'begin' | 'deliver' | 'fail' | 'release' })
    | (CemProcessingWorkerFailureBase & { operation: 'native-session'; action: CemProcessingNativeSessionInput['action'] })
    | (CemProcessingWorkerFailureBase & { operation: 'highlight' | 'checkpoint' | 'value' | 'document' | 'cancel' | 'dispose' });

export type CemProcessingWorkerFailureDecision =
    | {
          action: 'retry-main-thread';
          nextMode: 'main-thread';
          allocateNewJobId: true;
          ignoreLateWorkerResult: true;
          abortTransaction: false;
          retryRevision?: RenderRevision;
          diagnostic: CemProcessingDiagnostic;
      }
    | {
          action: 'abort-and-retry-main-thread';
          nextMode: 'main-thread';
          allocateNewJobId: true;
          ignoreLateWorkerResult: true;
          abortTransaction: true;
          retryRevision: RenderRevision;
          diagnostic: CemProcessingDiagnostic;
      }
    | {
          action: 'preserve-committed-result';
          nextMode: 'main-thread';
          allocateNewJobId: false;
          ignoreLateWorkerResult: true;
          abortTransaction: false;
          diagnostic: CemProcessingDiagnostic;
      }
    | {
          action: 'complete-control-without-retry' | 'restart-stylesheet-load' | 'restart-native-session';
          nextMode: 'main-thread' | 'disposed';
          allocateNewJobId: false;
          ignoreLateWorkerResult: true;
          abortTransaction: false;
          diagnostic: CemProcessingDiagnostic;
      }
    | {
          action: 'ignore-duplicate-worker-failure';
          nextMode: 'main-thread';
          allocateNewJobId: false;
          ignoreLateWorkerResult: true;
          abortTransaction: false;
      };

/** Pure transition core used by both startup and post-handshake worker failure paths. */
export function decideCemProcessingWorkerFailure(
    failure: CemProcessingWorkerFailure
): CemProcessingWorkerFailureDecision {
    if (failure.fallbackAlreadySelected) {
        return {
            action: 'ignore-duplicate-worker-failure',
            nextMode: 'main-thread',
            allocateNewJobId: false,
            ignoreLateWorkerResult: true,
            abortTransaction: false,
        };
    }

    const diagnostic = workerFallbackDiagnostic(failure.phase);
    if (failure.operation === 'compile' || failure.operation === 'document' || failure.operation === 'value'
        || failure.operation === 'native-session' && failure.action === 'prepare'
        || failure.operation === 'stylesheet' && failure.action === 'begin') {
        return {
            action: 'retry-main-thread',
            nextMode: 'main-thread',
            allocateNewJobId: true,
            ignoreLateWorkerResult: true,
            abortTransaction: false,
            diagnostic,
        };
    }
    if (failure.operation !== 'render-diff') {
        return {
            action: failure.operation === 'stylesheet' ? 'restart-stylesheet-load'
                : failure.operation === 'native-session' && failure.action !== 'release' ? 'restart-native-session' : 'complete-control-without-retry',
            nextMode: failure.operation === 'dispose' ? 'disposed' : 'main-thread',
            allocateNewJobId: false,
            ignoreLateWorkerResult: true,
            abortTransaction: false,
            diagnostic,
        };
    }
    if (failure.transactionState === 'committed') {
        return {
            action: 'preserve-committed-result',
            nextMode: 'main-thread',
            allocateNewJobId: false,
            ignoreLateWorkerResult: true,
            abortTransaction: false,
            diagnostic,
        };
    }
    if (failure.transactionState === 'begun') {
        return {
            action: 'abort-and-retry-main-thread',
            nextMode: 'main-thread',
            allocateNewJobId: true,
            ignoreLateWorkerResult: true,
            abortTransaction: true,
            retryRevision: nextRenderAttempt(failure.revision),
            diagnostic,
        };
    }
    return {
        action: 'retry-main-thread',
        nextMode: 'main-thread',
        allocateNewJobId: true,
        ignoreLateWorkerResult: true,
        abortTransaction: false,
        retryRevision: failure.revision,
        diagnostic,
    };
}

function nextRenderAttempt(revision: RenderRevision): RenderRevision {
    return {
        ...revision,
        renderAttempt: (revision.renderAttempt ?? 0) + 1,
    };
}

function workerFallbackDiagnostic(phase: CemProcessingWorkerFailurePhase): CemProcessingDiagnostic {
    return {
        code: phase === 'startup'
            ? 'cem.processing_host.worker_startup_fallback'
            : 'cem.processing_host.worker_execution_fallback',
        severity: 'warning',
        message: phase === 'startup'
            ? 'the dedicated worker failed during startup; processing moved to the main-thread fallback'
            : 'the dedicated worker failed after startup; processing moved to the main-thread fallback',
    };
}


/** Separate bounded lifecycle control, never authored processing payloads. */
export const CEM_RENDERING_RETIREMENT_PROTOCOL = 'cem-rendering-retirement-v2' as const;
export type CemRenderingRetirementAction = 'close' | 'prepare' | 'abort' | 'inspect' | 'checkpoint';
export interface CemRenderingRetirementControl {
    protocol: typeof CEM_RENDERING_RETIREMENT_PROTOCOL;
    direction: 'request' | 'response';
    id: number;
    action: CemRenderingRetirementAction;
    ok?: boolean;
    confirmation?: unknown;
    input?: CemProcessingCheckpointControlInput;
    error?: string;
}
export function isCemRenderingRetirementControl(value: unknown): value is CemRenderingRetirementControl {
    if (!value || typeof value !== 'object') return false;
    const r = value as Record<string, unknown>;
    return r.protocol === CEM_RENDERING_RETIREMENT_PROTOCOL && (r.direction === 'request' || r.direction === 'response')
        && Number.isSafeInteger(r.id) && (r.id as number) > 0 && ['close', 'prepare', 'abort', 'inspect', 'checkpoint'].includes(r.action as string)
        && Object.keys(r).every(key => ['protocol', 'direction', 'id', 'action', 'ok', 'confirmation', 'input', 'error'].includes(key))
        && (r.direction === 'request' && r.action === 'checkpoint' ? !!r.input && typeof r.input === 'object'
            && ['controls', 'runtime', 'seal'].includes((r.input as Record<string, unknown>).action as string)
            && typeof (r.input as Record<string, unknown>).text === 'string'
            && ((r.input as Record<string, unknown>).text as string).length <= ((r.input as Record<string, unknown>).action === 'seal' ? 4 : 1) * 1024 * 1024
            && ((r.input as Record<string, unknown>).receipt === undefined || typeof (r.input as Record<string, unknown>).receipt === 'string'
                && ((r.input as Record<string, unknown>).receipt as string).length <= 1024 * 1024)
            && Object.keys(r.input).every(key => ['action', 'text', 'receipt'].includes(key)) : r.input === undefined)
        && (r.direction === 'request' ? r.ok === undefined && r.confirmation === undefined && r.error === undefined : typeof r.ok === 'boolean' && (r.error === undefined || typeof r.error === 'string' && r.error.length <= 512));
}
