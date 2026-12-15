import { FormResetPublications, observeNativeFormResets, currentNativeFormReset, nativeFormOwner } from './form-reset-publication.js';
import { prepareSelectionPublication } from './native-selection-input.js';
import { captureNativeSelectedStrings, captureConnection, OrderedNativeSliceCaptures } from './native-string-capture.js';
import { CEM_FOCUS_REVEAL_CAPABILITY } from './focus-reveal-capability.js';
import { isPortableDeclarationIdentity, type CemOffloadedOwnerSnapshot } from './application-offload-artifact.js';
import { watchCommandLocaleAvailability } from './command-locale-publication.js';
import { applicationModuleAuthority, snapshotApplicationNetwork, type ApplicationModuleAuthority } from './internal/runtime-support/application-module-authority.js';
import { applicationCssIsNetworkFree, checkApplicationAttribute, checkApplicationPreviewFrameAttribute, guardApplicationFrames, guardApplicationPlan } from './internal/runtime-support/application-publication-policy.js';
import { applicationNetworkLease, applicationResources, resolveLocalStorage, trackApplicationExecutableOwner, type ApplicationLocation, type ResourceStorage } from './application-resources.js';
import { isCemParameterElement, isCemParameterEvent } from './command-parameters.js';
import { hostAttributeCommitControl, prepareHostAttributePublication, type NativeHostAttributeCommit, type PreparedHostAttributePublication } from './internal/runtime-support/host-attribute-publication.js';
import { compiledDeclarationWork, readCompiledDeclarationAsset } from './compiled-declaration-assets.js';
import { type CemApplicationHttpHop, HttpResourceError, openCemHttpResource as defaultLoadHttpResource, readByteStream, streamCemHttpResponseBody as responseBody } from './http-resource-transport.js';
import { CemRecoveryStatusObserver } from './recovery-status.js';
import { prepareCemProviderHandoff, type CemProviderHandoff } from './checkpoint-provider-handoff.js';
import { isCemCredentialControl, prepareCemEditorProviderHandoff } from './form-control-capability.js';
import { CemCheckpointWriteSuppression, prepareCemCheckpointProcessing, preparedCheckpointProcessing, type CemResumedProcessingOwner } from './checkpoint-processing.js';
import { revokeCemCheckpointResume, type CemCheckpointResumeAdapter, type CemCheckpointResumeContext } from './checkpoint-resume.js';
import * as defaultRenderSupport from './internal/runtime-support/cem-ql-render.js';
import { nativeCheckpointIdentity, nativeCheckpointSubscribe, nativeCheckpointAssertAdmission, nativeCheckpointSourceProof, type CemCheckpointNativeSourceProof } from './internal/runtime-support/checkpoint-domain.js';
import { hasCemStandaloneDatalistCheckpoint, cemStandaloneDatalistCheckpoint } from './standalone-datalist.js';
import { hasCemManualListboxCheckpoint, cemManualListboxCheckpoint } from './manual-listbox.js';
import { snapshotCheckpointReferences, checkpointReferenceSource, type CheckpointEndpoint, type CheckpointNativePublication } from './checkpoint-interactions.js';
import type { CemCheckpointRelationship } from './committed-checkpoint.js';
import { captureCheckpointControls, checkpointScalarPortable, type CemCheckpointControlState, type CemCheckpointRuntimeState } from './checkpoint-controls.js';
import { type CemCheckpointPublicationCoordinator, type CemCheckpointPublicationOwner } from './checkpoint-publication.js';
import { isDomInstance } from './dom-realm.js';
import { cemMediaPreviewCheckpoint, cemMediaPreviewApplicationRecovery, prepareCemMediaPreviewGuard, CEM_LIVE_PREVIEW_CAPABILITY } from './live-preview-capability.js';
import { validateLivePreviewFrames, validateLivePreviewNodes } from './live-preview-policy.js';
import { resolveAriaReferenceProfile, DEFAULT_ARIA_REFERENCE_PROFILE, withoutAriaReferenceProfileStamp, type CemAriaReferenceProfile } from './aria-reference-profile.js';
import { checkpointSuggestionIndex, isCemNativeSuggestionsBinding, type CemNativeSuggestionsBinding, type CemNativeSuggestionRow } from './native-suggestions-publication.js';
import type { CemElementReferenceInputs, CemElementPlacementUse } from './element-reference-inputs.js';
import { CemElementPlacementCoordinator, clearCemPlacementRelationships, hasCemPlacementRelationships } from './element-placement-coordinator.js';
import { placementRoutes } from './element-placement-plans.js';
import { exportNativeCemSlices, importNativeCemSlices, sameNativeCemValue, type NativeCemValue, type NativeCemSliceBinding, exportNativeCemAttributes, importNativeCemAttributes, type NativeCemAttributeBinding, type CemValueArtifactLimits } from "./native-values.js";
import { checkpointRenderedNodeIdentity, renderedNativeAttributeBindings, restoreNativeAttributeBindings } from "./projection.js";
import { identifyXPathFunctionLibrary, XPATH_LIBRARY_MAX_SOURCE_BYTES, type CemXPathFunctionLibrarySource } from './internal/runtime-support/xpath-function-library.js';
import {
    DATA_CEM_RENDER_SCOPE_ATTR,
    applyPatchFramesToRange,
    diffRenderPlansToPatchFrames,
    preparePatchFramesForRange,
    prepareRetainedSsrPatchBaseline,
    renderPlanIdentity,
    type RenderRevision,
    retainCapturedPayloadEnvelope,
    captureNativeCheckedEdits,
    isRenderOrderMove,
    applyRenderPlanToRange,
    edgeContentAddress,
    materializeRenderPlan,
    projectTemplate,
    payloadStylesheetSources,
    readTemplateSource,
    renderedPlanAttributeValue,
    resolveDeclarationStyleScope,
    resolveDeclarationStylesheetScopes,
    renderPlansHaveDomChanges,
    scopeRenderPlan,
    scopeCssText,
    validateRenderPlanGeneratedIds,
    type GeneratedRenderPlanIdDiagnostic,
    type PatchFrame,
    type RenderPlan,
    type RenderPlanApplyDiagnostic,
    type ScopedCssRewriteDiagnostic,
    type SourceMapFidelity,
    type SourceMapRef,
    type TemplateSourceNode,
    type TemplateValue,
    type SerializedNode,
} from './projection.js';
import {
    type CemXsltComponentOptions,
    type CemMlTemplateModuleLoader,
    type CemMlTemplateModuleClosure,
    type CemQlStylesheetArtifact,
    type CemCompiledDeclarationMetadata,
    type CemDomStylesheetSource,
    type RuntimeSupportDiagnostic,
} from './internal/runtime-support/cem-ql-render.js';
import {
    createBrowserModuleUrlContext,
    createBrowserModuleUrlRoot,
    resolveBrowserModuleUrl,
    CemModuleUrlResolutionError,
    type CemBrowserModuleUrlMap,
    type CemBrowserImportMap,
    type CemBrowserModuleUrlContext,
    type CemBrowserModuleUrlRoot,
    type CemBrowserModuleUrlRootOptions,
    type CemModuleUrlResolution,
    type CemModuleUrlResolutionContext,
    type CemModuleUrlResolutionReferrer,
    type CemModuleUrlResolutionRequest,
} from './internal/runtime-support/module-url-resolution.js';
import { bindCemProcessingNativeWork, type CemProcessingNativeWork, checkpointProcessingControl, processingRenderBindings, cemProcessingHostForScope } from './internal/runtime-support/processing-host-runtime.js';
import {
    cemProcessingHostOwnerScope, createCemProcessingTextSource,
    type CemArtifactRegistryHooks,
    type CemArtifactRegistryNamespace,
    type CemSourceHighlightResult,
    type CemProcessingArtifactBinaryTransfer,
    type CemProcessingSourceRef,
    type CemProcessingCompileResult,
    type CemProcessingCompileInput,
    type CemProcessingDocumentHandle,
    type CemProcessingValueInput,
    type CemProcessingHost,
    type CemProcessingRenderDiffInput,
    type CemProcessingRenderDiffResult,
    type CemProcessingResourceControl,
    type CemProcessingRenderPlanHandle,
    type CemProcessingWorkerFactory,
} from './internal/runtime-support/processing-host.js';
import type {
    CemProcessingPoolPolicy,
    CemProcessingSchedulingTraceEvent,
} from './internal/runtime-support/processing-scheduler.js';
import { ingestContractVersion, type RunMode } from './disposition.js';
import {
    decideCemDeclarationTemplateLanguage,
    type CemDeclarationTemplateLanguage,
} from './legacy-xslt/template-language.js';
import { collectSsrStylesheetReceipts, compileSsrCrossOriginReads, fetchSsrSource, readSsrModuleReceipts, readSsrSourceReceipt,
    type CemSsrCrossOriginReadGrant, type SsrNetworkLease,
    SSR_DECLARATION_RECEIPT, SSR_PAYLOAD_RECEIPT, SSR_MODULES_RECEIPT, SSR_DOCUMENT_MAP_HASH, SSR_DOCUMENT_MAP_INPUT,
    SSR_EXTERNAL_MAP_RECEIPT, SSR_EXTERNAL_MAP_INPUT, SSR_EXTERNAL_MAP_TYPE, SSR_EXTERNAL_MAP_SELECTOR, SSR_STYLESHEETS_RECEIPT, SSR_STYLESHEET_RESOURCE_TYPES } from './ssr-resource-proof.js';
import { analyzeExternalDeclarationSourceFormat } from './external-declaration-source.js';
import {
    CemDeclarationScopeError,
    assertCemDeclarationScopeActive,
    bindCemDeclarationScopeRegistration,
    createCemDeclarationScope,
    getDefaultCemDeclarationScope,
    lookupCemDeclarationScopeRegistration,
    onCemDeclarationScopeDispose,
    resolveCemControlInputPolicy,
    resolveCemValueArtifactLimits,
    unbindCemDeclarationScopeRegistration,
    type CemDeclarationScope,
    type CemControlInputPolicy,
} from './declaration-scope.js';
import { DeclarationStyleOwnership, reconcileStylesheetContextMarker } from './declaration-style-ownership.js';
import { CemStylesheetRegistry, type CemStylesheetConnection } from './internal/runtime-support/stylesheet-registry.js';
import type { CemStylesheetInstallationOptions } from './internal/runtime-support/stylesheet-installation.js';
import { installInstanceStylesheets, stageInstanceStylesheets, prepareInstanceStylesheets, prepareEmittedInstanceStylesheets, type InstanceStylesheetInstallation } from './internal/runtime-support/instance-stylesheet-installation.js';
import { CemCssDomPublicationQueue, type PreparedCssDomPublication } from './internal/runtime-support/css-dom-publication-queue.js';
import { readRetainedStylesheet } from './internal/runtime-support/stylesheet-reader.js';
import {
    createCemEdgeSsrHostRequestEnvelope,
    type CemEdgeSsrHostOperation,
    type CemEdgeSsrHostRequestEnvelope,
    type CemEdgeSsrInitialRenderInput,
    type CemEdgeSsrRenderUpdateInput,
    type CemEdgeSsrJobSequence,
} from './edge-ssr-host.js';
import {
    CEM_REPOSITORY_PROTOCOL_VERSION,
    type CemRepositoryChange,
    type CemRepositoryDiagnostic,
    type CemRepositoryReader,
    type CemRepositoryRequest,
    type CemRepositoryStatus,
} from './repository.js';
import { CEM_FORM_CONTROL_CAPABILITY, cemFormControlCheckpoint, getCemEditorProvider } from './form-control-capability.js';
import { CEM_PLAINTEXT_EDITOR_CAPABILITY, cemPlaintextEditorEventValue, cemPlaintextEditorDuplicateNativeInput, cemPlaintextEditorCheckpoint, prepareCemPlaintextEditorResume } from './plaintext-editor-capability.js';
import { equalCheckpointState, cemRetainedFormCheckpoint, prepareCemRetainedFormResume, prepareCemRetainedWidgetResume } from './checkpoint-form-resume.js';
import { prepareCemReferenceResume } from './checkpoint-reference-resume.js';
import { CEM_NAVIGATION_LANDMARK_CAPABILITY, cemNavigationLandmarkCheckpoint } from './navigation-landmark-capability.js';
import { CEM_DISCLOSURE_PANEL_CAPABILITY, cemDisclosurePanelCheckpoint, prepareCemDisclosurePanelGuard } from './disclosure-panel-capability.js';
import { CEM_NATIVE_SORT_ACTION_CAPABILITY, CEM_SORT_ACTION_CAPABILITY } from './sort-action-capability.js';
import { CEM_PROGRESS_STATUS_CAPABILITY } from './progress-status-capability.js';
import { CEM_PAGINATION_CAPABILITY } from './pagination-capability.js';
import { CEM_NATIVE_LIST_CAPABILITY, cemNativeListCheckpoint, prepareCemNativeListGuard } from './native-list-capability.js';
import { CEM_TAB_PANELS_CAPABILITY, cemTabPanelsCheckpoint } from './tab-panels-capability.js';
import { CEM_WORKFLOW_PANELS_CAPABILITY } from './workflow-panels-capability.js';
import { CEM_TREE_VIEW_CAPABILITY, cemTreeViewCheckpoint } from './tree-view-capability.js';
import { CEM_TIME_INPUT_CAPABILITY } from './time-input-capability.js';
import { CEM_RANGE_INPUT_CAPABILITY } from './range-input-capability.js';
import { CEM_CALENDAR_INPUT_CAPABILITY } from './calendar-input-capability.js';
import { CEM_EDITABLE_CHOICE_CAPABILITY, cemEditableChoiceCheckpoint } from './editable-choice-capability.js';
import { CEM_CHECKABLE_CONTROL_CAPABILITY, cemCheckableControlCheckpoint } from './checkable-control.js';
import { CEM_SUGGESTIONS_CAPABILITY, cemSuggestionsCheckpoint, cemSuggestionsCheckpointEditor, refreshCemSuggestionsAuthorization, localCemSuggestionsBinding, type CemLocalSuggestionsEnvironment } from './suggestions-capability.js';
import type { CemSuggestionsControllerOptions } from './suggestions-controller.js';
import { CEM_POPUP_CAPABILITY, cemPopupCheckpoint, prepareCemPopupGuard, resumeCemPopupGeometry } from './popup-capability.js';
import { CEM_NATIVE_SURFACE_CAPABILITY, cemNativeSurfaceCheckpoint, resumeCemNativeSurface } from './native-surface.js';
import { CEM_ACTION_CONTROL_CAPABILITY, cemActionControlCheckpoint, prepareCemActionControlGuard } from './action-control-capability.js';
import { CEM_ACTION_COMMAND_CAPABILITY, cemActionCommandCheckpoint, prepareCemActionCommandGuard } from './action-command-capability.js';
import { watchCemControlNames } from './control-name-diagnostics.js';
import { connectCemNativeInvokerFocus } from './native-invoker-focus.js';
import { preserveNativePopupAttribute } from './native-popup-binding.js';
import { CEM_PAYLOAD_HEADER_NAMES, resolveRetainedPayloadContract, freezeRetainedPayloadContract, type CemRetainedPayloadContract } from './retained-payload-contract.js';
import { connectKeynav, disconnectKeynav } from './composite-navigation.js';
import { handleMenuKeydown, CEM_COMPOSITE_MENU_CAPABILITY, cemCompositeMenuCheckpoint, resumeCemMenuGeometry } from './composite-menu-capability.js';
import { CEM_CHOICE_SELECT_CAPABILITY, cemChoiceSelectCheckpoint, cemChoiceSelectInputRevision } from './choice-select-capability.js';
import { consumeLocationWriteTrigger } from './internal/runtime-support/location-write-trigger.js';

export * from './edge-ssr-host.js';

export type CemElementDiagnosticSeverity = 'info' | 'warning' | 'error' | 'fatal';

export type {
    CemArtifactRegistryHooks,
    CemArtifactRegistryNamespace,
    CemProcessingArtifactBinaryTransfer,
    CemTemplateArtifactPayloadKey,
} from './internal/runtime-support/processing-host.js';

export type {
    CemProcessingPoolPolicy,
    CemProcessingSchedulingTraceEvent,
} from './internal/runtime-support/processing-scheduler.js';

export {
    CemModuleUrlResolutionError,
    type CemBrowserImportMap,
    type CemBrowserModuleUrlRootOptions,
    type CemModuleUrlResolution,
    type CemModuleUrlResolutionContext,
    type CemModuleUrlResolutionFailure,
    type CemModuleUrlResolutionReferrer,
    type CemModuleUrlResolutionRequest,
} from './internal/runtime-support/module-url-resolution.js';

export interface CemElementDiagnostic {
    code: string;
    severity: CemElementDiagnosticSeverity;
    message: string;
    source: 'declaration' | 'instance' | 'render';
    tag?: string;
    sourceMapRef?: SourceMapRef;
    /** Retained CSS import location, when the diagnostic originates in a stylesheet. */
    sourceUri?: string;
    stylesheetUrl?: string;
    line?: number;
    column?: number;
    offset?: number;
    length?: number;
}

export interface DeclarationShapeInput {
    tag: string | null;
    /** Optional exact SemVer for the declaration/template contract. */
    version?: string | null;
    src: string | null;
    directTemplateCount: number;
    directLiveNodeCount: number;
}

export interface DeclarationShapeResult {
    ok: boolean;
    tag: string | null;
    version: string | null;
    src: string | null;
    diagnostics: CemElementDiagnostic[];
}

export interface InstanceLifecycleShapeInput {
    markedIslandCount: number;
    unmarkedTemplateCount: number;
    meaningfulChildCount: number;
}

export interface InstanceLifecycleShapeResult {
    mode: 'capture-live-payload' | 'capture-template-payload' | 'resume-island' | 'invalid';
    diagnostics: string[];
}

export const CEM_DECLARATION_REGISTRATION_CONTRACT = Object.freeze({
    logicalRegistry: 'scoped-inherited',
    browserRegistry: 'document-global',
    scopedBrowserRegistryRequired: false,
    publicTagUniqueness: 'document-global',
    sameScopeDuplicate: 'error',
    identicalDetachedRemount: 'reuse',
    compatibleInheritedDeclaration: 'reuse',
    incompatibleInheritedDeclaration: 'error',
    incompatibleBrowserDefinition: 'error',
} as const);

export interface CemDeclarationRegistrationIdentity {
    /**
     * Stable identity of the produced tag's resolved template source, template
     * language, and browser behavior contract.
     */
    registrationIdentity: string;
}

export type { CemDeclarationTemplateLanguage } from './legacy-xslt/template-language.js';

export interface DeclarationRegistrationIdentityInput {
    tag: string;
    declarationVersion?: string | null;
    resolvedTemplateSource: string;
    templateLanguage: CemDeclarationTemplateLanguage;
    hasBehavior: boolean;
    behaviorIdentity?: string;
    /** A document-global constructor retains its owner's processing policy. */
    scopePolicyStamp?: string;
    /** Resolved named CSS scope; distinct from the logical processing scope. */
    sharedStyleScope?: string | null;
    payloadContract?: CemRetainedPayloadContract | null;
}

export interface DeclarationRegistrationIdentityResult {
    registrationIdentity: string | null;
    diagnostics: CemElementDiagnostic[];
}

export interface CemBrowserTagRegistration {
    owner: 'cem-element' | 'legacy-custom-element' | 'foreign';
    registrationIdentity?: string;
}

export interface DeclarationRegistrationContractInput extends CemDeclarationRegistrationIdentity {
    tag: string;
    sameScope?: CemDeclarationRegistrationIdentity;
    /** Host evidence that the same-scope owners previously mounted and are now detached. */
    sameScopeRemount?: boolean;
    inherited?: CemDeclarationRegistrationIdentity;
    browser?: CemBrowserTagRegistration;
}

export interface DeclarationRegistrationContractResult {
    action: 'define-browser-tag' | 'reuse-same-scope' | 'reuse-inherited' | 'reuse-browser-tag' | 'reject';
    diagnostics: CemElementDiagnostic[];
}

export interface SerializedPayload {
    text: string;
    childCount: number;
    nodes: SerializedPayloadNode[];
    slots: Record<string, SerializedPayloadNode[]>;
    elementsByAttribute: Record<string, SerializedPayloadElement[]>;
    data: SerializedPayloadChoice[];
    options: SerializedPayloadChoice[];
    dataByValue: Record<string, SerializedPayloadChoice>;
    optionsByValue: Record<string, SerializedPayloadChoice>;
}

export interface SerializedPayloadElement {
    key: string;
    tag: string;
    namespace: string | null;
    text: string;
    attributes: Record<string, string>;
    slot: string;
}

export interface SerializedPayloadChoice {
    kind: 'data' | 'option';
    key: string;
    value: string;
    label: string;
    text: string;
    attributes: Record<string, string>;
    group: string | null;
}

export type SerializedPayloadNode =
    | { kind: 'text'; key: string; text: string }
    | { kind: 'comment'; key: string; text: string }
    | {
          kind: 'element';
          key: string;
          tag: string;
          namespace: string | null;
          attributes: Record<string, string>;
          slot: string;
          children: SerializedPayloadNode[];
      };

export interface SerializedEventTarget {
    tag: string;
    id: string | null;
    name: string | null;
    type: string | null;
    value: string | null;
    checked: boolean | null;
    dataset: Record<string, string>;
}

export interface SerializedEventPayload {
    /** Monotonically increasing per slice, including repeated equal-value events. */
    revision?: number;
    type: string;
    bubbles: boolean;
    cancelable: boolean;
    composed: boolean;
    target: SerializedEventTarget | null;
    currentTarget: SerializedEventTarget | null;
    sliceValue: TemplateValue;
    detail?: unknown;
    pageX?: number;
    pageY?: number;
    clientX?: number;
    clientY?: number;
    offsetX?: number;
    offsetY?: number;
    screenX?: number;
    screenY?: number;
    button?: number;
    buttons?: number;
}

/** Pre-1.0 version of the namespace-aware data-island / processing snapshot contract. */
export const SNAPSHOT_SCHEMA_VERSION = '0.2.0';

export type SourceMapMode = 'dev' | 'prod';

export interface DataIslandSnapshot {
    /** Pinned DOM relationship export contract; the Recommendation is the default. */
    ariaReferenceProfile?: CemAriaReferenceProfile;
    /** Snapshot schema version; see {@link SNAPSHOT_SCHEMA_VERSION}. Optional during the expand phase (BR-EV-5). */
    version?: string;
    instanceId: string;
    producedTag: string;
    declarationTag: string;
    /** Exact SemVer of the declaration which produced this state; absent for legacy islands. */
    declarationVersion?: string;
    templateArtifactId: string;
    dataRevision: string;
    renderAttempt?: number;
    outputTarget: 'light-dom';
    /** Optional during the expand phase: older SSR snapshots predate source-map-mode hydration checks. */
    sourceMapMode?: SourceMapMode;
    scopePolicyStamp: string;
    privacyPolicyStamp: string;
    hostAttributes: Record<string, string | boolean | null>;
    nativeAttributes?: NativeCemAttributeBinding[];
    nativeSlices?: NativeCemSliceBinding[];
    /** Runtime-only native DOM capture; never persisted in hydration controls. */
    nativePayload?: NativeCemValue;
    dataset: Record<string, string>;
    payload: SerializedPayload;
    /** Complete DOM-native island tree made available to canonical transformations. */
    dataIsland?: SerializedPayload;
    slices: Record<string, unknown>;
    formData?: Record<string, unknown>;
    /** Native-validated explicit browser control serialization; requires
     * semantic checkpoint resume, never ordinary serialized-HTML adoption. */
    checkpointControls?: CemCheckpointControlState;
    checkpointRuntime?: CemCheckpointRuntimeState;
    validationState: Record<string, unknown>;
    eventPayloads: Record<string, unknown>;
    /** Complete portable resource lifecycle state. Live host capability objects are never serialized. */
    resourceState?: Record<string, unknown>;
}

export type DataIslandSnapshotExportField =
    | 'hostAttributes'
    | 'nativeAttributes'
    | 'nativeSlices'
    | 'dataset'
    | 'payload'
    | 'slices'
    | 'formData'
    | 'validationState'
    | 'eventPayloads'
    | 'resourceState';

export type DataIslandSnapshotExportDecision = 'allow' | 'omit' | 'redact';

export type ExportedDataIslandSnapshot = Pick<
    DataIslandSnapshot,
    | 'version'
    | 'instanceId'
    | 'producedTag'
    | 'declarationTag'
    | 'declarationVersion'
    | 'templateArtifactId'
    | 'dataRevision'
    | 'renderAttempt'
    | 'outputTarget'
    | 'sourceMapMode'
    | 'scopePolicyStamp'
    | 'ariaReferenceProfile'
    | 'privacyPolicyStamp'
> &
    Partial<Pick<DataIslandSnapshot, Exclude<DataIslandSnapshotExportField, 'nativeAttributes' | 'nativeSlices'>>> & { nativeAttributes?: Record<string, unknown>; nativeSlices?: Record<string, unknown> };

export interface DataIslandSnapshotExportPolicy {
    fields?: Partial<Record<DataIslandSnapshotExportField, DataIslandSnapshotExportDecision>>;
    privacyPolicyStamp?: string;
}

export interface CemResourceResolutionRequest {
    kind: 'http-request';
    authoredUrl: string;
    baseUrl: string;
    declarationScopeId: string;
    contextIdentity: string;
    method: string;
    headers: Record<string, string>;
    expectedContentTypes?: readonly string[];
    expectedContentType?: string;
}

export interface CemResourceResolution {
    authoredUrl: string;
    resolvedUrl: string;
    resolverIdentity: string;
    resourcePolicyStamp: string;
    contextIdentity?: string;
    contentTypeHint?: string;
    integrity?: string;
}

export type CemResourceResolutionResult = string | CemResourceResolution;

export interface CemHttpRequest {
    authoredUrl: string;
    baseUrl: string;
    resolvedUrl: string;
    resolverIdentity: string;
    resourcePolicyStamp: string;
    contextIdentity: string;
    method: 'GET' | 'HEAD';
    headers: Record<string, string>;
    expectedContentTypes?: readonly string[];
    credentials?: string;
    cache?: string;
    expectedContentType?: string;
    policy: CemHttpResourcePolicy;
    signal: AbortSignal;
}

export interface CemHttpResponseHead {
    url: string;
    status: number;
    statusText: string;
    ok: boolean;
    redirected: boolean;
    headers: Record<string, string>;
    contentType: string | null;
}

export interface CemHttpResourceSourceId {
    kind: 'http-response';
    id: string;
    authoredUrl: string;
    resolvedUrl: string;
    finalUrl: string;
    resolverIdentity: string;
    resourcePolicyStamp: string;
    contextIdentity: string;
    method: string;
    contentType: string | null;
    responseIdentityHash?: string;
    redacted: boolean;
}

export interface CemHttpResourceLoadResult {
    response: CemHttpResponseHead;
    body: AsyncIterable<Uint8Array>;
}

/** Stream-shaped external declaration source with host-owned resolution identity. */
export interface CemSrcDocumentLoadResult {
    body: AsyncIterable<Uint8Array>;
    resolvedUrl: string;
    resolverIdentity: string;
    contentType?: string;
}

export type CemHttpResourceState = 'scheduled' | 'in-progress' | 'loaded' | 'failed';

export interface CemHttpResourcePolicy {
    allowCrossOrigin: boolean;
    maxResponseBytes: number;
    timeoutMs: number;
    redirect: RequestRedirect;
}

export interface CemHttpResourceEnvelope {
    kind: 'http-request';
    state: CemHttpResourceState;
    resourceRevision: number;
    contextIdentity: string;
    resourcePolicyStamp: string;
    expectedContentTypes?: readonly string[];
    request: {
        authoredUrl: string;
        url: string;
        resolvedUrl: string;
        resolverIdentity: string;
        resourcePolicyStamp: string;
        contextIdentity: string;
        method: string;
        headers: Record<string, string>;
        expectedContentTypes?: readonly string[];
    };
    response?: CemHttpResponseHead;
    sourceId?: CemHttpResourceSourceId;
    /** Serializable lifecycle metadata only. Templates receive a native CEM document here. */
    data: null;
    diagnostics: CemElementDiagnostic[];
}

export type CemRepositoryResourceState = 'scheduled' | 'loaded' | 'failed';

export interface CemRepositoryQueryEnvelope {
    kind: 'repository-query';
    state: CemRepositoryResourceState;
    resourceRevision: number;
    changeCursor: number;
    request: CemRepositoryRequest;
    repositoryRevision: number | null;
    data: unknown;
    diagnostics: CemElementDiagnostic[];
}

export interface CemStorageStatusEnvelope {
    kind: 'storage-status';
    state: CemRepositoryResourceState;
    resourceRevision: number;
    changeCursor: number;
    repository: string;
    data: CemRepositoryStatus | null;
    diagnostics: CemElementDiagnostic[];
}

export type CemModuleUrlReferrer = string | Node;

/** Current native rows associated with exact committed output, never snapshot state. */
export interface CemRenderedSuggestions {
    readonly binding: CemNativeSuggestionsBinding;
    readonly rows: readonly { native: CemNativeSuggestionRow; element: HTMLElement }[];
    current(): boolean;
}

/** Explicit activation handle returned by the complete shared resume transaction. */
export interface CemResumedElementOwner { readonly element: HTMLElement; resume(): Promise<void> }
interface CheckpointScopeBinding {
    host: CemProcessingHost;
    context: CemCheckpointResumeContext;
    admitted: boolean;
    previous?: CemProcessingHost;
    stopScope?: () => void;
}

export type { CemSsrCrossOriginReadGrant } from './ssr-resource-proof.js';

export interface CemElementRuntimeOptions {
    /** Trusted opt-in host domain. Every client sharing a replaceable runtime
     * must use the same coordinator. Capture grants no restart authority. */
    checkpointPublication?: CemCheckpointPublicationCoordinator;
    /** Trusted host selection of the app-specific coordinator before each owner connects. */
    applicationCheckpointPublication?: (element: Element) => CemCheckpointPublicationCoordinator | undefined;
    /** Explicit complete host membership, including child previews. No automatic restart. */
    recoveryScope?: import('./internal/runtime-support/native-generation.js').CemNativeRecoveryScope;
    /** Host-only local source/placement authorization; default false, revocable through the runtime. */
    localSuggestions?: boolean;
    /** Transient host-admitted outbound publications, reacquired for each consumer frame. */
    nativeSuggestionsInputs?: (instance: HTMLElement, snapshot: DataIslandSnapshot) => readonly CemNativeSuggestionsBinding[];
    /** Explicit host preparation/placement authority; transient and excluded from islands. */
    suggestionsControllerInputs?: (instance: HTMLElement, snapshot: DataIslandSnapshot) => CemSuggestionsControllerOptions | undefined;
    /** Pinned DOM relationship export contract; the Recommendation is the default. */
    ariaReferenceProfile?: CemAriaReferenceProfile;
    /** Host-issued placement authority and synchronous publication checks. */
    placementCoordinator?: CemElementPlacementCoordinator;
    /** Explicit invocation-owned reference authority; never derived from document JSON. */
    elementReferenceInputs?: (instance: HTMLElement, snapshot: DataIslandSnapshot, signal: AbortSignal) => CemElementReferenceInputs | undefined | Promise<CemElementReferenceInputs | undefined>;
    declarationTag?: string;
    /**
     * Explicit logical declaration scope. When omitted, declarations use the
     * owning Document's default root scope. The scope must own the declaration
     * Document; scope ancestry is never inferred from DOM ancestry.
     */
    declarationScope?: CemDeclarationScope;
    /** Script-free preview: restrict output and deny ambient storage/location resources. */
    restrictedPreview?: boolean;
    /** Deployment-owned application services for script-free preview frames. */
    previewApplicationHost?: import('./graphql-preview.js').CemPreviewApplicationHost;
    /** Environment ceiling for UTF-8 control input; scopes may only lower it. Default: 8 MiB. */
    controlInputBytes?: number;
    nativeValueLimits?: Partial<CemValueArtifactLimits>;
    scopePolicyStamp?: string;
    privacyPolicyStamp?: string;
    logger?: Pick<Console, 'warn' | 'error'>;
    /** Trusted, exact URL grants for cross-origin SSR verification on a page origin. */
    ssrCrossOriginReads?: readonly CemSsrCrossOriginReadGrant[];
    /**
     * Load the document an external `src` declaration references, after fragment splitting
     * and bare module-specifier resolution. Explicit relative paths retain their existing
     * document/source-relative loading behavior. Legacy hosts may still resolve otherwise
     * unmapped bare paths here when no explicit module resolver is configured. The default
     * resolves the path against the declaring document's base URL and `fetch`es it.
     */
    loadSrcDocument?: (specifier: string, baseDocument: Document) => Promise<string | CemSrcDocumentLoadResult>;
    /**
     * Scope-aware resolver for canonical `cem-module-url` controls, bare declaration `src`
     * paths and CEMT imports. The runtime
     * converts scalar/Node author input to a typed URL/context referrer and
     * exposes immutable context metadata without leaking its frame registry.
     * Returning a structured result preserves host match provenance.
     */
    resolveScopedModuleUrl?: (
        request: CemModuleUrlResolutionRequest,
    ) => string | CemModuleUrlResolution | Promise<string | CemModuleUrlResolution>;
    /**
     * Immutable browser-root inputs. An explicit import map replaces automatic
     * capture of page `<script type="importmap">` elements for that Document.
     */
    moduleUrlRoot?:
        | CemBrowserModuleUrlRootOptions
        | ((document: Document) => CemBrowserModuleUrlRootOptions);
    /**
     * Compatibility resolver for legacy `module-url` controls. New hosts should
     * use `resolveScopedModuleUrl`, which receives the complete contextual request.
     * Resolve a module resource slice specifier to the URL exposed under
     * `datadom.slices.<slice>`. Relative/absolute URLs resolve by default; bare
     * package/module specifiers should be supplied by the host module-map resolver.
     * `resourceBaseUrl` is the resolved declaration document URL, which can differ
     * from the owning browser document for source-loaded declarations.
     */
    resolveModuleUrl?: (
        specifier: string,
        baseDocument: Document,
        resourceBaseUrl: string,
        referrer?: CemModuleUrlReferrer,
    ) => string | Promise<string>;
    /**
     * Resolve an `http-request @url` resource specifier in the declaration scope before
     * the request loader opens it. Hosts use this for module/import-map aliases, fixture
     * resources, CDN manifests, and policy stamps.
     */
    resolveResourceUrl?: (
        request: CemResourceResolutionRequest,
        baseDocument: Document,
    ) => CemResourceResolutionResult | Promise<CemResourceResolutionResult>;
    /**
     * Open an authorized HTTP resource. The stream-shaped body is required at the host
     * boundary even while Phase 1 materializes JSON responses before rerendering.
     */
    loadHttpResource?: (request: CemHttpRequest) => Promise<CemHttpResourceLoadResult>;
    /** Single-hop adapter for granted cem-application requests. */
    applicationHttpHop?: CemApplicationHttpHop;
    /**
     * Conservative browser defaults for direct HTTP resource loading. Hosts can
     * override these when they provide their own resolver/loader policy.
     */
    httpResourcePolicy?: Partial<CemHttpResourcePolicy>;
    /**
     * Capability-narrowed logical repository reader. Declarative resources can
     * query, subscribe, and inspect status; mutation authority is intentionally
     * absent from this boundary.
     */
    repositoryRegistry?: CemRepositoryReader;
    /**
     * Effective run mode for the BR-VC-9 unknown-optional-feature disposition
     * applied when ingesting a versioned governed-contract payload (e.g. a
     * server-rendered hydration snapshot whose schema MINOR is ahead of this
     * build). Defaults to `application` — the correct conservative default for a
     * client runtime; build/SSR pipelines pass `build-ssr`, dev tooling
     * `development`. See {@link ingestContractVersion}.
     */
    runMode?: RunMode;
    /**
     * Host/build-provided deterministic seed used when a declaration does not
     * carry `uid-seed`. A resolver can scope seeds by source URI, fragment,
     * produced tag, or other host-owned public identity.
     */
    uidSeed?: string | ((input: CemElementUidSeedInput) => string | null | undefined);
    /**
     * Seed fallback after explicit declaration and host seeds. Defaults to
     * `source-hash` in build/SSR mode and `runtime` in normal browser runtime.
     */
    uidSeedFallback?: 'runtime' | 'source-hash';
    /**
     * Debug/validation switch for generated public IDs. Normal ephemeral browser
     * runtime can leave this off and rely on host-provided `uid-seed` uniqueness.
     */
    validateGeneratedIds?: boolean;
    /**
     * Construct the package-owned module worker. Bundlers, CSP hosts, and browser
     * tests may inject worker construction without replacing the processing host.
     */
    processingWorkerFactory?: CemProcessingWorkerFactory;
    /** Trusted package activation setup for rendering workers, never authored resource data. */
    processingPackageHostConfiguration?: string;
    /** Shared host admission around native processing; inherited by live previews. */
    processingNativeWork?: CemProcessingNativeWork;
    /**
     * Retained native declaration and inert-payload CSS is enabled by default.
     * Transport returns bytes and response metadata; native import owns parsing,
     * URL resolution and admission. Set false for the legacy compatibility path.
     * The default reader uses bounded browser fetch; XSLT result styles are separate.
     */
    retainedStylesheets?: false | { read?: CemStylesheetInstallationOptions['read'] };
    /** Phase 3B bounds for the lazily allocated, fair root-scope worker pool. */
    processingPoolPolicy?: CemProcessingPoolPolicy;
    /** Optional build/service-worker-compatible store for immutable template artifacts. */
    artifactRegistry?: CemArtifactRegistryHooks;
    /** Sequence-only scheduling decisions; observer failures never affect rendering. */
    onProcessingTrace?: (event: CemProcessingSchedulingTraceEvent) => void;
}

/** Browser-only lifecycle adapter for a produced custom element.
 *
 * The adapter is deliberately excluded from snapshots and render plans: CEM-QL
 * remains the authoritative renderer while behavior owns browser interaction,
 * focus, and form-associated callbacks.
 */
export interface CemProducedElementBehavior {
    formAssociated?: boolean;
    constructed?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    connected?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    /** Validate asynchronous native inputs before entering the synchronous render hook. */
    prepareRender?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void | Promise<void>;
    beforeRender?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    /**
     * Claim a browser/runtime-owned attribute that the desired render output
     * omits. Called only during DOM merge; desired attributes remain
     * authoritative and this browser-only predicate is never serialized. This
     * is a side-effect-free ownership check, not a lifecycle callback.
     */
    preserveRenderedAttribute?(instance: HTMLElement, current: Element, desired: Element, attribute: Attr): boolean;
    /** Browser-owned derived nodes excluded from authored reconciliation, never serialized. */
    preserveRenderedNode?(instance: HTMLElement, current: Node): boolean;
    /** Browser-owned children (for example live editable text); attributes remain authored. */
    preserveRenderedChildren?(instance: HTMLElement, current: Element): boolean;
    rendered?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    disconnected?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    formDisabled?(instance: HTMLElement, disabled: boolean, context: CemProducedElementBehaviorContext): void;
    formReset?(instance: HTMLElement, context: CemProducedElementBehaviorContext): void;
    formStateRestore?(
        instance: HTMLElement,
        state: File | FormData | string | null,
        mode: 'restore' | 'autocomplete',
        context: CemProducedElementBehaviorContext,
    ): void;
}

export interface CemDeclarationRegistrationOptions {
    behavior?: CemProducedElementBehavior;
    /**
     * Stable host version for the browser behavior contract. Required whenever
     * `behavior` is supplied; callback source text and object identity are not
     * stable registration identities.
     */
    behaviorIdentity?: string;
}

/** Host-admitted build assets. Hashes must originate outside these assets. */
export interface CemCompiledDeclarationRegistration {
    metadataJson: string;
    metadataHash: string;
    templateBytes: ArrayBuffer;
}

interface AdmittedCompiledDeclaration {
    metadata: CemCompiledDeclarationMetadata;
    metadataHash: string;
    bytes: ArrayBuffer;
    stylesheets: CemQlStylesheetArtifact[];
}

/**
 * Reusable browser capabilities that a CEM-ML declaration can request without
 * supplying component-owned JavaScript. Capability implementations belong to
 * cem-elements and are versioned as part of the declaration identity.
 */
export const CEM_DECLARATIVE_CAPABILITIES = Object.freeze({
    'focus-reveal': { behavior: CEM_FOCUS_REVEAL_CAPABILITY, behaviorIdentity: 'cem-elements-focus-reveal-v1' },
    'live-preview': { behavior: CEM_LIVE_PREVIEW_CAPABILITY, behaviorIdentity: 'cem-elements-live-preview-v1' },
    'progress-status': { behavior: CEM_PROGRESS_STATUS_CAPABILITY, behaviorIdentity: 'cem-elements-progress-status-v1' },
    'disclosure-panel': { behavior: CEM_DISCLOSURE_PANEL_CAPABILITY, behaviorIdentity: 'cem-elements-disclosure-panel-v2' },
    'sort-action': { behavior: CEM_SORT_ACTION_CAPABILITY, behaviorIdentity: 'cem-elements-sort-action-v1' },
    'native-sort-action': { behavior: CEM_NATIVE_SORT_ACTION_CAPABILITY, behaviorIdentity: 'cem-elements-native-sort-action-v1' },
    'pagination': { behavior: CEM_PAGINATION_CAPABILITY, behaviorIdentity: 'cem-elements-pagination-v1' },
    'native-list': { behavior: CEM_NATIVE_LIST_CAPABILITY, behaviorIdentity: 'cem-elements-native-list-v2' },
    'navigation-landmark': { behavior: CEM_NAVIGATION_LANDMARK_CAPABILITY, behaviorIdentity: 'cem-elements-navigation-landmark-v1' },
    'tab-panels': { behavior: CEM_TAB_PANELS_CAPABILITY, behaviorIdentity: 'cem-elements-tab-panels-v2' },
    'workflow-panels': { behavior: CEM_WORKFLOW_PANELS_CAPABILITY, behaviorIdentity: 'cem-elements-workflow-panels-v2' },
    'tree-view': { behavior: CEM_TREE_VIEW_CAPABILITY, behaviorIdentity: 'cem-elements-tree-view-v2' },
    'plaintext-editor': { behavior: CEM_PLAINTEXT_EDITOR_CAPABILITY, behaviorIdentity: 'cem-elements-plaintext-editor-v2' },

    'time-input': { behavior: CEM_TIME_INPUT_CAPABILITY, behaviorIdentity: 'cem-elements-time-input-v2' },
    'range-input': { behavior: CEM_RANGE_INPUT_CAPABILITY, behaviorIdentity: 'cem-elements-range-input-v1' },
    'calendar-input': {
        behavior: CEM_CALENDAR_INPUT_CAPABILITY,
        behaviorIdentity: 'cem-elements-calendar-input-v1',
    },
    'editable-choice': {
        behavior: CEM_EDITABLE_CHOICE_CAPABILITY,
        behaviorIdentity: 'cem-elements-editable-choice-v2',
    },
    'checkable-control': {
        behavior: CEM_CHECKABLE_CONTROL_CAPABILITY,
        behaviorIdentity: 'cem-elements-checkable-control-v1',
    },
    'suggestions': {
        behavior: CEM_SUGGESTIONS_CAPABILITY,
        behaviorIdentity: 'cem-elements-suggestions-v1',
    },
    'native-surface': {
        behavior: CEM_NATIVE_SURFACE_CAPABILITY,
        behaviorIdentity: 'cem-elements-native-surface-v8',
    },
    'form-control': {
        behavior: CEM_FORM_CONTROL_CAPABILITY,
        behaviorIdentity: 'cem-elements-form-control-v4',
    },
    'popup': {
        behavior: CEM_POPUP_CAPABILITY,
        behaviorIdentity: 'cem-elements-popup-v5',
    },
    'action-control': {
        behavior: CEM_ACTION_CONTROL_CAPABILITY,
        behaviorIdentity: 'cem-elements-action-control-v2',
    },
    'action-command': {
        behavior: CEM_ACTION_COMMAND_CAPABILITY,
        behaviorIdentity: 'cem-elements-action-command-v4',
    },
    'composite-menu': {
        behavior: CEM_COMPOSITE_MENU_CAPABILITY,
        behaviorIdentity: 'cem-elements-composite-menu-v5',
    },
    'choice-select': {
        behavior: CEM_CHOICE_SELECT_CAPABILITY,
        behaviorIdentity: 'cem-elements-choice-select-v4',
    },
} as const satisfies Readonly<Record<string, Required<CemDeclarationRegistrationOptions>>>);

export type CemDeclarativeCapabilityName = keyof typeof CEM_DECLARATIVE_CAPABILITIES;

export interface CemProducedElementBehaviorContext {
    /** Immutable declaration vocabulary, available before construction/first model normalization. */
    readonly payloadContract: CemRetainedPayloadContract | null;
    /** Accepted serialized state represents an existing instance, not a new initial request. */
    readonly resumed?: boolean;
    readonly runtime: CemElementRuntime;
    readonly internals: ElementInternals | null;
    highlightSource?(source: string, contentType: string, signal: AbortSignal): Promise<CemSourceHighlightResult & { signal: AbortSignal }>;
    readNativeStrings?(value: NativeCemValue, attribute: string): Promise<readonly string[]>;
    snapshot(): DataIslandSnapshot;
    setSlices(values: Readonly<Record<string, unknown>>, options?: { render?: boolean }): boolean;
    requestRender(): void;
}

export interface CemElementUidSeedInput {
    declarationElement: HTMLElement;
    declarationTag: string;
    producedTag: string;
    template: HTMLTemplateElement;
    mode: CemDeclarationTemplateLanguage;
    occurrencePath: string;
    sourceText: string;
    sourceHash: string;
}

type CemElementWindow = Window &
    typeof globalThis & {
        HTMLElement: typeof HTMLElement;
        customElements: CustomElementRegistry;
    };

interface AttributeDeclaration {
    name: string;
    defaultValue: TemplateValue;
}

interface SliceDeclaration {
    name: string;
    defaultValue: TemplateValue;
}

interface CompiledDeclaration {
    payloadContract: CemRetainedPayloadContract | null;
    pinnedDeclaration?: AdmittedCompiledDeclaration;
    linkBaseUrl: string | null;
    declarationElement: HTMLElement;
    declarationTag: string;
    declarationVersion: string | null;
    producedTag: string;
    anonymousTag: boolean;
    uidSeed: string | null;
    uidSeedSource: 'declaration' | 'host' | 'source-hash' | 'runtime';
    occurrencePath: string;
    sourceHash: string;
    registrationIdentity: string | null;
    declarationScope: CemDeclarationScope;
    sharedStyleScope: string | null;
    scopeUid: string;
    artifactId: string;
    sourceRef: CemProcessingSourceRef;
    resolverIdentity: string;
    resourceBaseUrl: string;
    moduleMap: CemBrowserModuleUrlMap | null;
    moduleClosureReady?: boolean;
    xpathFunctionsRef: string | null;
    template: HTMLTemplateElement;
    templateSource: TemplateSourceNode[];
    mode: CemDeclarationTemplateLanguage;
    /**
     * Raw canonical CEM-ML source text for the `cem_ql` WASM render boundary. For legacy-xslt this
     * starts null and is filled by the async engine conversion of {@link legacySource} on first render.
     */
    cemMlSource: string | null;
    /** Raw legacy HTML+XSLT markup, lowered to {@link cemMlSource} by the engine on first render. */
    legacySource: string | null;
    xsltSource: string | null;
    xsltOptions: CemXsltComponentOptions | null;
    /** Whether this declaration renders through the canonical CEM-ML WASM boundary. */
    wasmEligible: boolean;
    declaredAttributes: AttributeDeclaration[];
    declaredSlices: SliceDeclaration[];
    stylesheets: CemQlStylesheetArtifact[];
    stylesheetsReady: boolean;
    /** Native resource routing must settle before the produced tag upgrades. */
    legacyRuntimeResources?: boolean;
    domStylesheetSources?: CemDomStylesheetSource[];
    domStyleAdoption?: Promise<void>;
    domStyleArtifact?: CemProcessingCompileResult['artifact'];
    retainedStylePreparation?: Promise<void>;
    retainedStyleModuleIdentity?: string;
    diagnostics: CemElementDiagnostic[];
    behavior?: CemProducedElementBehavior;
}

interface ProcessingArtifactEntry {
    result: CemProcessingCompileResult;
    input?: CemProcessingCompileInput;
}

function moduleClosureIdentity(closure: CemMlTemplateModuleClosure | undefined): string | undefined {
    if (!closure) return undefined;
    const { parameterContract: _bindings, modules, ...dependencies } = closure;
    return JSON.stringify({ ...dependencies, modules: modules.map(({ source: _source, ...identity }) => identity) });
}

function hasModuleDependencies(compiled: CompiledDeclaration): boolean {
    return compiled.xpathFunctionsRef !== null || compiled.xsltSource !== null
        || hasStaticTemplateImport(compiled.cemMlSource ?? '');
}

function moduleAuthorityFor(compiled: CompiledDeclaration, instance: HTMLElement): ApplicationModuleAuthority | undefined {
    return hasModuleDependencies(compiled) ? applicationModuleAuthority(compiled.declarationElement, instance) : undefined;
}

interface CemBrowserRegistrationMarker {
    contract: 'cem-browser-registration-v1';
    registrationIdentity: string;
    declaration: CompiledDeclaration;
}

interface CemBrowserTagRegistrationLookup {
    registration: CemBrowserTagRegistration;
    declaration?: CompiledDeclaration;
}

interface RenderBounds {
    start: Comment;
    end: Comment;
}

class CemPatchCommitError extends Error {
    constructor(readonly status: 'stale' | 'aborted') {
        super(`the CEM patch transaction was ${status}`);
        this.name = 'CemPatchCommitError';
    }
}

interface ActiveProcessingRenderJob {
    host: CemProcessingHost;
    jobId: number;
    token: number;
}

interface InstanceState {
    nativeSlices: Record<string, NativeCemSliceBinding>;
    slices: Record<string, unknown>;
    eventPayloads: Record<string, unknown>;
    httpResources: Record<string, ActiveHttpResource>;
    repositoryQueryResources: Record<string, ActiveRepositoryQueryResource>;
    storageStatusResources: Record<string, ActiveStorageStatusResource>;
    localStorageResources: Record<string, ActiveLocalStorageResource>;
    locationResources: Record<string, ActiveLocationResource>;
    resourceRevisions: Record<string, number>;
    observer?: MutationObserver;
}

interface SliceEventBinding {
    declaration: CompiledDeclaration;
    captureAbort: AbortController;
    instance: WeakRef<HTMLElement>;
    renderInstance: WeakRef<HTMLElement>;
    surfaceBody?: WeakRef<HTMLElement>;
    surfaceSignal?: AbortSignal;
    target: Element;
    sliceNames: string[];
    attributeNames: string[];
    eventNames: string[];
    nativeValue?: NativeCemValue;
    expression: string | null;
    listener: EventListener;
}

interface FormEventBinding {
    instance: HTMLElement;
    eventNames: string[];
    listener: EventListener;
}

interface CapturedRenderedForms {
    formData: Record<string, SerializedFormData>;
    validationState: Record<string, SerializedFormValidation>;
    sliceMirrors: Record<string, Record<string, unknown>>;
}

type SerializedFormData = Record<string, string | string[]>;

interface SerializedFormValidation {
    valid: boolean;
    validationMessage: string;
    controls: Record<string, SerializedControlValidation>;
}

interface SerializedControlValidation {
    tag: string;
    name: string | null;
    type: string | null;
    value: string | null;
    checked: boolean | null;
    disabled: boolean;
    required: boolean;
    willValidate: boolean;
    valid: boolean;
    validationMessage: string;
    validity: Record<string, boolean>;
}

interface HttpRequestDeclaration {
    sliceName: string;
    authoredUrl: string;
    method: string;
    headers: Record<string, string>;
    expectedContentType?: string;
    credentials?: string;
    cache?: string;
    sourceMapRef?: SourceMapRef;
}

interface RepositoryQueryDeclaration {
    sliceName: string;
    repository: string;
    operation: string;
    parameters?: string;
    live: boolean;
    cursor?: string;
    sourceMapRef?: SourceMapRef;
}

interface StorageStatusDeclaration {
    sliceName: string;
    repository: string;
    live: boolean;
    cursor?: string;
    sourceMapRef?: SourceMapRef;
}

interface ResolvedDeclarationSource {
    sourceRef: CemProcessingSourceRef;
    resolverIdentity: string;
    resourceBaseUrl: string;
    contentType?: string | null;
    templateLanguage?: CemDeclarationTemplateLanguage;
    templateSource?: string;
}

interface LoadedSrcDocument {
    document: Document;
    source: ResolvedDeclarationSource;
    sourceText: string;
    kind: 'html' | 'xslt';
}

class ExternalDeclarationSourceError extends Error {
    readonly code: 'cem-element.src_content_type_mismatch' | 'cem-element.src_xslt_invalid';

    constructor(code: ExternalDeclarationSourceError['code'], message: string) {
        super(message);
        this.name = 'ExternalDeclarationSourceError';
        this.code = code;
    }
}

interface LocalStorageDeclaration {
    sliceName: string;
    key: string;
    storageType: string;
    live: boolean;
    initialValue?: string;
}

interface LocationElementDeclaration {
    sliceName?: string;
    href?: string;
    live: boolean;
    method?: string;
    src?: string;
    trigger?: string;
}

type LocationReadDeclaration = LocationElementDeclaration & { sliceName: string };

interface ActiveHttpResource {
    owner?: ReturnType<typeof applicationResources>;
    grantSignal?: AbortSignal;
    execution?: ReturnType<NonNullable<ReturnType<typeof applicationResources>>['executionEpoch']>;
    stopGrantWatch?: () => void;
    document?: CemProcessingDocumentHandle;
    host?: CemProcessingHost;
    key: string;
    revision: number;
    controller: AbortController;
    settled: Promise<void>;
    checkpointSource?: { bytes: ArrayBuffer; contentType: string; sourceUri: string };
}

interface ActiveRepositoryQueryResource {
    live: boolean;
    key: string;
    revision: number;
    cursor: number;
    controller: AbortController;
    settled: Promise<void>;
    unsubscribe?: () => void;
    refreshQueued: boolean;
}

interface ActiveStorageStatusResource {
    live: boolean;
    key: string;
    revision: number;
    cursor: number;
    settled: Promise<void>;
    unsubscribe?: () => void;
    refreshQueued: boolean;
}

interface NativeJsonStorageState {
    checkpointPending?: boolean;
    revision: number;
    eventRevision: number;
    value?: NativeCemSliceBinding;
    acceptedValue?: NativeCemSliceBinding;
    scalar: unknown;
    pending?: Promise<void>;
    cancel?: () => void;
    initialValue?: string;
    disposed: boolean;
}

interface ActiveLocalStorageResource {
    storage: ResourceStorage;
    key: string;
    storageType: string;
    live: boolean;
    lastValue: unknown;
    lastRawValue: string | null;
    native?: NativeJsonStorageState;
    destroy?: () => void;
    /** Original text-storage authority; no native handles or prior runtime. */
    textBinding?: { storage: ResourceStorage; declaration: Readonly<LocalStorageDeclaration> };
}

interface ActiveLocationResource {
    location?: ApplicationLocation;
    key: string;
    live: boolean;
    lastValue: unknown;
    destroy?: () => void;
}

type RenderedResourceResult = {
    kind: 'module-url';
    sliceName: string;
    specifier: string;
    referrer?: CemModuleUrlReferrer;
    value?: string;
    error?: unknown;
};

const DEFAULT_DECLARATION_TAG = 'cem-element';
/** Optional resource context for nested custom elements, without a package dependency. */
export const CEM_RESOURCE_BASE_URL = Symbol.for('@epa-wg/cem-elements/resource-base-url');
const CEM_BROWSER_REGISTRATION_MARKER = Symbol.for('@epa-wg/cem-elements/browser-registration-v1');
const DEFAULT_SCOPE_POLICY_STAMP = 'phase-3a-local-default';
const RETAINED_STYLESHEET_SCOPE_STAMP = ':retained-declaration-css:retained-instance-css';
const DEFAULT_PRIVACY_POLICY_STAMP = 'local-only';
const MAX_FORM_REFRESH_PASSES = 8;
const CEM_TEMPLATE_ARTIFACT_NAMESPACE: CemArtifactRegistryNamespace = {
    namespace: 'cem-template-artifacts',
    registryContractVersion: 'cem-artifact-registry-v1',
    artifactFormatVersion: 'cem-template-artifact/1',
};
const DEFAULT_HTTP_RESOURCE_POLICY: CemHttpResourcePolicy = {
    allowCrossOrigin: false,
    maxResponseBytes: 1_048_576,
    timeoutMs: 15_000,
    redirect: 'error',
};
const DATA_ISLAND_ATTR = 'data-cem-island';
const NATIVE_SSR_PROFILE_ATTR = 'data-cem-ssr-profile';
const nativeSsrIds = new WeakMap<Document, Map<string, WeakRef<HTMLElement>>>();
const DATA_ISLAND_VALUE = 'instance';
const DATA_ISLAND_ROOT_TAG = 'cem-island:context-root';
const DATA_ISLAND_ROOT_NAMESPACE = 'https://cem.dev/ns/runtime/data-island';
const DATA_ISLAND_VALUE_TYPE_ATTR = 'kind';
const DATA_ISLAND_EXPLICIT_PAYLOAD_ATTR = 'data-cem-explicit-payload';
const DATA_ISLAND_SECTIONS = Object.freeze({
    hydration: 'hydration',
    attributes: 'attributes',
    dataset: 'dataset',
    payload: 'payload',
    slices: 'slices',
    resources: 'resources',
    formData: 'form-data',
    validationState: 'validation-state',
    eventPayloads: 'event-payloads',
} as const);
type DataIslandSectionName = (typeof DATA_ISLAND_SECTIONS)[keyof typeof DATA_ISLAND_SECTIONS];
const DATA_ISLAND_PARTS = Object.freeze({
    hydration: {
        tag: 'cem-hydration:data',
        namespace: 'https://cem.dev/ns/runtime/hydration-data',
        valueTag: 'cem-hydration:field',
    },
    attributes: {
        tag: 'cem-attributes:attributes',
        namespace: 'https://cem.dev/ns/runtime/instance-attributes',
        valueTag: 'cem-attributes:attribute',
    },
    dataset: {
        tag: 'cem-dataset:dataset',
        namespace: 'https://cem.dev/ns/runtime/instance-dataset',
        valueTag: 'cem-dataset:entry',
    },
    payload: {
        tag: 'cem-payload:payload',
        namespace: 'https://cem.dev/ns/runtime/instance-payload',
        valueTag: 'cem-payload:node',
    },
    slices: {
        tag: 'cem-slices:slices',
        namespace: 'https://cem.dev/ns/runtime/instance-slices',
        valueTag: 'cem-slices:slice',
    },
    resources: {
        tag: 'cem-resources:resources',
        namespace: 'https://cem.dev/ns/runtime/resource-state',
        valueTag: 'cem-resources:resource',
    },
    'form-data': {
        tag: 'cem-form:form-state',
        namespace: 'https://cem.dev/ns/runtime/form-state',
        valueTag: 'cem-form:field',
    },
    'validation-state': {
        tag: 'cem-validation:validation-state',
        namespace: 'https://cem.dev/ns/runtime/validation-state',
        valueTag: 'cem-validation:field',
    },
    'event-payloads': {
        tag: 'cem-events:event-state',
        namespace: 'https://cem.dev/ns/runtime/event-state',
        valueTag: 'cem-events:event',
    },
} as const satisfies Record<DataIslandSectionName, { tag: string; namespace: string; valueTag: string }>);
const DATA_ISLAND_NAMESPACE_BINDINGS = Object.freeze(
    Object.fromEntries(
        [
            ['cem-island', DATA_ISLAND_ROOT_NAMESPACE],
            ...Object.values(DATA_ISLAND_PARTS).map((part) => [part.tag.split(':')[0], part.namespace]),
        ],
    ) as Record<string, string>,
);
const DATA_ISLAND_SECTION_ORDER = Object.freeze(Object.values(DATA_ISLAND_SECTIONS));
const DATA_ISLAND_HTML_CONTENT_TYPE = 'text/html';
const DATA_ISLAND_HTML_SCHEMA = 'https://cem.dev/ns/data/html/1';
const DATA_ISLAND_CEM_ML_CONTENT_TYPE = 'text/cem-ml';
const DATA_ISLAND_CEM_ML_SCHEMA = 'https://cem.dev/ns/cem-ml/1';
const XSLT_NAMESPACE = 'http://www.w3.org/1999/XSL/Transform';
const ANONYMOUS_DECLARATION_ONLY_ATTRIBUTES = new Set([
    ...CEM_PAYLOAD_HEADER_NAMES,
    'capability',
    'class',
    'hidden',
    'id',
    'link-base',
    'scope',
    'src',
    'style',
    'tag',
    'uid-seed',
    'version',
    'xslt-template',
]);
const UID_SEED_ATTR = 'uid-seed';
const PUBLIC_STYLE_SCOPE_ATTR = 'scope';
const STYLE_CONTEXT_ATTR = 'data-cem-css-context';
const STYLE_TAG = 'style';
const LOCATION_EVENT = 'cem-location';
const RENDER_NODE_ID_ATTR = 'data-cem-render-node-id';
const RENDER_TEMPLATE_ARTIFACT_ID_ATTR = 'data-cem-template-artifact-id';
const RENDER_DATA_REVISION_ATTR = 'data-cem-data-revision';
const SOURCE_FIDELITY_ATTR = 'data-cem-source-fidelity';
const SOURCE_FRAME_ATTR = 'data-cem-source-frame';
const RUNTIME_PAYLOAD_ATTRIBUTE_NAMES = new Set([
    DATA_ISLAND_ATTR,
    DATA_CEM_RENDER_SCOPE_ATTR,
    STYLE_CONTEXT_ATTR,
    RENDER_NODE_ID_ATTR,
    RENDER_TEMPLATE_ARTIFACT_ID_ATTR,
    RENDER_DATA_REVISION_ATTR,
    SOURCE_FIDELITY_ATTR,
    SOURCE_FRAME_ATTR,
]);
const XHTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const DATA_ISLAND_EXPORT_FIELDS: readonly DataIslandSnapshotExportField[] = [
    'nativeAttributes',
    'nativeSlices',
    'hostAttributes',
    'dataset',
    'payload',
    'slices',
    'formData',
    'validationState',
    'eventPayloads',
    'resourceState',
];
const RESERVED_CUSTOM_ELEMENT_NAMES = new Set([
    'annotation-xml',
    'color-profile',
    'font-face',
    'font-face-src',
    'font-face-uri',
    'font-face-format',
    'font-face-name',
    'missing-glyph',
]);

let artifactSequence = 0;
const declarationStyleOwners = new WeakMap<CompiledDeclaration, DeclarationStyleOwnership>();
const stylesheetRegistries = new WeakMap<Document, CemStylesheetRegistry>();

function stylesheetRegistry(document: Document): CemStylesheetRegistry {
    let registry = stylesheetRegistries.get(document);
    if (!registry) {
        registry = new CemStylesheetRegistry(document);
        stylesheetRegistries.set(document, registry);
    }
    return registry;
}

function styleOwnership(compiled: CompiledDeclaration): DeclarationStyleOwnership {
    let ownership = declarationStyleOwners.get(compiled);
    if (!ownership) {
        ownership = new DeclarationStyleOwnership(compiled.declarationElement.ownerDocument, compiled.declarationScope);
        declarationStyleOwners.set(compiled, ownership);
    }
    return ownership;
}
let runtimeUidSeedSequence = 0;
const locationTrackers = new WeakSet<Window>();

export interface ScopeUidInput {
    producedTag: string | null;
    uidSeed: string | null;
    occurrencePath: string;
    runtimeSeed?: string;
}

export function cemElements(): string {
    return '@epa-wg/cem-elements';
}

export function isValidCustomElementName(tag: string): boolean {
    return /^[a-z][.0-9_a-z-]*-[.0-9_a-z-]*$/.test(tag) && !RESERVED_CUSTOM_ELEMENT_NAMES.has(tag);
}

export function generateScopeUid(input: ScopeUidInput): string {
    const tagPrefix = uidTagPrefix(input.producedTag);
    const seed = input.uidSeed !== null ? input.uidSeed : (input.runtimeSeed ?? nextRuntimeUidSeed());
    const seedPart = seed.length > 0 ? `-u${encodeUidComponent(seed)}` : '';
    const pathPart = `-p${encodeUidComponent(input.occurrencePath) || '0'}`;
    return `cem-scope${tagPrefix}${seedPart}${pathPart}`;
}

function nextRuntimeUidSeed(): string {
    runtimeUidSeedSequence += 1;
    return `runtime-${runtimeUidSeedSequence}`;
}

function uidTagPrefix(tag: string | null): string {
    if (!tag) {
        return '';
    }
    const prefix = tag
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return prefix.length > 0 ? `-${prefix}` : '';
}

function encodeUidComponent(value: string): string {
    return encodeURIComponent(value)
        .replace(/%/g, 'z')
        .replace(/[^A-Za-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .toLowerCase();
}

export function analyzeInstanceLifecycleShape(
    input: InstanceLifecycleShapeInput,
): InstanceLifecycleShapeResult {
    if (input.markedIslandCount > 1) {
        return {
            mode: 'invalid',
            diagnostics: ['cem-element.instance_island_count'],
        };
    }
    if (input.markedIslandCount === 1) {
        return { mode: 'resume-island', diagnostics: [] };
    }
    if (input.unmarkedTemplateCount === 0) {
        return { mode: 'capture-live-payload', diagnostics: [] };
    }
    if (input.unmarkedTemplateCount === 1 && input.meaningfulChildCount === 1) {
        return { mode: 'capture-template-payload', diagnostics: [] };
    }
    return {
        mode: 'invalid',
        diagnostics: ['cem-element.instance_payload_mixed'],
    };
}

export function analyzeDeclarationShape(input: DeclarationShapeInput): DeclarationShapeResult {
    const diagnostics: CemElementDiagnostic[] = [];
    const tag = input.tag?.trim() || null;
    const version = input.version === undefined || input.version === null ? null : input.version.trim();
    const src = input.src?.trim() || null;

    if (!tag) {
        diagnostics.push(declarationDiagnostic('cem-element.tag_missing', 'declaration requires a `tag` attribute'));
    } else if (!isValidCustomElementName(tag)) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.tag_invalid',
                `declaration tag \`${tag}\` is not a valid custom-element name`,
                tag,
            ),
        );
    }

    if (version !== null && !parseExactSemVer(version)) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.version_invalid',
                'declaration `version` must be an exact Semantic Version such as `1.2.3`',
                tag ?? undefined,
            ),
        );
    }

    if (src && input.directTemplateCount > 0) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.src_inline_template_conflict',
                '`src` declarations must not also include an inline declaration template',
                tag ?? undefined,
            ),
        );
    }

    if (!src && input.directTemplateCount === 0) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.inline_template_missing',
                'inline declarations must contain exactly one direct-child `<template>`',
                tag ?? undefined,
            ),
        );
    } else if (!src && input.directTemplateCount > 1) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.inline_template_count',
                'inline declarations must contain exactly one direct-child `<template>`',
                tag ?? undefined,
            ),
        );
    }

    if (input.directLiveNodeCount > 0) {
        diagnostics.push(
            declarationDiagnostic(
                'cem-element.declaration_live_content',
                'declaration content outside the associated `<template>` would be live page content',
                tag ?? undefined,
            ),
        );
    }

    return {
        ok: !diagnostics.some((diagnostic) => diagnostic.severity === 'error' || diagnostic.severity === 'fatal'),
        tag,
        version,
        src,
        diagnostics,
    };
}

interface ExactSemVer {
    major: string;
    minor: string;
    patch: string;
    prerelease: string | null;
}

const DECLARATION_REGISTRY_ATTR = 'data-cem-registry';
const SSR_REGISTRY_ATTR = 'data-cem-ssr-registry';
const DECLARATION_REGISTRY_SELECTOR = `[${DECLARATION_REGISTRY_ATTR}]`;
const DECLARATION_REGISTRY_TAGS = new Set(['div', 'section', 'main', 'article', 'aside', 'cem-application']);

function declarationRegistryOwner(declaration: HTMLElement): Element | null {
    return declaration.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR) ?? null;
}

const EXACT_SEMVER_PATTERN =
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

function parseExactSemVer(value: string): ExactSemVer | undefined {
    const match = EXACT_SEMVER_PATTERN.exec(value);
    if (!match) {
        return undefined;
    }
    return {
        major: match[1],
        minor: match[2],
        patch: match[3],
        prerelease: match[4] ?? null,
    };
}

/**
 * Whether an exact SSR declaration version and the current browser declaration
 * occupy the same caret-style compatibility band. Build metadata is ignored.
 * Prerelease declarations are adoptable only when their core and prerelease
 * identifiers match exactly.
 */
export function areCemDeclarationVersionsCompatible(
    ssrVersion: string | null | undefined,
    browserVersion: string | null | undefined,
): boolean {
    if (!ssrVersion || !browserVersion) {
        return false;
    }
    const ssr = parseExactSemVer(ssrVersion);
    const browser = parseExactSemVer(browserVersion);
    if (!ssr || !browser) {
        return false;
    }
    if (ssr.prerelease !== null || browser.prerelease !== null) {
        return ssr.major === browser.major
            && ssr.minor === browser.minor
            && ssr.patch === browser.patch
            && ssr.prerelease === browser.prerelease;
    }
    if (ssr.major !== browser.major) {
        return false;
    }
    if (ssr.major !== '0') {
        return true;
    }
    if (ssr.minor !== browser.minor) {
        return false;
    }
    return ssr.minor !== '0' || ssr.patch === browser.patch;
}

/**
 * Pure Phase 3 registration decision core.
 *
 * CEM declaration lookup is scoped and inherited, but produced custom-element
 * tags use the document-global browser registry. This function makes collision
 * decisions before any call to `CustomElementRegistry#define`.
 */
export function analyzeDeclarationRegistration(
    input: DeclarationRegistrationContractInput,
): DeclarationRegistrationContractResult {
    const tag = input.tag.trim();

    if (!isValidCustomElementName(tag)) {
        return registrationRejection(
            'cem-element.tag_invalid',
            `declaration tag \`${tag}\` is not a valid custom-element name`,
            tag,
        );
    }

    if (input.sameScope && !(input.sameScopeRemount
        && input.sameScope.registrationIdentity === input.registrationIdentity)) {
        return registrationRejection(
            'cem-element.registry_same_scope_duplicate',
            `declaration tag \`${tag}\` is already declared in this CEM scope`,
            tag,
        );
    }

    if (input.inherited && input.inherited.registrationIdentity !== input.registrationIdentity) {
        return registrationRejection(
            'cem-element.registry_inherited_collision',
            `declaration tag \`${tag}\` conflicts with an inherited CEM declaration`,
            tag,
        );
    }

    if (
        input.browser &&
        (input.browser.owner !== 'cem-element' || input.browser.registrationIdentity !== input.registrationIdentity)
    ) {
        return registrationRejection(
            'cem-element.browser_tag_collision',
            `custom element \`${tag}\` already has an incompatible document-global definition`,
            tag,
        );
    }

    if (input.sameScope) {
        return { action: 'reuse-same-scope', diagnostics: [] };
    }
    if (input.inherited) {
        return { action: 'reuse-inherited', diagnostics: [] };
    }
    if (input.browser) {
        return { action: 'reuse-browser-tag', diagnostics: [] };
    }
    return { action: 'define-browser-tag', diagnostics: [] };
}

/**
 * Derive the stable document-global registration identity before registry mutation.
 * Browser behavior is versioned by an explicit host identity because JavaScript
 * callback source text and object identity are not stable across builds/runtimes.
 */
export function analyzeDeclarationRegistrationIdentity(
    input: DeclarationRegistrationIdentityInput,
): DeclarationRegistrationIdentityResult {
    const behaviorIdentity = input.hasBehavior ? (input.behaviorIdentity?.trim() ?? '') : '';
    if (input.hasBehavior && !behaviorIdentity) {
        return {
            registrationIdentity: null,
            diagnostics: [
                declarationDiagnostic(
                    'cem-element.behavior_identity_required',
                    `declaration tag \`${input.tag.trim()}\` supplies browser behavior without a stable \`behaviorIdentity\``,
                    input.tag.trim() || undefined,
                ),
            ],
        };
    }

    const digest = edgeContentAddress('template-artifact', {
        contract: 'cem-declaration-registration-v1',
        producedTag: input.tag.trim(),
        ...(input.declarationVersion == null ? {} : { declarationVersion: input.declarationVersion }),
        resolvedTemplateSource: input.resolvedTemplateSource,
        templateLanguage: input.templateLanguage,
        behaviorIdentity: input.hasBehavior ? behaviorIdentity : null,
        ...(input.sharedStyleScope == null ? {} : { sharedStyleScope: input.sharedStyleScope }),
        ...(input.payloadContract == null ? {} : { payloadContract: input.payloadContract }),
        ...(input.scopePolicyStamp && input.scopePolicyStamp !== DEFAULT_SCOPE_POLICY_STAMP
            ? { scopePolicyStamp: input.scopePolicyStamp } : {}),
    }).digest;
    return {
        registrationIdentity: `cem-registration-v1:${digest}`,
        diagnostics: [],
    };
}

function inspectBrowserTagRegistration(
    constructor: CustomElementConstructor | undefined,
): CemBrowserTagRegistrationLookup | undefined {
    if (!constructor) {
        return undefined;
    }
    const marker = (
        constructor as CustomElementConstructor & {
            [CEM_BROWSER_REGISTRATION_MARKER]?: CemBrowserRegistrationMarker;
        }
    )[CEM_BROWSER_REGISTRATION_MARKER];
    if (
        marker?.contract === 'cem-browser-registration-v1' &&
        typeof marker.registrationIdentity === 'string' &&
        marker.registrationIdentity.length > 0 &&
        marker.declaration
    ) {
        return {
            registration: {
                owner: 'cem-element',
                registrationIdentity: marker.registrationIdentity,
            },
            declaration: marker.declaration,
        };
    }
    return {
        registration: { owner: 'foreign' },
    };
}

function registrationRejection(code: string, message: string, tag: string): DeclarationRegistrationContractResult {
    return {
        action: 'reject',
        diagnostics: [declarationDiagnostic(code, message, tag)],
    };
}

export function installCemElementRuntime(
    host: CemElementWindow = globalThis as CemElementWindow,
    options: CemElementRuntimeOptions = {},
): CemElementRuntime {
    const runtime = new CemElementRuntime(options);
    runtime.install(host);
    return runtime;
}

export function exportDataIslandSnapshotForEdge(
    snapshot: DataIslandSnapshot,
    policy: DataIslandSnapshotExportPolicy = {},
): ExportedDataIslandSnapshot {
    const exported: ExportedDataIslandSnapshot = {
        instanceId: snapshot.instanceId,
        producedTag: snapshot.producedTag,
        declarationTag: snapshot.declarationTag,
        templateArtifactId: snapshot.templateArtifactId,
        dataRevision: snapshot.dataRevision,
        outputTarget: snapshot.outputTarget,
        scopePolicyStamp: snapshot.scopePolicyStamp,
        ariaReferenceProfile: snapshot.ariaReferenceProfile,
        privacyPolicyStamp: policy.privacyPolicyStamp ?? snapshot.privacyPolicyStamp,
    };
    if (snapshot.version !== undefined) exported.version = snapshot.version;
    if (snapshot.declarationVersion !== undefined) exported.declarationVersion = snapshot.declarationVersion;
    if (snapshot.renderAttempt !== undefined) exported.renderAttempt = snapshot.renderAttempt;
    if (snapshot.sourceMapMode !== undefined) exported.sourceMapMode = snapshot.sourceMapMode;
    for (const field of DATA_ISLAND_EXPORT_FIELDS) {
        const decision = policy.fields?.[field] ?? 'omit';
        if (decision === 'allow') {
            exported[field] = (field === 'nativeAttributes'
                ? exportNativeCemAttributes(snapshot.nativeAttributes ?? [])
                : field === 'nativeSlices' ? exportNativeCemSlices(snapshot.nativeSlices ?? [])
                : cloneJsonSnapshotField(snapshot[field])) as never;
        } else if (decision === 'redact') {
            exported[field] = redactedSnapshotField(field) as never;
        }
    }
    return exported;
}

export type CemEdgeSsrBrowserInitialRenderInput = Omit<CemEdgeSsrInitialRenderInput, 'snapshot'> & {
    snapshot: DataIslandSnapshot;
    exportPolicy?: DataIslandSnapshotExportPolicy;
};

export type CemEdgeSsrBrowserRenderUpdateInput = Omit<CemEdgeSsrRenderUpdateInput, 'snapshot'> & {
    snapshot: DataIslandSnapshot;
    exportPolicy?: DataIslandSnapshotExportPolicy;
};

/**
 * Browser-to-host request boundary. Snapshot policy is applied and removed before
 * the clone-safe host envelope is created, so raw data-island fields cannot cross.
 */
export function createCemEdgeSsrBrowserRequestEnvelope(
    sequence: CemEdgeSsrJobSequence,
    operation: 'render-initial',
    input: CemEdgeSsrBrowserInitialRenderInput,
): CemEdgeSsrHostRequestEnvelope<'render-initial'>;
export function createCemEdgeSsrBrowserRequestEnvelope(
    sequence: CemEdgeSsrJobSequence,
    operation: 'render-update',
    input: CemEdgeSsrBrowserRenderUpdateInput,
): CemEdgeSsrHostRequestEnvelope<'render-update'>;
export function createCemEdgeSsrBrowserRequestEnvelope(
    sequence: CemEdgeSsrJobSequence,
    operation: CemEdgeSsrHostOperation,
    input: CemEdgeSsrBrowserInitialRenderInput | CemEdgeSsrBrowserRenderUpdateInput,
): CemEdgeSsrHostRequestEnvelope {
    const { snapshot, exportPolicy, ...hostInput } = input;
    const exportedSnapshot = exportDataIslandSnapshotForEdge(snapshot, exportPolicy);
    if (operation === 'render-initial') {
        return createCemEdgeSsrHostRequestEnvelope(sequence, operation, {
            ...hostInput,
            snapshot: exportedSnapshot,
        } as CemEdgeSsrInitialRenderInput);
    }
    return createCemEdgeSsrHostRequestEnvelope(sequence, operation, {
        ...hostInput,
        snapshot: exportedSnapshot,
    } as CemEdgeSsrRenderUpdateInput);
}

interface RecreatedProviderControl {
    readonly owner: NonNullable<ReturnType<typeof applicationResources>>;
    readonly drafts: Readonly<Record<string, string | number | boolean | null>>;
    readonly writes: CemCheckpointWriteSuppression;
    readonly storageWrites: Map<string, number>;
    sequence: number;
    inputEpoch?: AbortSignal;
    inputStorage?: ResourceStorage | null;
    stopWatching?: () => void;
}

export class CemElementRuntime {
    readonly declarationTag: string;
    readonly scopePolicyStamp: string;
    readonly ariaReferenceProfile: CemAriaReferenceProfile;
    readonly privacyPolicyStamp: string;

    private readonly logger?: Pick<Console, 'warn' | 'error'>;
    private readonly declarationsByDocument = new WeakMap<Document, Map<string, CompiledDeclaration>>();
    private readonly declarationScopeOption?: CemDeclarationScope;
    private readonly restrictedPreview: boolean;
    private readonly diagnostics = new WeakMap<object, CemElementDiagnostic[]>();
    private readonly controlNameChecks = new WeakMap<HTMLElement, () => void>();
    private readonly nativeInvokerRoots = new WeakMap<Document, () => void>();
    private readonly initializedInstances = new WeakSet<HTMLElement>();
    private readonly nativeCheckedPreservations = new WeakMap<HTMLElement, (element: Element) => boolean>();
    private readonly explicitInstancePayloads = new WeakSet<HTMLElement>();
    private readonly invalidInstancePayloads = new WeakSet<HTMLElement>();
    private readonly frozenSerializedInstances = new WeakSet<HTMLElement>();
    private readonly registeredDeclarationElements = new WeakSet<object>();
    private readonly connectedDeclarations = new WeakSet<HTMLElement>();
    private readonly declarationOwners = new WeakMap<HTMLElement, { compiled: CompiledDeclaration; scope: CemDeclarationScope }>();
    private readonly anonymousDeclarationElements = new WeakSet<HTMLElement>();
    private readonly anonymousInstances = new WeakMap<HTMLElement, HTMLElement>();
    private readonly anonymousSrcPayloads = new WeakMap<HTMLElement, readonly Node[]>();
    private readonly registrationOptions = new WeakMap<object, CemDeclarationRegistrationOptions>();
    private readonly hydratedServerRenders = new WeakSet<HTMLElement>();
    private readonly adoptedSsrDefaults = new WeakMap<HTMLElement, ReadonlyMap<string, string>>();
    private readonly adoptedDemoStyles = new WeakMap<HTMLElement, Map<HTMLStyleElement, string>>();
    private readonly hydrationSnapshots = new WeakMap<HTMLElement, DataIslandSnapshot>();
    private readonly canonicalSsrAdmissions = new WeakMap<HTMLElement, { cancel(): void }>();
    private readonly instanceIds = new WeakMap<HTMLElement, string>();
    private readonly dataRevisions = new WeakMap<HTMLElement, number>();
    private readonly checkpointScopeBindings = new Map<CemDeclarationScope, CheckpointScopeBinding>();
    private readonly checkpointResumedProcessing = new WeakMap<HTMLElement, { context: CemCheckpointResumeContext; owner: CemResumedProcessingOwner }>();
    private readonly checkpointStorageParked = new WeakSet<HTMLElement>();
    private readonly checkpointHttpBindings = new WeakMap<ActiveHttpResource, { host: CemProcessingHost; document: CemProcessingDocumentHandle; binding: CheckpointScopeBinding }>();
    private readonly checkpointImplicitWriters = new WeakMap<HTMLElement, Set<number>>();
    private readonly locationWriteTriggers = new WeakMap<HTMLElement, Map<number, string>>();
    private readonly renderBounds = new WeakMap<HTMLElement, RenderBounds>();
    private readonly committedRenderPlans = new WeakMap<HTMLElement, RenderPlan>();
    private readonly instanceStates = new WeakMap<HTMLElement, InstanceState>();
    private readonly selectionInputEpochs = new WeakMap<HTMLElement, Map<WeakRef<HTMLElement>, number>>();
    private readonly formResetPublications = new WeakMap<HTMLElement, FormResetPublications>();
    private readonly nativeSliceCaptures = new WeakMap<HTMLElement, OrderedNativeSliceCaptures>();
    private readonly sliceEventBindings = new WeakMap<Element, SliceEventBinding>();
    private readonly sliceInitializationRenders = new WeakSet<HTMLElement>();
    private readonly formSliceNames = new WeakMap<Element, string[]>();
    private readonly formEventBindings = new WeakMap<Element, FormEventBinding>();
    private readonly customValidityExpressions = new WeakMap<Element, string>();
    private readonly customValidationMessages = new WeakMap<Element, string>();
    private readonly checkpointOwners = new WeakMap<HTMLElement, { owner: CemCheckpointPublicationOwner; detach(): void; settled(): void }>();
    private readonly checkpointCommandRoots = new WeakSet<HTMLElement>();
    private readonly checkpointComposing = new WeakSet<HTMLElement>();
    private readonly checkpointInteracting = new WeakSet<HTMLElement>();
    private readonly checkpointEventSequences = new WeakMap<HTMLElement, number>();
    private readonly checkpointPublishedTokens = new WeakMap<HTMLElement, number>();
    private readonly checkpointPublication?: CemCheckpointPublicationCoordinator;
    private readonly applicationCheckpointPublication?: CemElementRuntimeOptions['applicationCheckpointPublication'];
    private readonly renderTokens = new WeakMap<HTMLElement, number>();
    private readonly renderSettled = new WeakMap<HTMLElement, Promise<void>>();
    private readonly queuedRenders = new WeakMap<HTMLElement, {
        captureOnly: boolean;
        captureRevision: number;
        captureOwner?: OrderedNativeSliceCaptures;
        compiled: CompiledDeclaration;
        formRefreshPass: number;
        pending: Promise<void>;
    }>();
    private readonly elementInternals = new WeakMap<HTMLElement, ElementInternals>();
    private readonly declarationSettled = new WeakMap<object, Promise<void>>();
    /** Dedupes the async engine lowering of a legacy-xslt declaration across its instances. */
    private readonly legacyConversions = new WeakMap<CompiledDeclaration, Promise<void>>();
    private readonly recreatedProviderControls = new WeakMap<HTMLElement, RecreatedProviderControl>();
    private readonly checkpointNativeSources = new WeakMap<HTMLElement, readonly CemCheckpointNativeSourceProof[]>();
    private readonly applicationExecutableOwners = new WeakMap<HTMLElement, () => void>();
    private readonly checkpointNativeInstances = new WeakMap<HTMLElement, () => void>();
    private readonly admittedModuleCompiles = new WeakMap<CompiledDeclaration, { identity: string; pending: Promise<ProcessingArtifactEntry> }>();
    private readonly processingArtifacts = new WeakMap<CompiledDeclaration, WeakMap<object, Promise<ProcessingArtifactEntry>>>();
    private readonly processingRenderPlans = new WeakMap<HTMLElement, CemProcessingRenderPlanHandle>();
    private readonly canonicalSsrStateful = new WeakSet<HTMLElement>();
    private readonly processingRenderJobs = new WeakMap<HTMLElement, ActiveProcessingRenderJob>();
    private readonly processingWorkerFactory?: CemProcessingWorkerFactory;
    private readonly processingPackageHostConfiguration?: string;
    private readonly processingNativeWork?: CemProcessingNativeWork;
    private readonly retainedStylesheets?: Exclude<CemElementRuntimeOptions['retainedStylesheets'], false>;
    private readonly stylesheetConnections = new WeakMap<HTMLElement, CemStylesheetConnection>();
    private readonly publicationControllers = new WeakMap<HTMLElement, AbortController>();
    private readonly stylesheetReady = new WeakSet<HTMLElement>();
    private readonly instanceStylesheets = new WeakMap<HTMLElement, { key: string; installation: InstanceStylesheetInstallation; reported: boolean }>();
    private readonly portableSsrInstanceStyles = new WeakSet<HTMLElement>();
    private readonly verifiedSsrStylesheetStops = new WeakMap<HTMLElement, { stop(): void; retire(): void }>();
    private readonly verifiedSsrStylesheetContexts = new WeakMap<HTMLElement, string | null>();
    private readonly reportedStylesheetDiagnostics = new WeakSet<object>();
    private readonly processingPoolPolicy?: CemProcessingPoolPolicy;
    private readonly controlInputPolicy: CemControlInputPolicy;
    private readonly nativeValueLimits: CemValueArtifactLimits;
    private readonly artifactRegistry?: CemArtifactRegistryHooks;
    private readonly onProcessingTrace?: (event: CemProcessingSchedulingTraceEvent) => void;
    private readonly srcDocuments = new Map<string, Promise<LoadedSrcDocument>>();
    private readonly moduleUrls = new Map<string, Promise<string>>();
    private readonly browserModuleRoots = new WeakMap<Document, CemBrowserModuleUrlRoot>();
    private readonly moduleInstanceContexts = new WeakMap<HTMLElement, CemBrowserModuleUrlContext>();
    private readonly moduleContextViews = new WeakMap<
        CemBrowserModuleUrlContext,
        CemModuleUrlResolutionContext
    >();
    private readonly moduleUrlRootOption?: CemElementRuntimeOptions['moduleUrlRoot'];
    private readonly xpathLibrarySources = new WeakMap<CemDeclarationScope, Map<string, Promise<CemXPathFunctionLibrarySource>>>();
    private readonly referenceInputControllers = new WeakMap<HTMLElement, AbortController>();
    private readonly elementReferenceInputsOption?: CemElementRuntimeOptions['elementReferenceInputs'];
    private readonly nativeSuggestionsInputsOption?: CemElementRuntimeOptions['nativeSuggestionsInputs'];
    private readonly suggestionsControllerInputsOption?: CemElementRuntimeOptions['suggestionsControllerInputs'];
    private localSuggestionsEnabled = false;
    private readonly localSuggestionsInstances = new Set<HTMLElement>();
    private readonly preparedSuggestionRows = new WeakMap<CemProcessingRenderDiffResult, { binding: CemNativeSuggestionsBinding; rows: readonly { native: CemNativeSuggestionRow; renderNodeId: string }[] }>();
    private readonly committedSuggestionRows = new WeakMap<HTMLElement, CemRenderedSuggestions>();
    private readonly nativeSuggestionsBindings = new WeakMap<HTMLElement, CemNativeSuggestionsBinding>();
    private readonly nativeSuggestionsCompilations = new WeakMap<HTMLElement, { input: CemProcessingCompileInput; authority?: ApplicationModuleAuthority }>();
    private readonly placementCoordinator?: CemElementPlacementCoordinator;
    private readonly placementInputs = new WeakMap<HTMLElement, { token: number; inputs: CemElementReferenceInputs }>();
    private readonly checkpointReferenceIntent = new WeakMap<HTMLElement, NonNullable<CemCheckpointRuntimeState['references']>>();
    private readonly checkpointPresentationResume = new WeakMap<HTMLElement, HTMLElement>();
    private readonly checkpointResumeRevisions = new WeakMap<HTMLElement, CemCheckpointResumeContext>();
    private readonly domDeclarationScopes = new WeakMap<Element, CemDeclarationScope>();
    private readonly domDeclarationOwners = new WeakMap<HTMLElement, Element | null>();
    private readonly verifiedSsrDeclarations = new WeakMap<HTMLElement, { receipt: string; source: string; src: string; base: string; scope?: string }>();
    private readonly ssrCrossOriginReads: ReturnType<typeof compileSsrCrossOriginReads>;
    private readonly loadSrcDocumentOption?: CemElementRuntimeOptions['loadSrcDocument'];
    private readonly resolveScopedModuleUrlOption?: CemElementRuntimeOptions['resolveScopedModuleUrl'];
    private readonly resolveModuleUrlOption?: CemElementRuntimeOptions['resolveModuleUrl'];
    private readonly resolveResourceUrlOption?: CemElementRuntimeOptions['resolveResourceUrl'];
    private readonly applicationHttpHop?: CemApplicationHttpHop;
    private readonly loadHttpResourceOption?: CemElementRuntimeOptions['loadHttpResource'];
    private readonly httpResourcePolicy: CemHttpResourcePolicy;
    private readonly repositoryRegistry?: CemRepositoryReader;
    private readonly runMode: RunMode;
    private readonly uidSeedOption?: CemElementRuntimeOptions['uidSeed'];
    private readonly uidSeedFallback: NonNullable<CemElementRuntimeOptions['uidSeedFallback']>;
    private readonly validateGeneratedIds: boolean;
    private readonly generatedIdOwners = new Map<string, HTMLElement>();
    private moduleContextSequence = 0;

    constructor(options: CemElementRuntimeOptions = {}) {
        this.previewApplicationHost = options.previewApplicationHost;
        this.ssrCrossOriginReads = compileSsrCrossOriginReads(options.ssrCrossOriginReads);
        this.checkpointPublication = options.checkpointPublication;
        this.applicationCheckpointPublication = options.applicationCheckpointPublication;
        this.ariaReferenceProfile = resolveAriaReferenceProfile(options.ariaReferenceProfile);
        this.declarationTag = options.declarationTag ?? DEFAULT_DECLARATION_TAG;
        this.declarationScopeOption = options.declarationScope;
        this.restrictedPreview = options.restrictedPreview ?? false;
        this.controlInputPolicy = resolveCemControlInputPolicy(options.controlInputBytes, options.declarationScope);
        this.nativeValueLimits = resolveCemValueArtifactLimits(options.nativeValueLimits, options.declarationScope);
        const policyStamp = options.scopePolicyStamp ?? DEFAULT_SCOPE_POLICY_STAMP;
        this.scopePolicyStamp = options.controlInputBytes !== undefined || this.controlInputPolicy.scopes.length
            ? `${policyStamp}:control-input:${edgeContentAddress('template-artifact', this.controlInputPolicy).digest}` : policyStamp;
        let scopedNativeLimits = false;
        for (let scope = options.declarationScope; scope; scope = scope.parent ?? undefined) scopedNativeLimits ||= !!scope.nativeValueLimits;
        if (options.nativeValueLimits || scopedNativeLimits) {
            this.scopePolicyStamp += `:native-values:${edgeContentAddress('template-artifact', this.nativeValueLimits).digest}`;
        }
        if (this.ariaReferenceProfile !== DEFAULT_ARIA_REFERENCE_PROFILE) this.scopePolicyStamp += `:aria-reference:${this.ariaReferenceProfile}`;
        if (this.restrictedPreview) this.scopePolicyStamp += ':restricted-preview-v1';
        this.privacyPolicyStamp = options.privacyPolicyStamp ?? DEFAULT_PRIVACY_POLICY_STAMP;
        this.logger = options.logger;
        this.moduleUrlRootOption = options.moduleUrlRoot;
        this.loadSrcDocumentOption = options.loadSrcDocument;
        this.elementReferenceInputsOption = options.elementReferenceInputs;
        this.nativeSuggestionsInputsOption = options.nativeSuggestionsInputs;
        this.suggestionsControllerInputsOption = options.suggestionsControllerInputs;
        if (options.localSuggestions !== undefined && typeof options.localSuggestions !== 'boolean') throw new TypeError('Local suggestions authorization must be boolean');
        this.localSuggestionsEnabled = options.localSuggestions ?? false;
        this.placementCoordinator = options.placementCoordinator;
        this.resolveScopedModuleUrlOption = options.resolveScopedModuleUrl;
        this.resolveModuleUrlOption = options.resolveModuleUrl;
        this.resolveResourceUrlOption = options.resolveResourceUrl;
        this.applicationHttpHop = options.applicationHttpHop;
        this.loadHttpResourceOption = options.loadHttpResource;
        this.httpResourcePolicy = { ...DEFAULT_HTTP_RESOURCE_POLICY, ...(options.httpResourcePolicy ?? {}) };
        this.repositoryRegistry = options.repositoryRegistry;
        this.runMode = options.runMode ?? 'application';
        this.uidSeedOption = options.uidSeed;
        this.uidSeedFallback = options.uidSeedFallback ?? (this.runMode === 'build-ssr' ? 'source-hash' : 'runtime');
        this.validateGeneratedIds = options.validateGeneratedIds ?? false;
        this.processingWorkerFactory = options.processingWorkerFactory;
        this.processingPackageHostConfiguration = options.processingPackageHostConfiguration;
        this.processingNativeWork = options.processingNativeWork;
        this.retainedStylesheets = options.retainedStylesheets === false ? undefined : options.retainedStylesheets ?? {};
        if (this.retainedStylesheets) this.scopePolicyStamp += RETAINED_STYLESHEET_SCOPE_STAMP;
        this.processingPoolPolicy = options.processingPoolPolicy;
        this.artifactRegistry = options.artifactRegistry;
        this.onProcessingTrace = options.onProcessingTrace;
        this.recoveryScope = options.recoveryScope;
        if (this.recoveryScope) {
            const enrollment = this.recoveryScope.enroll({ id: `cem-runtime:${crypto.randomUUID()}`,
                kind: this.restrictedPreview ? 'live-preview' : 'rendering', prepare: async () => {
                    if (!this.checkpointPublication) throw Error('cem.checkpoint.recovery.publication-required');
                    return this.checkpointPublication.recoveryEnrollment();
                } });
            if (options.declarationScope) onCemDeclarationScopeDispose(options.declarationScope, () => enrollment.remove());
        }
    }

    private readonly recoveryScope?: import('./internal/runtime-support/native-generation.js').CemNativeRecoveryScope;
    private readonly previewApplicationHost?: import('./graphql-preview.js').CemPreviewApplicationHost;
    /** Trusted host handoff for an application in this runtime's original frame. */
    previewApplicationRecovery(instance: HTMLElement): import('./graphql-preview-recovery.js').CemGraphqlPreviewRecovery | undefined {
        return cemMediaPreviewApplicationRecovery(instance, this);
    }
    /** Trusted browser lifecycle setup, never taken from a resource-set envelope. */
    previewRuntimeOptions(): Pick<CemElementRuntimeOptions, 'checkpointPublication' | 'recoveryScope' | 'processingWorkerFactory' | 'processingPoolPolicy' | 'processingPackageHostConfiguration' | 'processingNativeWork'> & { applicationHost?: import('./graphql-preview.js').CemPreviewApplicationHost; dispose(): void } {
        const publication = this.checkpointPublication?.fork();
        return { checkpointPublication: publication, recoveryScope: this.recoveryScope, applicationHost: this.previewApplicationHost,
            processingPackageHostConfiguration: this.processingPackageHostConfiguration,
            processingNativeWork: this.processingNativeWork,
            processingWorkerFactory: this.processingWorkerFactory, processingPoolPolicy: this.processingPoolPolicy,
            dispose: () => publication?.dispose() };
    }

    /**
     * Resolves once the most recent render for an instance has settled, including the
     * asynchronous `cem_ql` WASM render boundary for canonical CEM-ML and form
     * state refreshes after DOM commits. Retained declaration CSS, when enabled,
     * also settles before returning. Circular form rules stop refreshing
     * with a diagnostic so this promise can settle. A failed `beforeRender`
     * hook also settles after recording an error in `diagnosticsFor(instance)`;
     * settlement reports completion, not successful publication.
     */
    async whenRenderSettled(instance: HTMLElement): Promise<void> {
        for (;;) {
            const render = this.queuedRenders.get(instance)?.pending ?? this.renderSettled.get(instance);
            await render;
            await this.settleRetainedStylesheets(instance);
            const pending = Object.values(this.instanceStates.get(instance)?.localStorageResources ?? {})
                .map(active => active.native?.pending).filter((p): p is Promise<void> => !!p);
            await Promise.all(pending);
            if (!this.queuedRenders.has(instance) && render === this.renderSettled.get(instance)) return;
        }
    }

    /** Bind newly materialized projection using the owning native instance lifecycle. */
    prepareSurfaceBody(instance: HTMLElement, owner: HTMLElement, signal: AbortSignal): void | Promise<void> {
        const compiled = this.declarationForInstance(instance);
        if (!compiled || signal.aborted) return;
        this.bindRenderedSliceEvents(instance, compiled, owner, { owner, signal });
        this.bindRenderedCustomValidity(owner);
        this.bindRenderedFormEvents(instance, compiled, owner);
        const visited = new Set<HTMLElement>();
        const settle = (): void | Promise<void> => {
            if (signal.aborted || !owner.isConnected) return;
            const children = [...owner.querySelectorAll<HTMLElement>('*')].filter(element =>
                !visited.has(element) && !!this.declarationForInstance(element));
            if (!children.length) return;
            children.forEach(element => visited.add(element));
            return new Promise<void>((resolve, reject) => {
                const cancel = () => resolve();
                signal.addEventListener('abort', cancel, { once: true });
                void Promise.all(children.map(element => this.whenRenderSettled(element))).then(() => resolve(), reject)
                    .finally(() => signal.removeEventListener('abort', cancel));
            }).then(settle);
        };
        return settle();
    }

    /** Activate deferred images in a host-approved rendered region. */
    observeDeferredImages(root: HTMLElement, allow: (url: URL) => boolean): () => void {
        const images = new Map<HTMLImageElement, { source: string; abort: AbortController }>();
        const reconcile = () => {
            for (const [image, request] of images) {
                if (!root.contains(image) || image.getAttribute('data-cem-deferred-src') !== request.source) {
                    request.abort.abort();
                    images.delete(image);
                }
            }
            for (const image of root.querySelectorAll<HTMLImageElement>('img[data-cem-deferred-src]')) {
                const demo = image.closest('cem-demo-element');
                const source = image.getAttribute('data-cem-deferred-src');
                if (!source || images.has(image) || (demo && demo.getAttribute('data-state') !== 'ready')) continue;
                const abort = new AbortController();
                images.set(image, { source, abort });
                void this.readDeferredImage(image, allow, abort.signal).then(async result => {
                    result.current();
                    const url = URL.createObjectURL(result.blob);
                    const parent = image.parentElement;
                    const frame = parent?.hasAttribute('data-cem-image-frame') ? parent : null;
                    result.signal.addEventListener('abort', () => {
                        if (image.getAttribute('src') === url) {
                            image.removeAttribute('src');
                            image.classList.remove('cem-image-loaded');
                            frame?.classList.remove('cem-image-loaded');
                        }
                        URL.revokeObjectURL(url);
                    }, { once: true });
                    image.src = url;
                    await image.decode();
                    result.current();
                    image.dataset.cemImageState = 'load';
                    image.classList.add('cem-image-loaded');
                    frame?.classList.add('cem-image-loaded');
                }).catch(() => {
                    if (!abort.signal.aborted) image.dataset.cemImageState = 'error';
                });
            }
        };
        const observer = new MutationObserver(reconcile);
        observer.observe(root, {
            childList: true, subtree: true, attributes: true,
            attributeFilter: ['data-state', 'data-cem-deferred-src'],
        });
        reconcile();
        return () => {
            observer.disconnect();
            for (const request of images.values()) request.abort.abort();
            images.clear();
        };
    }

    /** Resolve and read an inert image only after its owning DCE settles. */
    private async readDeferredImage(image: HTMLImageElement, allow: (url: URL) => boolean, signal: AbortSignal) {
        let owner = image.parentElement;
        let declaration: CompiledDeclaration | undefined;
        while (owner && !(declaration = this.declarationForInstance(owner))) owner = owner.parentElement;
        const specifier = image.getAttribute('data-cem-deferred-src');
        const view = image.ownerDocument.defaultView;
        if (!owner || !declaration || !specifier || !view) throw new Error('cem.deferred_image_owner');
        await this.whenRenderSettled(owner);

        const authority = applicationModuleAuthority(declaration.declarationElement, image);
        const lease = authority.transport();
        const lifetime = lease ? AbortSignal.any([signal, lease.signal]) : signal;
        const current = () => {
            lifetime.throwIfAborted();
            authority.current();
            if (!owner.contains(image) || !image.isConnected || image.ownerDocument.defaultView !== view
                || this.declarationForInstance(owner) !== declaration
                || this.frozenSerializedInstances.has(owner) || image.getAttribute('data-cem-deferred-src') !== specifier) {
                throw new Error('cem.deferred_image_owner');
            }
        };
        current();
        const url = new URL(specifier, declaration.resourceBaseUrl);
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || !allow(url)) {
            throw new Error('cem.deferred_image_grant');
        }
        lease?.check(url, 'GET', 'omit');
        const deadline = new AbortController();
        const timer = setTimeout(() => deadline.abort(), 5000);
        try {
            const response = await view.fetch(url.href, {
                credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
                signal: AbortSignal.any([lifetime, deadline.signal]),
            });
            const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
            if (response.status !== 200 || response.url !== url.href || !response.body
                || !['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/svg+xml'].includes(type)) {
                throw new Error('cem.deferred_image_response');
            }
            const bytes = new Uint8Array(512 * 1024);
            let length = 0;
            const reader = response.body.getReader();
            try {
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (value.length > bytes.length - length) throw new Error('cem.deferred_image_bounds');
                    bytes.set(value, length);
                    length += value.length;
                }
            } finally {
                reader.releaseLock();
            }
            current();
            return { blob: new Blob([bytes.subarray(0, length)], { type }), signal: lifetime, current };
        } finally {
            clearTimeout(timer);
            deadline.abort();
        }
    }

    /** Trusted adapter for the declarations in a canonical live demo registry. */
    async verifyCemDemoSsrRegistry(host: HTMLElement, region: HTMLElement, registry: HTMLElement | undefined,
        signal: AbortSignal): Promise<ReadonlyMap<string, ReadonlyMap<string, string>>> {
        const current = () => {
            signal.throwIfAborted();
            if (!host.isConnected || region.parentElement !== host || region.getAttribute('slot') !== 'demo'
                || (registry && (registry.parentElement !== region
                    || !registry.getAttribute(DECLARATION_REGISTRY_ATTR)?.startsWith('ssr-demo-')
                    || !this.validDomDeclarationRegistry(registry)))) throw new Error('cem.ssr.resume_demo_registry');
        };
        current();
        let changed = false;
        const onChange = new MutationObserver(records => { changed ||= records.length > 0; });
        if (registry) onChange.observe(registry, { childList: true });
        try {
            const declarations = Array.from(registry?.children ?? []).filter(
                (child): child is HTMLElement => child.localName === this.declarationTag);
            for (const declaration of declarations) onChange.observe(declaration, {
                attributes: true, childList: true, subtree: true, characterData: true,
            });
            await Promise.all(declarations.map(declaration => this.whenDeclarationSettled(declaration)));
            const compiled = new Set(declarations.map(element => this.declarationOwners.get(element)?.compiled));
            if (compiled.has(undefined)) throw new Error('cem.ssr.resume_demo_declaration');
            const consumers = Array.from(region.querySelectorAll<HTMLElement>('*')).filter(instance => {
                return this.hydratedServerRenders.has(instance)
                    || !!instance.querySelector(':scope > template[data-cem-ssr-profile]');
            });
            await Promise.all(consumers.map(instance => this.whenRenderSettled(instance)));
            current();
            if (changed || onChange.takeRecords().length) throw new Error('cem.ssr.resume_demo_registry_changed');
            const defaults = new Map<string, ReadonlyMap<string, string>>();
            for (const instance of consumers) {
                const declaration = this.declarationForInstance(instance);
                const id = this.instanceIds.get(instance);
                if (!declaration || !id || !this.hydratedServerRenders.has(instance)) {
                    throw new Error('cem.ssr.resume_demo_instance');
                }
                const attributes = this.adoptedSsrDefaults.get(instance);
                if (attributes) defaults.set(id, attributes);
            }
            for (const declaration of declarations) {
                const styles = declaration.querySelectorAll<HTMLStyleElement>(':scope > style[data-cem-declaration-style]');
                const proof = this.adoptedDemoStyles.get(declaration);
                if (styles.length !== (proof?.size ?? 0) || Array.from(styles).some(style =>
                    proof?.get(style) !== style.outerHTML || !matchesLiveSsrStylesheet(style))) {
                    throw new Error('cem.ssr.resume_demo_stylesheets');
                }
            }
            return defaults;
        } finally {
            onChange.disconnect();
        }
    }

    /** Trusted adapter for cem-demo-element's canonical external source proof. */
    async readCemDemoSsrSource(host: HTMLElement, url: string, raw: string, signal: AbortSignal):
        Promise<{ source: string; current: () => void }> {
        const document = host.ownerDocument;
        const receipt = readSsrSourceReceipt(raw, 32 * 1024);
        if (receipt.url !== url || host.localName !== 'cem-demo-element' || !host.isConnected) {
            throw new Error('cem.ssr.resume_demo_source');
        }
        const authority = applicationModuleAuthority(host, host);
        const transport = authority.transport();
        const current = () => {
            signal.throwIfAborted();
            authority.current();
            if (!host.isConnected || host.ownerDocument !== document) throw new Error('cem.ssr.resume_demo_source');
        };
        const { bytes } = await fetchSsrSource(document, receipt, ['text/html', 'text/cem-ml'],
            this.ssrCrossOriginReads, signal, transport ? [transport] : []);
        const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
        const scope = this.declarationScopeOption ?? getDefaultCemDeclarationScope(document);
        const { sourceHash } = await this.renderSupport(scope).cemMlTemplateArtifactPayloadKey(source, 'dev');
        if (sourceHash !== `cem-bin/1+blake3:${receipt.hash}`) throw new Error('cem.ssr.resume_demo_source');
        current();
        return { source, current };
    }

    install(host: CemElementWindow): void {
        if (!this.nativeInvokerRoots.has(host.document) && !this.declarationScopeOption?.disposed) {
            const release = connectCemNativeInvokerFocus(host.document), stops: (() => void)[] = [];
            const dispose = () => { release(); stops.forEach(stop => stop()); this.nativeInvokerRoots.delete(host.document); };
            this.nativeInvokerRoots.set(host.document, dispose);
            for (let scope = this.declarationScopeOption; scope; scope = scope.parent ?? undefined) {
                stops.push(onCemDeclarationScopeDispose(scope, dispose));
            }
        }
        if (host.customElements.get(this.declarationTag)) {
            return;
        }

        const registerDeclaration = this.registerDeclaration.bind(this);
        const BaseElement = host.HTMLElement;
        class CemElementDeclarationElement extends BaseElement {
            connectedCallback(): void {
                registerDeclaration(this);
            }
        }

        host.customElements.define(this.declarationTag, CemElementDeclarationElement);
    }

    private scopeForDeclaration(declarationElement: HTMLElement): CemDeclarationScope | undefined {
        const document = declarationElement.ownerDocument;
        try {
            const root = this.declarationScopeOption ?? getDefaultCemDeclarationScope(document);
            const owner = declarationRegistryOwner(declarationElement);
            let scope = root;
            if (owner) {
                if (owner !== declarationElement.parentElement) {
                    throw new Error('A scoped declaration must be a direct registry child');
                }
                const lineage: Element[] = [];
                for (let ancestor: Element | null = owner; ancestor;
                    ancestor = ancestor.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR) ?? null) {
                    if (lineage.length >= 64 || !this.validDomDeclarationRegistry(ancestor)) {
                        throw new Error('Invalid or duplicate declaration registry owner');
                    }
                    lineage.push(ancestor);
                }
                for (const ancestor of lineage.reverse()) {
                    let child = this.domDeclarationScopes.get(ancestor);
                    if (!child) {
                        child = createCemDeclarationScope({ document, parent: scope });
                        this.domDeclarationScopes.set(ancestor, child);
                    }
                    if (child.parent !== scope) throw new Error('A declaration registry changed scope ancestry');
                    scope = child;
                }
            }
            const receipt = declarationElement.getAttribute(SSR_REGISTRY_ATTR);
            if (receipt !== null && receipt !== this.domDeclarationRegistryPath(owner)) {
                throw new Error('cem.ssr.resume_declaration_registry');
            }
            this.domDeclarationOwners.set(declarationElement, owner);
            assertCemDeclarationScopeActive(scope);
            if (scope.document !== document) {
                this.recordDiagnostics(declarationElement, [
                    declarationDiagnostic(
                        'cem-element.scope_document_mismatch',
                        `declaration tag \`${declarationElement.getAttribute('tag') ?? ''}\` cannot use a logical scope owned by another Document`,
                        declarationElement.getAttribute('tag') ?? undefined,
                    ),
                ]);
                return undefined;
            }
            return scope;
        } catch (error) {
            this.recordDiagnostics(declarationElement, [
                declarationScopeDiagnostic(error, declarationElement.getAttribute('tag') ?? undefined),
            ]);
            return undefined;
        }
    }

    private validDomDeclarationRegistry(owner: Element): boolean {
        const name = owner.getAttribute(DECLARATION_REGISTRY_ATTR);
        if (name?.startsWith('ssr-demo-')) {
            const region = owner.parentElement;
            const demo = region?.parentElement;
            const island = demo?.firstElementChild;
            if (owner.localName !== 'div' || owner !== region?.firstChild || owner !== region.lastChild
                || region.getAttribute('slot') !== 'demo' || demo?.localName !== 'cem-demo-element'
                || !(island instanceof owner.ownerDocument.defaultView!.HTMLTemplateElement)
                || island.getAttribute('data-cem-island') !== 'instance'
                || island.getAttribute('data-cem-ssr-demo-profile') !== 'cem-demo-element/1') return false;
            const identity = island.content.firstElementChild?.firstElementChild;
            const instance = Array.from(identity?.children ?? []).find(field => field.getAttribute('name') === 'instanceId');
            if (name !== `ssr-demo-${instance?.textContent}`) return false;
        }
        return name !== null && /^[A-Za-z0-9_-]{1,64}$/u.test(name)
            && owner.namespaceURI === 'http://www.w3.org/1999/xhtml' && DECLARATION_REGISTRY_TAGS.has(owner.localName)
            && owner.ownerDocument.querySelectorAll(`[${DECLARATION_REGISTRY_ATTR}="${name}"]`).length === 1;
    }

    private domDeclarationRegistryPath(owner: Element | null): string | undefined {
        const names = [];
        for (let current = owner; current; current = current.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR) ?? null) {
            if (names.length >= 64 || !this.validDomDeclarationRegistry(current)) return undefined;
            names.push(current.getAttribute(DECLARATION_REGISTRY_ATTR));
        }
        return names.reverse().join('/');
    }

    private declarationVisibleAt(declaration: HTMLElement, consumer: Element): boolean {
        const current = declarationRegistryOwner(declaration);
        if (this.domDeclarationOwners.has(declaration) && this.domDeclarationOwners.get(declaration) !== current) return false;
        const receipt = declaration.getAttribute(SSR_REGISTRY_ATTR);
        if (receipt !== null && receipt !== this.domDeclarationRegistryPath(current)) return false;
        if (!current) return true;
        if (current !== declaration.parentElement || !current.contains(consumer) || !this.validDomDeclarationRegistry(current)) {
            return false;
        }
        const scope = this.domDeclarationScopes.get(current);
        const parent = current.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR);
        const parentScope = parent ? this.domDeclarationScopes.get(parent)
            : this.declarationScopeOption ?? getDefaultCemDeclarationScope(declaration.ownerDocument);
        if (!scope || scope.parent !== parentScope) return false;
        try {
            assertCemDeclarationScopeActive(scope);
            return true;
        } catch {
            return false;
        }
    }

    private matchesSsrDeclarationRegistry(declaration: HTMLElement, consumer: Element): boolean {
        const owner = declarationRegistryOwner(declaration);
        return this.declarationVisibleAt(declaration, consumer)
            && (owner ? declaration.hasAttribute(SSR_REGISTRY_ATTR)
                : declaration.parentElement === declaration.ownerDocument.body && !declaration.hasAttribute(SSR_REGISTRY_ATTR));
    }

    /** Register a named build artifact without loading or compiling declaration source.
     * Call before connecting a generated declaration element; ordinary reconnect
     * subsequently uses registerDeclaration and the existing remount lifecycle. */
    registerCompiledDeclaration(declarationElement: HTMLElement, input: CemCompiledDeclarationRegistration,
        options: CemDeclarationRegistrationOptions = {}): Promise<void> {
        return this.registerCompiledDeclarationInput(declarationElement, input, options);
    }

    private registerCompiledDeclarationInput(declarationElement: HTMLElement,
        input: CemCompiledDeclarationRegistration | (() => Promise<CemCompiledDeclarationRegistration>),
        options: CemDeclarationRegistrationOptions, assertAcquisitionCurrent: () => void = () => undefined): Promise<void> {
        const tag = declarationElement.getAttribute('tag')?.trim() ?? '';
        if (this.registeredDeclarationElements.has(declarationElement)) return Promise.reject(new Error('declaration is already registered or pending'));
        const scope = this.scopeForDeclaration(declarationElement);
        if (!scope) return Promise.reject(new Error('compiled declaration scope is unavailable'));
        const snapshot = (assets: CemCompiledDeclarationRegistration) => {
            if (typeof assets.metadataJson !== 'string' || assets.metadataJson.length > 1024 * 1024
                || typeof assets.metadataHash !== 'string' || !(assets.templateBytes instanceof ArrayBuffer)
                || assets.templateBytes.byteLength === 0 || assets.templateBytes.byteLength > 64 * 1024 * 1024)
                throw new Error('invalid compiled declaration input bounds');
            return { ...assets, templateBytes: assets.templateBytes.slice(0) };
        };
        let eager: CemCompiledDeclarationRegistration | undefined;
        try { if (typeof input !== 'function') eager = snapshot(input); }
        catch (error) { return Promise.reject(error); }
        let releaseCheckpointAdmission: (() => void) | undefined;
        try { releaseCheckpointAdmission = this.checkpointPublicationFor(declarationElement)?.admit(); }
        catch (error) { return Promise.reject(error); }
        this.registeredDeclarationElements.add(declarationElement);
        this.registrationOptions.set(declarationElement, options);
        if (declarationElement.isConnected) this.connectedDeclarations.add(declarationElement);
        const pending = (async () => {
            if (!tag) throw new Error('compiled declarations require a named tag');
            const owned = eager ?? snapshot(await (input as () => Promise<CemCompiledDeclarationRegistration>)());
            assertAcquisitionCurrent();
            if (declarationElement.getAttribute('src') || Array.from(declarationElement.childNodes).some(node =>
                node.nodeType === 1 || (node.nodeType === 3 && Boolean(node.textContent?.trim())))) throw new Error('compiled registration requires a named declaration without source/template children');
            const helpers = this.renderSupport(scope);
            const metadata = await helpers.admitCompiledDeclarationMetadata(owned.metadataJson, owned.metadataHash);
            const current = () => {
                assertAcquisitionCurrent();
                assertCemDeclarationScopeActive(scope);
                if (tag !== metadata.tag || declarationElement.getAttribute('tag')?.trim() !== tag
                    || declarationElement.ownerDocument !== scope.document || declarationElement.getAttribute('src')
                    || Array.from(declarationElement.childNodes).some(node => node.nodeType === 1
                        || (node.nodeType === 3 && Boolean(node.textContent?.trim())))) throw new Error('compiled declaration changed or differs from the admitted header');
                for (const [name, expected] of Object.entries({ capability: metadata.capability, scope: metadata.scope,
                    version: metadata.version, 'link-base': metadata.linkBase })) {
                    if (declarationElement.hasAttribute(name) && declarationElement.getAttribute(name)?.trim() !== expected)
                        throw new Error(`compiled declaration cannot override ${name}`);
                }
                if (CEM_PAYLOAD_HEADER_NAMES.some(name => declarationElement.hasAttribute(name))
                    && JSON.stringify(resolveRetainedPayloadContract(payloadContractHeader(declarationElement))) !== JSON.stringify(metadata.payloadContract ?? null))
                    throw new Error('compiled declaration cannot override payload contract');
            };
            current();
            const pin = metadata.template;
            const retained = await helpers.retainPinnedCemMlTemplateArtifact(owned.templateBytes, pin.contentHash, {
                contentType: 'cem-template-artifact', sourceHash: pin.sourceHash, cemMlVersion: pin.cemMlVersion,
                cemQlVersion: pin.cemQlVersion, sourceMapMode: pin.sourceMapMode,
            }, pin.hostBindings);
            const stylesheets = retained.stylesheets;
            helpers.disposeRetainedCemMlTemplate(retained.artifactId);
            if (retained.formatVersion !== metadata.templateFormat) throw Error('compiled declaration template format mismatch');
            current();
            const template = declarationElement.ownerDocument.createElement('template');
            template.setAttribute('type', 'text/cem-ml');
            await this.registerResolvedDeclaration(declarationElement, tag, metadata.version, template, [], scope, {
                sourceRef: { kind: 'url', value: metadata.sourceUri }, resolverIdentity: `compiled:${owned.metadataHash}`,
                resourceBaseUrl: metadata.resourceBaseUrl,
            }, { metadata, metadataHash: owned.metadataHash, bytes: owned.templateBytes, stylesheets });
            if (!this.declarationOwners.has(declarationElement)) throw new Error('compiled declaration registration was refused');
        })().catch((error: unknown) => {
            this.registeredDeclarationElements.delete(declarationElement);
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.compiled_declaration_invalid',
                error instanceof Error ? error.message : 'compiled declaration was rejected', tag)]);
            throw error;
        }).finally(() => releaseCheckpointAdmission?.());
        this.trackDeclarationSettlement(declarationElement, tag, pending);
        return this.declarationSettled.get(declarationElement) ?? pending;
    }

    private compiledDeclarationLoads = 0;

    private registerCompiledDeclarationUrls(element: HTMLElement, options: CemDeclarationRegistrationOptions): Promise<void> {
        const scope = this.scopeForDeclaration(element);
        if (!scope) return Promise.reject(new Error('compiled declaration scope is unavailable'));
        const names = ['compiled-src', 'compiled-template-src', 'compiled-hash'];
        const values = names.map(name => element.getAttribute(name)?.trim() ?? '');
        const document = element.ownerDocument, connected = element.isConnected;
        const base = this.inheritedDeclarationResourceBaseUrls(element)[0] ?? document.baseURI;
        const context = this.moduleUrlContextForNode(element) ?? this.moduleUrlRoot(document).context;
        const current = () => {
            assertCemDeclarationScopeActive(scope);
            if (element.ownerDocument !== document || connected && !element.isConnected
                || names.some((name, index) => element.getAttribute(name)?.trim() !== values[index])
                || (this.inheritedDeclarationResourceBaseUrls(element)[0] ?? document.baseURI) !== base
                || (this.moduleUrlContextForNode(element) ?? this.moduleUrlRoot(document).context) !== context)
                throw Error('compiled declaration acquisition changed');
        };
        return this.registerCompiledDeclarationInput(element, async () => {
            if (this.restrictedPreview) throw Error('cem.preview.compiled_declaration_denied');
            if (values.some(value => !value) || !/^cem-bin\/1\+blake3:[0-9a-f]{64}$/.test(values[2])
                || element.hasAttribute('src') || Array.from(element.childNodes).some(node => node.nodeType === 1
                    || node.nodeType === 3 && Boolean(node.textContent?.trim()))) throw Error('invalid compiled declaration URLs/hash or mixed source');
            if (this.compiledDeclarationLoads >= 64) throw Error('compiled declaration acquisition limit');
            this.compiledDeclarationLoads++;
            const controller = new AbortController();
            const stop = onCemDeclarationScopeDispose(scope, () => controller.abort());
            const deadline = Math.min(this.httpResourcePolicy.timeoutMs, 15_000);
            const timer = setTimeout(() => controller.abort(new Error('compiled declaration acquisition timed out')), deadline);
            try {
                if (!Number.isFinite(deadline) || deadline <= 0) throw Error('invalid compiled declaration acquisition timeout');
                return await compiledDeclarationWork((async () => {
                    const lease = applicationNetworkLease(element);
                    const signal = lease ? AbortSignal.any([controller.signal, lease.signal]) : controller.signal;
                    const resolve = async (specifier: string) => isUrlLikeSpecifier(specifier)
                        ? new URL(specifier, base).href
                        : this.resolveModuleUrlInContext(specifier, document, context, base, undefined, 'template-import', scope);
                    const metadataUrl = await resolve(values[0]), templateUrl = await resolve(values[1]);
                    current(); controller.signal.throwIfAborted();
                    lease?.check(new URL(metadataUrl), 'GET', 'omit');
                    const metadataBytes = await readCompiledDeclarationAsset(metadataUrl, document.baseURI, 'metadata', this.httpResourcePolicy, signal);
                    const metadataJson = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(metadataBytes);
                    // Refuse a bad metadata pin before acquiring the larger executable asset.
                    await this.renderSupport(scope).admitCompiledDeclarationMetadata(metadataJson, values[2]);
                    current(); controller.signal.throwIfAborted();
                    lease?.check(new URL(templateUrl), 'GET', 'omit');
                    const templateBytes = await readCompiledDeclarationAsset(templateUrl, document.baseURI, 'template', this.httpResourcePolicy, signal);
                    lease?.current();
                    current(); controller.signal.throwIfAborted();
                    return { metadataJson, metadataHash: values[2], templateBytes };
                })(), controller.signal);
            } finally { clearTimeout(timer); stop(); controller.abort(); this.compiledDeclarationLoads--; }
        }, options, current);
    }


    registerDeclaration(declarationElement: HTMLElement, options: CemDeclarationRegistrationOptions = {}): boolean {
        if (declarationElement.isConnected) this.connectedDeclarations.add(declarationElement);
        if (this.registeredDeclarationElements.has(declarationElement)) {
            const owner = this.declarationOwners.get(declarationElement);
            if (owner) {
                try {
                    assertCemDeclarationScopeActive(owner.scope);
                    assertCemDeclarationScopeActive(owner.compiled.declarationScope);
                    if (declarationElement.ownerDocument !== owner.scope.document) {
                        this.recordDiagnostics(declarationElement, [declarationDiagnostic(
                            'cem-element.scope_document_mismatch',
                            'a retained declaration cannot move to another Document', owner.compiled.producedTag,
                        )]);
                        return false;
                    }
                    styleOwnership(owner.compiled).add(declarationElement, owner.scope);
                } catch (error) {
                    this.recordDiagnostics(declarationElement, [declarationScopeDiagnostic(error, owner.compiled.producedTag)]);
                    return false;
                }
            }
            return true;
        }

        if (['compiled-src', 'compiled-template-src', 'compiled-hash'].some(name => declarationElement.hasAttribute(name))) {
            const settled = this.registerCompiledDeclarationUrls(declarationElement, options);
            // Settlement remains observable; connectedCallback has no promise consumer.
            void settled.catch(() => undefined);
            return true;
        }

        if (!declarationElement.getAttribute('tag')?.trim()) {
            declarationElement.setAttribute('tag', deterministicAnonymousTag(declarationElement, this.scopePolicyStamp));
            declarationElement.setAttribute('data-cem-anonymous-declaration', '');
            this.anonymousDeclarationElements.add(declarationElement);
            if (declarationElement.getAttribute('src')?.trim()) {
                this.anonymousSrcPayloads.set(declarationElement, Array.from(declarationElement.childNodes).filter((node) => !isXsltParameter(node)));
            }
        }

        this.registrationOptions.set(declarationElement, options);

        const shape = analyzeDeclarationElement(declarationElement);
        if (!shape.ok || !shape.tag) {
            this.recordDiagnostics(declarationElement, shape.diagnostics);
            return false;
        }
        const declarationScope = this.scopeForDeclaration(declarationElement);
        if (!declarationScope) {
            return false;
        }
        const inheritedResourceBaseUrl =
            this.inheritedDeclarationResourceBaseUrls(declarationElement)[0] ?? declarationElement.ownerDocument.baseURI;

        if (shape.src) {
            const reference = parseSrcReference(shape.src);
            if (!reference.local) {
                // External `src="./file#tag"`: fetch, parse, and register asynchronously.
                this.registeredDeclarationElements.add(declarationElement);
                this.trackDeclarationSettlement(
                    declarationElement,
                    shape.tag,
                    this.registerExternalDeclaration(
                        declarationElement,
                        shape.tag,
                        shape.version,
                        shape.src,
                        reference,
                        declarationScope,
                    ),
                );
                return true;
            }
            const localTemplate = this.resolveLocalSrcTemplate(declarationElement, shape.src, reference, shape.tag);
            if (!localTemplate) {
                return false;
            }
            this.registeredDeclarationElements.add(declarationElement);
            this.trackDeclarationSettlement(
                declarationElement,
                shape.tag,
                this.registerResolvedDeclaration(
                    declarationElement,
                    shape.tag,
                    shape.version,
                    localTemplate,
                    shape.diagnostics,
                    declarationScope,
                    {
                        sourceRef: { kind: 'fragment', value: shape.src },
                        resolverIdentity: `document:${inheritedResourceBaseUrl}`,
                        resourceBaseUrl: inheritedResourceBaseUrl,
                    },
                ),
            );
            return true;
        }

        const template = directTemplateChildren(declarationElement)[0];
        if (!template) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.inline_template_missing',
                    'inline declarations must contain exactly one direct-child `<template>`',
                    shape.tag,
                ),
            ]);
            return false;
        }
        this.registeredDeclarationElements.add(declarationElement);
        this.trackDeclarationSettlement(
            declarationElement,
            shape.tag,
            this.registerResolvedDeclaration(
                declarationElement,
                shape.tag,
                shape.version,
                template,
                shape.diagnostics,
                declarationScope,
                {
                    sourceRef: { kind: 'inline', value: shape.tag },
                    resolverIdentity: `document:${inheritedResourceBaseUrl}`,
                    resourceBaseUrl: inheritedResourceBaseUrl,
                },
            ),
        );
        return true;
    }

    private trackDeclarationSettlement(declarationElement: HTMLElement, tag: string, settled: Promise<void>): void {
        this.declarationSettled.set(
            declarationElement,
            settled.then(() => {
                if (this.anonymousDeclarationElements.has(declarationElement)) {
                    this.ensureAnonymousInstance(declarationElement, tag);
                }
            }),
        );
    }

    private ensureAnonymousInstance(declarationElement: HTMLElement, tag: string): void {
        const existing = this.anonymousInstances.get(declarationElement);
        if (existing) {
            if (declarationElement.isConnected && existing.parentNode !== declarationElement) {
                declarationElement.append(existing);
            }
            return;
        }
        if (!declarationElement.isConnected || !declarationElement.ownerDocument.defaultView?.customElements.get(tag)) {
            return;
        }
        const instance = declarationElement.ownerDocument.createElement(tag);
        instance.setAttribute('data-cem-anonymous-instance', '');
        if (declarationElement.getAttribute('src')?.trim()) {
            for (const attribute of Array.from(declarationElement.attributes)) {
                const name = attribute.name.toLowerCase();
                if (
                    ANONYMOUS_DECLARATION_ONLY_ATTRIBUTES.has(name)
                    || name.startsWith('data-cem-')
                    || name.startsWith('on')
                ) {
                    continue;
                }
                instance.setAttribute(attribute.name, attribute.value);
            }
            instance.append(...(this.anonymousSrcPayloads.get(declarationElement) ?? []));
        }
        this.anonymousInstances.set(declarationElement, instance);
        declarationElement.append(instance);
    }

    /** Compile a resolved template, register the produced tag, and surface declaration diagnostics. */
    private async registerResolvedDeclaration(
        declarationElement: HTMLElement,
        tag: string,
        declarationVersion: string | null,
        template: HTMLTemplateElement,
        shapeDiagnostics: CemElementDiagnostic[],
        declarationScope: CemDeclarationScope,
        source: ResolvedDeclarationSource,
        pinnedDeclaration?: AdmittedCompiledDeclaration,
    ): Promise<void> {
        const registrationOptions = this.registrationOptions.get(declarationElement);
        const capabilityName = (pinnedDeclaration ? pinnedDeclaration.metadata.capability ?? ''
            : declarationElement.getAttribute('capability') ?? template.getAttribute('capability') ?? '').trim();
        if (this.domDeclarationOwners.get(declarationElement) && (capabilityName || registrationOptions?.behavior)) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic(
                'cem-element.registry_behavior_unsupported',
                'Named DOM registries require declarations without JavaScript behavior', tag)]);
            return;
        }
        if (capabilityName && registrationOptions?.behavior) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.capability_behavior_conflict',
                    `declaration tag \`${tag}\` cannot combine declarative capability \`${capabilityName}\` with host-supplied behavior`,
                    tag,
                ),
            ]);
            return Promise.resolve();
        }
        if (this.restrictedPreview && capabilityName === 'live-preview') throw new Error('cem.preview.nesting_denied');
        const capability = capabilityName
            ? CEM_DECLARATIVE_CAPABILITIES[capabilityName as CemDeclarativeCapabilityName]
            : undefined;
        if (capabilityName && !capability) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.capability_unknown',
                    `declaration tag \`${tag}\` requests unknown declarative capability \`${capabilityName}\``,
                    tag,
                ),
            ]);
            return Promise.resolve();
        }
        let payloadContract: CemRetainedPayloadContract | null;
        try {
            payloadContract = pinnedDeclaration ? freezeRetainedPayloadContract(pinnedDeclaration.metadata.payloadContract)
                : resolveRetainedPayloadContract(payloadContractHeader(declarationElement), payloadContractHeader(template));
        } catch (error) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.payload_contract_invalid',
                error instanceof Error ? error.message : 'Invalid retained payload contract', tag)]);
            return;
        }
        const compiled = compileInlineDeclaration(declarationElement, tag, template, {
            payloadContract,
            pinnedDeclaration,
            declarationTag: this.declarationTag,
            scopePolicyStamp: this.scopePolicyStamp,
            declarationVersion,
            declarationScope,
            source,
            uidSeed: this.uidSeedOption,
            uidSeedFallback: this.uidSeedFallback,
            behavior: capability?.behavior ?? registrationOptions?.behavior,
            behaviorIdentity: capability?.behaviorIdentity ?? registrationOptions?.behaviorIdentity,
        });
        this.recordDiagnostics(declarationElement, [...shapeDiagnostics, ...compiled.diagnostics]);
        if (!compiled.registrationIdentity || compiled.diagnostics.some(d => d.code === 'cem-element.link_base_invalid')
            || (compiled.mode === 'xslt' && compiled.diagnostics.some((d) => d.severity === 'error' || d.severity === 'fatal'))) {
            return Promise.resolve();
        }

        // Static module-map metadata and native resource routing must settle before `customElements.define()`
        // upgrades authored instances. This also guarantees that a wrapper context is
        // complete before its first render connects nested DCE instances.
        const requiresStaticModuleMap = compiled.mode === 'cem-ml'
            && compiled.cemMlSource !== null
            && containsModuleMapPrelude(compiled.cemMlSource);
        const requiresResourcePolicy = compiled.mode === 'cem-ml' && compiled.cemMlSource !== null
            && containsLegacyRuntimeResourceDirective(compiled.cemMlSource);
        if (requiresStaticModuleMap || requiresResourcePolicy) {
            await this.surfaceDeclarationDiagnostics(declarationElement, compiled);
        }

        if (this.domDeclarationOwners.get(declarationElement)
            && !this.declarationVisibleAt(declarationElement, declarationElement)) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.registry_unavailable',
                'The declaration registry changed during registration', tag)]);
            return;
        }

        const existing = this.declarationsByDocument.get(declarationElement.ownerDocument)?.get(tag);
        if (existing && this.domDeclarationOwners.get(existing.declarationElement)
            !== this.domDeclarationOwners.get(declarationElement)) {
            this.recordDiagnostics(declarationElement, [declarationDiagnostic('cem-element.browser_tag_collision',
                'A produced tag cannot be registered by two DOM registry owners', tag)]);
            return;
        }

        let logicalLookup;
        try {
            logicalLookup = lookupCemDeclarationScopeRegistration<CompiledDeclaration>(declarationScope, tag);
        } catch (error) {
            this.recordDiagnostics(declarationElement, [declarationScopeDiagnostic(error, tag)]);
            return Promise.resolve();
        }

        const registry = declarationElement.ownerDocument.defaultView?.customElements;
        const browserLookup = inspectBrowserTagRegistration(registry?.get(tag));
        const decision = analyzeDeclarationRegistration({
            tag,
            registrationIdentity: compiled.registrationIdentity,
            sameScope: logicalLookup.sameScope,
            sameScopeRemount: logicalLookup.sameScope
                ? styleOwnership(logicalLookup.sameScope.declaration).canRemount(declarationScope) : false,
            inherited: logicalLookup.inherited,
            browser: browserLookup?.registration,
        });
        if (decision.action === 'reject') {
            this.recordDiagnostics(declarationElement, decision.diagnostics);
            return Promise.resolve();
        }

        let effectiveDeclaration = compiled;
        if (decision.action === 'reuse-same-scope') {
            effectiveDeclaration = logicalLookup.sameScope?.declaration ?? compiled;
        } else if (decision.action === 'reuse-inherited') {
            effectiveDeclaration = logicalLookup.inherited?.declaration ?? compiled;
        } else if (decision.action === 'reuse-browser-tag') {
            effectiveDeclaration = browserLookup?.declaration ?? compiled;
        }

        try {
            assertCemDeclarationScopeActive(effectiveDeclaration.declarationScope);
        } catch (error) {
            this.recordDiagnostics(declarationElement, [declarationScopeDiagnostic(error, tag)]);
            return;
        }

        if (decision.action === 'define-browser-tag' && !this.validateGeneratedDeclarationIds(compiled)) {
            return Promise.resolve();
        }

        const scopeRegistration = {
            registrationIdentity: compiled.registrationIdentity,
            declaration: effectiveDeclaration,
        };
        try {
            if (decision.action !== 'reuse-same-scope') {
                bindCemDeclarationScopeRegistration(declarationScope, tag, scopeRegistration);
            }
        } catch (error) {
            this.recordDiagnostics(declarationElement, [declarationScopeDiagnostic(error, tag)]);
            return Promise.resolve();
        }
        const documentDeclarations = this.declarationsForDocument(declarationElement.ownerDocument);
        documentDeclarations.set(tag, effectiveDeclaration);
        styleOwnership(effectiveDeclaration).add(declarationElement, declarationScope,
            this.connectedDeclarations.has(declarationElement));
        this.declarationOwners.set(declarationElement, { compiled: effectiveDeclaration, scope: declarationScope });

        if (decision.action === 'define-browser-tag' && !this.defineProducedElement(declarationElement, compiled)) {
            try {
                unbindCemDeclarationScopeRegistration(declarationScope, tag, scopeRegistration);
            } catch {
                // A host may dispose the scope during synchronous custom-element upgrade.
            }
            if (documentDeclarations.get(tag) === effectiveDeclaration) {
                documentDeclarations.delete(tag);
            }
            this.releaseGeneratedDeclarationIds(compiled);
            styleOwnership(effectiveDeclaration).remove(declarationElement);
            this.declarationOwners.delete(declarationElement);
            return Promise.resolve();
        }
        this.installDeclarationStylesheets(effectiveDeclaration);

        if (this.retainedStylesheets && effectiveDeclaration.mode !== 'xslt') {
            const document = declarationElement.ownerDocument;
            const needsModuleProof = hasStaticTemplateImport(effectiveDeclaration.cemMlSource ?? '')
                && (effectiveDeclaration.declarationElement.hasAttribute(SSR_MODULES_RECEIPT)
                    || document.readyState === 'loading'
                    || Array.from(document.getElementsByTagName(tag)).some(host =>
                        directDataIslands(host).some(island => island.hasAttribute(NATIVE_SSR_PROFILE_ATTR))));
            // A declaration-level preload would bypass the SSR consumer's grants.
            if (needsModuleProof) return;
            return this.prepareRetainedStylesheets(effectiveDeclaration);
        }

        if (effectiveDeclaration.mode === 'dom') {
            return this.ensureDomStylesheets(effectiveDeclaration).then(() => {
                if (declarationElement !== effectiveDeclaration.declarationElement) {
                    this.recordDiagnostics(declarationElement, effectiveDeclaration.diagnostics);
                }
            });
        }

        // Preserve established synchronous browser registration for ordinary CEM-ML
        // declarations; their best-effort diagnostics/stylesheets can settle afterward.
        if (
            effectiveDeclaration === compiled
            && compiled.mode === 'cem-ml'
            && compiled.cemMlSource !== null
            && !requiresStaticModuleMap
        ) {
            return this.surfaceDeclarationDiagnostics(declarationElement, compiled);
        }
        return Promise.resolve();
    }

    /**
     * Load and register an external `src` declaration: fetch the referenced document
     * (through the host loader / module-map resolver), then use either the full loaded
     * document (`src="./file.html"`) or the referenced subtree (`src="./file.html#id"`)
     * as the declaration template.
     */
    private async registerExternalDeclaration(
        declarationElement: HTMLElement,
        tag: string,
        declarationVersion: string | null,
        src: string,
        reference: SrcReference,
        declarationScope: CemDeclarationScope,
    ): Promise<void> {
        const ownerDocument = declarationElement.ownerDocument;
        let raw = declarationElement.getAttribute(SSR_DECLARATION_RECEIPT);
        if (ownerDocument.defaultView && ownerDocument.readyState === 'loading' && declarationElement.isConnected
            && reference.id === tag && declarationVersion) {
            // A registry stub can connect before the parser reaches its SSR hosts.
            await new Promise<void>(resolve => ownerDocument.addEventListener('DOMContentLoaded', () => resolve(), { once: true }));
            if (declarationElement.ownerDocument !== ownerDocument || !declarationElement.isConnected
                || declarationScope.disposed || analyzeDeclarationElement(declarationElement).src !== src) {
                this.registeredDeclarationElements.delete(declarationElement);
                return;
            }
            raw = declarationElement.getAttribute(SSR_DECLARATION_RECEIPT);
        }
        if (raw === null) {
            const hosts = Array.from(ownerDocument.getElementsByTagName(tag)).filter(host =>
                directDataIslands(host).some(island => island.hasAttribute(NATIVE_SSR_PROFILE_ATTR)));
            if (hosts.length) {
                const code = 'cem-element.hydration_native_refused';
                const message = 'cem.ssr.resume_declaration_receipt_missing';
                this.recordDiagnostics(declarationElement, [declarationDiagnostic(code, message, tag)]);
                for (const host of hosts) this.recordDiagnostics(host, [renderDiagnostic(code, message, tag)]);
                return;
            }
        }
        if (raw !== null) {
            const controller = new AbortController();
            const release = onCemDeclarationScopeDispose(declarationScope, () => controller.abort());
            try {
                const document = ownerDocument;
                const scope = declarationElement.getAttribute('scope') ?? undefined;
                const base = document.baseURI;
                const receipt = readSsrSourceReceipt(raw, 64 * 1024);
                if (reference.id !== tag || !declarationVersion
                    || new URL(reference.path, document.baseURI).href !== receipt.url) {
                    throw new Error('cem.ssr.resume_declaration_resource');
                }
                const consumers = [...document.getElementsByTagName(tag)].filter(host =>
                    this.matchesSsrDeclarationRegistry(declarationElement, host)
                    && directDataIslands(host).some(island => island.hasAttribute(NATIVE_SSR_PROFILE_ATTR)));
                let authority: ApplicationModuleAuthority | undefined;
                let authorizedConsumer: Element | undefined;
                let transport: SsrNetworkLease | null = null;
                for (const consumer of consumers) {
                    try {
                        const candidate = applicationModuleAuthority(declarationElement, consumer);
                        const lease = candidate.transport();
                        lease?.check(new URL(receipt.url), 'GET', 'omit');
                        authority = candidate;
                        authorizedConsumer = consumer;
                        transport = lease;
                        break;
                    } catch { /* A denied consumer cannot confer authority on another host. */ }
                }
                if (!authority || !authorizedConsumer) throw new Error('cem.ssr.resume_resource_authority');
                const { bytes } = await fetchSsrSource(document, receipt, ['text/html', 'application/xhtml+xml'],
                    this.ssrCrossOriginReads, controller.signal, transport ? [transport] : []);
                const source = await this.renderSupport(declarationScope).verifyCanonicalSsrSource(
                    raw, bytes, tag, declarationVersion, scope);
                authority.current();
                assertCemDeclarationScopeActive(declarationScope);
                if (declarationElement.ownerDocument !== document || !declarationElement.isConnected
                    || declarationElement.getAttribute(SSR_DECLARATION_RECEIPT) !== raw
                    || declarationElement.getAttribute('src') !== src
                    || declarationElement.getAttribute('tag') !== tag
                    || !this.matchesSsrDeclarationRegistry(declarationElement, authorizedConsumer)
                    || declarationElement.getAttribute('version') !== declarationVersion
                    || (declarationElement.getAttribute('scope') ?? undefined) !== scope
                    || new URL(reference.path, document.baseURI).href !== receipt.url
                    || !analyzeDeclarationElement(declarationElement).ok) {
                    throw new Error('cem.ssr.resume_stale_declaration');
                }
                const template = document.createElement('template');
                template.setAttribute('type', 'text/cem-ml');
                template.id = tag;
                template.content.textContent = source;
                this.verifiedSsrDeclarations.set(declarationElement, { receipt: raw, source, src, base, scope });
                await this.registerResolvedDeclaration(declarationElement, tag, declarationVersion, template, [], declarationScope, {
                    sourceRef: { kind: 'url', value: `${receipt.url}#${tag}` },
                    resolverIdentity: `ssr-resource:${receipt.hash}`,
                    resourceBaseUrl: receipt.url,
                    contentType: receipt.contentType,
                });
            } catch (error) {
                this.verifiedSsrDeclarations.delete(declarationElement);
                this.registeredDeclarationElements.delete(declarationElement);
                this.recordDiagnostics(declarationElement, [declarationDiagnostic(
                    'cem-element.hydration_native_refused',
                    error instanceof Error ? error.message : String(error), tag,
                )]);
            } finally {
                release();
            }
            return;
        }
        let loaded: LoadedSrcDocument;
        try {
            loaded = await this.loadSrcDocumentParsed(declarationElement, reference.path);
        } catch (error) {
            // A failed acquisition is settled, not registered. A later explicit
            // registration or reconnect must retry through the usual scope checks.
            this.registeredDeclarationElements.delete(declarationElement);
            const code =
                error instanceof ExternalDeclarationSourceError
                    ? error.code
                    : 'cem-element.src_load_failed';
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    code,
                    `loading \`${src}\` failed: ${error instanceof Error ? error.message : String(error)}`,
                    tag,
                ),
            ]);
            return;
        }
        if (loaded.kind === 'xslt' && reference.id.length > 0) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.src_xslt_invalid',
                    `standalone XSLT declaration source \`${src}\` must reference the complete stylesheet document`,
                    tag,
                ),
            ]);
            return;
        }
        const document = loaded.document;
        const sourceTemplate =
            reference.id.length > 0
                ? templateFromTarget(document.getElementById(reference.id), declarationElement.ownerDocument, this.declarationTag)
                : templateFromDocument(document, declarationElement.ownerDocument);
        if (!sourceTemplate) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.src_target_missing',
                    reference.id.length > 0
                        ? `external \`src\` reference \`${src}\` did not resolve to a template or subtree for \`#${reference.id}\``
                        : `external \`src\` reference \`${src}\` did not resolve to a usable document template`,
                    tag,
                ),
            ]);
            return;
        }
        let resourceBaseUrl = loaded.source.resourceBaseUrl;
        if (loaded.kind !== 'xslt' && reference.id.length > 0) {
            const bases: string[] = [];
            const target = document.getElementById(reference.id);
            // Metadata belongs to the selected source, before template cloning.
            const selected = target?.localName === 'template' ? target
                : target ? directTemplateChildren(target)[0] ?? target : null;
            for (let element: Element | null = selected; element; element = element.parentElement) {
                const base = element.getAttribute('xml:base');
                if (base !== null) bases.unshift(base);
            }
            if (bases.length) {
                try {
                    resourceBaseUrl = await this.renderSupport(declarationScope).resolveDeclarationResourceBase(resourceBaseUrl, bases);
                } catch (error) {
                    this.recordDiagnostics(declarationElement, [declarationDiagnostic(
                        'cem-element.src_base_invalid',
                        `invalid source base for \`${src}\`: ${String(error)}`, tag,
                    )]);
                    return;
                }
            }
        }
        await this.registerResolvedDeclaration(declarationElement, tag, declarationVersion, sourceTemplate, [], declarationScope, {
            ...loaded.source,
            resourceBaseUrl,
            ...(loaded.kind === 'xslt'
                ? {
                      templateLanguage: 'xslt' as const,
                      templateSource: loaded.sourceText,
                  }
                : {}),
            sourceRef: {
                kind: loaded.source.sourceRef.kind,
                value:
                    reference.id.length > 0
                        ? `${loaded.source.sourceRef.value}#${reference.id}`
                        : loaded.source.sourceRef.value,
            },
        });
    }

    /** Resolve a same-document `src="#id"` reference to its `<template>`, or diagnose a miss. */
    private resolveLocalSrcTemplate(
        declarationElement: HTMLElement,
        src: string,
        reference: SrcReference,
        tag: string,
    ): HTMLTemplateElement | undefined {
        const template = templateFromTarget(
            declarationElement.ownerDocument.getElementById(reference.id),
            declarationElement.ownerDocument,
            this.declarationTag,
        );
        if (!template) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.src_local_target_missing',
                    `local \`src\` reference \`${src}\` did not resolve to a same-document template or subtree`,
                    tag,
                ),
            ]);
        }
        return template;
    }

    /** Fetch + parse the document an external `src` references, cached per declaring document and path. */
    private loadSrcDocumentParsed(declarationElement: HTMLElement, path: string): Promise<LoadedSrcDocument> {
        const baseDocument = declarationElement.ownerDocument;
        const inheritedBaseUrls = this.inheritedDeclarationResourceBaseUrls(declarationElement);
        const moduleContext = isUrlLikeSpecifier(path)
            ? undefined
            : this.moduleUrlContextForNode(declarationElement) ?? this.moduleUrlRoot(baseDocument).context;
        let requestPaths = Array.from(
            new Set([...inheritedBaseUrls.map((baseUrl) => resolveNestedDeclarationSrc(path, baseUrl)), path]),
        );
        const key = `${inheritedBaseUrls.join('\n') || baseDocument.baseURI}\n${moduleContext?.identity ?? ''}\n${path}`;
        const lease = applicationNetworkLease(declarationElement);
        const cached = !lease && this.srcDocuments.get(key);
        if (cached) {
            return cached;
        }
        const parsed = (async () => {
            if (moduleContext) {
                try {
                    const resolved = new URL(await this.resolveModuleUrlInContext(
                        path, baseDocument, moduleContext, moduleContext.baseUrl, undefined, 'template-import',
                    ));
                    // The authored fragment was already split by parseSrcReference.
                    resolved.hash = '';
                    requestPaths = [resolved.href];
                } catch (error) {
                    // Preserve legacy host-loader mappings and unprefixed relative filenames.
                    // Explicit resolver errors and native policy/block failures must not fall back.
                    if (
                        this.resolveScopedModuleUrlOption || this.resolveModuleUrlOption
                        || !(error instanceof CemModuleUrlResolutionError)
                        || error.failure.reason !== 'unresolved'
                        || (path.startsWith('@') && !this.loadSrcDocumentOption)
                    ) throw error;
                }
            }
            let loadedPath = path;
            let loaded: string | CemSrcDocumentLoadResult | undefined;
            let loadError: unknown;
            for (const candidate of requestPaths) {
                try {
                    loaded = await this.loadSrcDocument(candidate, baseDocument, lease);
                    loadedPath = candidate;
                    break;
                } catch (error) {
                    loadError = error;
                }
            }
            if (loaded === undefined) {
                throw loadError;
            }
            const result =
                typeof loaded === 'string' ? fallbackSrcDocumentLoadResult(loadedPath, baseDocument, loaded) : loaded;
            const sourceText = typeof loaded === 'string' ? loaded : await readTextStream(loaded.body);
            lease?.current();
            const format = analyzeExternalDeclarationSourceFormat({
                specifier: result.resolvedUrl || loadedPath,
                contentType: result.contentType,
            });
            if (format.kind === 'invalid') {
                throw new ExternalDeclarationSourceError(
                    format.diagnosticCode ?? 'cem-element.src_content_type_mismatch',
                    format.message ?? `external declaration source \`${loadedPath}\` has an unsupported content type`,
                );
            }
            const document = new DOMParser().parseFromString(
                sourceText,
                format.kind === 'xslt' ? 'application/xml' : 'text/html',
            );
            if (format.kind === 'xslt') {
                validateStandaloneXsltDocument(document, loadedPath);
            }
            return {
                document,
                source: srcDocumentSource(loadedPath, baseDocument, result),
                sourceText,
                kind: format.kind,
            };
        })();
        if (lease) return parsed;
        this.srcDocuments.set(key, parsed);
        void parsed.catch(() => {
            // Share pending work and retain successes; do not cache failures.
            if (this.srcDocuments.get(key) === parsed) this.srcDocuments.delete(key);
        });
        return parsed;
    }

    private inheritedDeclarationResourceBaseUrls(declarationElement: HTMLElement): string[] {
        const bases: string[] = [];
        for (let ancestor = declarationElement.parentElement; ancestor; ancestor = ancestor.parentElement) {
            const declaration = this.declarationForInstance(ancestor);
            if (declaration && !bases.includes(declaration.resourceBaseUrl)) {
                bases.push(declaration.resourceBaseUrl);
            }
        }
        return bases;
    }

    private async loadSrcDocument(path: string, baseDocument: Document, lease: ReturnType<typeof applicationNetworkLease>): Promise<string | CemSrcDocumentLoadResult> {
        if (lease) {
            const url = new URL(path, baseDocument.baseURI).href;
            const result = await defaultLoadHttpResource({ authoredUrl: path, baseUrl: baseDocument.baseURI, resolvedUrl: url,
                method: 'GET', headers: {}, signal: lease.signal, policy: this.httpResourcePolicy,
                resolverIdentity: 'application', contextIdentity: 'declaration', resourcePolicyStamp: this.scopePolicyStamp }, lease, this.applicationHttpHop);
            return { resolvedUrl: result.response.url, body: result.body, contentType: result.response.contentType ?? undefined,
                resolverIdentity: 'application' };
        }
        return this.loadSrcDocumentOption
            ? this.loadSrcDocumentOption(path, baseDocument)
            : defaultLoadSrcDocument(path, baseDocument);
    }

    diagnosticsFor(target: object): readonly CemElementDiagnostic[] {
        return this.diagnostics.get(target) ?? [];
    }

    /**
     * Resolves once a declaration's asynchronous parse diagnostics (from the cem_ql WASM
     * compile or DOM stylesheet adoption) have been recorded, including retained
     * source registration when enabled. DOM declarations
     * without styles retain immediate settlement.
     */
    whenDeclarationSettled(declaration: object): Promise<void> {
        return this.declarationSettled.get(declaration) ?? Promise.resolve();
    }

    private async surfaceDeclarationDiagnostics(
        declarationElement: HTMLElement,
        compiled: CompiledDeclaration,
    ): Promise<void> {
        if (compiled.pinnedDeclaration) return;
        try {
            const result = await this.renderSupport(compiled.declarationScope).compileCemMlTemplate(compiled.cemMlSource ?? '');
            if (!compiled.moduleClosureReady) compiled.stylesheets = result.stylesheets;
            compiled.moduleMap = result.moduleMap;
            compiled.legacyRuntimeResources = result.legacyRuntimeResources;
            compiled.stylesheetsReady = true;
            this.installDeclarationStylesheets(compiled);
            if (result.diagnostics.length > 0) {
                this.recordDiagnostics(
                    declarationElement,
                    result.diagnostics.map((diagnostic) =>
                        declarationRuntimeSupportDiagnostic(diagnostic, compiled.producedTag),
                    ),
                );
            }
        } catch {
            // WASM unavailable — declaration diagnostics are best-effort.
        }
    }

    snapshotInstance(instance: HTMLElement): DataIslandSnapshot {
        const declaration = this.declarationForInstance(instance);
        if (!declaration) {
            throw new Error(`No <${this.declarationTag}> declaration registered for <${instance.localName}>`);
        }
        const island = this.ensureDataIsland(instance);
        return this.createSnapshot(instance, declaration, island);
    }

    /** Inspect current lifecycle state without allocating a new render revision. */
    readInstanceSnapshot(instance: HTMLElement): DataIslandSnapshot {
        const declaration = this.declarationForInstance(instance);
        if (!declaration) throw new Error(`No declaration registered for <${instance.localName}>`);
        const island = this.ensureDataIsland(instance);
        return this.snapshotFromCapturedForms(instance, declaration, island, String(this.dataRevisions.get(instance) ?? 0),
            this.instanceStates.get(instance), this.captureRenderedForms(instance), false);
    }

    /** Read the effective declaration version without reserving a property on the produced element. */
    declarationVersionFor(instance: HTMLElement): string | null {
        return this.declarationForInstance(instance)?.declarationVersion ?? null;
    }

    /** Whether this runtime can resolve an active declaration for a produced host. */
    hasDeclarationFor(instance: HTMLElement): boolean {
        const declaration = this.declarationForInstance(instance);
        return !!declaration && !declaration.declarationScope.disposed;
    }

    renderedSuggestionsFor(instance: HTMLElement): CemRenderedSuggestions | undefined {
        const prepared = this.committedSuggestionRows.get(instance);
        return prepared?.current() ? prepared : undefined;
    }

    /** Trusted capability hook. A serialized declaration cannot manufacture this authority. */
    suggestionsControllerInputsFor(instance: HTMLElement): CemSuggestionsControllerOptions | undefined {
        return this.suggestionsControllerInputsOption?.(instance, this.checkpointPublicationFor(instance) ? this.readInstanceSnapshot(instance) : this.snapshotInstance(instance));
    }

    /** Explicit host policy. Disabling synchronously revokes affected local controllers and claims. */
    setLocalSuggestionsEnabled(enabled: boolean): void {
        if (typeof enabled !== 'boolean') throw new TypeError('Local suggestions authorization must be boolean');
        this.localSuggestionsEnabled = enabled;
        for (const instance of this.localSuggestionsInstances) refreshCemSuggestionsAuthorization(instance);
    }

    /** Shared capability boundary; author markup cannot acquire a native processing owner. */
    localSuggestionsEnvironmentFor(instance: HTMLElement): CemLocalSuggestionsEnvironment | undefined {
        const compiled = this.declarationForInstance(instance);
        if (!compiled || !instance.isConnected) return undefined;
        this.localSuggestionsInstances.add(instance);
        if (!this.localSuggestionsEnabled || compiled.mode !== 'cem-ml' || compiled.declarationScope.disposed) return undefined;
        const payload = directIslandSection(this.ensureDataIsland(instance), DATA_ISLAND_SECTIONS.payload);
        const optionsSources = [...(payload?.children ?? [])].filter(child => child.getAttribute('slot') === 'options');
        return { snapshot: this.checkpointPublicationFor(instance) ? this.readInstanceSnapshot(instance) : this.snapshotInstance(instance), owner: this.processingHost(compiled), limits: this.nativeValueLimits, optionsSources, labelSources: [...(payload?.children ?? [])].filter(child => ['option', 'group-label'].includes(child.getAttribute('slot') ?? '')), sourceRoot: payload ?? undefined,
            ownsEditor: editor => this.initializedInstances.has(editor) && !!this.declarationForInstance(editor),
            current: () => this.localSuggestionsEnabled && instance.isConnected && !compiled.declarationScope.disposed
                && this.declarationForInstance(instance) === compiled,
        };
    }

    /** Check original inert source identity without importing another producer's output. */
    localSuggestionsSourceCurrent(instance: HTMLElement, source: HTMLTemplateElement | undefined, labels: readonly HTMLTemplateElement[] = []): boolean {
        const payload = directIslandSection(this.ensureDataIsland(instance), DATA_ISLAND_SECTIONS.payload);
        const sources = [...(payload?.children ?? [])].filter(child => child.getAttribute('slot') === 'options');
        const currentLabels = [...(payload?.children ?? [])].filter(child => ['option', 'group-label'].includes(child.getAttribute('slot') ?? ''));
        return currentLabels.length === labels.length && currentLabels.every((label, i) => label === labels[i])
            && (source ? sources.length === 1 && sources[0] === source : sources.length === 0);
    }

    /** Refresh host-owned reference readiness/authority without changing authored attributes. */
    refreshElementReferences(instance: HTMLElement): boolean {
        const compiled = this.declarationForInstance(instance);
        if (!(this.elementReferenceInputsOption || this.nativeSuggestionsInputsOption || this.localSuggestionsEnabled) || !compiled || compiled.declarationScope.disposed || !instance.isConnected || !this.initializedInstances.has(instance)) return false;
        this.renderInstance(instance, compiled);
        return true;
    }

    /** Update serializable instance slices from an opt-in browser behavior adapter. */
    setInstanceSlices(
        instance: HTMLElement,
        values: Readonly<Record<string, unknown>>,
        options: { render?: boolean } = {},
    ): boolean {
        const compiled = this.declarationForInstance(instance);
        if (!compiled) {
            throw new Error(`No <${this.declarationTag}> declaration registered for <${instance.localName}>`);
        }
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        let changed = false;
        if (this.nativeSuggestionsBindings.has(instance) && Object.hasOwn(values, 'suggestions')) throw new Error('Native suggestions slice is reserved');
        for (const [name, value] of Object.entries(values)) {
            if (!resourceValuesEqual(state.slices[name], value)) {
                state.slices[name] = value;
                changed = true;
            }
        }
        if (changed) this.checkpointOwners.get(instance)?.owner.invalidate();
        if (changed && options.render === false && this.checkpointPublicationFor(instance) && [CEM_PLAINTEXT_EDITOR_CAPABILITY, CEM_FORM_CONTROL_CAPABILITY].includes(compiled.behavior!)) {
            // Native text edits normally avoid template work. An opted-in
            // checkpoint needs a fresh acknowledged revision of those slices.
            queueMicrotask(() => { if (instance.isConnected && !compiled.declarationScope.disposed) this.renderInstance(instance, compiled); });
        }
        if (changed && options.render !== false && instance.isConnected) {
            this.renderInstance(instance, compiled);
        }
        return changed;
    }

    /** Shared editor presentation follows the actual processing host/generation. */
    private async highlightEditorSource(instance: HTMLElement, source: string, contentType: string, parent: AbortSignal) {
        const compiled = this.declarationForInstance(instance);
        if (!compiled || parent.aborted || !instance.isConnected) throw new Error('cem.source_highlight.stale');
        const host = this.processingHost(compiled), client = host.checkpointClient;
        const generation = client && nativeCheckpointIdentity(client);
        if (!host.highlight || !client || !generation) throw new Error('cem.source_highlight.unavailable');
        nativeCheckpointAssertAdmission(client);
        const controller = new AbortController(); let done = false;
        let stop = () => undefined as void, stopScope = () => undefined as void;
        const cancel = () => controller.abort();
        const job = host.highlight({ source, contentType, scopePolicyStamp: this.scopePolicyStamp });
        const timer = setTimeout(cancel, 5000);
        const aborted = new Promise<never>((_, reject) => controller.signal.addEventListener('abort', () => {
            clearTimeout(timer); stop(); stopScope(); parent.removeEventListener('abort', cancel);
            if (!done) void host.cancel({ targetJobId: job.jobId, reason: 'superseded' }).result.catch(() => undefined);
            reject(new Error('cem.source_highlight.cancelled'));
        }, { once: true }));
        const pending = Promise.race([job.result, aborted]);
        try {
            parent.addEventListener('abort', cancel, { once: true });
            stopScope = onCemDeclarationScopeDispose(compiled.declarationScope, cancel);
            stop = nativeCheckpointSubscribe(client, () => {
                try { nativeCheckpointAssertAdmission(client); if (nativeCheckpointIdentity(client) !== generation) cancel(); } catch { cancel(); }
            });
            if (controller.signal.aborted) { stop(); stopScope(); }
            if (parent.aborted) cancel();
            const result = await pending; done = true; clearTimeout(timer);
            if (controller.signal.aborted || !instance.isConnected || this.declarationForInstance(instance) !== compiled
                || this.processingHost(compiled) !== host || nativeCheckpointIdentity(client) !== generation) throw new Error('cem.source_highlight.stale');
            return { ...result, signal: controller.signal };
        } catch (error) { controller.abort(); await pending.catch(() => undefined); throw error; }
    }

    private behaviorContext(instance: HTMLElement): CemProducedElementBehaviorContext {
        return {
            payloadContract: this.declarationForInstance(instance)?.payloadContract ?? null,
            runtime: this,
            resumed: this.hydrationSnapshots.has(instance),
            internals: this.elementInternals.get(instance) ?? null,
            highlightSource: (source, contentType, signal) => this.highlightEditorSource(instance, source, contentType, signal),
            readNativeStrings: (value, attribute) => {
                const compiled = this.declarationForInstance(instance);
                if (!compiled || compiled.declarationScope.disposed) throw Error('Native selection owner is no longer active');
                return this.renderSupport(compiled.declarationScope).readStringSequence(value, attribute, this.nativeValueLimits);
            },
            snapshot: () => this.readInstanceSnapshot(instance),
            setSlices: (values, options) => this.setInstanceSlices(instance, values, options),
            requestRender: () => {
                const compiled = this.declarationForInstance(instance);
                if (compiled && instance.isConnected) {
                    this.renderInstance(instance, compiled);
                }
            },
        };
    }

    private checkRenderedControl(instance: HTMLElement, compiled: CompiledDeclaration): void {
        const code = 'cem.command.conflicting-binding';
        const conflict = instance.hasAttribute('command') && instance.hasAttribute('command-id') &&
            !!instance.querySelector(':scope > button[part~="control"]');
        const previous = this.diagnostics.get(instance);
        if (conflict && !previous?.some(d => d.code === code)) {
            this.recordDiagnostics(instance, [instanceDiagnostic(code, 'Choose one command binding per control.', compiled.producedTag, 'error')]);
        } else if (!conflict && previous?.some(d => d.code === code)) {
            this.diagnostics.set(instance, previous.filter(d => d.code !== code));
        }
        this.monitorControlNames(instance, compiled);
    }

    private monitorControlNames(instance: HTMLElement, compiled: CompiledDeclaration): void {
        if (compiled.declarationScope.disposed || this.controlNameChecks.has(instance) || !instance.querySelector(':scope > :is(button,a)[part~="control"]')) return;
        const code = 'cem.component.accessible_name_missing';
        const dispose = watchCemControlNames(instance, async () => {
            await this.whenRenderSettled(instance);
            const visited = new Set<HTMLElement>();
            for (;;) {
                const children = [...instance.querySelectorAll<HTMLElement>('*')].filter(child => !visited.has(child) && !!this.declarationForInstance(child));
                if (!children.length) break;
                children.forEach(child => visited.add(child));
                await Promise.all(children.map(child => this.whenRenderSettled(child)));
            }
        }, missing => {
            const previous = this.diagnosticsFor(instance);
            if (previous.some(item => item.code === code) === missing) return;
            if (!missing) { this.diagnostics.set(instance, previous.filter(item => item.code !== code)); return; }
            const diagnostic: CemElementDiagnostic = { code, severity: 'warning', source: 'instance', tag: compiled.producedTag,
                message: 'Native control requires a non-empty accessible name; provide a label, naming reference or visible text.' };
            this.recordDiagnostics(instance, [diagnostic]);
            instance.dispatchEvent(new CustomEvent('cem-error', { bubbles: true, composed: true, detail: diagnostic }));
        });
        let stopScope: () => void = () => undefined;
        const stop = () => { dispose(); stopScope(); this.controlNameChecks.delete(instance); };
        this.controlNameChecks.set(instance, stop);
        stopScope = onCemDeclarationScopeDispose(compiled.declarationScope, stop);
    }

    private defineProducedElement(declarationElement: HTMLElement, compiled: CompiledDeclaration): boolean {
        const registry = declarationElement.ownerDocument.defaultView?.customElements;
        const baseElement = declarationElement.ownerDocument.defaultView?.HTMLElement;
        if (!registry || !baseElement) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.registry_unavailable',
                    'customElements registry is unavailable for this declaration document',
                    compiled.producedTag,
                ),
            ]);
            return false;
        }

        if (registry.get(compiled.producedTag)) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.browser_tag_collision',
                    `custom element \`${compiled.producedTag}\` acquired an incompatible document-global definition before registration committed`,
                    compiled.producedTag,
                ),
            ]);
            return false;
        }
        if (!compiled.registrationIdentity) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.registration_identity_missing',
                    `custom element \`${compiled.producedTag}\` has no stable registration identity`,
                    compiled.producedTag,
                ),
            ]);
            return false;
        }

        const chooseDeclaration = this.declarationForInstance.bind(this);
        const connectProducedInstance = (host: HTMLElement) => {
            const selected = chooseDeclaration(host);
            if (selected) this.connectProducedInstance(host, selected);
            else {
                const serialized = directDataIslands(host).some(island => island.hasAttribute(NATIVE_SSR_PROFILE_ATTR));
                this.recordDiagnostics(host, [renderDiagnostic(
                    serialized ? 'cem-element.hydration_native_refused' : 'cem-element.registry_unavailable',
                    'The declaration is outside the host registry lineage', host.localName)]);
            }
        };
        const disconnectProducedInstance = this.disconnectProducedInstance.bind(this);
        const behaviorContext = this.behaviorContext.bind(this);
        const internals = this.elementInternals;
        // No `observedAttributes`/`attributeChangedCallback`: the declared-attribute list
        // is only known after the async WASM compile, but `observedAttributes` is read once
        // at definition time. Instead a per-instance MutationObserver (set up on connect)
        // watches every host attribute and schedules an async re-render — see
        // `observeInstance`. This keeps the element defined synchronously and observes
        // attributes the synchronous path could not have known.
        class ProducedCemElement extends baseElement {
            static formAssociated = compiled.behavior?.formAssociated ?? false;

            get [CEM_RESOURCE_BASE_URL](): string {
                return chooseDeclaration(this)?.resourceBaseUrl ?? this.ownerDocument.baseURI;
            }

            constructor() {
                super();
                const registeredConstructor = this.ownerDocument.defaultView?.customElements.get(compiled.producedTag);
                if (
                    ProducedCemElement.formAssociated &&
                    registeredConstructor === ProducedCemElement &&
                    typeof this.attachInternals === 'function'
                ) {
                    internals.set(this, this.attachInternals());
                }
                compiled.behavior?.constructed?.(this, behaviorContext(this));
            }

            connectedCallback(): void {
                if (!isRenderOrderMove(this)) connectProducedInstance(this);
            }

            disconnectedCallback(): void {
                if (!isRenderOrderMove(this)) disconnectProducedInstance(this);
            }

            connectedMoveCallback(): void {
                // Internal sibling reorders keep their live owners. Other moves
                // reacquire ancestor/module context through the ordinary lifecycle.
                if (!isRenderOrderMove(this)) {
                    disconnectProducedInstance(this);
                    connectProducedInstance(this);
                }
            }

            formDisabledCallback(disabled: boolean): void {
                compiled.behavior?.formDisabled?.(this, disabled, behaviorContext(this));
            }

            formResetCallback(): void {
                compiled.behavior?.formReset?.(this, behaviorContext(this));
            }

            formStateRestoreCallback(state: File | FormData | string | null, mode: 'restore' | 'autocomplete'): void {
                compiled.behavior?.formStateRestore?.(this, state, mode, behaviorContext(this));
            }
        }

        Object.defineProperty(ProducedCemElement, CEM_BROWSER_REGISTRATION_MARKER, {
            value: Object.freeze({
                contract: 'cem-browser-registration-v1',
                registrationIdentity: compiled.registrationIdentity,
                declaration: compiled,
            } satisfies CemBrowserRegistrationMarker),
        });
        try {
            registry.define(compiled.producedTag, ProducedCemElement);
            return true;
        } catch (error) {
            this.recordDiagnostics(declarationElement, [
                declarationDiagnostic(
                    'cem-element.browser_define_failed',
                    `defining custom element \`${compiled.producedTag}\` failed: ${error instanceof Error ? error.message : String(error)}`,
                    compiled.producedTag,
                ),
            ]);
            return false;
        }
    }

    /** Stage scalar draft slices for a new app owner. Provider values and event payloads are reacquired. */
    async prepareOffloadedProviderControl(instance: HTMLElement, boundary: Element,
        source: CemOffloadedOwnerSnapshot, draftSlices: readonly string[]): Promise<void> {
        const owner = applicationResources(boundary);
        const compiled = this.declarationForInstance(instance);
        const fresh = () => owner?.live() && owner.executionEpoch().signal.aborted && !instance.isConnected &&
            !this.instanceStates.has(instance) && !this.recreatedProviderControls.has(instance) &&
            this.declarationForInstance(instance) === compiled && !compiled?.declarationScope.disposed;
        const refuse = () => new Error('cem.checkpoint.offload.provider-control');
        if (boundary.localName !== 'cem-application' || boundary.ownerDocument !== instance.ownerDocument ||
            !owner || !compiled || compiled.behavior || !fresh() || instance.childNodes.length ||
            source.island.length > 1024 * 1024 || draftSlices.length > 64) throw refuse();
        const wrapper = instance.ownerDocument.createElement('template');
        wrapper.innerHTML = source.island;
        const island = wrapper.content.firstElementChild as HTMLTemplateElement | null;
        if (wrapper.content.childNodes.length !== 1 || island?.localName !== 'template' || validateDataIslandStructure(island)) throw refuse();
        const metadata = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.hydration);
        const { receipt } = source;
        const declarationMatches = isPortableDeclarationIdentity(receipt.declarationIdentity)
            ? receipt.declarationIdentity === compiled.registrationIdentity
            : receipt.declarationIdentity === compiled.artifactId && metadata.templateArtifactId === compiled.artifactId;
        if (metadata.version !== '1.0.0-checkpoint.1' || metadata.instanceId !== receipt.instanceId ||
            metadata.dataRevision !== receipt.dataRevision || metadata.producedTag !== compiled.producedTag || !declarationMatches ||
            metadata.scopePolicyStamp !== this.scopePolicyStamp || metadata.privacyPolicyStamp !== this.privacyPolicyStamp ||
            metadata.nativeAttributes !== undefined || metadata.nativeSlices !== undefined) throw refuse();

        const { controls, capability = null } = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.formData);
        const { checkpointRuntime } = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.resources);
        if (!isPlainRecord(checkpointRuntime)) throw refuse();
        const host = this.processingHost(compiled);
        const [validated] = await Promise.all([
            checkpointProcessingControl(host, { action: 'runtime', text: JSON.stringify({ ...checkpointRuntime, capability }) }),
            checkpointProcessingControl(host, { action: 'controls', text: JSON.stringify(controls) }),
        ]);
        const state = JSON.parse(validated) as CemCheckpointRuntimeState;
        if (state.capability || state.manualListbox || state.standaloneDatalist || state.nativePublication ||
            state.references || state.placements?.length || state.resources.some(resource =>
                !['local-storage', 'location', 'http'].includes(resource.kind) ||
                resource.kind === 'http' && (resource.sourcePolicy || !['GET', 'HEAD'].includes(resource.method ?? '')))) throw refuse();
        const slices = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.slices);
        const names = new Set(draftSlices);
        const providerSlices = new Set(state.resources.map(resource => resource.name));
        const drafts: RecreatedProviderControl['drafts'] = Object.fromEntries(Array.from(names, name => {
            const value = slices[name];
            if (!Object.hasOwn(slices, name) || providerSlices.has(name) ||
                !(value === null || typeof value === 'string' || typeof value === 'boolean' ||
                    typeof value === 'number' && Number.isFinite(value))) throw refuse();
            return [name, value];
        }));
        if (!fresh() || names.size !== draftSlices.length || instance.childNodes.length) throw refuse();
        const sequence = receipt.acceptedEventSequence;
        this.recreatedProviderControls.set(instance, { owner, drafts, sequence,
            writes: new CemCheckpointWriteSuppression(sequence, state.writers), storageWrites: new Map() });
    }

    private recreatedControlCurrent(instance: HTMLElement, restore: RecreatedProviderControl): boolean {
        try { return applicationResources(instance) === restore.owner && restore.owner.executionEpoch().current(); }
        catch { return false; }
    }

    private connectRecreatedProviderControl(instance: HTMLElement, compiled: CompiledDeclaration): void {
        const restore = this.recreatedProviderControls.get(instance);
        if (!restore || restore.stopWatching || compiled.declarationScope.disposed) return;
        let epoch: AbortSignal | undefined;
        const changed = () => queueMicrotask(() => {
            if (!restore.stopWatching || !instance.isConnected || !this.recreatedControlCurrent(instance, restore)) return;
            const current = restore.owner.executionEpoch().signal;
            if (current === epoch) return;
            epoch = current;
            this.renderInstance(instance, compiled);
        });
        const unwatch = restore.owner.watchExecution(changed);
        const localeWatches: (() => void)[] = [];
        for (let owner: RecreatedProviderControl['owner'] | null = restore.owner; owner; owner = owner.parent)
            localeWatches.push(watchCommandLocaleAvailability(owner, changed));
        const stopScope = onCemDeclarationScopeDispose(compiled.declarationScope, () => restore.stopWatching?.());
        restore.stopWatching = () => {
            unwatch();
            for (const unwatchLocale of localeWatches) unwatchLocale();
            stopScope();
            restore.stopWatching = undefined;
        };
        if (this.recreatedControlCurrent(instance, restore)) epoch = restore.owner.executionEpoch().signal;
    }

    private checkpointPublicationFor(element: Element): CemCheckpointPublicationCoordinator | undefined {
        const publication = this.applicationCheckpointPublication?.(element) ?? this.checkpointPublication;
        return publication?.enrolls(element) ? publication : undefined;
    }

    /** Shared host-service authority only; authored attributes cannot opt in. */
    registerCheckpointCommands(instance: HTMLElement): () => void {
        if (!this.checkpointPublicationFor(instance)) return () => undefined;
        this.checkpointCommandRoots.add(instance);
        const compiled = this.declarationForInstance(instance);
        if (compiled && instance.isConnected) this.renderInstance(instance, compiled);
        return () => {
            this.checkpointCommandRoots.delete(instance);
            if (compiled && instance.isConnected) this.renderInstance(instance, compiled);
        };
    }

    beginCheckpointOperation(instance: HTMLElement): import('./checkpoint-publication.js').CemCheckpointOperation | undefined {
        if (!this.checkpointCommandRoots.has(instance)) return undefined;
        const publication = this.checkpointPublicationFor(instance);
        if (!publication) return undefined;
        try { return publication.operation(this.instanceId(instance)); }
        catch { return undefined; }
    }

    private beginCheckpointEffect(instance: HTMLElement): (() => void) | undefined {
        const publication = this.checkpointPublicationFor(instance);
        if (!publication) return undefined;
        try { return publication.operation(this.instanceId(instance)).acknowledge; }
        catch { return undefined; /* Refused recovery cannot suppress an ordinary action. */ }
    }

    private checkpointWriteAllowed(instance: HTMLElement, writer?: number, trigger?: string): boolean {
        const recreated = this.recreatedProviderControls.get(instance);
        if (recreated) return this.recreatedControlCurrent(instance, recreated) &&
            recreated.inputEpoch === recreated.owner.executionEpoch().signal &&
            recreated.writes.consume(recreated.sequence, writer, trigger);
        const restored = this.checkpointResumedProcessing.get(instance);
        if (!restored) return true;
        if (!restored.context.active()) return false;
        return restored.owner.consumeWrite(writer, trigger);
    }
    private writeCheckpointStorage(instance: HTMLElement, storage: ResourceStorage, key: string, raw: string | null): void {
        if (storage !== resolveLocalStorage(instance) || !this.checkpointWriteAllowed(instance)) return;
        const restore = this.recreatedProviderControls.get(instance);
        if (restore && (restore.inputStorage !== storage || restore.storageWrites.get(key) === restore.sequence)) return;
        if (restore) restore.storageWrites.set(key, restore.sequence);
        const acknowledge = this.beginCheckpointEffect(instance);
        if (raw === null) storage.removeItem(key);
        else storage.setItem(key, raw);
        acknowledge?.();
    }

    private checkpointCommandRoot(control: Element): HTMLElement | undefined {
        for (let owner: Element | null = control; owner; owner = owner.parentElement) {
            if (this.checkpointCommandRoots.has(owner as HTMLElement)) return owner as HTMLElement;
        }
        return undefined;
    }

    /** Shared adapter publication after browser-owned interaction settles. No render or action replay. */
    checkpointInteractionSettled(instance: HTMLElement): void {
        const owner = this.checkpointOwners.get(instance);
        void this.whenRenderSettled(instance).then(() => { if (owner && this.checkpointOwners.get(instance) === owner) owner.settled(); }, () => undefined);
    }
    private checkpointAdapterOwnsInteraction(compiled: CompiledDeclaration): boolean {
        return [CEM_LIVE_PREVIEW_CAPABILITY, CEM_SUGGESTIONS_CAPABILITY, CEM_FORM_CONTROL_CAPABILITY, CEM_POPUP_CAPABILITY, CEM_NATIVE_SURFACE_CAPABILITY, CEM_COMPOSITE_MENU_CAPABILITY].includes(compiled.behavior!);
    }
    get checkpointCaptureEnabled(): boolean { return !!this.checkpointPublication || !!this.applicationCheckpointPublication; }

    checkpointCaptureEnabledFor(element: Element): boolean { return !!this.checkpointPublicationFor(element); }

    /** Host-owned metadata observer; dispose with the consuming view. Does not
     * grant checkpoint consent, inspect private fields or enable recovery. */
    observeRecoveryStatus(): CemRecoveryStatusObserver {
        return new CemRecoveryStatusObserver({ publication: this.checkpointPublication, recoveryScope: this.recoveryScope });
    }

    private checkpointControls(instance: HTMLElement): CemCheckpointControlState | undefined {
        const bounds = this.renderBounds.get(instance);
        return bounds ? captureCheckpointControls(renderedElementsBetween(bounds, 'input,textarea,select,button,[contenteditable]')
            .filter(control => this.ownsRenderedElement(instance, control))) : undefined;
    }

    private checkpointNativePublication(instance: HTMLElement): CheckpointNativePublication | undefined {
        const mapped = this.renderedSuggestionsFor(instance), source = mapped?.binding.checkpointSource();
        const config = mapped?.binding.config;
        if (!mapped || !source || !config || config.profile === 'native-datalist' || mapped.rows.length > 1024) return undefined;
        const rows: CheckpointNativePublication['rows'] = [];
        let size = config.query.length;
        for (const row of mapped.rows) {
            const index = checkpointSuggestionIndex(row.native.source);
            const nodeId = (row.element as HTMLElement & { cemRenderNodeId?: string }).cemRenderNodeId;
            size += row.native.value.length + (nodeId?.length ?? 0);
            if (size > 256 * 1024 || index === undefined || !nodeId || row.element.getAttribute('data-cem-render-node-id') !== nodeId
                || !this.ownsRenderedElement(instance, row.element) || !row.native.valid) return undefined;
            rows.push({ index, nodeId, value: row.native.value, eligible: row.native.eligible, available: row.native.available });
        }
        return { profile: 'listbox', source, query: config.query, queryRevision: config.queryRevision,
            publication: { filter: config.filter ?? 'contains', filterBy: config.filterBy ?? null, expanded: config.expanded ?? null,
                active: config.active ?? null, committed: config.committed ?? null }, rows, disposition: 'reacquire' };
    }

    private checkpointRuntimeState(instance: HTMLElement, compiled: CompiledDeclaration, state: InstanceState, documents = false): CemCheckpointRuntimeState | undefined {
        this.checkpointNativeSources.delete(instance);
        if (this.nativeSliceCaptures.get(instance)?.pending || this.formResetPublications.get(instance)?.hasPending) return undefined;
        let capability: CemCheckpointRuntimeState['capability'] = null;
        if (compiled.behavior === CEM_PLAINTEXT_EDITOR_CAPABILITY) capability = cemPlaintextEditorCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY) capability = cemMediaPreviewCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_FORM_CONTROL_CAPABILITY) capability = cemFormControlCheckpoint(instance, consumer => {
            const endpoint = this.checkpointEndpoint(consumer);
            return endpoint?.nodeId === 'host' && (cemSuggestionsCheckpoint(consumer) || cemManualListboxCheckpoint(consumer, node => this.checkpointEndpoint(node)) || cemStandaloneDatalistCheckpoint(consumer, node => this.checkpointEndpoint(node))) ? endpoint.instanceId : undefined;
        }) ?? null;
        else if (compiled.behavior === CEM_CHECKABLE_CONTROL_CAPABILITY) capability = cemCheckableControlCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_CHOICE_SELECT_CAPABILITY) capability = cemChoiceSelectCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_EDITABLE_CHOICE_CAPABILITY) capability = cemEditableChoiceCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_ACTION_COMMAND_CAPABILITY) capability = cemActionCommandCheckpoint(instance, node => this.checkpointEndpoint(node)) ?? null;
        else if (compiled.behavior === CEM_ACTION_CONTROL_CAPABILITY) capability = cemActionControlCheckpoint(instance, node => this.checkpointEndpoint(node)) ?? null;
        else if (compiled.behavior === CEM_DISCLOSURE_PANEL_CAPABILITY) capability = cemDisclosurePanelCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_NATIVE_LIST_CAPABILITY) capability = cemNativeListCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_TREE_VIEW_CAPABILITY) capability = cemTreeViewCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_TAB_PANELS_CAPABILITY) capability = cemTabPanelsCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_NAVIGATION_LANDMARK_CAPABILITY) capability = cemNavigationLandmarkCheckpoint(instance) ?? null;
        else if (compiled.behavior === CEM_COMPOSITE_MENU_CAPABILITY) capability = cemCompositeMenuCheckpoint(instance, element => this.checkpointEndpoint(element)) ?? null;
        else if (compiled.behavior === CEM_POPUP_CAPABILITY) capability = cemPopupCheckpoint(instance, node => this.checkpointEndpoint(node)) ?? null;
        else if (compiled.behavior === CEM_NATIVE_SURFACE_CAPABILITY) capability = cemNativeSurfaceCheckpoint(instance, element => this.checkpointEndpoint(element)) ?? null;
        else if (compiled.behavior === CEM_SUGGESTIONS_CAPABILITY) {
            const editor = cemSuggestionsCheckpointEditor(instance);
            if (!editor || this.checkpointEndpoint(editor)?.nodeId !== 'host' || !getCemEditorProvider(editor)) return undefined;
            const captured = cemSuggestionsCheckpoint(instance); if (captured) capability = { kind: 'suggestions', state: captured };
        }
        // Focus reveal has no serializable state; native control state remains authoritative.
        if (compiled.behavior && compiled.behavior !== CEM_FOCUS_REVEAL_CAPABILITY && !capability) return undefined;
        const manualListbox = cemManualListboxCheckpoint(instance, node => this.checkpointEndpoint(node));
        if (hasCemManualListboxCheckpoint(instance) && !manualListbox) return undefined;
        const standaloneDatalist = cemStandaloneDatalistCheckpoint(instance, node => this.checkpointEndpoint(node));
        if (hasCemStandaloneDatalistCheckpoint(instance) && !standaloneDatalist) return undefined;
        // Account for the admitted frame as well as any stateful consumer. Inactive and datalist
        // adapters already own withdrawal/attachment intent for their non-interactive frame.
        const binding = this.nativeSuggestionsBindings.get(instance);
        const nativePublication = binding?.valid ? this.checkpointNativePublication(instance) : undefined;
        const inactiveFrame = capability?.kind === 'suggestions' && 'phase' in capability.state;
        if (binding && !nativePublication && !inactiveFrame && !standaloneDatalist) return undefined;
        const resources: CemCheckpointRuntimeState['resources'] = [];
        let documentBytes = 0;
        for (const [name, active] of Object.entries(state.httpResources)) {
            const envelope = state.slices[name] as CemHttpResourceEnvelope | undefined;
            if (!envelope || !['loaded', 'failed'].includes(envelope.state)) return undefined;
            // Only read methods and noncredential headers can be exported.
            if (!['GET', 'HEAD'].includes(envelope.request.method) || Object.keys(envelope.request.headers).some(key =>
                !['accept', 'accept-language', 'content-type', 'if-none-match', 'if-modified-since', 'cache-control'].includes(key.toLowerCase()))) return undefined;
            if (envelope.response && Object.keys(envelope.response.headers).some(key => /auth|cookie|api[-_]?key|token|secret/i.test(key))) return undefined;
            const source = active.checkpointSource;
            const native = this.httpNativeBinding(active);
            if (envelope.state === 'loaded' && envelope.request.method === 'GET' && (!native.document || !source)) return undefined;
            let document: CemCheckpointRuntimeState['resources'][number]['document'];
            if (source) {
                documentBytes += source.bytes.byteLength;
                if (documentBytes > 256 * 1024) return undefined;
                let binary = '';
                if (documents) for (const byte of new Uint8Array(source.bytes)) binary += String.fromCharCode(byte);
                document = { base64: documents ? btoa(binary) : '', contentType: source.contentType, sourceUri: source.sourceUri, digest: null };
            }
            const resource: CemCheckpointRuntimeState['resources'][number] = { name, kind: 'http', disposition: 'reimport-and-read-again', revision: active.revision, cursor: 0,
                live: false, state: envelope.state, url: envelope.request.resolvedUrl, method: envelope.request.method,
                ...(this.restrictedPreview && envelope.request.resolverIdentity === 'cem-live-preview-resources' ? { sourcePolicy: 'retained-resource-map' as const } : {}), ...(document ? { document } : {}) };
            if (native.document && document) {
                native.host?.witnessCheckpointDocument?.(native.document, resource);
                if (native.host?.checkpointClient && !nativeCheckpointSourceProof(resource)) return undefined;
            }
            resources.push(resource);
        }
        for (const [kind, entries] of [['repository-query', state.repositoryQueryResources], ['storage-status', state.storageStatusResources]] as const) {
            for (const [name, active] of Object.entries(entries)) {
                const envelope = state.slices[name] as CemRepositoryQueryEnvelope | CemStorageStatusEnvelope | undefined;
                if (!envelope || active.refreshQueued || !['loaded', 'failed'].includes(envelope.state)
                    || !checkpointScalarPortable(envelope.data)
                    || 'request' in envelope && !checkpointScalarPortable(envelope.request.parameters ?? null)) return undefined;
                resources.push({ name, kind, disposition: active.live ? 'read-and-subscribe' : 'read-again', revision: active.revision,
                    cursor: active.cursor, live: active.live, state: envelope.state });
            }
        }
        for (const [name, active] of Object.entries(state.localStorageResources)) {
            if (['password', 'file'].includes(active.storageType) || active.native?.checkpointPending || active.native?.disposed
                || active.storage !== resolveLocalStorage(instance)) return undefined;
            if (active.live && active.storage.getItem(active.key) !== active.lastRawValue) return undefined;
            resources.push({ name, kind: 'local-storage', disposition: active.live ? 'read-and-subscribe' : 'read-again',
                revision: active.native?.revision ?? 0, cursor: 0, live: active.live, state: 'loaded' });
        }
        for (const [name, active] of Object.entries(state.locationResources)) {
            const value = active.lastValue as { href?: string } | undefined;
            if (!value?.href || active.location !== applicationResources(instance)?.location
                || active.live && (active.location?.href ?? instance.ownerDocument.location.href) !== value.href) return undefined;
            resources.push({ name, kind: 'location', disposition: active.live ? 'read-and-subscribe' : 'read-again',
                revision: state.resourceRevisions[name] ?? 0, cursor: 0, live: active.live, state: 'loaded', url: value.href });
        }
        if (resources.length > 256 || !checkpointScalarPortable(resources.filter(resource => ['repository-query', 'storage-status'].includes(resource.kind))
            .map(resource => (state.slices[resource.name] as { data: unknown }).data))) return undefined;
        if (Object.values(state.httpResources).some(resource => resource.key.length > 512 * 1024)
            || Object.values(state.localStorageResources).some(resource => (resource.lastRawValue?.length ?? 0) > 256 * 1024)) return undefined;
        for (const resource of resources) if (resource.url) {
            try { const url = new URL(resource.url); if (!(resource.sourcePolicy === 'retained-resource-map' ? ['http:', 'https:', 'studio:'] : ['http:', 'https:']).includes(url.protocol) || !url.host || url.username || url.password) return undefined; }
            catch { return undefined; }
        }
        const writers: CemCheckpointRuntimeState['writers'] = [];
        const implicit = this.checkpointImplicitWriters.get(instance);
        for (const [index, trigger] of this.locationWriteTriggers.get(instance) ?? []) writers.push({ index, trigger, implicit: implicit?.has(index) ?? false });
        for (const index of implicit ?? []) if (!this.locationWriteTriggers.get(instance)?.has(index)) writers.push({ index, trigger: null, implicit: true });
        if (writers.length > 256) return undefined;
        const focused = instance.ownerDocument.activeElement;
        let focus: CemCheckpointRuntimeState['focus'];
        if (focused === instance) focus = { target: 'host', nodeId: null };
        else if (focused && instance.contains(focused) && this.ownsRenderedElement(instance, focused)) {
            const nodeId = focused.getAttribute('data-cem-render-node-id');
            if (!nodeId) return undefined;
            focus = { target: 'node', nodeId };
        }
        const placements = this.checkpointPlacements(instance);
        if (!placements) return undefined;
        const prepared = this.placementInputs.get(instance);
        const references = prepared && checkpointReferenceSource(prepared.inputs, String(this.dataRevisions.get(instance)));
        if (prepared && (!references || prepared.token !== this.checkpointPublishedTokens.get(instance)) || this.referenceInputControllers.has(instance)) return undefined;
        const suggestions = capability?.kind === 'suggestions' ? capability.state : undefined;
        this.checkpointNativeSources.set(instance, [...resources, nativePublication?.source, standaloneDatalist?.source, suggestions?.source,
            suggestions && 'proof' in suggestions ? suggestions.proof?.source : undefined].flatMap(source => {
            const proof = nativeCheckpointSourceProof(source); return proof ? [proof] : [];
        }));
        return { version: 'cem-checkpoint-runtime/1', capability, ...(manualListbox ? { manualListbox } : {}), ...(standaloneDatalist ? { standaloneDatalist } : {}), ...(nativePublication ? { nativePublication } : {}), ...(references ? { references } : {}), ...(placements.length ? { placements } : {}), ...(focus ? { focus } : {}), resources, writers, writeDisposition: 'suppress-until-new-input' };
    }

    private checkpointEndpoint(element: HTMLElement): CheckpointEndpoint | undefined {
        return this.checkpointPublicationFor(element)?.endpoint(element);
    }
    private checkpointOwnedEndpoint(instance: HTMLElement, compiled: CompiledDeclaration, element: HTMLElement): CheckpointEndpoint | undefined {
        const token = this.checkpointPublishedTokens.get(instance);
        if (!instance.isConnected || compiled.declarationScope.disposed || this.declarationForInstance(instance) !== compiled
            || !this.instanceStates.has(instance) || token === undefined || token !== this.renderTokens.get(instance)
            || !instance.contains(element) || this.frozenSerializedInstances.has(instance)) return undefined;
        const nodeId = element === instance ? 'host' : this.ownsRenderedElement(instance, element) ? checkpointRenderedNodeIdentity(element, this.instanceId(instance)) : undefined;
        return nodeId ? { instanceId: this.instanceId(instance), dataRevision: String(this.dataRevisions.get(instance)), nodeId } : undefined;
    }
    private checkpointPlacements(instance: HTMLElement) {
        if (this.placementCoordinator) return this.placementCoordinator.checkpoint(this.instanceId(instance), instance, element => this.checkpointEndpoint(element), element => this.ownsRenderedElement(instance, element));
        return hasCemPlacementRelationships(instance) ? undefined : [];
    }
    private checkpointDependencies(instance: HTMLElement): CemCheckpointRelationship[] | undefined {
        const requester = this.checkpointEndpoint(instance), placements = this.checkpointPlacements(instance);
        if (!requester || !placements) return undefined;
        const result: CemCheckpointRelationship[] = placements.map(placement => ({ id: `${requester.instanceId}:placement:${placement.requesterNode}:${placement.property}`,
            kind: 'placement', requester: { ...requester, nodeId: placement.requesterNode },
            provider: { instanceId: placement.producer, dataRevision: placement.revision, nodeId: placement.providerNode }, property: placement.property, disposition: 'reacquire' }));
        if (this.declarationForInstance(instance)?.behavior === CEM_SUGGESTIONS_CAPABILITY) {
            const editor = cemSuggestionsCheckpointEditor(instance), provider = editor && this.checkpointEndpoint(editor);
            if (!provider || !cemSuggestionsCheckpoint(instance)) return undefined;
            result.push({ id: `${requester.instanceId}:editor`, kind: 'editor-provider', requester, provider, property: 'suggestions', disposition: 'reacquire' });
        }
        if (hasCemManualListboxCheckpoint(instance)) {
            const delegate = cemManualListboxCheckpoint(instance, node => this.checkpointEndpoint(node));
            if (!delegate) return undefined;
            result.push({ id: `${requester.instanceId}:delegate:editor`, kind: 'editor-provider', requester, provider: delegate.editor, property: 'suggestions', disposition: 'reacquire' });
            result.push({ id: `${requester.instanceId}:delegate:panel`, kind: 'placement', requester, provider: delegate.panel, property: 'interaction', disposition: 'reacquire' });
        }
        if (hasCemStandaloneDatalistCheckpoint(instance)) {
            const delegate = cemStandaloneDatalistCheckpoint(instance, node => this.checkpointEndpoint(node));
            if (!delegate) return undefined;
            result.push({ id: `${requester.instanceId}:datalist:editor`, kind: 'editor-provider', requester, provider: delegate.editor, property: 'suggestions', disposition: 'reacquire' });
            result.push({ id: `${requester.instanceId}:datalist:target`, kind: 'placement', requester, provider: delegate.target, property: 'interaction', disposition: 'reacquire' });
        }
        if (this.declarationForInstance(instance)?.behavior === CEM_COMPOSITE_MENU_CAPABILITY) {
            const menu = cemCompositeMenuCheckpoint(instance, element => this.checkpointEndpoint(element));
            if (!menu) return undefined;
            const policies = menu.state.policies;
            const chainRequester = policies ? { ...requester, nodeId: policies.compositeNode } : requester;
            for (const [name, provider] of [['interaction', menu.state.parent], ['return-focus', menu.state.launcher], ['anchor', menu.state.panel]] as const) {
                if (provider) result.push({ id: `${requester.instanceId}:menu:${name}`, kind: 'placement', requester: chainRequester, provider, property: name, disposition: 'reacquire' });
            }
            if (policies) {
                for (const [name, provider] of [['anchor', policies.anchor.target], ['boundary', policies.boundary.target],
                    ['focus-target', policies.focusTarget.target], ['return-focus', policies.returnFocus.target], ['interaction', policies.boundaryOwner]] as const) {
                    if (!provider) continue;
                    // Native placement publication may already prove this exact host attribute.
                    const existing = result.find(edge => edge.requester.instanceId === requester.instanceId && edge.requester.nodeId === requester.nodeId && edge.property === name);
                    if (existing) {
                        if (existing.kind !== 'placement' || existing.provider.instanceId !== provider.instanceId
                            || existing.provider.dataRevision !== provider.dataRevision || existing.provider.nodeId !== provider.nodeId) return undefined;
                    } else result.push({ id: `${requester.instanceId}:menu-policy:${name}`, kind: 'placement', requester, provider, property: name, disposition: 'reacquire' });
                }
            }
        }
        if (this.declarationForInstance(instance)?.behavior === CEM_POPUP_CAPABILITY) {
            const popup = cemPopupCheckpoint(instance, node => this.checkpointEndpoint(node));
            if (!popup?.state.policies) return undefined;
            const policies = popup.state.policies;
            // A native trigger-for placement may select the component host; its
            // actual browser control is a separate endpoint, never a substitute grant.
            if (policies.externalTrigger) result.push({ id: `${requester.instanceId}:popup:trigger`, kind: 'placement',
                requester: { ...requester, nodeId: popup.state.panel }, provider: policies.externalTrigger, property: 'trigger-for', disposition: 'reacquire' });
            for (const [name, provider] of [['anchor', policies.anchor.target], ['boundary', policies.boundary.target],
                ['focus-target', policies.focusTarget.target], ['return-focus', policies.returnFocus.target]] as const) {
                if (!provider) continue;
                const existing = result.find(edge => edge.requester.nodeId === requester.nodeId && edge.property === name);
                if (existing) {
                    if (existing.kind !== 'placement' || !equalCheckpointState(existing.provider, provider)) return undefined;
                } else result.push({ id: `${requester.instanceId}:popup:${name}`, kind: 'placement', requester, provider, property: name, disposition: 'reacquire' });
            }
        }
        if (this.declarationForInstance(instance)?.behavior === CEM_NATIVE_SURFACE_CAPABILITY) {
            const surface = cemNativeSurfaceCheckpoint(instance, element => this.checkpointEndpoint(element));
            const invocation = surface?.state.invocation;
            for (const binding of surface?.state.body?.owners ?? []) {
                result.push({ id: `${requester.instanceId}:body:${binding.hostNode}`, kind: 'placement', requester: { ...requester, nodeId: binding.hostNode },
                    provider: binding.owner, property: 'interaction', disposition: 'reacquire' });
            }
            for (const [name, provider] of [['anchor', invocation?.source], ['return-focus', invocation?.returnDestination], ['interaction', invocation?.logicalParent]] as const) {
                if (provider) result.push({ id: `${requester.instanceId}:surface:${name}`, kind: 'placement', requester, provider, property: name, disposition: 'reacquire' });
            }
        }
        if (this.declarationForInstance(instance)?.behavior === CEM_ACTION_COMMAND_CAPABILITY) {
            const action = cemActionCommandCheckpoint(instance, node => this.checkpointEndpoint(node));
            if (!action) return undefined;
            for (const [property, provider] of [['command-target', action.target], ['interaction', action.descriptor]] as const) {
                if (provider) result.push({ id: `${requester.instanceId}:action:${property}`, kind: 'placement', requester, provider, property, disposition: 'reacquire' });
            }
        }
        if (this.declarationForInstance(instance)?.behavior === CEM_ACTION_CONTROL_CAPABILITY) {
            const action = cemActionControlCheckpoint(instance, node => this.checkpointEndpoint(node));
            if (!action) return undefined;
            if (action.submenu) result.push({ id: `${requester.instanceId}:action:submenu`, kind: 'placement', requester, provider: action.submenu, property: 'interaction', disposition: 'reacquire' });
        }
        return result;
    }
    private checkpointFingerprint(instance: HTMLElement, compiled: CompiledDeclaration): string | undefined {
        const state = this.instanceStates.get(instance);
        if (!state || this.checkpointComposing.has(instance) || this.checkpointInteracting.has(instance)) return undefined;
        const runtime = this.checkpointRuntimeState(instance, compiled, state);
        const controls = this.checkpointControls(instance);
        if (!runtime || !controls) return undefined;
        if (controls.controls.some(control => control.kind === 'credential-empty')) {
            // Arbitrary authored bindings can retain earlier credentials even
            // after a property-only clear. Only the shared provider's bounded
            // empty value/disabled state has a reviewed private-state contract.
            if (Object.keys(state.nativeSlices).length) return undefined;
            if (compiled.behavior !== CEM_FORM_CONTROL_CAPABILITY) {
                if (Object.keys(state.slices).length || Object.keys(state.eventPayloads).length) return undefined;
            } else {
                if (state.slices.value !== undefined && state.slices.value !== ''
                    || Object.keys(state.slices).some(name => !['value', 'formDisabled'].includes(name))
                    || state.slices.formDisabled !== undefined && typeof state.slices.formDisabled !== 'boolean'
                    || Object.keys(state.eventPayloads).some(name => name !== 'value')) return undefined;
                const payload = state.eventPayloads.value;
                if (payload !== undefined && (!isPlainRecord(payload) || !['input', 'change'].includes(String(payload.type))
                    || payload.sliceValue !== '' || 'detail' in payload
                    || [payload.target, payload.currentTarget].some(target => target != null
                        && (!isPlainRecord(target) || target.value !== null && target.value !== '')))) return undefined;
            }
        }
        for (const control of instance.querySelectorAll('[host-command]')) if (!this.checkpointCommandRoot(control)) return undefined;
        return JSON.stringify({ controls, runtime, dependencies: this.checkpointDependencies(instance), resources: portableResourceState(state),
            values: runtime.resources.filter(resource => ['repository-query', 'storage-status', 'http'].includes(resource.kind)).map(resource => state.slices[resource.name]) });
    }

    private checkpointResumeHostWitness(instance: HTMLElement, compiled: CompiledDeclaration): string {
        if (!instance.isConnected || compiled.declarationScope.disposed || this.declarationForInstance(instance) !== compiled
            || this.frozenSerializedInstances.has(instance) || this.checkpointComposing.has(instance) || this.checkpointInteracting.has(instance))
            throw new Error('cem.checkpoint.resume.stale');
        let units = 0, length = 0; const textNodes: string[] = [];
        const visit = (node: Node, depth: number): void => {
            if (++units > 32768 || depth > 64) throw new Error('cem.checkpoint.limit');
            length += node.nodeValue?.length ?? 0;
            if (node.nodeValue !== null) textNodes.push(node.nodeValue);
            if (node.nodeType === 1) for (const attribute of Array.from((node as Element).attributes)) length += attribute.name.length + attribute.value.length;
            if (length > (this.checkpointPublicationFor(instance)?.maxBytes ?? 1024 * 1024)) throw new Error('cem.checkpoint.limit');
            for (const child of Array.from(node.childNodes)) visit(child, depth + 1);
            if (node.nodeType === 1 && (node as Element).localName === 'template') visit((node as HTMLTemplateElement).content, depth + 1);
        };
        visit(instance, 0); visit(compiled.declarationElement, 0);
        const state = this.instanceStates.get(instance), controls = this.checkpointControls(instance);
        if (!state || !controls) throw new Error('cem.checkpoint.resume.unsupported');
        // Output markup is an integrity witness only. Canonical data is imported
        // from the original sealed island, never reconstructed from this string.
        return JSON.stringify({ textNodes, markup: instance.outerHTML, declaration: compiled.declarationElement.outerHTML, controls,
            focus: instance === instance.ownerDocument.activeElement ? 'host' : instance.contains(instance.ownerDocument.activeElement)
                ? instance.ownerDocument.activeElement?.getAttribute('data-cem-render-node-id') : null,
            token: this.renderTokens.get(instance), revision: this.dataRevisions.get(instance),
            sequence: this.checkpointEventSequences.get(instance) ?? 0, slices: state.slices,
            native: Object.entries(state.nativeSlices).map(([name, value]) => [name, edgeContentAddress('sanitized-snapshot', value.value.artifact).digest, value.value.index]),
            resources: portableResourceState(state), policy: this.httpResourcePolicy,
            sources: Object.entries(state.httpResources).map(([name, resource]) => [name, resource.key, resource.revision, resource.controller.signal.aborted,
                resource.checkpointSource && edgeContentAddress('sanitized-snapshot', resource.checkpointSource.bytes).digest]),
            storage: Object.values(state.localStorageResources).map(resource => [resource.key, resolveLocalStorage(instance)?.getItem(resource.key)]),
            location: applicationResources(instance)?.location?.href ?? instance.ownerDocument.location.href });
    }

    private checkpointRetainedCapabilityGuard(instance: HTMLElement, compiled: CompiledDeclaration): (() => boolean) | undefined {
        if (compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY) return prepareCemMediaPreviewGuard(instance);
        if (compiled.behavior === CEM_ACTION_COMMAND_CAPABILITY) return prepareCemActionCommandGuard(instance);
        if (compiled.behavior === CEM_ACTION_CONTROL_CAPABILITY) return prepareCemActionControlGuard(instance);
        if (compiled.behavior === CEM_DISCLOSURE_PANEL_CAPABILITY) return prepareCemDisclosurePanelGuard(instance);
        if (compiled.behavior === CEM_NATIVE_LIST_CAPABILITY) return prepareCemNativeListGuard(instance);
        if (compiled.behavior === CEM_POPUP_CAPABILITY) return prepareCemPopupGuard(instance, node => this.checkpointEndpoint(node));
        return undefined;
    }

    private checkpointTextStorageGuard(instance: HTMLElement): () => boolean {
        const state = this.instanceStates.get(instance)!;
        const bindings = Object.entries(state.localStorageResources).map(([name, active]) => {
            const binding = active.textBinding;
            if (this.restrictedPreview || active.storageType !== 'text' || active.native || !binding
                || binding.storage !== resolveLocalStorage(instance)
                || binding.storage.getItem(active.key) !== active.lastRawValue) throw Error('cem.checkpoint.resume.storage-authority');
            return { name, active, binding, raw: active.lastRawValue, methodsCurrent: binding.storage.pinMethods() };
        });
        return () => {
            try {
                return (!bindings.length || !this.restrictedPreview) && this.instanceStates.get(instance) === state
                    && Object.keys(state.localStorageResources).length === bindings.length
                    && bindings.every(({ name, active, binding, raw, methodsCurrent }) => state.localStorageResources[name] === active
                        && active.textBinding === binding && !active.native && sameLocalStorageDeclaration(active, binding.declaration)
                        && binding.storage === resolveLocalStorage(instance)
                        && methodsCurrent()
                        && active.lastRawValue === raw && binding.storage.getItem(active.key) === raw);
            } catch { return false; }
        };
    }

    private parkCheckpointTextStorage(instance: HTMLElement, compiled: CompiledDeclaration): () => void {
        const state = this.instanceStates.get(instance)!;
        const entries = Object.values(state.localStorageResources);
        if (!entries.length) return () => undefined;
        this.checkpointStorageParked.add(instance);
        for (const active of entries) { active.destroy?.(); active.destroy = undefined; }
        return () => {
            this.checkpointStorageParked.delete(instance);
            const restored = this.checkpointResumedProcessing.get(instance);
            const client = this.processingHost(compiled).checkpointClient;
            if (!instance.isConnected || compiled.declarationScope.disposed || !client || !nativeCheckpointIdentity(client)
                || restored && (!restored.context.active() || restored.context.signal.aborted)) return;
            for (const active of entries) if (active.live && active.textBinding && !active.destroy
                && state.localStorageResources[active.textBinding.declaration.sliceName] === active) {
                active.destroy = this.bindLocalStorageLiveListener(instance, compiled, state, active.textBinding.declaration, active);
            }
        };
    }

    private checkpointResumeAdapter(instance: HTMLElement, compiled: CompiledDeclaration,
        publication: () => CemCheckpointPublicationOwner): CemCheckpointResumeAdapter | undefined {
        const ownsControl = (node: HTMLElement) => this.ownsRenderedElement(instance, node);
        const plaintext = compiled.behavior === CEM_PLAINTEXT_EDITOR_CAPABILITY;
        const formKind = compiled.behavior === CEM_FORM_CONTROL_CAPABILITY ? 'form-control'
            : compiled.behavior === CEM_CHECKABLE_CONTROL_CAPABILITY ? 'checkable-control'
                : compiled.behavior === CEM_CHOICE_SELECT_CAPABILITY ? 'choice-select'
                    : compiled.behavior === CEM_EDITABLE_CHOICE_CAPABILITY ? 'editable-choice' : undefined;
        const widgetCheckpoint = compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY ? () => cemMediaPreviewCheckpoint(instance)
            : compiled.behavior === CEM_ACTION_COMMAND_CAPABILITY ? () => cemActionCommandCheckpoint(instance, node => this.checkpointEndpoint(node))
            : compiled.behavior === CEM_ACTION_CONTROL_CAPABILITY ? () => cemActionControlCheckpoint(instance, node => this.checkpointEndpoint(node))
                : compiled.behavior === CEM_DISCLOSURE_PANEL_CAPABILITY ? () => cemDisclosurePanelCheckpoint(instance)
                    : compiled.behavior === CEM_NATIVE_LIST_CAPABILITY ? () => cemNativeListCheckpoint(instance)
                        : compiled.behavior === CEM_TREE_VIEW_CAPABILITY ? () => cemTreeViewCheckpoint(instance)
            : compiled.behavior === CEM_TAB_PANELS_CAPABILITY ? () => cemTabPanelsCheckpoint(instance)
                : compiled.behavior === CEM_NAVIGATION_LANDMARK_CAPABILITY ? () => cemNavigationLandmarkCheckpoint(instance)
                    : compiled.behavior === CEM_COMPOSITE_MENU_CAPABILITY ? () => cemCompositeMenuCheckpoint(instance, node => this.checkpointEndpoint(node))
                        : compiled.behavior === CEM_POPUP_CAPABILITY ? () => cemPopupCheckpoint(instance, node => this.checkpointEndpoint(node))
                            : compiled.behavior === CEM_NATIVE_SURFACE_CAPABILITY ? () => cemNativeSurfaceCheckpoint(instance, node => this.checkpointEndpoint(node)) : undefined;
        const suggestions = compiled.behavior === CEM_SUGGESTIONS_CAPABILITY;
        let pair: CemProviderHandoff | undefined, provider: ReturnType<typeof prepareCemEditorProviderHandoff>;
        let unparkProvider: (() => void) | undefined;
        let sealedCapability: CemCheckpointRuntimeState['capability'];
        if (compiled.behavior && compiled.behavior !== CEM_FOCUS_REVEAL_CAPABILITY && !plaintext && !formKind && !widgetCheckpoint && !suggestions || compiled.mode !== 'cem-ml' || !this.usesProcessingHost(compiled) || !this.retainedStylesheets) return undefined;
        const supported = (runtime: CemCheckpointRuntimeState) => (plaintext ? runtime.capability?.kind === 'plaintext-editor'
            : formKind ? runtime.capability?.kind === formKind && (provider ? !!pair : !!cemRetainedFormCheckpoint(instance, formKind))
                : widgetCheckpoint ? !!runtime.capability && runtime.capability.kind === widgetCheckpoint()?.kind
                    : suggestions ? runtime.capability?.kind === 'suggestions' && !!pair : !runtime.capability)
            && (!runtime.references || !!this.elementReferenceInputsOption) && (!runtime.nativePublication || !!pair) && (!runtime.manualListbox || !!pair) && (!runtime.standaloneDatalist || !!pair)
            && (!runtime.placements?.length || !!this.placementCoordinator && !!runtime.references)
            && runtime.resources.every(resource => resource.kind === 'http' || resource.kind === 'local-storage'
                && this.instanceStates.get(instance)?.localStorageResources[resource.name]?.storageType === 'text');
        const eligible = () => {
            const state = this.instanceStates.get(instance);
            const runtime = state && this.checkpointRuntimeState(instance, compiled, state);
            if (!runtime || !supported(runtime))
                throw new Error('cem.checkpoint.resume.unsupported');
        };
        return {
            witness: () => {
                provider = formKind === 'form-control' ? prepareCemEditorProviderHandoff(instance) : undefined;
                pair = prepareCemProviderHandoff(provider?.consumer ?? instance);
                if (provider && pair?.editor !== instance) throw Error('cem.checkpoint.resume.unsupported');
                eligible();
                sealedCapability = this.checkpointRuntimeState(instance, compiled, this.instanceStates.get(instance)!)?.capability ?? null;
                const retained = this.checkpointRetainedCapabilityGuard(instance, compiled);
                const storageCurrent = this.checkpointTextStorageGuard(instance);
                const fingerprint = this.checkpointResumeHostWitness(instance, compiled);
                const form = provider ? undefined : formKind ? prepareCemRetainedFormResume(instance, formKind,
                    cemRetainedFormCheckpoint(instance, formKind), this.checkpointControls(instance)!, () => this.checkpointControls(instance), ownsControl)
                    : widgetCheckpoint ? prepareCemRetainedWidgetResume(instance, widgetCheckpoint(), this.checkpointControls(instance)!, () => this.checkpointControls(instance), widgetCheckpoint, ownsControl) : undefined;
                return () => { try { return storageCurrent() && (!retained || retained()) && (!form || form.current()) && (!provider || provider.current()) && (!pair || pair.current()) && this.checkpointResumeHostWitness(instance, compiled) === fingerprint; } catch { return false; } };
            },
            park: () => {
                const storage = this.parkCheckpointTextStorage(instance, compiled), presentation = !provider && pair ? pair.park() : undefined;
                return () => { presentation?.(); storage(); };
            },
            parkProvider: () => provider ? (unparkProvider = provider.park()) : () => undefined,
            prepare: async context => {
                // The original retained island is the exact sealed source.
                // HTML reparsing normalizes CRLF in authored editor text/values.
                const island = this.ensureDataIsland(instance);
                if (validateDataIslandStructure(island) || island.outerHTML !== context.island)
                    throw new Error('cem.checkpoint.resume.island');
                const islandXml = new XMLSerializer().serializeToString(island);
                const metadata = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.hydration);
                const form = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.formData);
                const resources = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.resources);
                if (metadata.version !== '1.0.0-checkpoint.1' || metadata.instanceId !== context.receipt.instanceId
                    || metadata.templateArtifactId !== compiled.artifactId || context.receipt.declarationIdentity !== compiled.artifactId
                    || metadata.dataRevision !== context.receipt.dataRevision || metadata.scopePolicyStamp !== this.scopePolicyStamp
                    || metadata.privacyPolicyStamp !== this.privacyPolicyStamp || metadata.producedTag !== compiled.producedTag)
                    throw new Error('cem.checkpoint.resume.identity');
                const runtime = { ...(resources.checkpointRuntime as Record<string, unknown>), capability: form.capability ?? null } as unknown as CemCheckpointRuntimeState;
                if (!supported(runtime))
                    throw new Error('cem.checkpoint.resume.unsupported');
                const state = this.instanceStates.get(instance);
                const compilation = this.nativeSuggestionsCompilations.get(instance);
                if (!state || compilation?.input.registrationIdentity !== compiled.registrationIdentity) throw new Error('cem.checkpoint.resume.compilation');
                const storageCurrent = this.checkpointTextStorageGuard(instance);
                compilation.authority?.current();
                const source = structuredClone(compilation.input);
                const cssSource = { ...source, templateArtifactId: `${compiled.artifactId}:retained-css` };
                const previous = this.processingHost(compiled);
                const prepared = await prepareCemCheckpointProcessing(context, { scope: compiled.declarationScope,
                    sourceUri: compiled.resourceBaseUrl, scopePolicyStamp: this.scopePolicyStamp,
                    controls: JSON.stringify(form.controls), runtime: JSON.stringify(runtime), compilations: [source, ...(compiled.stylesheets.length ? [cssSource] : [])],
                    islandXml,
                    acceptedEventSequence: () => this.checkpointEventSequences.get(instance) ?? 0,
                    allowSource: async resource => {
                        if (resource.kind === 'local-storage') return storageCurrent() && state.localStorageResources[resource.name]?.storageType === 'text';
                        const active = state.httpResources[resource.name];
                        const value = state.slices[resource.name] as CemHttpResourceEnvelope | undefined;
                        if (!active || !value || active.revision !== resource.revision || value.request.resolvedUrl !== resource.url
                            || value.request.method !== resource.method || (active.checkpointSource?.bytes.byteLength ?? 0) > this.httpResourcePolicy.maxResponseBytes) return false;
                        const resolution = await this.resolveHttpResourceUrl({ ...value.request, authoredUrl: value.request.authoredUrl,
                            kind: 'http-request', baseUrl: compiled.resourceBaseUrl,
                            declarationScopeId: this.currentScopeUid(instance, compiled), contextIdentity: this.currentScopeUid(instance, compiled) }, instance.ownerDocument);
                        return resolution.resolvedUrl === resource.url && resolution.resourcePolicyStamp === value.request.resourcePolicyStamp
                            && resolution.resolverIdentity === value.request.resolverIdentity
                            && (!resource.sourcePolicy || this.restrictedPreview && resolution.resolverIdentity === 'cem-live-preview-resources');
                    } });
                const native = preparedCheckpointProcessing(prepared.owner), scope = native.host.ownerScope;
                const retained = this.checkpointRetainedCapabilityGuard(instance, compiled);
                const rawReferences = native.state.references && await this.elementReferenceInputsOption?.(instance, this.readInstanceSnapshot(instance), context.signal);
                if (native.state.references && !rawReferences) throw new Error('cem.checkpoint.resume.source-authority');
                const references = native.state.references && rawReferences
                    ? await prepareCemReferenceResume(instance, context.receipt.instanceId, native.state.references, rawReferences,
                        source => this.validateCheckpointReference(native.host, source), this.placementCoordinator) : undefined;
                if (references) context.signal.addEventListener('abort', references.discard, { once: true });
                const widget = plaintext ? prepareCemPlaintextEditorResume(instance, native.state.capability, native.controls)
                    : provider ? prepareCemRetainedWidgetResume(instance, native.state.capability, native.controls, () => this.checkpointControls(instance),
                        () => provider?.current() ? sealedCapability : undefined, ownsControl)
                        : formKind ? prepareCemRetainedFormResume(instance, formKind, native.state.capability, native.controls, () => this.checkpointControls(instance), ownsControl)
                        : widgetCheckpoint ? prepareCemRetainedWidgetResume(instance, native.state.capability, native.controls, () => this.checkpointControls(instance), widgetCheckpoint, ownsControl) : undefined;
                const formWitness = formKind || widgetCheckpoint ? this.checkpointResumeHostWitness(instance, compiled) : undefined;
                const css = compiled.stylesheets.length ? await native.host.compile(cssSource).result : undefined;
                let binding = this.checkpointScopeBindings.get(scope);
                if (!binding || binding.host !== native.host) {
                    if (!binding && this.checkpointScopeBindings.size >= 256) { prepared.discard(); throw new Error('cem.checkpoint.limit'); }
                    binding?.stopScope?.();
                    binding = { host: native.host, previous, context, admitted: false };
                    this.checkpointScopeBindings.set(scope, binding);
                    const original = binding;
                    original.stopScope = onCemDeclarationScopeDispose(scope, () => { if (this.checkpointScopeBindings.get(scope) === original) this.checkpointScopeBindings.delete(scope); });
                }
                const route = binding;
                const release = native.host.checkpointInstance?.(context.receipt.instanceId);
                this.checkpointResumedProcessing.set(instance, { context, owner: prepared.owner });
                for (const source of native.sources) {
                    const active = state.httpResources[source.name];
                    if (active) this.checkpointHttpBindings.set(active, { host: native.host, document: source.handle, binding: route });
                }
                let activated = false, resume: Promise<void> | undefined;
                const current = () => prepared.current() && storageCurrent() && (!retained || retained()) && instance.isConnected && this.declarationForInstance(instance) === compiled
                    && (activated || (!widget || widget.current()) && (!references || references.current()));
                const bind = () => {
                    if (!storageCurrent()) throw Error('cem.checkpoint.resume.storage-stale');
                    if (retained && !retained()) throw Error('cem.checkpoint.resume.widget-stale');
                    if (this.checkpointComposing.has(instance) || this.checkpointInteracting.has(instance)
                        || (this.checkpointEventSequences.get(instance) ?? 0) !== context.receipt.acceptedEventSequence
                        || formWitness !== undefined && this.checkpointResumeHostWitness(instance, compiled) !== formWitness)
                        throw new Error('cem.checkpoint.resume.stale');
                    widget?.activate();
                    if (references && !references.current()) throw new Error('cem.checkpoint.resume.source-authority');
                    if (compiled.behavior === CEM_POPUP_CAPABILITY) resumeCemPopupGeometry(instance);
                    if (compiled.behavior === CEM_COMPOSITE_MENU_CAPABILITY) resumeCemMenuGeometry(instance);
                    if (compiled.behavior === CEM_NATIVE_SURFACE_CAPABILITY) resumeCemNativeSurface(instance);
                    this.admittedCheckpointBinding(route);
                    const client = native.host.checkpointClient;
                    if (!client) throw new Error('cem.checkpoint.resume.binding');
                    publication().resume(context, client, (candidate, receipt) => checkpointProcessingControl(native.host, { action: 'seal', text: candidate, receipt }));
                    for (const source of native.sources) {
                        const active = state.httpResources[source.name];
                        if (active) { active.host = native.host; active.document = source.handle; this.checkpointHttpBindings.delete(active); }
                    }
                    if (css) stylesheetRegistry(instance.ownerDocument).rebind(compiled, previous, native.host, css.artifact);
                    this.checkpointNativeInstances.get(instance)?.();
                    let stopScope = () => undefined as void;
                    const remove = () => { release?.(); stopScope(); this.checkpointNativeInstances.delete(instance); };
                    stopScope = onCemDeclarationScopeDispose(compiled.declarationScope, remove);
                    this.checkpointNativeInstances.set(instance, remove); activated = true;
                    if (native.state.references) this.checkpointReferenceIntent.set(instance, native.state.references);
                    const triggers = new Map<number, string>(), implicit = new Set<number>();
                    for (const writer of native.state.writers) {
                        if (writer.trigger !== null) triggers.set(writer.index, writer.trigger);
                        if (writer.implicit) implicit.add(writer.index);
                    }
                    this.locationWriteTriggers.set(instance, triggers); this.checkpointImplicitWriters.set(instance, implicit);
                    this.processingRenderPlans.delete(instance);
                    this.checkpointResumeRevisions.set(instance, context);
                };
                const owner: CemResumedElementOwner = Object.freeze({ element: instance, resume: () => {
                    if (!context.active() || context.signal.aborted || !instance.isConnected || this.declarationForInstance(instance) !== compiled) {
                        revokeCemCheckpointResume(context);
                        return Promise.reject(new Error('cem.checkpoint.resume.stale'));
                    }
                    if (resume) return resume;
                    try { if (!activated) widget?.activate(); context.bindOwners(); }
                    catch (error) { revokeCemCheckpointResume(context); return Promise.reject(error); }
                    return resume = context.renewOwners().then(() => {
                        const providerFrame = !provider && pair && (suggestions || native.state.nativePublication || native.state.standaloneDatalist);
                        if (!providerFrame) {
                            this.checkpointResumeRevisions.set(instance, context);
                            this.renderInstance(instance, compiled);
                        } else this.checkpointInteractionSettled(instance);
                        return this.whenRenderSettled(instance).then(() => {
                            this.checkpointReferenceIntent.delete(instance);
                            references?.discard();
                            if (!publication().acknowledged) throw new Error('cem.checkpoint.resume.publication');
                        });
                    }).catch(error => { revokeCemCheckpointResume(context); throw error; });
                } });
                return { owner, current, bind, bound: () => { unparkProvider?.(); unparkProvider = undefined; },
                    renew: !provider && pair ? async () => {
                        if (pair!.presentation) this.checkpointPresentationResume.set(instance, pair!.presentation);
                        try {
                            await pair!.renew(native.host, native.state);
                            if (!context.active() || context.signal.aborted || this.checkpointComposing.has(instance) || this.checkpointInteracting.has(instance)
                                || (this.checkpointEventSequences.get(instance) ?? 0) !== context.receipt.acceptedEventSequence
                                || !equalCheckpointState(native.controls, this.checkpointControls(instance))) throw Error('cem.checkpoint.resume.stale');
                        }
                        finally { this.checkpointPresentationResume.delete(instance); }
                    } : undefined,
                    renewed: () => {
                        if (!storageCurrent()) throw Error('cem.checkpoint.resume.storage-stale');
                        if (retained && (!retained() || !equalCheckpointState(native.state.capability, widgetCheckpoint?.()))) throw Error('cem.checkpoint.resume.widget-stale');
                        if (!context.active() || context.signal.aborted || this.checkpointComposing.has(instance) || this.checkpointInteracting.has(instance)
                            || (this.checkpointEventSequences.get(instance) ?? 0) !== context.receipt.acceptedEventSequence
                            || !equalCheckpointState(native.controls, this.checkpointControls(instance))
                            || provider && !equalCheckpointState(native.state.capability, cemFormControlCheckpoint(instance,
                                consumer => this.checkpointEndpoint(consumer)?.instanceId))) throw Error('cem.checkpoint.resume.stale');
                    }, discard: () => {
                        references?.discard();
                        if (this.checkpointReferenceIntent.get(instance) === native.state.references) this.checkpointReferenceIntent.delete(instance);
                        if (this.checkpointResumeRevisions.get(instance) === context) this.checkpointResumeRevisions.delete(instance);
                        prepared.discard(); if (!activated) release?.();
                        if (!route.admitted && this.checkpointScopeBindings.get(scope) === route) { route.stopScope?.(); this.checkpointScopeBindings.delete(scope); }
                    } };
            },
        };
    }

    private connectCheckpointOwner(instance: HTMLElement, compiled: CompiledDeclaration): void {
        const coordinator = this.checkpointPublicationFor(instance);
        if (!coordinator || this.checkpointOwners.has(instance)) return;
        // Scope admission outlives individual resumed owners. New owners must
        // seal through that same live processing route, even after full replacement.
        const binding = this.checkpointScopeBindings.get(cemProcessingHostOwnerScope(compiled.declarationScope));
        const seal = binding && this.admittedCheckpointBinding(binding)
            ? (candidate: string, receipt: string) => checkpointProcessingControl(this.processingHost(compiled), { action: 'seal', text: candidate, receipt })
            : undefined;
        let publishedRevision: string | undefined;
        let publishedControls: string | undefined;
        const current = () => {
            if (!instance.isConnected || compiled.declarationScope.disposed || this.declarationForInstance(instance) !== compiled
                || this.frozenSerializedInstances.has(instance)) return false;
            // Attribute/island mutations can precede delivery of MutationObserver.
            // Never drain them into an export as if they had already rendered.
            if (publishedRevision && publishedRevision !== String(this.dataRevisions.get(instance))) {
                this.renderInstance(instance, compiled); return false;
            }
            const state = this.instanceStates.get(instance);
            const records = state?.observer?.takeRecords() ?? [];
            if (state && records.length) {
                this.handleInstanceMutations(instance, compiled, this.ensureDataIsland(instance), state, records); return false;
            }
            const fingerprint = this.checkpointFingerprint(instance, compiled);
            if (!fingerprint) return false;
            if (publishedControls !== fingerprint) {
                if (this.checkpointAdapterOwnsInteraction(compiled) || hasCemManualListboxCheckpoint(instance) || hasCemStandaloneDatalistCheckpoint(instance)) this.checkpointInteractionSettled(instance);
                else this.renderInstance(instance, compiled);
                return false;
            }
            return true;
        };
        let owner: CemCheckpointPublicationOwner;
        try { owner = coordinator.register(this.instanceId(instance), async () => {
            if (!current() || !publishedRevision) return undefined;
            const state = this.instanceStates.get(instance);
            // Live capabilities/resources and host actions need their own resume
            // and outcome admission. Keep the entire domain unavailable rather
            // than omit an owner or manufacture portable state from output.
            if (!state) return undefined;
            const island = this.ensureDataIsland(instance);
            // Bound traversal before allocating serialized markup. Native value
            // envelopes remain inert bytes in the canonical island, never handles.
            let units = 0, length = 0;
            const visit = (node: Node, depth: number): void => {
                if (++units > 16384 || depth > 64) throw new Error('cem.checkpoint.limit');
                length += node.nodeValue?.length ?? 0;
                if (node.nodeType === 1) for (const attr of Array.from((node as Element).attributes)) length += attr.name.length + attr.value.length;
                if (length > 1024 * 1024) throw new Error('cem.checkpoint.limit');
                for (const child of Array.from(node.childNodes)) visit(child, depth + 1);
                if (node.nodeType === 1 && (node as Element).localName === 'template' && 'content' in node) visit((node as HTMLTemplateElement).content, depth + 1);
            };
            visit(island, 0);
            const controls = this.checkpointControls(instance);
            if (!controls) return undefined;
            const host = this.processingHost(compiled);
            await checkpointProcessingControl(host, { action: 'controls', text: JSON.stringify(controls) });
            const runtime = this.checkpointRuntimeState(instance, compiled, state, true);
            if (!runtime) return undefined;
            // Decode only this explicitly named native lifecycle control DTO.
            const validated = JSON.parse(await checkpointProcessingControl(host, { action: 'runtime', text: JSON.stringify(runtime) })) as CemCheckpointRuntimeState;
            if (!current()) return undefined;
            const snapshot = this.snapshotFromCapturedForms(instance, compiled, island, publishedRevision, state, this.captureRenderedForms(instance));
            writeDataIslandHydrationData(island, { ...snapshot, version: '1.0.0-checkpoint.1', checkpointControls: controls, checkpointRuntime: validated,
                resourceState: { ...snapshot.resourceState, ...Object.fromEntries(validated.resources.filter(resource => ['http', 'repository-query', 'storage-status'].includes(resource.kind)).map(resource => {
                    const key = `${resource.kind === 'repository-query' ? 'repository' : resource.kind}:${resource.name}`;
                    return [key, { ...(snapshot.resourceState?.[key] as Record<string, unknown>), status: resource.state }];
                })), checkpointRuntime: { version: validated.version, resources: validated.resources, ...(validated.manualListbox ? { manualListbox: validated.manualListbox } : {}), ...(validated.standaloneDatalist ? { standaloneDatalist: validated.standaloneDatalist } : {}), ...(validated.nativePublication ? { nativePublication: validated.nativePublication } : {}), ...(validated.references ? { references: validated.references } : {}), ...(validated.placements ? { placements: validated.placements } : {}), writers: validated.writers, ...(validated.focus ? { focus: validated.focus } : {}), writeDisposition: validated.writeDisposition } } });
            state.observer?.takeRecords();
            units = 0; length = 0; visit(island, 0);
            return island.outerHTML;
        }, current, this.checkpointEventSequences.get(instance) ?? 0, () => this.checkpointDependencies(instance), { host: instance, resume: this.checkpointResumeAdapter(instance, compiled, () => owner), nativeClient: this.processingHost(compiled).checkpointClient, seal, nativeSources: () => this.checkpointNativeSources.get(instance), resolve: element => this.checkpointOwnedEndpoint(instance, compiled, element), refresh: () => this.checkpointInteractionSettled(instance) }); }
        catch { return; /* Coordinator is blocked; ordinary owner lifecycle continues. */ }
        const published = owner.published;
        owner.published = receipt => {
            publishedRevision = receipt.dataRevision;
            publishedControls = this.checkpointFingerprint(instance, compiled);
            published(coordinator.applicationScoped && compiled.registrationIdentity
                ? { ...receipt, declarationIdentity: compiled.registrationIdentity } : receipt);
        };
        const input = (event?: Event) => {
            if (event && isCemParameterEvent(event)) return;
            // One browser multiline insertion can emit repeated trusted input
            // notifications for its already complete owned plaintext surface.
            // Admit its first value at every owner; later identical fragments
            // do not create additional checkpoint epochs or renders.
            if (event && cemPlaintextEditorDuplicateNativeInput(event)) return;
            // setSelectionRange queues a trusted notification. A capture may
            // already include that exact selection before the task is delivered.
            // Do not turn its late acknowledgment into a new render/input epoch.
            // Synthetic events, changed properties and incomplete native/source
            // fingerprints still take the ordinary invalidation path.
            if (event?.type === 'select' && event.isTrusted && owner.acknowledged
                && instance.isConnected && !compiled.declarationScope.disposed
                && this.checkpointOwners.get(instance)?.owner === owner
                && publishedRevision === String(this.dataRevisions.get(instance))
                && this.checkpointPublishedTokens.get(instance) === this.renderTokens.get(instance)
                && publishedControls !== undefined) {
                try { if (this.checkpointFingerprint(instance, compiled) === publishedControls) return; }
                catch { /* Unprovable state retains ordinary input invalidation. */ }
            }
            // Only the explicitly admitted paired adapter may reset native picker
            // presentation. Edits, focus, keys and commands remain ordinary input.
            if (event?.type === 'toggle' && this.checkpointPresentationResume.get(instance) === event.target) return;
            owner.input();
            this.checkpointEventSequences.set(instance, (this.checkpointEventSequences.get(instance) ?? 0) + 1);
            if (this.checkpointAdapterOwnsInteraction(compiled) || hasCemManualListboxCheckpoint(instance) || hasCemStandaloneDatalistCheckpoint(instance)) this.checkpointInteractionSettled(instance);
            else this.renderInstance(instance, compiled);
        };
        const pointers = new Set<number>(), keys = new Set<string>();
        let gestureTimer: ReturnType<typeof setTimeout> | undefined;
        const beginGesture = (event: Event) => {
            if (isCemParameterEvent(event)) return;
            if (event instanceof PointerEvent) pointers.add(event.pointerId);
            else if (event instanceof KeyboardEvent && ['Enter', ' ', 'Escape'].includes(event.key)) keys.add(event.code || event.key);
            else return;
            if (gestureTimer !== undefined) clearTimeout(gestureTimer);
            this.checkpointInteracting.add(instance); owner.invalidate();
        };
        const endGesture = (event: Event) => {
            const removed = event instanceof PointerEvent ? pointers.delete(event.pointerId) : event instanceof KeyboardEvent ? keys.delete(event.code || event.key) : false;
            if (!removed || pointers.size || keys.size) return;
            // Let native activation/click finish before publishing a settled frame.
            gestureTimer = setTimeout(() => { gestureTimer = undefined; this.checkpointInteracting.delete(instance); input(); }, 0);
        };
        instance.addEventListener('pointerdown', beginGesture, true);
        instance.addEventListener('keydown', beginGesture, true);
        for (const name of ['pointerup', 'pointercancel', 'keyup']) instance.ownerDocument.addEventListener(name, endGesture, true);
        const compositionStart = (event: Event) => {
            if (isCemParameterEvent(event)) return;
            this.checkpointComposing.add(instance);
            owner.invalidate();
        };
        const compositionEnd = (event: Event) => {
            if (isCemParameterEvent(event)) return;
            this.checkpointComposing.delete(instance);
            input();
        };
        instance.addEventListener('compositionstart', compositionStart, true);
        instance.addEventListener('compositionend', compositionEnd, true);
        const events = ['beforeinput', 'input', 'change', 'click', 'submit', 'reset', 'select', 'focusin', 'focusout', 'keydown', 'keyup', 'toggle', 'close', 'cancel'];
        for (const name of events) instance.addEventListener(name, input, true);
        let removed = false;
        let releaseScope = () => undefined as void;
        const detach = () => {
            if (removed) return;
            removed = true; owner.remove(); releaseScope();
            instance.removeEventListener('compositionstart', compositionStart, true);
            instance.removeEventListener('compositionend', compositionEnd, true);
            this.checkpointComposing.delete(instance); this.checkpointInteracting.delete(instance);
            if (gestureTimer !== undefined) clearTimeout(gestureTimer);
            instance.removeEventListener('pointerdown', beginGesture, true); instance.removeEventListener('keydown', beginGesture, true);
            for (const name of ['pointerup', 'pointercancel', 'keyup']) instance.ownerDocument.removeEventListener(name, endGesture, true);
            for (const name of events) instance.removeEventListener(name, input, true);
            this.checkpointOwners.delete(instance);
        };
        releaseScope = onCemDeclarationScopeDispose(compiled.declarationScope, detach);
        this.checkpointOwners.set(instance, { owner, detach, settled: () => {
            if (!(this.checkpointAdapterOwnsInteraction(compiled) || hasCemManualListboxCheckpoint(instance) || hasCemStandaloneDatalistCheckpoint(instance)) || !instance.isConnected || compiled.declarationScope.disposed
                || this.declarationForInstance(instance) !== compiled || !publishedRevision
                || String(this.dataRevisions.get(instance)) !== publishedRevision
                || this.checkpointPublishedTokens.get(instance) !== this.renderTokens.get(instance)) return;
            const fingerprint = this.checkpointFingerprint(instance, compiled);
            if (!fingerprint) return;
            if (publishedControls === fingerprint && owner.acknowledged) return;
            publishedControls = fingerprint;
            owner.published({ instanceId: this.instanceId(instance), declarationIdentity: compiled.artifactId, dataRevision: publishedRevision });
        } });
    }

    private connectProducedInstance(instance: HTMLElement, compiled: CompiledDeclaration): void {
        this.connectRecreatedProviderControl(instance, compiled);
        if (!this.applicationExecutableOwners.has(instance)) {
            const untrack = trackApplicationExecutableOwner(instance, compiled.artifactId, compiled.registrationIdentity, this.checkpointPublicationFor(instance));
            if (untrack) this.applicationExecutableOwners.set(instance, untrack);
        }
        if (this.frozenSerializedInstances.has(instance)) {
            this.renderSettled.set(instance, Promise.resolve());
            return;
        }
        if (!this.initializedInstances.has(instance)) {
            let owner: { host: HTMLElement; island: HTMLTemplateElement } | undefined;
            for (let host: HTMLElement | null = instance; host; host = host.parentElement) {
                if (!host.localName.includes('-')) continue;
                const island = directDataIslands(host)[0];
                if (island?.hasAttribute(NATIVE_SSR_PROFILE_ATTR)) owner = { host, island };
            }
            if (owner) {
                const declaration = this.declarationForInstance(owner.host);
                if (declaration) this.connectCanonicalSsrInstance(owner.host, declaration, owner.island);
                const pending = this.renderSettled.get(owner.host);
                if (owner.host !== instance && pending) this.renderSettled.set(instance, pending);
                return;
            }
        }
        this.installDeclarationStylesheets(compiled);
        const island = this.ensureDataIsland(instance);
        if (!this.checkpointNativeInstances.has(instance) && (compiled.mode !== 'dom' || this.checkpointPublicationFor(instance))) {
            const release = this.processingHost(compiled).checkpointInstance?.(this.instanceId(instance));
            if (release) {
                let stopScope = () => undefined as void;
                const remove = () => { release(); stopScope(); this.checkpointNativeInstances.delete(instance); };
                stopScope = onCemDeclarationScopeDispose(compiled.declarationScope, remove);
                this.checkpointNativeInstances.set(instance, remove);
            }
        }
        this.connectCheckpointOwner(instance, compiled);
        this.ensureModuleUrlContext(instance, compiled);
        if (this.frozenSerializedInstances.has(instance)) {
            this.renderSettled.set(instance, Promise.resolve());
            return;
        }
        this.ensureInstanceScope(instance, compiled);
        if (this.retainedStylesheets && !this.verifiedSsrStylesheetContexts.has(instance)) reconcileStylesheetContextMarker(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        this.observeInstance(instance, island, state);
        if (this.hydratedServerRenders.has(instance) && hasCemPlacementRelationships(instance)) {
            clearCemPlacementRelationships(instance);
            this.hydratedServerRenders.delete(instance);
        }
        connectKeynav(instance, compiled.declarationElement.getAttribute('keynav'),
            compiled.behavior === CEM_COMPOSITE_MENU_CAPABILITY ? handleMenuKeydown : undefined);
        compiled.behavior?.connected?.(instance, this.behaviorContext(instance));
        if (this.hydratedServerRenders.has(instance)) {
            const hydrationSnapshot = this.hydrationSnapshots.get(instance);
            if (
                hydrationSnapshot?.declarationTag === compiled.declarationTag &&
                hydrationSnapshot.templateArtifactId === compiled.artifactId
            ) {
                const bounds = this.renderBounds.get(instance);
                if (bounds && this.canonicalSsrStateful.has(instance)) {
                    this.bindRenderedSliceEventsInRange(instance, compiled, bounds);
                    this.bindRenderedFormEventsInRange(instance, compiled, bounds);
                }
                if (Object.values(state.slices).some((value) => isPlainRecord(value) && value.kind === 'http-request')) {
                    // Serialized metadata has no native document owners. Render the
                    // request declarations again so hydration reacquires their trees.
                    this.hydratedServerRenders.delete(instance);
                    this.renderInstance(instance, compiled);
                    return;
                }
                if ((this.retainedStylesheets && !this.verifiedSsrStylesheetContexts.has(instance))
                    || (compiled.mode === 'dom' && !compiled.stylesheetsReady)) {
                    const token = this.nextRenderToken(instance);
                    const ready = this.retainedStylesheets
                        ? this.ensureRetainedStylesheets(instance, compiled) : this.ensureDomStylesheets(compiled);
                    this.renderSettled.set(instance, ready.then(() => {
                        if (this.renderTokens.get(instance) !== token || !instance.isConnected || compiled.declarationScope.disposed) return;
                        if (this.stylesheetConnections.get(instance)?.signal.aborted) return;
                        if (this.retainedStylesheets) this.stylesheetReady.add(instance);
                        compiled.behavior?.rendered?.(instance, this.behaviorContext(instance));
                        this.checkRenderedControl(instance, compiled);
                    }));
                } else {
                    this.renderSettled.set(instance, Promise.resolve());
                    compiled.behavior?.rendered?.(instance, this.behaviorContext(instance));
                    this.checkRenderedControl(instance, compiled);
                }
                return;
            }
            this.hydratedServerRenders.delete(instance);
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_declaration_artifact_mismatch',
                    'SSR hydration declaration or template artifact did not match the current compiled declaration',
                    instance.localName,
                ),
            ]);
            this.renderSettled.set(instance, Promise.resolve());
            return;
        }
        this.renderInstance(instance, compiled);
    }

    private connectCanonicalSsrInstance(instance: HTMLElement, compiled: CompiledDeclaration, island: HTMLTemplateElement): void {
        if (this.canonicalSsrAdmissions.has(instance) || this.initializedInstances.has(instance)) return;
        const Observer = instance.ownerDocument.defaultView?.MutationObserver;
        let changed = false;
        const observer = Observer && new Observer(() => { changed = true; });
        const observe = (node: Node) => observer?.observe(node, {
            subtree: true, childList: true, attributes: true, characterData: true,
        });
        const observeIsland = (template: HTMLTemplateElement) => {
            observe(template.content);
            const source = islandCemPayloadTemplate(template);
            if (source) observe(source.content);
        };
        observe(instance);
        observeIsland(island);
        observe(compiled.declarationElement);
        for (const template of directTemplateChildren(compiled.declarationElement)) observe(template.content);
        const resourceAbort = new AbortController();
        let resourceDeadline: ReturnType<typeof setTimeout> | undefined;
        const entry = { cancel: () => { changed = true; resourceAbort.abort(); observer?.disconnect(); } };
        const members = new Map([[instance, island]]);
        this.canonicalSsrAdmissions.set(instance, entry);
        const pending = (async () => {
            // Passive inline declarations can upgrade their hosts in either order
            // during the same custom element reaction turn.
            await Promise.resolve();
            if (this.canonicalSsrAdmissions.get(instance) !== entry) return;
            const groupPending = this.renderSettled.get(instance);
            try {
                for (const nested of instance.querySelectorAll<HTMLTemplateElement>(
                    `template[${DATA_ISLAND_ATTR}="${DATA_ISLAND_VALUE}"][${NATIVE_SSR_PROFILE_ATTR}]`,
                )) {
                    if (nested === island) continue;
                    const host = nested.parentElement;
                    if (!host || members.has(host) || members.size >= 64 || this.canonicalSsrAdmissions.has(host)) {
                        throw new Error('cem.ssr.resume_participants');
                    }
                    members.set(host, nested);
                    this.canonicalSsrAdmissions.set(host, entry);
                    if (groupPending) this.renderSettled.set(host, groupPending);
                    observeIsland(nested);
                }
                // Map metadata is inspected asynchronously before an inline declaration
                // registers its tag. The entire captured group stays fenced while it settles.
                const unavailable = [...members.keys()].filter(host => !this.declarationForInstance(host));
                if (unavailable.length) {
                    const declarations = new Set<HTMLElement>();
                    for (const host of unavailable) {
                        for (let container = host.parentElement; container; container = container.parentElement) {
                            if (container !== host.ownerDocument.body && !container.hasAttribute(DECLARATION_REGISTRY_ATTR)) continue;
                            for (const child of container.children) {
                                if (child instanceof host.ownerDocument.defaultView!.HTMLElement
                                    && child.localName === this.declarationTag && child.getAttribute('tag') === host.localName) {
                                    declarations.add(child);
                                }
                            }
                        }
                    }
                    if (declarations.size > 64) throw new Error('cem.ssr.resume_declarations');
                    await Promise.all([...declarations].map(element => this.whenDeclarationSettled(element)));
                }
                const defaultScope = DEFAULT_SCOPE_POLICY_STAMP + (this.retainedStylesheets ? RETAINED_STYLESHEET_SCOPE_STAMP : '');
                const source = compiled.cemMlSource;
                if (!observer || source === null || this.scopePolicyStamp !== defaultScope
                    || this.privacyPolicyStamp !== DEFAULT_PRIVACY_POLICY_STAMP) {
                    throw new Error('cem.ssr.resume_profile_unsupported');
                }
                const nestedDeclarations = new Map<string, { tag: string; version: string; source: string }>();
                const participants = Array.from(members, ([host, memberIsland]) => {
                    const declaration = this.declarationForInstance(host);
                    if (!declaration || (host === instance && declaration !== compiled)
                        || !this.matchesSsrDeclarationRegistry(declaration.declarationElement, host)
                        || this.initializedInstances.has(host) || directDataIslands(host).length !== 1
                        || host.firstElementChild !== memberIsland || declaration.mode !== 'cem-ml'
                        || declaration.cemMlSource === null || declaration.pinnedDeclaration || declaration.payloadContract
                        || (declaration.behavior && (declaration.behavior !== CEM_NATIVE_SORT_ACTION_CAPABILITY
                            || declaration.declarationElement.getAttribute('capability') !== 'native-sort-action'))
                        || (declaration.linkBaseUrl !== null && declaration.linkBaseUrl !== host.ownerDocument.baseURI)) {
                        throw new Error('cem.ssr.resume_profile_unsupported');
                    }
                    const element = declaration.declarationElement;
                    const templates = directTemplateChildren(element);
                    const verified = this.verifiedSsrDeclarations.get(element);
                    if (declaration.sourceRef?.kind === 'inline') {
                        const shape = analyzeDeclarationElement(element);
                        const template = templates[0];
                        if (!element.isConnected || !shape.ok || shape.src || shape.tag !== declaration.producedTag
                            || element.hasAttribute(SSR_DECLARATION_RECEIPT)
                            || shape.version !== declaration.declarationVersion || !template || templateMode(template) !== 'cem-ml'
                            || templateSourceText(template) !== declaration.cemMlSource
                            || (element.getAttribute('capability')?.trim() && declaration.behavior !== CEM_NATIVE_SORT_ACTION_CAPABILITY)
                            || template.getAttribute('capability')?.trim()) {
                            throw new Error('cem.ssr.resume_stale_declaration');
                        }
                    } else if (declaration.sourceRef?.kind !== 'url' || !verified
                        || verified.receipt !== element.getAttribute(SSR_DECLARATION_RECEIPT)
                        || verified.source !== declaration.cemMlSource || verified.src !== element.getAttribute('src')
                        || verified.base !== element.ownerDocument.baseURI
                        || declaration.declarationVersion !== element.getAttribute('version')
                        || verified.scope !== (element.getAttribute('scope') ?? undefined)) {
                        throw new Error('cem.ssr.resume_declaration_resource');
                    }
                    observe(element);
                    for (const template of templates) observe(template.content);
                    if (host !== instance) {
                        nestedDeclarations.set(declaration.producedTag, {
                            tag: declaration.producedTag, version: declaration.declarationVersion ?? '',
                            source: declaration.cemMlSource,
                        });
                    }
                    return { host, island: memberIsland, declaration };
                });
                const declarations = [...new Set(participants.map(({ declaration }) => declaration.declarationElement))];
                const base = instance.ownerDocument.baseURI;
                const proofScopes = new Map<Element, ReturnType<typeof snapshotApplicationNetwork>>();
                const authorize = (url: string, elements: readonly Element[]): SsrNetworkLease[] => {
                    const leases: SsrNetworkLease[] = [];
                    for (const element of elements) {
                        let authority = proofScopes.get(element);
                        if (!authority) proofScopes.set(element, authority = snapshotApplicationNetwork(element));
                        const lease = authority.transport();
                        if (!lease) continue;
                        lease.check(new URL(url), 'GET', 'omit');
                        leases.push(lease);
                    }
                    return leases;
                };
                let verifyDocumentMap: (() => void) | undefined;
                const proofCurrent = () => {
                    for (const scope of proofScopes.values()) scope.current();
                    if (participants.some(({ host, declaration }) =>
                        !this.matchesSsrDeclarationRegistry(declaration.declarationElement, host))) {
                        throw new Error('cem.ssr.resume_declaration_registry');
                    }
                    verifyDocumentMap?.();
                };
                const cssConsumers = new Map<string, Set<HTMLElement>>();
                for (const { host, island: memberIsland, declaration } of participants) {
                    const verified = this.verifiedSsrDeclarations.get(declaration.declarationElement);
                    if (verified) authorize(readSsrSourceReceipt(verified.receipt, 64 * 1024).url, [declaration.declarationElement, host]);
                    for (const { url } of collectSsrStylesheetReceipts([declaration.declarationElement, memberIsland])) {
                        let consumers = cssConsumers.get(url);
                        if (!consumers) cssConsumers.set(url, consumers = new Set());
                        consumers.add(host);
                    }
                }
                const cssProofs = collectSsrStylesheetReceipts([...declarations, ...members.values()]).map(receipt =>
                    ({ receipt, leases: authorize(receipt.url, [...cssConsumers.get(receipt.url)!]) }));
                let payloadBytes = 0;
                const payloadProofs = participants.flatMap(({ host, island: memberIsland }) => {
                    const raw = memberIsland.getAttribute(SSR_PAYLOAD_RECEIPT);
                    if (raw === null) return [];
                    const receipt = readSsrSourceReceipt(raw, 32 * 1024);
                    payloadBytes += receipt.byteLength;
                    if (payloadBytes > this.nativeValueLimits.maxBytes) throw new Error('cem.ssr.resume_resource_bounds');
                    return [{ host, receipt, leases: authorize(receipt.url, [host]) }];
                });
                const moduleConsumers = new Map<CompiledDeclaration, HTMLElement[]>();
                for (const { host, declaration } of participants) {
                    if (!declaration.declarationElement.hasAttribute(SSR_MODULES_RECEIPT)) continue;
                    if (!moduleConsumers.has(declaration)) moduleConsumers.set(declaration, []);
                    moduleConsumers.get(declaration)!.push(host);
                }
                const moduleReads = new Map<string, Uint8Array>();
                const moduleClosures = new Map<CompiledDeclaration, CemMlTemplateModuleClosure>();
                let moduleBytes = 0;
                const cssReads: [string, Uint8Array, true?][] = [];
                if (cssProofs.length && !this.retainedStylesheets) throw new Error('cem.ssr.resume_stylesheets');
                if (cssProofs.length || payloadProofs.length || moduleConsumers.size) resourceDeadline = setTimeout(() => resourceAbort.abort(), 5000);
                const externalMapOwners = [...moduleConsumers.keys()].map(({ declarationElement }) =>
                    declarationElement.getAttribute(SSR_EXTERNAL_MAP_RECEIPT));
                const externalRaw = externalMapOwners.find(raw => raw !== null);
                let externalModuleRoot: CemBrowserModuleUrlContext | undefined;
                if (externalRaw === undefined && moduleConsumers.size
                    && instance.ownerDocument.querySelector(SSR_EXTERNAL_MAP_SELECTOR)) {
                    throw new Error('cem.ssr.resume_document_map');
                }
                if (externalRaw !== undefined) {
                    const document = instance.ownerDocument;
                    const maps = document.querySelectorAll(SSR_EXTERNAL_MAP_SELECTOR);
                    const map = maps[0];
                    const authored = map?.getAttribute('content');
                    const receipt = readSsrSourceReceipt(externalRaw, 64 * 1024);
                    if (externalMapOwners.some(raw => raw !== externalRaw) || !authored || authored.length > 4096
                        || maps.length !== 1 || map.parentElement !== document.head || map.attributes.length !== 2
                        || authored.trim() !== authored || /[\\\p{Cc}]/u.test(authored)
                        || !/^(?:\.\.?\/|\/|https?:\/\/)/u.test(authored)
                        || new URL(authored, base).href !== receipt.url
                        || receipt.contentType !== SSR_EXTERNAL_MAP_TYPE
                        || document.querySelector('script[type="importmap"]')
                        || [...moduleConsumers.keys()].some(({ declarationElement }) => declarationElement.hasAttribute(SSR_DOCUMENT_MAP_HASH))) {
                        throw new Error('cem.ssr.resume_document_map');
                    }
                    const binding = new TextEncoder().encode(authored);
                    if (binding.length > 4096 || receipt.byteLength + binding.length > this.nativeValueLimits.maxBytes) {
                        throw new Error('cem.ssr.resume_template_import_bounds');
                    }
                    observe(map);
                    verifyDocumentMap = () => {
                        const current = document.querySelectorAll(SSR_EXTERNAL_MAP_SELECTOR);
                        if (document.baseURI !== base || current.length !== 1 || current[0] !== map
                            || map.parentElement !== document.head || map.attributes.length !== 2
                            || map.getAttribute('content') !== authored || document.querySelector('script[type="importmap"]')) {
                            throw new Error('cem.ssr.resume_document_map');
                        }
                    };
                    const leases = authorize(receipt.url, [map,
                        ...[...moduleConsumers].flatMap(([declaration, hosts]) => [declaration.declarationElement, ...hosts])]);
                    const { bytes } = await fetchSsrSource(document, receipt, [SSR_EXTERNAL_MAP_TYPE],
                        this.ssrCrossOriginReads, resourceAbort.signal, leases);
                    const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
                    const { sourceHash } = await this.renderSupport(compiled.declarationScope)
                        .cemMlTemplateArtifactPayloadKey(text, 'dev');
                    if (sourceHash !== `cem-bin/1+blake3:${receipt.hash}`) {
                        throw new Error('cem.ssr.resume_document_map');
                    }
                    proofCurrent();
                    const importMap = JSON.parse(text) as CemBrowserImportMap;
                    const root = createBrowserModuleUrlRoot(document, this.scopePolicyStamp, {
                        baseUrl: receipt.url, importMap,
                    });
                    if (root.diagnostics.length) throw new Error('cem.ssr.resume_document_map');
                    externalModuleRoot = root.context;
                    moduleReads.set(SSR_DOCUMENT_MAP_INPUT, binding);
                    moduleReads.set(SSR_EXTERNAL_MAP_INPUT, bytes);
                    moduleBytes += binding.length + bytes.length;
                }
                for (const [declaration, hosts] of moduleConsumers) {
                    const element = declaration.declarationElement;
                    const receipts = readSsrModuleReceipts(element.getAttribute(SSR_MODULES_RECEIPT)!);
                    const support = this.renderSupport(declaration.declarationScope);
                    const expectedMap = element.getAttribute(SSR_DOCUMENT_MAP_HASH);
                    if (expectedMap !== null) {
                        const maps = element.ownerDocument.querySelectorAll('script[type="importmap"]');
                        const map = maps[0];
                        const text = map?.textContent ?? '';
                        const bytes = new TextEncoder().encode(text);
                        const previous = moduleReads.get(SSR_DOCUMENT_MAP_INPUT);
                        if (maps.length !== 1 || map.parentElement !== element.ownerDocument.head
                            || map.attributes.length !== 1 || bytes.length > 64 * 1024
                            || !/^[0-9a-f]{64}$/u.test(expectedMap)) {
                            throw new Error('cem.ssr.resume_document_map');
                        }
                        observe(map);
                        verifyDocumentMap = () => {
                            const current = element.ownerDocument.querySelectorAll('script[type="importmap"]');
                            if (current.length !== 1 || current[0] !== map || map.parentElement !== element.ownerDocument.head
                                || map.attributes.length !== 1 || map.textContent !== text) {
                                throw new Error('cem.ssr.resume_document_map');
                            }
                        };
                        const { sourceHash } = await support.cemMlTemplateArtifactPayloadKey(text, 'dev');
                        if (sourceHash !== `cem-bin/1+blake3:${expectedMap}`
                            || (previous && new TextDecoder().decode(previous) !== text)) {
                            throw new Error('cem.ssr.resume_document_map');
                        }
                        if (!previous) {
                            moduleReads.set(SSR_DOCUMENT_MAP_INPUT, bytes);
                            moduleBytes += bytes.length;
                        }
                    }
                    const loader = this.declarationModuleLoader(declaration, undefined, externalModuleRoot);
                    const closure = await support.preflightCemMlTemplateModules(declaration.cemMlSource!, {
                        ...loader,
                        load: async url => {
                            proofCurrent();
                            const receipt = receipts.get(url);
                            if (!receipt) throw new Error('cem.ssr.resume_template_import_identity');
                            const leases = authorize(url, [element, ...hosts]);
                            let bytes = moduleReads.get(url);
                            if (!bytes) {
                                moduleBytes += receipt.byteLength;
                                if (moduleBytes > this.nativeValueLimits.maxBytes || moduleReads.size >= 64 + Number(moduleReads.has(SSR_DOCUMENT_MAP_INPUT))
                                    + Number(moduleReads.has(SSR_EXTERNAL_MAP_INPUT))) {
                                    throw new Error('cem.ssr.resume_template_import_bounds');
                                }
                                ({ bytes } = await fetchSsrSource(element.ownerDocument, receipt, ['text/cem-ml'],
                                    this.ssrCrossOriginReads, resourceAbort.signal, leases));
                                moduleReads.set(url, bytes);
                            }
                            const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
                            const hash = (await support.cemMlTemplateArtifactPayloadKey(text, 'dev')).sourceHash;
                            if (bytes.byteLength !== receipt.byteLength || hash !== `cem-bin/1+blake3:${receipt.hash}`) {
                                throw new Error('cem.ssr.resume_template_import_identity');
                            }
                            proofCurrent();
                            receipts.delete(url);
                            return text;
                        },
                    });
                    if (receipts.size) throw new Error('cem.ssr.resume_template_import_identity');
                    moduleClosures.set(declaration, closure);
                }
                for (const { receipt, leases } of cssProofs) {
                    proofCurrent();
                    const { bytes, crossOrigin } = await fetchSsrSource(instance.ownerDocument, receipt, SSR_STYLESHEET_RESOURCE_TYPES,
                        this.ssrCrossOriginReads, resourceAbort.signal, leases);
                    cssReads.push(crossOrigin ? [receipt.url, bytes, true] : [receipt.url, bytes]);
                }
                const payloads: { host: HTMLElement; bytes: Uint8Array }[] = [];
                for (const { host, receipt, leases } of payloadProofs) {
                    proofCurrent();
                    const { bytes } = await fetchSsrSource(host.ownerDocument, receipt, ['text/cem-ml'],
                        this.ssrCrossOriginReads, resourceAbort.signal, leases);
                    payloads.push({ host, bytes });
                }
                proofCurrent();
                const decisions = await this.renderSupport(compiled.declarationScope).admitCanonicalSsrInstance(
                    instance, compiled.producedTag, compiled.declarationVersion ?? '', source, this.nativeValueLimits,
                    [...members.keys()], [...nestedDeclarations.values()], declarations, payloads,
                    cssReads.length ? cssReads : undefined,
                    moduleReads.size ? [...moduleReads] : undefined,
                );
                const resourceDependent = cssReads.length > 0 || payloads.length > 0 || moduleReads.size > 0
                    || participants.some(({ declaration }) => declaration.sourceRef?.kind === 'url');
                const statefulGroup = decisions.some(decision => decision.stateful);
                if ((resourceDependent && decisions.some(decision => decision.decision !== 'adopt'))
                    || (statefulGroup && payloads.length > 0)) {
                    throw new Error('cem.ssr.resume_resource_profile');
                }
                if (this.canonicalSsrAdmissions.get(instance) !== entry || !instance.isConnected) return;
                const assertCurrent = () => {
                    proofCurrent();
                    if (changed || observer.takeRecords().length || compiled.declarationScope.disposed
                        || ((resourceDependent || participants.some(({ declaration }) => declaration.linkBaseUrl !== null))
                            && instance.ownerDocument.baseURI !== base)
                        || participants.some(({ host, declaration }) => !host.isConnected || !instance.contains(host)
                            || this.canonicalSsrAdmissions.get(host) !== entry || this.declarationForInstance(host) !== declaration)) {
                        throw new Error('cem.ssr.resume_stale');
                    }
                };
                assertCurrent();
                const document = instance.ownerDocument;
                const admittedDeclarations = new Set(participants.map(({ declaration }) => declaration));
                const sharedScopes = new Set(participants.flatMap(({ declaration }) => declaration.sharedStyleScope ? [declaration.sharedStyleScope] : []));
                const assertSharedStylesheetOwners = () => {
                    if ([...(this.declarationsByDocument.get(document)?.values() ?? [])].some(declaration =>
                        declaration.sharedStyleScope && sharedScopes.has(declaration.sharedStyleScope) && !admittedDeclarations.has(declaration))) {
                        throw new Error('cem.ssr.resume_shared_stylesheet_owner');
                    }
                };
                assertSharedStylesheetOwners();
                const targets = participants.map(({ host, island: memberIsland, declaration }, index) => {
                    const decision = decisions[index];
                    const styleNodes = [
                        ...declaration.declarationElement.querySelectorAll<HTMLStyleElement>(':scope > style[data-cem-declaration-style]'),
                        ...host.querySelectorAll<HTMLStyleElement>(':scope > style[data-cem-instance-style]'),
                    ];
                    if (styleNodes.some(style => !matchesLiveSsrStylesheet(style))
                        || (!this.retainedStylesheets && styleNodes.length > 0)) throw new Error('cem.ssr.resume_stylesheets');
                    const bounds = directRenderBounds(host);
                    const root = bounds && firstRenderedElementBetween(bounds);
                    if (!bounds || (decision.decision === 'adopt' && !root)) throw new Error('cem.ssr.resume_bounds');
                    const contextRoot = directIslandContextRoot(memberIsland);
                    if (!contextRoot || Object.entries(DATA_ISLAND_NAMESPACE_BINDINGS).some(([prefix, namespace]) =>
                        contextRoot.getAttribute(`xmlns:${prefix}`) !== namespace)
                        || DATA_ISLAND_SECTION_ORDER.some(name => !directIslandSection(memberIsland, name))) {
                        throw new Error('cem.ssr.resume_dom_targets');
                    }
                    const forms = decision.stateful ? this.captureRenderedForms(host, bounds, true)
                        : { formData: {}, validationState: {}, sliceMirrors: {} };
                    if (!matchesCanonicalSsrFormOwners(decision.controls)) throw new Error('cem.ssr.resume_form_owner');
                    const payload = directIslandSection(memberIsland, DATA_ISLAND_SECTIONS.payload)!;
                    const explicit = payload.getAttribute(DATA_ISLAND_EXPLICIT_PAYLOAD_ATTR) === 'true';
                    const snapshot = this.snapshotFromCapturedForms(host, declaration, memberIsland, '0', undefined,
                        forms, false, decision.instanceId);
                    if (statefulGroup && explicit) snapshot.payload = serializePayload(memberIsland, true);
                    if (decision.stateful) {
                        const defaults = readIslandRecordSection(memberIsland, DATA_ISLAND_SECTIONS.slices);
                        if (Object.keys(forms.sliceMirrors).some(name => Object.hasOwn(defaults, name))) {
                            throw new Error('cem.ssr.resume_form_slice_collision');
                        }
                        snapshot.slices = { ...defaults, ...snapshot.slices };
                    }
                    snapshot.declarationVersion = decision.declarationVersion ?? undefined;
                    return { host, island: memberIsland, declaration, decision, bounds, root, snapshot, forms, payload, explicit, styleNodes };
                });
                const baselines = new Map<HTMLElement, Awaited<ReturnType<CemElementRuntime['prepareCanonicalSsrState']>>>();
                if (statefulGroup || externalModuleRoot || targets.some(({ declaration }) => declaration.behavior === CEM_NATIVE_SORT_ACTION_CAPABILITY)) {
                    const nestedPayloads = new Map(targets.slice(1).map(({ host, payload, explicit }) => [host, { container: payload, explicit }]));
                    for (const target of targets) {
                        if (target.payload.getAttribute('content-type') !== DATA_ISLAND_HTML_CONTENT_TYPE) {
                            throw new Error('cem.ssr.resume_stateful_profile');
                        }
                        baselines.set(target.host, await this.prepareCanonicalSsrState(target.host, target.island,
                            target.declaration, target.bounds, target.snapshot, nestedPayloads,
                            moduleClosures.get(target.declaration), proofCurrent));
                        assertCurrent();
                    }
                    assertSharedStylesheetOwners();
                    if (targets.some(target => target.styleNodes.some(style => !matchesLiveSsrStylesheet(style))
                        || !matchesCanonicalSsrFormOwners(target.decision.controls)
                        || (target.decision.stateful && !resourceValuesEqual(target.forms,
                            this.captureRenderedForms(target.host, target.bounds, true))))) {
                        throw new Error('cem.ssr.resume_stale');
                    }
                    const lookup = (owner: HTMLElement, element: Element) => baselines.get(owner)?.sliceBindings.get(element);
                    const owners = new Map(targets.map(({ host, decision }) => [decision.instanceId, host]));
                    for (const { host, decision } of targets) {
                        for (const { element, payloadKey, sliceOwner } of decision.controls) {
                            if (!sliceOwner) continue;
                            const binding = lookup(host, element);
                            if (!binding || capturedSliceControlKey(binding) !== payloadKey
                                || this.renderedSliceBindingOwner(host, element, lookup) !== owners.get(sliceOwner)) {
                                throw new Error('cem.ssr.resume_slice_owner');
                            }
                        }
                    }
                }

                // Validate every target before changing any island or attaching a lifecycle.
                const identities = nativeSsrIds.get(document) ?? new Map<string, WeakRef<HTMLElement>>();
                for (const [id, owner] of identities) if (!owner.deref()) identities.delete(id);
                let identityCount = identities.size;
                for (const { host, decision } of targets) {
                    const owner = identities.get(decision.instanceId)?.deref();
                    if (owner ? owner !== host : ++identityCount > 64) throw new Error('cem.ssr.resume_instance_identity');
                }
                assertCurrent();
                observer.disconnect();
                nativeSsrIds.set(document, identities);
                for (const { host, island: memberIsland, declaration, decision, bounds, root, snapshot, styleNodes } of targets) {
                    identities.set(decision.instanceId, new WeakRef(host));
                    this.instanceIds.set(host, decision.instanceId);
                    this.dataRevisions.set(host, 0);
                    this.renderBounds.set(host, bounds);
                    if (decision.instanceStylesheets && !memberIsland.hasAttribute(SSR_STYLESHEETS_RECEIPT)) this.portableSsrInstanceStyles.add(host);
                    const verifiedModules = moduleConsumers.has(declaration);
                    if (cssReads.length || verifiedModules) {
                        this.verifiedSsrStylesheetContexts.set(host, host.getAttribute(STYLE_CONTEXT_ATTR));
                        const cssScope = verifiedModules || cssProofs.some(proof => cssConsumers.get(proof.receipt.url)?.has(host))
                            ? proofScopes.get(host)?.transport() : undefined;
                        const signal = cssScope?.signal;
                        if (signal) {
                            const stop = () => {
                                signal.removeEventListener('abort', retire);
                                this.verifiedSsrStylesheetStops.delete(host);
                            };
                            const retire = () => {
                                stop();
                                if (!this.verifiedSsrStylesheetContexts.delete(host)) return;
                                reconcileStylesheetContextMarker(host);
                                for (const style of styleNodes) if (style.parentElement === host) style.remove();
                            };
                            signal.addEventListener('abort', retire, { once: true });
                            this.verifiedSsrStylesheetStops.set(host, { stop, retire });
                        }
                    }
                    this.hydrationSnapshots.set(host, snapshot);
                    const baseline = baselines.get(host);
                    if (baseline) {
                        baseline.commit();
                        this.processingRenderPlans.set(host, baseline.plan);
                        if (baseline.stagedArtifact) {
                            const { key, entry } = baseline.stagedArtifact;
                            let entries = this.processingArtifacts.get(declaration);
                            if (!entries) this.processingArtifacts.set(declaration, entries = new WeakMap());
                            entries.set(key, Promise.resolve(entry));
                        }
                    }
                    if (decision.stateful) this.canonicalSsrStateful.add(host);
                    if (decision.decision === 'adopt' && root) {
                        root.setAttribute(RENDER_TEMPLATE_ARTIFACT_ID_ATTR, declaration.artifactId);
                        root.setAttribute(RENDER_DATA_REVISION_ATTR, '0');
                        root.setAttribute(SOURCE_FIDELITY_ATTR, 'declaration-only');
                        this.hydratedServerRenders.add(host);
                        if (decision.reflectedDefaults) this.adoptedSsrDefaults.set(host, new Map(Object.entries(decision.reflectedDefaults)));
                        const declared = declaration.declarationElement;
                        if (declarationRegistryOwner(declared)?.getAttribute(DECLARATION_REGISTRY_ATTR)?.startsWith('ssr-demo-')) {
                            this.adoptedDemoStyles.set(declared, new Map(styleNodes.filter(style => style.parentElement === declared)
                                .map(style => [style, style.outerHTML])));
                        }
                    } else {
                        const code = decision.declarationVersion === null ? 'cem-element.hydration_declaration_version_missing'
                            : 'cem-element.hydration_declaration_version_incompatible';
                        this.recordDiagnostics(host, [renderDiagnostic(code,
                            'The understood canonical island requires rendering with the current declaration version', host.localName, 'warning')]);
                    }
                    writeDataIslandHydrationData(memberIsland, snapshot);
                    memberIsland.removeAttribute(NATIVE_SSR_PROFILE_ATTR);
                    memberIsland.removeAttribute(SSR_PAYLOAD_RECEIPT);
                    memberIsland.removeAttribute(SSR_STYLESHEETS_RECEIPT);
                    this.initializedInstances.add(host);
                    this.canonicalSsrAdmissions.delete(host);
                }
                for (const { host, declaration } of targets) this.connectProducedInstance(host, declaration);
                await Promise.all(targets.map(({ host }) => this.renderSettled.get(host)));
            } catch (error) {
                if (this.canonicalSsrAdmissions.get(instance) !== entry || !instance.isConnected) return;
                for (const host of members.keys()) {
                    if (!host.isConnected || this.canonicalSsrAdmissions.get(host) !== entry) continue;
                    this.frozenSerializedInstances.add(host);
                    this.initializedInstances.add(host);
                    this.recordDiagnostics(host, [renderDiagnostic('cem-element.hydration_native_refused',
                        error instanceof Error ? error.message : String(error), host.localName)]);
                }
            } finally {
                clearTimeout(resourceDeadline);
                resourceAbort.abort();
                observer?.disconnect();
                for (const host of members.keys()) {
                    if (this.canonicalSsrAdmissions.get(host) === entry) this.canonicalSsrAdmissions.delete(host);
                }
            }
        })();
        this.renderSettled.set(instance, pending);
    }

    private async prepareCanonicalSsrState(host: HTMLElement, island: HTMLTemplateElement, compiled: CompiledDeclaration,
        bounds: RenderBounds, snapshot: DataIslandSnapshot,
        nestedPayloads: ReadonlyMap<Element, { container: Element; explicit: boolean }>,
        moduleClosure?: CemMlTemplateModuleClosure,
        proofCurrent?: () => void,
    ): Promise<ReturnType<typeof prepareRetainedSsrPatchBaseline> & {
        plan: CemProcessingRenderPlanHandle;
        stagedArtifact?: { key: object; entry: ProcessingArtifactEntry };
    }> {
        const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
        if (!payload || compiled.xpathFunctionsRef || this.elementReferenceInputsOption || this.nativeSuggestionsInputsOption
            || this.localSuggestionsEnabled || this.checkpointPublicationFor(host)) throw new Error('cem.ssr.resume_stateful_profile');
        const data = wasmTemplateData(snapshot, compiled.declaredAttributes);
        const nativePayload = await this.renderSupport(compiled.declarationScope).captureDomPayload(payload, this.nativeValueLimits);
        const authority = moduleAuthorityFor(compiled, host);
        const bindings = Object.keys(data);
        const stagedArtifact = moduleClosure && {
            key: authority?.key ?? compiled,
            entry: await this.compileSsrBaselineArtifact(compiled, bindings, moduleClosure, proofCurrent),
        };
        const { artifact } = stagedArtifact ? stagedArtifact.entry.result
            : await this.ensureProcessingArtifact(host, compiled, bindings, authority);
        const revision = {
            instanceId: snapshot.instanceId,
            dataRevision: snapshot.dataRevision,
            templateArtifactId: snapshot.templateArtifactId,
            scopePolicyStamp: snapshot.scopePolicyStamp,
            ariaReferenceProfile: snapshot.ariaReferenceProfile,
            outputTarget: snapshot.outputTarget,
        };
        const result = await this.processingHost(compiled).renderDiff({
            artifact, revision, snapshot, data, nativePayload, nativeValueLimits: this.nativeValueLimits,
            previousRenderPlan: null, scopeUid: this.currentScopeUid(host, compiled), payloadStylesInstalled: !!this.retainedStylesheets,
        }).result;
        authority?.current();
        if (result.resourceControls.length || result.elementPlacementUses?.length || result.suggestionPlacements?.length
            || result.diagnostics.some(d => d.severity === 'error' || d.severity === 'fatal')
            || result.hostAttributeUpdates.some(update => host.getAttribute(update.name) !== update.value)) {
            throw new Error('cem.ssr.resume_stateful_profile');
        }
        return { ...prepareRetainedSsrPatchBaseline(bounds, result.frames, revision, nestedPayloads),
            plan: result.nextRenderPlan, stagedArtifact: stagedArtifact || undefined };
    }

    private async compileSsrBaselineArtifact(compiled: CompiledDeclaration, renderBindings: readonly string[],
        closure: CemMlTemplateModuleClosure, current?: () => void): Promise<ProcessingArtifactEntry> {
        if (!compiled.registrationIdentity || compiled.cemMlSource === null) {
            throw new Error('cem.ssr.resume_stateful_declaration');
        }
        const hostBindings = [
            ...compiled.declaredAttributes.map(attribute => attribute.name),
            ...compiled.declaredSlices.map(slice => slice.name),
            ...renderBindings, 'suggestions',
        ];
        const input: CemProcessingCompileInput = {
            language: 'cem-ml', producedTag: compiled.producedTag, templateArtifactId: compiled.artifactId,
            registrationIdentity: compiled.registrationIdentity, sourceRef: compiled.sourceRef,
            source: createCemProcessingTextSource(compiled.cemMlSource), resolverIdentity: compiled.resolverIdentity,
            scopePolicyStamp: this.scopePolicyStamp, sourceMapMode: 'dev', hostBindings,
            moduleClosure: { ...closure, parameterContract: [...new Set(hostBindings)].sort() },
        };
        current?.();
        const result = await this.processingHost(compiled).compile(input, current).result;
        current?.();
        if (result.diagnostics.some(diagnostic => diagnostic.severity === 'error' || diagnostic.severity === 'fatal')) {
            throw new Error('cem.ssr.resume_stateful_declaration');
        }
        return { result, input };
    }

    private disconnectProducedInstance(instance: HTMLElement): void {
        this.formResetPublications.get(instance)?.stop();
        this.formResetPublications.delete(instance);
        this.selectionInputEpochs.delete(instance);
        this.nativeSliceCaptures.get(instance)?.stop();
        this.nativeSliceCaptures.delete(instance);
        this.recreatedProviderControls.get(instance)?.stopWatching?.();
        this.applicationExecutableOwners.get(instance)?.();
        this.applicationExecutableOwners.delete(instance);
        this.verifiedSsrStylesheetStops.get(instance)?.retire();
        disconnectKeynav(instance);
        this.controlNameChecks.get(instance)?.();
        this.controlNameChecks.delete(instance);
        this.canonicalSsrAdmissions.get(instance)?.cancel();
        this.canonicalSsrAdmissions.delete(instance);
        this.checkpointNativeSources.delete(instance);
        this.checkpointNativeInstances.get(instance)?.();
        this.checkpointOwners.get(instance)?.detach();
        this.checkpointOwners.delete(instance);
        this.checkpointPublishedTokens.delete(instance);
        this.localSuggestionsInstances.delete(instance);
        this.nativeSuggestionsCompilations.delete(instance);
        this.nativeSuggestionsBindings.get(instance)?.release();
        this.nativeSuggestionsBindings.delete(instance);
        this.committedSuggestionRows.delete(instance);
        clearCemPlacementRelationships(instance);
        const producer = this.instanceIds.get(instance);
        if (producer) this.placementCoordinator?.release(producer);
        this.placementInputs.delete(instance);
        this.declarationForInstance(instance)?.behavior?.disconnected?.(instance, this.behaviorContext(instance));
        this.moduleInstanceContexts.delete(instance);
        this.referenceInputControllers.get(instance)?.abort();
        this.publicationControllers.get(instance)?.abort();
        this.stylesheetConnections.get(instance)?.release();
        this.stylesheetConnections.delete(instance);
        this.stylesheetReady.delete(instance);
        this.instanceStylesheets.get(instance)?.installation.dispose();
        this.instanceStylesheets.delete(instance);
        const state = this.instanceStates.get(instance);
        state?.observer?.disconnect();
        if (state) {
            for (const active of Object.values(state.httpResources)) this.releaseHttpResource(active);
            state.httpResources = {};
            resetUnretainedHttpEnvelopes(state.slices);
            for (const active of Object.values(state.repositoryQueryResources)) {
                active.controller.abort();
                active.unsubscribe?.();
            }
            state.repositoryQueryResources = {};
            for (const active of Object.values(state.storageStatusResources)) {
                active.unsubscribe?.();
            }
            state.storageStatusResources = {};
            for (const active of Object.values(state.localStorageResources)) {
                active.destroy?.();
            }
            state.localStorageResources = {};
            for (const active of Object.values(state.locationResources)) {
                active.destroy?.();
            }
            state.locationResources = {};
        }
    }

    /**
     * Establish per-instance mutation observation for host attributes, the inert
     * data island and any CEM source template's separate content fragment. Each
     * mutation invalidates the instance and schedules an async re-render that reads the
     * live attributes/state fresh. Observing every attribute means a change to any
     * attribute — declared or not, even ones only resolvable after the async render —
     * reliably re-renders. Idempotent, so it also re-attaches on reconnect.
     *
     * Declaration-derived host attribute writes drain their own mutation records before
     * yielding. All other render output is written to the light DOM between render-boundary
     * comments rather than to an observed target, so a render cannot self-trigger this
     * observer.
     */
    private observeInstance(instance: HTMLElement, island: HTMLTemplateElement, state: InstanceState): void {
        const observer = state.observer;
        if (!observer) {
            return;
        }
        observer.disconnect();
        observer.observe(instance, { attributes: true });
        const options = {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
        };
        observer.observe(island.content, options);
        const source = islandCemPayloadTemplate(island);
        if (source) observer.observe(source.content, options);
    }

    private invalidateProducedInstance(instance: HTMLElement, compiled: CompiledDeclaration): void {
        if (this.retainedStylesheets) this.stylesheetReady.delete(instance);
        if (!this.initializedInstances.has(instance) || !instance.isConnected) {
            return;
        }
        this.renderInstance(instance, compiled);
    }

    private prepareHostAttributeCommit(
        instance: HTMLElement, compiled: CompiledDeclaration, island: HTMLTemplateElement,
        snapshot: DataIslandSnapshot, token: number, updates: readonly {name: string; value: string}[],
        metadata: NativeHostAttributeCommit | undefined, revision: RenderRevision = snapshot,
    ): PreparedHostAttributePublication | undefined {
        if (!updates.length) return undefined;
        const control = hostAttributeCommitControl(metadata);
        if (!control.writes.length) throw Error('cem.host_commit.control');
        if (applicationResources(instance)) for (const write of control.writes)
            checkApplicationAttribute(instance.localName, write.name, write.value, instance.ownerDocument, instance.namespaceURI);
        const nextAttributes = Object.fromEntries(Object.entries(snapshot.hostAttributes));
        const nextDataset = Object.fromEntries(Object.entries(snapshot.dataset));
        const previousValues = new Map(control.writes.map(write => [write.name, instance.getAttribute(write.name)]));
        const writeNames = new Set(control.writes.map(write => write.name));
        for (const write of control.writes) {
            instance.ownerDocument.createAttribute(write.name); // Native DOM name admission, before writes.
            Object.defineProperty(nextAttributes, write.name, { value: write.value, enumerable: true, configurable: true, writable: true });
            if (write.datasetKey !== null) Object.defineProperty(nextDataset, write.datasetKey, { value: write.value, enumerable: true, configurable: true, writable: true });
        }
        const previousNative = renderedNativeAttributeBindings(instance);
        const nextNative = previousNative.filter(binding => !writeNames.has(binding.name));
        const nextSnapshot = { ...snapshot, ...revision, hostAttributes: nextAttributes, dataset: nextDataset, nativeAttributes: nextNative };
        const stage = instance.ownerDocument.createElement('template');
        replaceIslandRecordSection(stage, DATA_ISLAND_SECTIONS.hydration, dataIslandHydrationFields(nextSnapshot));
        replaceIslandRecordSection(stage, DATA_ISLAND_SECTIONS.attributes, nextAttributes);
        replaceIslandRecordSection(stage, DATA_ISLAND_SECTIONS.dataset, nextDataset);
        const sectionNames = [DATA_ISLAND_SECTIONS.hydration, DATA_ISLAND_SECTIONS.attributes, DATA_ISLAND_SECTIONS.dataset];
        const sections = (template: HTMLTemplateElement) => sectionNames.map(name => {
            const section = directIslandSection(template, name);
            if (!section) throw Error('cem.host_commit.island');
            return section;
        });
        const oldSections = sections(island);
        const newSections = sections(stage);
        const originalFields = sectionNames.map(name => readIslandRecordSection(island, name));
        const nextFields = sectionNames.map(name => readIslandRecordSection(stage, name));
        const observer = this.instanceStates.get(instance)?.observer;
        const live = () => this.renderTokens.get(instance) === token && instance.isConnected && directDataIsland(instance) === island;
        return prepareHostAttributePublication({
            current: applied => {
                if (!live()) return false;
                const pending = observer?.takeRecords() ?? [];
                if (pending.some(record => !(this.retainedStylesheets && record.target === instance && record.type === 'attributes' && record.attributeName === STYLE_CONTEXT_ATTR)
                    && mutationInvalidatesInstance(record, instance, island))) {
                    const state = this.instanceStates.get(instance);
                    if (state) this.handleInstanceMutations(instance, compiled, island, state, pending);
                    return false;
                }
                const expected = applied ? nextAttributes : snapshot.hostAttributes;
                if (!resourceValuesEqual(hostAttributes(instance), expected)) return false;
                return sectionNames.every((name, index) => directIslandSection(island, name) === (applied ? newSections[index] : oldSections[index])
                    && resourceValuesEqual(readIslandRecordSection(island, name), (applied ? nextFields : originalFields)[index]));
            },
            apply: () => {
                for (const write of control.writes) instance.setAttribute(write.name, write.value);
                restoreNativeAttributeBindings(instance, nextNative);
                oldSections.forEach((section, index) => section.replaceWith(newSections[index]));
                observer?.takeRecords();
            },
            rollback: () => {
                for (const [name, value] of previousValues) {
                    if (value === null) instance.removeAttribute(name); else instance.setAttribute(name, value);
                }
                restoreNativeAttributeBindings(instance, previousNative);
                newSections.forEach((section, index) => { if (section.parentNode) section.replaceWith(oldSections[index]); });
                observer?.takeRecords();
            },
            published: () => {
                // Refresh the existing named browser snapshot boundary before publishing fields.
                const dataIsland = serializeDataIsland(island);
                Object.assign(snapshot, { hostAttributes: nextAttributes, dataset: nextDataset, nativeAttributes: nextNative, renderAttempt: revision.renderAttempt, dataIsland });
                observer?.takeRecords();
            },
        });
    }

    private renderInstance(instance: HTMLElement, compiled: CompiledDeclaration, formRefreshPass = 0, captureOnly = false): void {
        if (!instance.isConnected || compiled.declarationScope.disposed) return;
        const restore = this.recreatedProviderControls.get(instance);
        if (restore && !this.recreatedControlCurrent(instance, restore)) return;
        this.nativeCheckedPreservations.set(instance, captureNativeCheckedEdits(instance.ownerDocument));
        // Invalidate in-flight publication as soon as state changes, even though
        // the replacement snapshot will be captured in the next task.
        const token = this.nextRenderToken(instance);
        this.cancelSupersededProcessingRender(instance, token);
        const queued = this.queuedRenders.get(instance);
        if (queued) {
            queued.compiled = compiled;
            queued.formRefreshPass = formRefreshPass;
            queued.captureOnly &&= captureOnly;
            return;
        }
        const captureOwner = this.nativeSliceCaptures.get(instance);
        const request = { compiled, formRefreshPass, pending: Promise.resolve(), captureOnly,
            captureOwner, captureRevision: captureOwner?.publication ?? 0 };
        this.queuedRenders.set(instance, request);
        let releaseCheckpointAdmission: (() => void) | undefined;
        try { releaseCheckpointAdmission = this.checkpointPublicationFor(instance)?.admit(); }
        catch { /* A refused recovery domain must not interrupt ordinary rendering. */ }
        const pending = new Promise<void>((resolve, reject) => {
            // A microtask can run between native event listeners. A task lets
            // bubbling, nested dispatch and their microtasks finish first.
            setTimeout(async () => {
                try {
                    for (;;) {
                        this.formResetPublications.get(instance)?.flush();
                        const captures = this.nativeSliceCaptures.get(instance);
                        if (captures) await captures.settled();
                        if (captures !== this.nativeSliceCaptures.get(instance) || captures?.pending) continue;
                        const version = this.renderTokens.get(instance);
                        let failure: unknown, failed = false;
                        try {
                            if (instance.isConnected && !request.compiled.declarationScope.disposed) {
                                const prepare = request.compiled.behavior?.prepareRender?.(instance, this.behaviorContext(instance));
                                if (prepare) await prepare;
                            }
                        } catch (error) { failure = error; failed = true; }
                        if (version !== this.renderTokens.get(instance) || this.nativeSliceCaptures.get(instance)?.pending) continue;
                        if (failed) {
                            this.selectionInputFailure(instance, request.compiled, failure);
                            this.queuedRenders.delete(instance);
                            this.renderSettled.set(instance, Promise.resolve()); resolve(); return;
                        }
                        break;
                    }
                } catch (error) { this.queuedRenders.delete(instance); reject(error); return; }
                this.queuedRenders.delete(instance);
                this.renderSettled.set(instance, Promise.resolve());
                try {
                    // An error-only capture must not reconcile the live control
                    // or publish metadata containing an invalid native string.
                    if (!request.captureOnly || request.captureOwner !== this.nativeSliceCaptures.get(instance)
                        || request.captureRevision !== request.captureOwner?.publication) {
                        this.performRender(instance, request.compiled, request.formRefreshPass);
                    }
                    resolve(this.renderSettled.get(instance));
                } catch (error) {
                    reject(error);
                }
            }, 0);
        });
        const admitted = pending.finally(() => releaseCheckpointAdmission?.());
        request.pending = admitted;
        this.renderSettled.set(instance, admitted);
    }

    private performRender(instance: HTMLElement, compiled: CompiledDeclaration, formRefreshPass: number): void {
        // Resource events can arrive after disconnect and still update retained
        // state. Reconnection owns the next render and stylesheet consumer.
        if (!instance.isConnected || compiled.declarationScope.disposed) return;
        const restore = this.recreatedProviderControls.get(instance);
        if (restore && !this.recreatedControlCurrent(instance, restore)) return;
        const island = this.ensureDataIsland(instance);
        if (this.frozenSerializedInstances.has(instance)) {
            this.renderSettled.set(instance, Promise.resolve());
            return;
        }
        this.ensureInstanceState(instance, compiled, island);
        if (this.retainedStylesheets && !this.stylesheetReady.has(instance)
            && !((this.usesProcessingHost(compiled) && this.processingRenderPlans.has(instance))
                || (compiled.mode === 'dom' && this.committedRenderPlans.has(instance)))) {
            const token = this.nextRenderToken(instance);
            const pending = this.ensureRetainedStylesheets(instance, compiled).then(async () => {
                if (this.renderTokens.get(instance) !== token || !instance.isConnected || compiled.declarationScope.disposed) return;
                if (this.stylesheetConnections.get(instance)?.signal.aborted) return;
                this.stylesheetReady.add(instance);
                this.renderInstance(instance, compiled, formRefreshPass);
                await this.renderSettled.get(instance);
            }).catch(error => {
                if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
                this.recordDiagnostics(instance, [renderDiagnostic('cem-element.stylesheet_adoption_failed',
                    error instanceof Error ? error.message : String(error), compiled.producedTag)]);
            });
            this.renderSettled.set(instance, pending);
            return;
        }
        if (compiled.mode === 'dom' && !compiled.stylesheetsReady) {
            const token = this.nextRenderToken(instance);
            const pending = this.ensureDomStylesheets(compiled).then(async () => {
                if (this.renderTokens.get(instance) !== token || !instance.isConnected || compiled.declarationScope.disposed) return;
                // Capture current state on resume, rather than a pre-adoption snapshot.
                this.renderInstance(instance, compiled, formRefreshPass);
                await this.renderSettled.get(instance);
            });
            this.renderSettled.set(instance, pending);
            return;
        }
        const beforeRenderToken = this.renderTokens.get(instance);
        try {
            compiled.behavior?.beforeRender?.(instance, this.behaviorContext(instance));
        } catch (error) {
            // A hook may disconnect, dispose, or enqueue a replacement before
            // throwing. Only the still-current attempt owns diagnostic publication.
            if (this.renderTokens.get(instance) === beforeRenderToken && instance.isConnected && !compiled.declarationScope.disposed) {
                this.recordDiagnostics(instance, [renderDiagnostic('cem-element.before_render_failed',
                    error instanceof Error ? error.message : String(error), compiled.producedTag)]);
            }
            // Fail closed before snapshot/commit. The queue settles normally after
            // reporting the error, including callers arriving after this attempt.
            return;
        }
        const epochs = new Map<WeakRef<HTMLElement>, number>();
        for (const child of instance.querySelectorAll<HTMLElement>('*')) {
            const epoch = cemChoiceSelectInputRevision(child);
            if (epoch !== undefined) epochs.set(new WeakRef(child), epoch);
        }
        this.selectionInputEpochs.set(instance, epochs);
        const snapshot = this.createSnapshot(instance, compiled, island);
        const token = this.nextRenderToken(instance);

        if (this.usesProcessingHost(compiled)) {
            this.cancelSupersededProcessingRender(instance, token);
            this.renderSettled.set(
                instance,
                this.renderViaProcessingHost(instance, compiled, snapshot, token).then(applied => {
                    if (applied) this.finishRender(instance, compiled, snapshot, token, formRefreshPass);
                }),
            );
            return;
        }

        if (this.retainedStylesheets && compiled.mode === 'dom' && this.committedRenderPlans.has(instance)) {
            this.renderSettled.set(instance, this.renderRetainedUpdate(instance, compiled, snapshot, token).then(applied => {
                if (applied) this.finishRender(instance, compiled, snapshot, token, formRefreshPass);
            }));
            return;
        }

        if (compiled.wasmEligible && (compiled.cemMlSource !== null || compiled.legacySource !== null)) {
            // Storage/location resources stay on the established path until their
            // processing protocol is wired; legacy HTML+XSLT is lowered on first render.
            // Both still use the authoritative `cem_ql` WASM boundary.
            this.renderSettled.set(
                instance,
                this.renderViaWasm(instance, compiled, snapshot, token).then(() => {
                    this.finishRender(instance, compiled, snapshot, token, formRefreshPass);
                }),
            );
            return;
        }

        // DOM parity templates keep their synchronous projection path. Opt-in
        // source links cross the native resolver before the plan is committed.
        const renderPlan = this.renderFromDeclaration(instance, compiled, snapshot);
        const commit = async () => {
            if (!renderPlan) return;
            try {
                const nodes = await this.renderSupport(compiled.declarationScope).resolveRenderPlanLinks(renderPlan.nodes, compiled.linkBaseUrl);
                if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
                await this.commitRenderPlan(instance, compiled, island, { ...renderPlan, nodes }, token);
            } catch (error) {
                if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
                this.recordDiagnostics(instance, [renderDiagnostic('cem-element.link_resolution_failed',
                    error instanceof Error ? error.message : String(error), compiled.producedTag)]);
            }
        };
        this.renderSettled.set(
            instance,
            (compiled.linkBaseUrl !== null ? commit() : renderPlan
                ? this.commitRenderPlan(instance, compiled, island, renderPlan, token) : Promise.resolve()).then(() => {
                this.finishRender(instance, compiled, snapshot, token, formRefreshPass);
            }),
        );
    }

    private finishRender(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        snapshot: DataIslandSnapshot,
        token: number,
        formRefreshPass: number,
    ): void {
        if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
        compiled.behavior?.rendered?.(instance, this.behaviorContext(instance));
        this.checkRenderedControl(instance, compiled);
        if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;

        // The commit can add/remove controls or change their constraints. Evaluate
        // custom validity against that DOM before comparing with the rendered state.
        let forms = this.captureRenderedForms(instance);
        const slices = { ...snapshot.slices };
        for (const [name, mirror] of Object.entries(forms.sliceMirrors)) {
            slices[name] = isPlainRecord(slices[name]) ? { ...slices[name], ...mirror } : mirror;
        }
        if (this.applyRenderedCustomValidity(instance, {
            ...snapshot, slices, formData: forms.formData, validationState: forms.validationState,
        })) forms = this.captureRenderedForms(instance);
        if (resourceValuesEqual(snapshot.formData ?? {}, forms.formData)
            && resourceValuesEqual(snapshot.validationState, forms.validationState)) {
            if (this.checkpointPublishedTokens.get(instance) === token) {
                this.checkpointOwners.get(instance)?.owner.published({ instanceId: snapshot.instanceId,
                    declarationIdentity: compiled.artifactId, dataRevision: snapshot.dataRevision });
            }
            return;
        }

        if (formRefreshPass >= MAX_FORM_REFRESH_PASSES) {
            this.recordDiagnostics(instance, [renderDiagnostic(
                'cem-element.form_state_unstable',
                `form data or validation did not settle after ${MAX_FORM_REFRESH_PASSES} refreshes; check for circular form rules`,
                compiled.producedTag,
            )]);
            return;
        }
        // Publish a new render promise without awaiting it from its predecessor.
        // whenRenderSettled follows the current promise until the forms are stable.
        this.renderInstance(instance, compiled, formRefreshPass + 1);
    }

    /**
     * Lower a legacy HTML+XSLT declaration to canonical CEM-ML through the CEM-owned engine, once per
     * declaration (shared across its instances). Fills {@link CompiledDeclaration.cemMlSource} and
     * surfaces conversion diagnostics on the declaration element. No-op for CEM-ML declarations.
     */
    private ensureLegacyConverted(compiled: CompiledDeclaration): Promise<void> {
        if (compiled.cemMlSource !== null || compiled.legacySource === null) {
            return Promise.resolve();
        }
        let conversion = this.legacyConversions.get(compiled);
        if (!conversion) {
            conversion = this.renderSupport(compiled.declarationScope).convertLegacyTemplate(compiled.legacySource).then((converted) => {
                compiled.cemMlSource = converted.source;
                if (converted.diagnostics.length > 0) {
                    this.recordDiagnostics(
                        compiled.declarationElement,
                        converted.diagnostics.map((diagnostic) =>
                            runtimeSupportDiagnostic(diagnostic, compiled.producedTag),
                        ),
                    );
                }
                return this.renderSupport(compiled.declarationScope).compileCemMlTemplate(converted.source).then((result) => {
                    compiled.stylesheets = result.stylesheets;
                    compiled.moduleMap = result.moduleMap;
                    compiled.stylesheetsReady = true;
                    this.installDeclarationStylesheets(compiled);
                    if (result.diagnostics.length > 0) {
                        this.recordDiagnostics(
                            compiled.declarationElement,
                            result.diagnostics.map((diagnostic) =>
                                declarationRuntimeSupportDiagnostic(diagnostic, compiled.producedTag),
                            ),
                        );
                    }
                });
            });
            this.legacyConversions.set(compiled, conversion);
        }
        return conversion;
    }

    private async renderViaWasm(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        snapshot: DataIslandSnapshot,
        token: number,
    ): Promise<void> {
        try {
            // Legacy HTML+XSLT is lowered to CEM-ML by the engine on first render (cached).
            await this.ensureLegacyConverted(compiled);
            if (this.renderTokens.get(instance) !== token) {
                return; // a newer render superseded this one mid-flight
            }
            if (compiled.xpathFunctionsRef !== null) {
                throw new Error('XPath function libraries require the retained CEM-ML processing host');
            }
            snapshot.nativePayload = await this.captureNativePayload(instance, compiled);
            if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
            const source = compiled.cemMlSource ?? '';
            const data = wasmTemplateData(snapshot, compiled.declaredAttributes);
            const authority = moduleAuthorityFor(compiled, instance);
            const moduleClosure = await this.preflightDeclarationModules(compiled, Object.keys(data), authority);
            const elementReferenceInputs = await this.prepareElementReferenceInputs(instance, snapshot, token);
            if (this.renderTokens.get(instance) !== token || !instance.isConnected) return;
            authority?.current();
            const result = await this.renderSupport(compiled.declarationScope).processCemMlTemplate({
                elementReferenceInputs,
                linkBaseUrl: compiled.linkBaseUrl ?? undefined,
                source,
                data,
                ...(moduleClosure === undefined ? {} : { moduleClosure }),
                payload: snapshot.payload,
                nativeAttributes: snapshot.nativeAttributes,
                nativeSlices: snapshot.nativeSlices,
                nativePayload: snapshot.nativePayload,
                nativeValueLimits: this.nativeValueLimits,
                identity: {
                    producedTag: compiled.producedTag,
                    instanceId: snapshot.instanceId,
                    templateArtifactId: compiled.artifactId,
                    dataRevision: snapshot.dataRevision,
                    outputTarget: snapshot.outputTarget,
                    scopePolicyStamp: snapshot.scopePolicyStamp,
                    ariaReferenceProfile: snapshot.ariaReferenceProfile,
                },
                renderNodeIdPrefix: compiled.producedTag,
            });
            if (this.renderTokens.get(instance) !== token) {
                return; // a newer render superseded this one mid-flight
            }
            authority?.current();
            if (result.diagnostics.length > 0) {
                this.recordDiagnostics(
                    instance,
                    result.diagnostics.map((diagnostic) => runtimeSupportDiagnostic(diagnostic, compiled.producedTag)),
                );
            }
            if (moduleClosure && result.stylesheets && !compiled.moduleClosureReady) {
                compiled.stylesheets = result.stylesheets;
                compiled.stylesheetsReady = true;
                compiled.moduleClosureReady = true;
                this.installDeclarationStylesheets(compiled);
            }
            const scoped = scopeRenderPlan(result.renderPlan, this.currentScopeUid(instance, compiled), {
                payload: snapshot.payload,
                payloadStylesInstalled: !!this.retainedStylesheets,
            });
            this.recordDiagnostics(
                instance,
                scoped.diagnostics.map((diagnostic) => scopedCssDiagnostic(diagnostic, compiled.producedTag)),
            );
            this.recordGeneratedRenderPlanDiagnostics(instance, scoped.renderPlan, compiled.producedTag);
            const island = this.ensureDataIsland(instance);
            await this.commitRenderPlan(instance, compiled, island, scoped.renderPlan, token, result.elementPlacementUses,
                this.prepareHostAttributeCommit(instance, compiled, island, snapshot, token, result.hostAttributeUpdates, result.hostAttributeCommit), authority?.current);
        } catch (error) {
            if (this.renderTokens.get(instance) !== token) {
                return;
            }
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.wasm_render_failed',
                    error instanceof Error ? error.message : 'cem_ql WASM render failed',
                    compiled.producedTag,
                ),
            ]);
        }
    }

    private usesProcessingHost(compiled: CompiledDeclaration): boolean {
        return (
            compiled.mode === 'xslt' || (compiled.mode === 'cem-ml' &&
            compiled.cemMlSource !== null &&
            (compiled.legacyRuntimeResources === false || !containsLegacyRuntimeResourceDirective(compiled.cemMlSource)))
        );
    }

    private admittedCheckpointBinding(binding: CheckpointScopeBinding): boolean {
        if (!binding.admitted && binding.context.active()) { binding.admitted = true; binding.previous = undefined; }
        return binding.admitted;
    }
    private renderSupport(scope: CemDeclarationScope) {
        const binding = this.checkpointScopeBindings.get(cemProcessingHostOwnerScope(scope));
        if (binding && this.admittedCheckpointBinding(binding)) {
            const helpers = processingRenderBindings(binding.host); if (helpers) return helpers;
        }
        // A coordinated group can also retire the original helper fallback.
        // Pure preflight uses an explicitly admitted replacement, never old aliases.
        for (const candidate of this.checkpointScopeBindings.values()) if (this.admittedCheckpointBinding(candidate)) {
            const helpers = processingRenderBindings(candidate.host); if (helpers) return helpers;
        }
        return defaultRenderSupport;
    }
    private processingHost(compiled: CompiledDeclaration): CemProcessingHost {
        const binding = this.checkpointScopeBindings.get(cemProcessingHostOwnerScope(compiled.declarationScope));
        if (binding) {
            const host = this.admittedCheckpointBinding(binding) ? binding.host : binding.previous!;
            bindCemProcessingNativeWork(host, this.processingNativeWork);
            return host;
        }
        return cemProcessingHostForScope(compiled.declarationScope, {
            workerScriptUrl: new URL('./internal/runtime-support/processing-worker.js', import.meta.url),
            workerFactory: this.processingWorkerFactory,
            packageHostConfiguration: this.processingPackageHostConfiguration,
            nativeWork: this.processingNativeWork,
            poolPolicy: this.processingPoolPolicy,
            onTrace: this.onProcessingTrace,
        });
    }

    /** Preflight an explicitly owned declaration's CSS before mounting a group of views. */
    async prepareDeclarationStylesheets(declaration: HTMLElement): Promise<void> {
        await this.whenDeclarationSettled(declaration);
        const compiled = this.declarationOwners.get(declaration)?.compiled;
        if (!compiled) throw new Error('No active declaration to prepare');
        assertCemDeclarationScopeActive(compiled.declarationScope);
        await this.prepareRetainedStylesheets(compiled);
    }

    private prepareRetainedStylesheets(compiled: CompiledDeclaration): Promise<void> {
        const transport = this.retainedStylesheets;
        if (!transport || compiled.mode === 'xslt') return Promise.resolve();
        return compiled.retainedStylePreparation ??= (async () => {
            let artifact: CemProcessingCompileResult['artifact'] | undefined;
            if (compiled.mode === 'dom') {
                await this.ensureDomStylesheets(compiled);
                artifact = compiled.domStyleArtifact;
            } else {
                await this.ensureLegacyConverted(compiled);
                if (!compiled.stylesheetsReady) await this.surfaceDeclarationDiagnostics(compiled.declarationElement, compiled);
                // CSS source ownership must not prime the render cache before instance bindings exist.
                const hostBindings = [...compiled.declaredAttributes.map(attribute => attribute.name),
                    ...compiled.declaredSlices.map(slice => slice.name), 'datadom', 'island', 'instanceID'];
                const authority = moduleAuthorityFor(compiled, compiled.declarationElement);
                const moduleClosure = await this.preflightDeclarationModules(compiled, hostBindings, authority);
                authority?.current();
                if (!compiled.stylesheets.length && !moduleClosure) return;
                const result = await this.processingHost(compiled).compile(compiled.pinnedDeclaration
                    ? this.pinnedDeclarationInput(compiled, `${compiled.artifactId}:retained-css`)
                    : { language: 'cem-ml',
                    producedTag: compiled.producedTag, templateArtifactId: `${compiled.artifactId}:retained-css`,
                    registrationIdentity: compiled.registrationIdentity ?? compiled.artifactId,
                    source: createCemProcessingTextSource(compiled.cemMlSource ?? ''), sourceRef: compiled.sourceRef,
                    resolverIdentity: compiled.resolverIdentity, scopePolicyStamp: this.scopePolicyStamp, sourceMapMode: 'dev',
                    hostBindings, ...(moduleClosure ? { moduleClosure } : {}),
                }, authority?.current).result;
                authority?.current();
                artifact = result.artifact;
                compiled.retainedStyleModuleIdentity = moduleClosureIdentity(moduleClosure);
                if (moduleClosure) this.recordDiagnostics(compiled.declarationElement,
                    result.diagnostics.map(diagnostic => declarationRuntimeSupportDiagnostic(diagnostic, compiled.producedTag)));
                compiled.stylesheets = result.stylesheets ?? [];
                compiled.stylesheetsReady = true;
            }
            assertCemDeclarationScopeActive(compiled.declarationScope);
            if (!artifact) return;
            const resolutions = resolveDeclarationStylesheetScopes(compiled.sharedStyleScope,
                compiled.stylesheets.map(stylesheet => stylesheet.scope));
            const occurrences: CemStylesheetInstallationOptions['occurrences'][number][] = [];
            for (const [index, resolution] of resolutions.entries()) {
                if (resolution.kind === 'invalid') {
                    this.recordDiagnostics(compiled.declarationElement, [declarationDiagnostic(
                        'cem-element.stylesheet_scope_mismatch',
                        `stylesheet scope \`${resolution.scope}\` must exactly match declaration scope \`${compiled.sharedStyleScope ?? ''}\``,
                        compiled.producedTag)]);
                } else {
                    occurrences.push({ index, scope: resolution.kind === 'shared'
                        ? { kind: 'shared', name: resolution.scope } : { kind: 'private', tag: compiled.producedTag } });
                }
            }
            stylesheetRegistry(compiled.declarationElement.ownerDocument).register({
                declaration: compiled, scope: compiled.declarationScope, ownership: styleOwnership(compiled),
                host: this.processingHost(compiled), artifact, occurrences, baseUrl: compiled.resourceBaseUrl,
                read: transport.read ?? readRetainedStylesheet,
                portableClosed: !!compiled.declarationElement.querySelector(':scope > style[data-cem-style-key^="cem-ssr-closed-css-1-"]'),
            });
        })().catch(error => {
            // A failed source compilation may be retried on a later connection.
            compiled.retainedStylePreparation = undefined;
            if (compiled.declarationScope.disposed) return;
            this.recordDiagnostics(compiled.declarationElement, [declarationDiagnostic(
                'cem-element.stylesheet_adoption_failed', error instanceof Error ? error.message : String(error), compiled.producedTag)]);
        });
    }

    private async ensureRetainedStylesheets(instance: HTMLElement, compiled: CompiledDeclaration): Promise<void> {
        this.verifiedSsrStylesheetStops.get(instance)?.stop();
        this.verifiedSsrStylesheetContexts.delete(instance);
        const authority = moduleAuthorityFor(compiled, instance);
        if (authority?.scoped && hasStaticTemplateImport(compiled.cemMlSource ?? '')) {
            let closure: CemMlTemplateModuleClosure | undefined;
            if (this.usesProcessingHost(compiled)) {
                const snapshot = this.readInstanceSnapshot(instance);
                const bindings = Object.keys(wasmTemplateData(snapshot, compiled.declaredAttributes));
                await this.ensureProcessingArtifact(instance, compiled, bindings, authority);
                closure = this.nativeSuggestionsCompilations.get(instance)?.input.moduleClosure;
            } else {
                closure = await this.preflightDeclarationModules(compiled, [], authority);
            }
            await this.prepareRetainedStylesheets(compiled);
            authority.current();
            if (moduleClosureIdentity(closure) !== compiled.retainedStyleModuleIdentity)
                throw new Error('Module dependencies changed for the retained declaration stylesheet');
        }
        let connection = this.stylesheetConnections.get(instance);
        if (!connection || connection.signal.aborted) {
            connection = stylesheetRegistry(instance.ownerDocument).connect({ element: instance, declaration: compiled,
                sharedScope: compiled.sharedStyleScope, scope: compiled.declarationScope,
                context: this.ensureModuleUrlContext(instance, compiled).wire });
            this.stylesheetConnections.set(instance, connection);
        }
        const { signal } = connection;
        let removeAbort: () => void = () => undefined;
        const cancelled = new Promise<void>(resolve => {
            if (signal.aborted) resolve();
            else {
                const abort = () => resolve();
                signal.addEventListener('abort', abort, { once: true });
                removeAbort = () => signal.removeEventListener('abort', abort);
            }
        });
        try {
            await Promise.race([Promise.all([
                this.prepareRetainedStylesheets(compiled),
                this.ensureInstanceStylesheets(instance, compiled, signal),
            ]), cancelled]);
            if (!signal.aborted) await this.settleRetainedStylesheets(instance);
        } finally { removeAbort(); }
    }

    private async ensureInstanceStylesheets(instance: HTMLElement, compiled: CompiledDeclaration, signal: AbortSignal): Promise<void> {
        const island = this.ensureDataIsland(instance);
        const payload = this.invalidInstancePayloads.has(instance) ? emptySerializedPayload()
            : serializePayload(island, this.explicitInstancePayloads.has(instance));
        const sources = payloadStylesheetSources(payload);
        const context = this.ensureModuleUrlContext(instance, compiled).wire;
        const instanceId = this.instanceId(instance);
        const key = edgeContentAddress('template-artifact', { sources, context, instanceId }).key;
        let state = this.instanceStylesheets.get(instance);
        if (!state && sources.length === 0) return;
        if (!state || state.key !== key) {
            // Keep the live generation until the whole replacement is ready.
            // The staged installer owns retirement and superseded-load cleanup.
            const hasServerStyles = instance.querySelector(':scope > style[data-cem-instance-style]') !== null;
            const install = state || hasServerStyles ? stageInstanceStylesheets : installInstanceStylesheets;
            state = { key, reported: false, installation: install({
                element: instance, instanceId, sources, context, signal,
                artifactId: `instance-css:${key}`, scopePolicyStamp: this.scopePolicyStamp,
                host: this.processingHost(compiled), baseUrl: compiled.resourceBaseUrl,
                read: this.retainedStylesheets?.read ?? readRetainedStylesheet,
                portableClosed: this.portableSsrInstanceStyles.has(instance),
            }) };
            this.instanceStylesheets.set(instance, state);
        }
        const diagnostics = await state.installation.ready;
        if (signal.aborted || this.instanceStylesheets.get(instance) !== state || state.reported) return;
        state.reported = true;
        this.recordDiagnostics(instance, diagnostics.map(diagnostic => ({ ...diagnostic, source: 'instance', tag: instance.localName })));
    }

    private async settleRetainedStylesheets(instance: HTMLElement): Promise<void> {
        const connection = this.stylesheetConnections.get(instance);
        if (!connection) return;
        const result = await connection.whenReady();
        if (connection !== this.stylesheetConnections.get(instance) || connection.signal.aborted) return;
        const diagnostics = result.diagnostics.filter(diagnostic => {
            if (this.reportedStylesheetDiagnostics.has(diagnostic)) return false;
            this.reportedStylesheetDiagnostics.add(diagnostic);
            return true;
        });
        this.recordDiagnostics(instance, diagnostics.map(diagnostic => ({ ...diagnostic, source: 'declaration', tag: instance.localName })));
    }

    private ensureDomStylesheets(compiled: CompiledDeclaration): Promise<void> {
        if (compiled.stylesheetsReady) return Promise.resolve();
        return compiled.domStyleAdoption ??= (async () => {
            let removeDisposeListener: (() => void) | undefined;
            const disposed = new Promise<null>(resolve => {
                removeDisposeListener = onCemDeclarationScopeDispose(compiled.declarationScope, () => resolve(null));
            });
            try {
                const registrationIdentity = compiled.registrationIdentity;
                if (!registrationIdentity) throw new Error('DOM stylesheet adoption requires a registration identity');
                const result = await Promise.race([disposed, this.processingHost(compiled).compile({
                    language: 'css', producedTag: compiled.producedTag,
                    templateArtifactId: `${compiled.artifactId}:dom-styles`,
                    registrationIdentity,
                    source: createCemProcessingTextSource(JSON.stringify(compiled.domStylesheetSources ?? [])),
                    sourceRef: compiled.sourceRef, resolverIdentity: compiled.resolverIdentity,
                    scopePolicyStamp: this.scopePolicyStamp, sourceMapMode: 'dev',
                }).result]);
                if (!result || compiled.declarationScope.disposed) return;
                compiled.domStyleArtifact = result.artifact;
                compiled.stylesheets = result.stylesheets ?? [];
                const diagnostics = result.diagnostics.map(d => declarationRuntimeSupportDiagnostic(d, compiled.producedTag));
                compiled.diagnostics.push(...diagnostics);
                this.recordDiagnostics(compiled.declarationElement, diagnostics);
            } catch (error) {
                if (compiled.declarationScope.disposed) return;
                compiled.stylesheets = [];
                const diagnostic = declarationDiagnostic('cem-element.stylesheet_adoption_failed',
                    error instanceof Error ? error.message : String(error), compiled.producedTag);
                compiled.diagnostics.push(diagnostic);
                this.recordDiagnostics(compiled.declarationElement, [diagnostic]);
            } finally {
                removeDisposeListener?.();
            }
            compiled.stylesheetsReady = true;
            this.installDeclarationStylesheets(compiled);
        })();
    }

    private async ensureProcessingArtifact(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        renderBindings: readonly string[],
        authority?: ApplicationModuleAuthority,
    ): Promise<CemProcessingCompileResult> {
        authority?.current();
        let entries = this.processingArtifacts.get(compiled);
        if (!entries) this.processingArtifacts.set(compiled, entries = new WeakMap());
        const key = authority?.key ?? compiled;
        let pending = entries.get(key);
        if (!pending) {
            const registrationIdentity = compiled.registrationIdentity;
            if (!registrationIdentity) throw new Error('a canonical CEM-ML declaration requires a registration identity');
            const cache = entries;
            pending = this.compileProcessingArtifact(compiled, registrationIdentity, renderBindings, authority).catch((error: unknown) => {
                cache.delete(key);
                throw error;
            });
            entries.set(key, pending);
        }
        const { result, input } = await pending;
        authority?.current();
        if (input) this.nativeSuggestionsCompilations.set(instance, { input, authority });
        return result;
    }

    private pinnedDeclarationInput(compiled: CompiledDeclaration, templateArtifactId = compiled.artifactId): CemProcessingCompileInput {
        const pinned = compiled.pinnedDeclaration;
        if (!pinned || !compiled.registrationIdentity) throw new Error('missing admitted compiled declaration');
        const pin = pinned.metadata.template;
        return { language: 'cem-ml', producedTag: compiled.producedTag, templateArtifactId,
            registrationIdentity: compiled.registrationIdentity, sourceRef: compiled.sourceRef,
            resolverIdentity: compiled.resolverIdentity, linkBaseUrl: compiled.linkBaseUrl ?? undefined,
            scopePolicyStamp: this.scopePolicyStamp, sourceMapMode: pin.sourceMapMode,
            hostBindings: [...pin.hostBindings], source: { kind: 'pinned-template-artifact-v1', artifact: {
                kind: 'template-artifact', cacheKey: pin.contentHash, formatVersion: pinned.metadata.templateFormat,
                policyStamp: this.scopePolicyStamp, bytes: pinned.bytes, payloadKey: { contentType: 'cem-template-artifact',
                    sourceHash: pin.sourceHash, cemMlVersion: pin.cemMlVersion, cemQlVersion: pin.cemQlVersion, sourceMapMode: pin.sourceMapMode },
            } } };
    }

    private retainProcessingArtifact(compiled: CompiledDeclaration, input: CemProcessingCompileInput,
        authority?: ApplicationModuleAuthority): Promise<ProcessingArtifactEntry> {
        authority?.current();
        const compile = async () => ({ result: await this.processingHost(compiled).compile(input, authority?.current).result, input });
        if (!authority) return compile();
        const identity = JSON.stringify([moduleClosureIdentity(input.moduleClosure), input.xpathFunctionLibrary, input.xslt]);
        const admitted = this.admittedModuleCompiles.get(compiled);
        if (admitted) {
            if (admitted.identity !== identity) throw new Error('Module dependencies changed for the retained declaration');
            return admitted.pending;
        }
        // Each grant resolves and loads the full graph before reaching this
        // cache. Equivalent graphs may share the declaration's native handle.
        const pending = compile().catch(error => { this.admittedModuleCompiles.delete(compiled); throw error; });
        this.admittedModuleCompiles.set(compiled, { identity, pending });
        return pending;
    }

    private async compileProcessingArtifact(
        compiled: CompiledDeclaration,
        registrationIdentity: string,
        renderBindings: readonly string[],
        authority?: ApplicationModuleAuthority,
    ): Promise<ProcessingArtifactEntry> {
        if (compiled.pinnedDeclaration) {
            const input = this.pinnedDeclarationInput(compiled);
            return { result: await this.processingHost(compiled).compile(input).result, input };
        }
        const source = compiled.cemMlSource ?? '';
        const sourceMapMode = 'dev' as const;
        const hostBindings = [
            ...compiled.declaredAttributes.map((attribute) => attribute.name),
            ...compiled.declaredSlices.map((slice) => slice.name),
            ...renderBindings,
            'suggestions',
        ];
        if (compiled.xsltSource !== null && compiled.xsltOptions !== null) {
            const modules = await this.renderSupport(compiled.declarationScope).preflightXsltModules(compiled.xsltSource, this.declarationModuleLoader(compiled, authority));
            const { result } = await this.retainProcessingArtifact(compiled, {
                linkBaseUrl: compiled.linkBaseUrl ?? undefined,
                language: 'xslt', producedTag: compiled.producedTag, templateArtifactId: compiled.artifactId,
                registrationIdentity, source: createCemProcessingTextSource(compiled.xsltSource),
                sourceRef: compiled.sourceRef, resolverIdentity: compiled.resolverIdentity,
                scopePolicyStamp: this.scopePolicyStamp, sourceMapMode, hostBindings,
                xslt: { sourceUri: compiled.resourceBaseUrl, options: { ...compiled.xsltOptions, modules }, controlPolicy: this.controlInputPolicy },
            }, authority);
            authority?.current();
            compiled.stylesheets = result.stylesheets ?? [];
            compiled.stylesheetsReady = true;
            this.installDeclarationStylesheets(compiled);
            this.recordDiagnostics(compiled.declarationElement, result.diagnostics.map((diagnostic) =>
                declarationRuntimeSupportDiagnostic(diagnostic, compiled.producedTag)));
            return { result };
        }
        const moduleClosure = await this.preflightDeclarationModules(compiled, hostBindings, authority);
        const xpathFunctionLibrary = await this.preflightXPathFunctionLibrary(compiled, authority);
        const payloadKey = await this.renderSupport(compiled.declarationScope).cemMlTemplateArtifactPayloadKey(source, sourceMapMode);
        let precompiledArtifact: CemProcessingArtifactBinaryTransfer | undefined;
        if (!moduleClosure && !xpathFunctionLibrary && this.artifactRegistry?.getArtifact) {
            try {
                const loaded = await this.artifactRegistry.getArtifact(CEM_TEMPLATE_ARTIFACT_NAMESPACE, payloadKey);
                precompiledArtifact = loaded === undefined ? undefined : { ...loaded, bytes: loaded.bytes.slice(0) };
            } catch (error) {
                this.recordDiagnostics(compiled.declarationElement, [
                    declarationRuntimeSupportDiagnostic(
                        {
                            code: 'cem.processing_host.artifact_registry_read_failed',
                            severity: 'warning',
                            message: `${error instanceof Error ? error.message : 'template artifact registry read failed'}; source compilation was used`,
                        },
                        compiled.producedTag,
                    ),
                ]);
            }
        }
        const canonicalInput: CemProcessingCompileInput = {
            linkBaseUrl: compiled.linkBaseUrl ?? undefined,
            language: 'cem-ml',
            producedTag: compiled.producedTag,
            templateArtifactId: compiled.artifactId,
            registrationIdentity,
            source: createCemProcessingTextSource(source),
            sourceRef: compiled.sourceRef,
            resolverIdentity: compiled.resolverIdentity,
            scopePolicyStamp: this.scopePolicyStamp,
            sourceMapMode,
            hostBindings,
            ...(moduleClosure === undefined ? {} : { moduleClosure }),
            ...(xpathFunctionLibrary === undefined ? {} : { xpathFunctionLibrary }),
            ...(precompiledArtifact === undefined ? {} : { precompiledArtifact }),
            ...(moduleClosure || xpathFunctionLibrary || this.artifactRegistry?.putArtifact === undefined ? {} : { exportCompiledArtifact: true as const }),
        };
        const entry = await this.retainProcessingArtifact(compiled, canonicalInput, authority);
        const { result } = entry;
        authority?.current();
        if (moduleClosure && !result.diagnostics.some((diagnostic) => diagnostic.severity === 'error' || diagnostic.severity === 'fatal')) {
            compiled.stylesheets = result.stylesheets ?? [];
            compiled.stylesheetsReady = true;
            compiled.moduleClosureReady = true;
            this.installDeclarationStylesheets(compiled);
        }
        if (result.diagnostics.length > 0) {
            this.recordDiagnostics(
                compiled.declarationElement,
                result.diagnostics.map((diagnostic) =>
                    declarationRuntimeSupportDiagnostic(diagnostic, compiled.producedTag),
                ),
            );
        }
        if (result.compiledArtifact && this.artifactRegistry?.putArtifact) {
            try {
                await this.artifactRegistry.putArtifact(CEM_TEMPLATE_ARTIFACT_NAMESPACE, {
                    ...result.compiledArtifact,
                    bytes: result.compiledArtifact.bytes.slice(0),
                });
            } catch (error) {
                this.recordDiagnostics(compiled.declarationElement, [
                    declarationRuntimeSupportDiagnostic(
                        {
                            code: 'cem.processing_host.artifact_registry_write_failed',
                            severity: 'warning',
                            message: error instanceof Error ? error.message : 'template artifact registry write failed',
                        },
                        compiled.producedTag,
                    ),
                ]);
            }
        }
        return entry;
    }

    private async preflightXPathFunctionLibrary(
        compiled: CompiledDeclaration, authority?: ApplicationModuleAuthority,
    ): Promise<CemXPathFunctionLibrarySource | undefined> {
        const specifier = compiled.xpathFunctionsRef;
        if (specifier === null) return undefined;
        if (!specifier || compiled.mode !== 'cem-ml') {
            throw new Error('xpath-functions requires a nonempty reference on a CEM-ML template');
        }
        const declaration = compiled.declarationElement;
        const lease = authority ? authority.transport() : applicationNetworkLease(declaration);
        const context = this.ensureModuleUrlContext(declaration, compiled);
        const request: CemModuleUrlResolutionRequest = {
            purpose: 'template-import', authoredSpecifier: specifier,
            currentContext: this.moduleUrlContextView(context),
            referrer: { kind: 'url', value: compiled.resourceBaseUrl },
        };
        const resolved = this.resolveScopedModuleUrlOption
            ? await this.resolveScopedModuleUrlOption(request)
            : this.resolveModuleUrlOption
              ? await this.resolveModuleUrlOption(specifier, declaration.ownerDocument, compiled.resourceBaseUrl, compiled.resourceBaseUrl)
              : await resolveBrowserModuleUrl(context, specifier, undefined, this.renderSupport(compiled.declarationScope).resolveCemModuleUrl);
        authority?.current();
        const uri = resolvedModuleUrlString(typeof resolved === 'string' ? resolved : resolved.resolvedUrl);
        const resolverPolicyStamp = `${compiled.resolverIdentity}:${this.scopePolicyStamp}`;
        assertCemDeclarationScopeActive(compiled.declarationScope);
        let sources = this.xpathLibrarySources.get(compiled.declarationScope);
        if (!sources) {
            sources = new Map();
            this.xpathLibrarySources.set(compiled.declarationScope, sources);
            const scopedSources = sources;
            onCemDeclarationScopeDispose(compiled.declarationScope, () => scopedSources.clear());
        }
        const key = JSON.stringify([uri, resolverPolicyStamp]);
        let pending = !lease ? sources.get(key) : undefined;
        if (!pending) {
            if (sources.size >= 64) throw new Error('XPath function library count exceeds limit');
            pending = (async () => {
                const loaded = await this.loadSrcDocument(uri, declaration.ownerDocument, lease);
                const source = typeof loaded === 'string' ? loaded
                    : await readTextStream(loaded.body, XPATH_LIBRARY_MAX_SOURCE_BYTES);
                authority?.current();
                assertCemDeclarationScopeActive(compiled.declarationScope);
                const sourceUri = typeof loaded === 'string' ? uri : new URL(loaded.resolvedUrl, uri).href;
                const sourcePolicy = typeof loaded === 'string' ? resolverPolicyStamp
                    : JSON.stringify([resolverPolicyStamp, loaded.resolverIdentity]);
                return identifyXPathFunctionLibrary(source, sourceUri, sourcePolicy, this.renderSupport(compiled.declarationScope).cemMlTemplateArtifactPayloadKey);
            })().catch((error: unknown) => {
                if (!lease) sources.delete(key);
                throw error;
            });
            if (!lease) sources.set(key, pending);
        }
        return pending;
    }

    private async preflightDeclarationModules(
        compiled: CompiledDeclaration, hostBindings: readonly string[], authority?: ApplicationModuleAuthority,
    ): Promise<CemMlTemplateModuleClosure | undefined> {
        const source = compiled.cemMlSource ?? '';
        if (!hasStaticTemplateImport(source)) return undefined;
        return this.renderSupport(compiled.declarationScope).preflightCemMlTemplateModules(source, this.declarationModuleLoader(compiled, authority), hostBindings);
    }

    private declarationModuleLoader(compiled: CompiledDeclaration,
        authority = applicationModuleAuthority(compiled.declarationElement, compiled.declarationElement),
        proofRoot?: CemBrowserModuleUrlContext): CemMlTemplateModuleLoader {
        const declaration = compiled.declarationElement;
        const parent = proofRoot ?? this.ensureModuleUrlContext(declaration, compiled);
        const contexts = new Map<string, CemBrowserModuleUrlContext>();
        return {
            rootUrl: compiled.resourceBaseUrl,
            resolverPolicyStamp: `${compiled.resolverIdentity}:${this.scopePolicyStamp}`,
            resolve: async (specifier, referrerUrl, moduleMap) => {
                authority.current();
                const context = createBrowserModuleUrlContext(
                    contexts.get(referrerUrl) ?? parent,
                    `${compiled.artifactId}:import:${referrerUrl}`, referrerUrl,
                    compiled.resolverIdentity, this.scopePolicyStamp, moduleMap,
                );
                const request: CemModuleUrlResolutionRequest = {
                    purpose: 'template-import', authoredSpecifier: specifier,
                    currentContext: this.moduleUrlContextView(context),
                    referrer: { kind: 'url', value: referrerUrl },
                };
                const resolved = this.resolveScopedModuleUrlOption
                    ? await this.resolveScopedModuleUrlOption(request)
                    : this.resolveModuleUrlOption
                      ? await this.resolveModuleUrlOption(specifier, declaration.ownerDocument, referrerUrl, referrerUrl)
                      : await resolveBrowserModuleUrl(context, specifier, undefined, this.renderSupport(compiled.declarationScope).resolveCemModuleUrl);
                const url = resolvedModuleUrlString(typeof resolved === 'string' ? resolved : resolved.resolvedUrl);
                authority.current();
                contexts.set(url, context);
                return url;
            },
            load: async (url) => {
                const loaded = await this.loadSrcDocument(url, declaration.ownerDocument, authority.transport());
                const text = typeof loaded === 'string' ? loaded : await readTextStream(loaded.body);
                authority.current();
                return text;
            },
        };
    }

    private async captureNativePayload(instance: HTMLElement, compiled: CompiledDeclaration): Promise<NativeCemValue> {
        const payload = directIslandSection(this.ensureDataIsland(instance), DATA_ISLAND_SECTIONS.payload);
        if (!payload || this.invalidInstancePayloads.has(instance)) throw new Error('Missing or invalid canonical payload owner');
        return this.renderSupport(compiled.declarationScope).captureDomPayload(payload, this.nativeValueLimits);
    }

    private async renderViaProcessingHost(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        snapshot: DataIslandSnapshot,
        token: number,
    ): Promise<boolean> {
        if (this.retainedStylesheets && this.processingRenderPlans.has(instance)) {
            return this.renderRetainedUpdate(instance, compiled, snapshot, token);
        }
        try {
            snapshot.nativePayload = await this.captureNativePayload(instance, compiled);
            if (this.renderTokens.get(instance) !== token || !instance.isConnected) return false;
            const data = wasmTemplateData(snapshot, compiled.declaredAttributes);
            const authority = moduleAuthorityFor(compiled, instance);
            const compile = await this.ensureProcessingArtifact(instance, compiled, Object.keys(data), authority);
            if (this.renderTokens.get(instance) !== token) {
                return false;
            }
            const revision = {
                instanceId: snapshot.instanceId,
                dataRevision: snapshot.dataRevision,
                templateArtifactId: snapshot.templateArtifactId,
                scopePolicyStamp: snapshot.scopePolicyStamp,
                ariaReferenceProfile: snapshot.ariaReferenceProfile,
                outputTarget: snapshot.outputTarget,
                ...(snapshot.renderAttempt === undefined ? {} : { renderAttempt: snapshot.renderAttempt }),
            };
            const host = this.processingHost(compiled);
            const resources = this.httpRenderResources(instance, snapshot);
            const current = () => { authority?.current(); resources.current(); };
            let result = await this.submitProcessingRender(instance, host, token, {
                artifact: compile.artifact,
                revision,
                snapshot,
                data,
                documents: resources.documents,
                nativeAttributes: snapshot.nativeAttributes,
                nativeSlices: snapshot.nativeSlices,
                nativePayload: snapshot.nativePayload,
                nativeValueLimits: this.nativeValueLimits,
                scopeUid: this.currentScopeUid(instance, compiled),
                payloadStylesInstalled: !!this.retainedStylesheets,
                previousRenderPlan: this.processingRenderPlans.get(instance) ?? null,
            }, current);
            if (this.renderTokens.get(instance) !== token) {
                return false;
            }
            const resultDiagnostics = this.validateGeneratedIds
                ? result.diagnostics
                : result.diagnostics.filter((diagnostic) => !diagnostic.code.startsWith('cem.render_plan.generated_'));
            if (resultDiagnostics.length > 0) {
                this.recordDiagnostics(
                    instance,
                    resultDiagnostics.map((diagnostic) => runtimeSupportDiagnostic(diagnostic, compiled.producedTag)),
                );
            }
            const island = this.ensureDataIsland(instance);
            let committedRevision = revision;
            let resourcesSettled: Promise<void>;
            try {
                resourcesSettled = this.commitProcessingFrames(
                    instance,
                    compiled,
                    island,
                    result.frames,
                    result.resourceControls,
                    committedRevision,
                    token,
                    result.elementPlacementUses,
                    this.prepareHostAttributeCommit(instance, compiled, island, snapshot, token, result.hostAttributeUpdates, result.hostAttributeCommit, committedRevision),
                    current,
                );
            } catch (error) {
                if (!(error instanceof CemPatchCommitError) || error.status !== 'aborted') {
                    throw error;
                }
                authority?.current();
                const renderAttempt = (snapshot.renderAttempt ?? 0) + 1;
                const recoverySnapshot = { ...snapshot, renderAttempt };
                committedRevision = { ...revision, renderAttempt };
                result = await this.submitProcessingRender(instance, host, token, {
                    artifact: compile.artifact,
                    revision: committedRevision,
                    snapshot: recoverySnapshot,
                    data: wasmTemplateData(recoverySnapshot, compiled.declaredAttributes),
                    documents: resources.documents,
                    nativeAttributes: recoverySnapshot.nativeAttributes,
                    nativeSlices: recoverySnapshot.nativeSlices,
                    nativePayload: recoverySnapshot.nativePayload,
                    nativeValueLimits: this.nativeValueLimits,
                    scopeUid: this.currentScopeUid(instance, compiled),
                    payloadStylesInstalled: !!this.retainedStylesheets,
                    previousRenderPlan: null,
                }, current);
                if (this.renderTokens.get(instance) !== token) {
                    return false;
                }
                const recoveryDiagnostics = this.validateGeneratedIds
                    ? result.diagnostics
                    : result.diagnostics.filter(
                          (diagnostic) => !diagnostic.code.startsWith('cem.render_plan.generated_'),
                      );
                if (recoveryDiagnostics.length > 0) {
                    this.recordDiagnostics(
                        instance,
                        recoveryDiagnostics.map((diagnostic) =>
                            runtimeSupportDiagnostic(diagnostic, compiled.producedTag),
                        ),
                    );
                }
                resourcesSettled = this.commitProcessingFrames(
                    instance,
                    compiled,
                    island,
                    result.frames,
                    result.resourceControls,
                    committedRevision,
                    token,
                    result.elementPlacementUses,
                    this.prepareHostAttributeCommit(instance, compiled, island, snapshot, token, result.hostAttributeUpdates, result.hostAttributeCommit, committedRevision),
                    current,
                );
            }
            this.publishSuggestionRows(instance, result, token);
            this.processingRenderPlans.set(instance, result.nextRenderPlan);
            await resourcesSettled;
            return true;
        } catch (error) {
            if (this.renderTokens.get(instance) !== token) {
                return false;
            }
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.processing_host_render_failed',
                    error instanceof Error ? error.message : 'the CEM processing host render failed',
                    compiled.producedTag,
                ),
            ]);
            return false;
        }
    }

    /** Serialize native preparation and publication; resource work settles after leaving the queue. */
    private async renderRetainedUpdate(instance: HTMLElement, compiled: CompiledDeclaration,
        snapshot: DataIslandSnapshot, token: number): Promise<boolean> {
        const queue = CemCssDomPublicationQueue.forElement(instance);
        const ownerDocument = instance.ownerDocument;
        const stylesheetSources = stylesheetRegistry(ownerDocument);
        const sourceChanged = Symbol('stylesheet sources changed before publication');
        const controller = new AbortController();
        this.publicationControllers.set(instance, controller);
        const current = () => !controller.signal.aborted && instance.isConnected
            && instance.ownerDocument === ownerDocument
            && !compiled.declarationScope.disposed && this.renderTokens.get(instance) === token;
        let resources: readonly CemProcessingResourceControl[] = [];
        let loadFailed = false;
        const authority = moduleAuthorityFor(compiled, instance);
        const processing = this.usesProcessingHost(compiled);
        const prepare = async (full: boolean): Promise<PreparedCssDomPublication> => {
            if (!current()) throw new Error('superseded CSS/DOM render');
            if (processing && !snapshot.nativePayload) snapshot.nativePayload = await this.captureNativePayload(instance, compiled);
            if (!current()) throw new Error('superseded CSS/DOM render');
            const data = processing ? wasmTemplateData(snapshot, compiled.declaredAttributes) : {};
            const compile = processing ? await this.ensureProcessingArtifact(instance, compiled, Object.keys(data), authority) : undefined;
            if (!current()) throw new Error('superseded CSS/DOM render');
            const resourceInputs = this.httpRenderResources(instance, snapshot);
            const currentResources = () => { authority?.current(); resourceInputs.current(); };
            const context = this.ensureModuleUrlContext(instance, compiled).wire;
            for (;;) {
                const registry = stylesheetSources.prepareReplacement({ element: instance,
                    declaration: compiled, sharedScope: compiled.sharedStyleScope, scope: compiled.declarationScope, context });
                const cancel = () => registry.cancelPreparation();
                controller.signal.addEventListener('abort', cancel, { once: true });
                const sources = payloadStylesheetSources(snapshot.payload);
                const key = edgeContentAddress('template-artifact', { sources, context, instanceId: snapshot.instanceId }).key;
                const styles = sources.length === 0
                    ? prepareEmittedInstanceStylesheets({ element: instance, signal: registry.signal, outputs: [] })
                    : prepareInstanceStylesheets({ element: instance, instanceId: snapshot.instanceId,
                    sources, context, signal: registry.signal, artifactId: `instance-css:${key}`,
                    scopePolicyStamp: this.scopePolicyStamp, host: this.processingHost(compiled),
                    baseUrl: compiled.resourceBaseUrl, read: this.retainedStylesheets?.read ?? readRetainedStylesheet,
                    portableClosed: this.portableSsrInstanceStyles.has(instance) });
                try {
                    const [declarationCss, instanceCss] = await Promise.all([registry.ready, styles.ready]);
                    authority?.current();
                    if (!current()) throw new Error('superseded CSS/DOM render');
                    this.recordDiagnostics(instance, [
                        ...declarationCss.diagnostics.map(d => ({ ...d, source: 'declaration' as const, tag: instance.localName })),
                        ...instanceCss.diagnostics.map(d => ({ ...d, source: 'instance' as const, tag: instance.localName })),
                    ]);
                    if (declarationCss.status !== 'prepared' || instanceCss.status !== 'prepared') {
                        loadFailed = [...declarationCss.diagnostics, ...instanceCss.diagnostics]
                            .some(d => d.severity === 'error' || d.severity === 'fatal');
                        if (!loadFailed && registry.signal.aborted && registry.sourceChanged()) throw sourceChanged;
                        throw new Error('CSS replacement could not be prepared');
                    }
                    const revision = { instanceId: snapshot.instanceId, dataRevision: snapshot.dataRevision,
                        templateArtifactId: snapshot.templateArtifactId, scopePolicyStamp: snapshot.scopePolicyStamp,
                        ariaReferenceProfile: snapshot.ariaReferenceProfile,
                        outputTarget: snapshot.outputTarget, renderAttempt: (snapshot.renderAttempt ?? 0) + (full ? 1 : 0) };
                    let domPlan: RenderPlan | undefined;
                    if (!processing) {
                        const projected = this.renderFromDeclaration(instance, compiled, { ...snapshot, renderAttempt: revision.renderAttempt });
                        if (!projected) throw new Error('DOM projection failed');
                        domPlan = { ...projected, nodes: compiled.linkBaseUrl === null ? projected.nodes
                            : await this.renderSupport(compiled.declarationScope).resolveRenderPlanLinks(projected.nodes, compiled.linkBaseUrl) };
                    }
                    const result = compile ? await this.submitProcessingRender(instance, this.processingHost(compiled), token, {
                        artifact: compile.artifact, revision, snapshot: { ...snapshot, renderAttempt: revision.renderAttempt }, data,
                        documents: resourceInputs.documents, nativeAttributes: snapshot.nativeAttributes,
                        nativeSlices: snapshot.nativeSlices, nativePayload: snapshot.nativePayload, nativeValueLimits: this.nativeValueLimits,
                        scopeUid: this.currentScopeUid(instance, compiled), payloadStylesInstalled: true,
                        previousRenderPlan: full ? null : this.processingRenderPlans.get(instance) ?? null,
                    }, currentResources) : { frames: diffRenderPlansToPatchFrames(full ? null : this.committedRenderPlans.get(instance) ?? null,
                        domPlan as RenderPlan), diagnostics: [], hostAttributeUpdates: [], resourceControls: [], nextRenderPlan: undefined };
                    authority?.current();
                    if (!current()) throw new Error('superseded CSS/DOM render');
                    this.recordDiagnostics(instance, result.diagnostics.filter(d => this.validateGeneratedIds
                        || !d.code.startsWith('cem.render_plan.generated_')).map(d => runtimeSupportDiagnostic(d, compiled.producedTag)));
                    const entries = registry.takeCommits();
                    if (!entries && registry.sourceChanged()) throw sourceChanged;
                    if (!entries) throw new Error('superseded registry preparation');
                    const bounds = this.ensureRenderBounds(instance, this.ensureDataIsland(instance));
                    if (this.restrictedPreview) validateLivePreviewFrames(result.frames);
                    const frames = applicationResources(instance) ? guardApplicationFrames(result.frames, instance.ownerDocument, compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY) : result.frames;
                    const selectionGuard = await this.prepareSelectionInputs(instance, compiled, frames, token);
                    const patch = preparePatchFramesForRange(bounds, frames, revision, instance.ownerDocument,
                        this.processingPatchOptions(instance, compiled));
                    const hostPublication = this.prepareHostAttributeCommit(instance, compiled, this.ensureDataIsland(instance), snapshot, token,
                        result.hostAttributeUpdates, 'hostAttributeCommit' in result ? result.hostAttributeCommit : undefined, revision);
                    return { entries, registryConnection: registry, instanceStyles: styles, patch,
                        publish: commit => this.publishElementPlacements(instance, token, 'elementPlacementUses' in result ? result.elementPlacementUses ?? [] : [],
                            () => {
                                currentResources(); selectionGuard();
                                return hostPublication ? hostPublication.publish(commit, result => result.status === 'applied') : commit();
                            }),
                        signal: controller.signal, currentRevision: () => revision,
                        onPublished: connection => {
                            if (!connection || !current()) throw new Error('superseded runtime publication');
                            this.verifiedSsrStylesheetStops.get(instance)?.stop();
                            this.verifiedSsrStylesheetContexts.delete(instance);
                            this.stylesheetConnections.set(instance, connection);
                            this.instanceStylesheets.set(instance, { key, reported: true,
                                installation: { ready: Promise.resolve(instanceCss.diagnostics), dispose: () => styles.dispose() } });
                            this.stylesheetReady.add(instance);
                            if (result.nextRenderPlan) {
                                this.publishSuggestionRows(instance, result as CemProcessingRenderDiffResult, token);
                                this.processingRenderPlans.set(instance, result.nextRenderPlan);
                            }
                            if (domPlan) this.committedRenderPlans.set(instance, domPlan);
                            resources = result.resourceControls;
                        },
                    };
                } catch (error) {
                    registry.cancelPreparation(); styles.cancelPreparation();
                    // Source churn invalidates this CSS snapshot, not the rendered
                    // DOM. Recreate the pair only after a stable task, without
                    // entering authoritative DOM recovery or busy native retries.
                    if (error === sourceChanged && current()) {
                        controller.signal.removeEventListener('abort', cancel);
                        const stable = await stylesheetSources.whenSourcesStable(controller.signal);
                        if (stable && current()) continue;
                        throw new Error('superseded CSS/DOM render', { cause: error });
                    }
                    throw error;
                } finally { controller.signal.removeEventListener('abort', cancel); }
            }
        };
        try {
            let result = queue.recoveryRequired
                ? await queue.recoverPublication(() => prepare(true)) : await queue.publish(() => prepare(false));
            if (!current() || loadFailed) return false;
            if (result.status !== 'applied') result = await queue.recoverPublication(() => prepare(true));
            if (!current() || loadFailed) return false;
            if (result.status !== 'applied') throw new Error(`CSS/DOM authoritative recovery failed: ${[
                ...result.errors.map(error => error instanceof Error ? error.message : String(error)),
                ...result.diagnostics.map(diagnostic => diagnostic.message),
            ].join('; ')}`);
            const bounds = this.ensureRenderBounds(instance, this.ensureDataIsland(instance));
            this.bindRenderedSliceEventsInRange(instance, compiled, bounds);
            this.bindRenderedCustomValidityInRange(bounds);
            this.bindRenderedFormEventsInRange(instance, compiled, bounds);
            if (processing) await this.bindProcessingResourceControls(instance, compiled, resources, token);
            else await this.bindRenderedResourceSlicesInRange(instance, compiled, bounds, token);
            if (this.checkpointPublicationFor(instance) && current()) this.checkpointPublishedTokens.set(instance, token);
            return current();
        } catch (error) {
            if (current()) this.recordDiagnostics(instance, [renderDiagnostic('cem-element.processing_host_render_failed',
                error instanceof Error ? error.message : String(error), compiled.producedTag)]);
            return false;
        }
    }

    private cancelSupersededProcessingRender(instance: HTMLElement, token: number): void {
        const active = this.processingRenderJobs.get(instance);
        if (!active || active.token === token) {
            return;
        }
        this.processingRenderJobs.delete(instance);
        void active.host
            .cancel({
                targetJobId: active.jobId,
                reason: 'superseded',
            })
            .result.catch(() => undefined);
    }

    private async prepareElementReferenceInputs(instance: HTMLElement, snapshot: DataIslandSnapshot, token: number): Promise<CemElementReferenceInputs | undefined> {
        if (!this.elementReferenceInputsOption) return undefined;
        if (this.renderTokens.get(instance) !== token || !instance.isConnected) throw new Error('Reference invocation was superseded or disposed');
        const controller = new AbortController();
        this.referenceInputControllers.get(instance)?.abort();
        this.referenceInputControllers.set(instance, controller);
        const compiled = this.declarationForInstance(instance);
        const releaseScope = compiled ? onCemDeclarationScopeDispose(compiled.declarationScope, () => controller.abort()) : () => undefined;
        let abort: () => void = () => undefined;
        const disposed = new Promise<never>((_, reject) => {
            abort = () => reject(new Error('Reference invocation was superseded or disposed'));
            controller.signal.addEventListener('abort', abort, { once: true });
            if (controller.signal.aborted) abort();
        });
        try {
            const prepare = Promise.resolve().then(() => {
                if (controller.signal.aborted) throw new Error('Reference invocation was superseded or disposed');
                return this.elementReferenceInputsOption?.(instance, snapshot, controller.signal);
            });
            const inputs = await Promise.race([prepare, disposed]);
            if (!inputs) { this.placementInputs.delete(instance); return undefined; }
            const expected = this.checkpointReferenceIntent.get(instance);
            if (expected) {
                const renewed = await prepareCemReferenceResume(instance, snapshot.instanceId, expected, inputs,
                    source => this.validateCheckpointReference(this.processingHost(compiled!), source), this.placementCoordinator);
                if (!renewed.current()) { renewed.discard(); throw new Error('cem.checkpoint.resume.source-authority'); }
                this.placementInputs.set(instance, { token, inputs: renewed.inputs });
                return renewed.inputs;
            }
            const admitted = this.placementCoordinator ? this.placementCoordinator.prepare(instance, snapshot.instanceId, inputs, undefined, !!this.checkpointPublicationFor(instance))
                : this.checkpointPublicationFor(instance) && !inputs.placements ? snapshotCheckpointReferences(inputs) ?? inputs : inputs;
            this.placementInputs.set(instance, { token, inputs: admitted });
            return admitted;
        } finally {
            controller.signal.removeEventListener('abort', abort);
            releaseScope();
            if (this.referenceInputControllers.get(instance) === controller) this.referenceInputControllers.delete(instance);
        }
    }

    private async validateCheckpointReference(host: CemProcessingHost, references: NonNullable<CemCheckpointRuntimeState['references']>) {
        const result = JSON.parse(await checkpointProcessingControl(host, { action: 'runtime', text: JSON.stringify({
            version: 'cem-checkpoint-runtime/1', capability: null, references, resources: [], writers: [], writeDisposition: 'suppress-until-new-input',
        }) })) as CemCheckpointRuntimeState;
        if (!result.references) throw new Error('cem.checkpoint.resume.source');
        return result.references;
    }

    private async submitProcessingRender(
        instance: HTMLElement,
        host: CemProcessingHost,
        token: number,
        input: CemProcessingRenderDiffInput,
        current?: () => void,
    ): Promise<CemProcessingRenderDiffResult> {
        const references = await this.prepareElementReferenceInputs(instance, input.snapshot, token);
        if (this.renderTokens.get(instance) !== token || !instance.isConnected) throw new Error('Reference invocation was superseded or disposed');
        if (this.nativeSuggestionsInputsOption || this.localSuggestionsEnabled) {
            const explicit = this.nativeSuggestionsInputsOption?.(instance, input.snapshot) ?? [];
            const local = localCemSuggestionsBinding(instance, input.snapshot);
            if (local && Array.isArray(explicit) && explicit.length) {
                local.release(); for (const binding of explicit) if (isCemNativeSuggestionsBinding(binding)) binding.release();
                throw new Error('Local and explicit native suggestions inputs conflict');
            }
            const bindings = local ? [local] : explicit;
            if (!Array.isArray(bindings) || bindings.length > 1 || bindings.some(binding => !isCemNativeSuggestionsBinding(binding))) {
                if (Array.isArray(bindings)) for (const binding of bindings) if (isCemNativeSuggestionsBinding(binding)) binding.release();
                throw new Error('A component frame admits one verified live suggestions owner');
            }
            const binding = bindings[0];
            if (binding) {
                const previous = this.nativeSuggestionsBindings.get(instance);
                if (previous && previous !== binding) previous.release();
                this.nativeSuggestionsBindings.set(instance, binding);
                const compiled = this.declarationForInstance(instance);
                if (!compiled || compiled.mode !== 'cem-ml' || !binding.valid) throw new Error('Live suggestions require a current canonical component frame');
                if (input.documents?.length) throw new Error('Live owner routing requires materialized resource inputs');
                const compilation = this.nativeSuggestionsCompilations.get(instance);
                if (compilation?.input.registrationIdentity !== compiled.registrationIdentity) throw new Error('Native suggestions require the canonical compilation inputs');
                compilation.authority?.current();
                current?.();
                const { artifact: _artifact, ...render } = input;
                const result = await binding.renderComponent({
                    compile: compilation.input,
                    render: { ...render, ...(references ? { elementReferenceInputs: references } : {}) },
                });
                current?.();
                const rows = await binding.rowPlacements(result);
                if (!binding.valid || this.renderTokens.get(instance) !== token || !instance.isConnected) throw new Error('Native component frame was superseded');
                this.preparedSuggestionRows.set(result, { binding, rows });
                return result;
            }
            this.nativeSuggestionsBindings.get(instance)?.release(); this.nativeSuggestionsBindings.delete(instance);
        }
        const job = host.renderDiff({ ...input, ...(references ? { elementReferenceInputs: references } : {}) }, current);
        const active = { host, jobId: job.jobId, token };
        this.processingRenderJobs.set(instance, active);
        try {
            return await job.result;
        } finally {
            if (this.processingRenderJobs.get(instance) === active) {
                this.processingRenderJobs.delete(instance);
            }
        }
    }

    private authoredPayloadContainer(current: Element): Element | undefined {
        if (!this.declarationsByDocument.get(current.ownerDocument)?.has(current.localName)) return undefined;
        const island = directDataIsland(current);
        return island ? directIslandSection(island, DATA_ISLAND_SECTIONS.payload) : undefined;
    }

    private selectionInputFailure(instance: HTMLElement, compiled: CompiledDeclaration, error: unknown): void {
        const code = 'cem-element.selected_values_input_failed';
        this.diagnostics.set(instance, (this.diagnostics.get(instance) ?? []).filter(d => d.code !== code));
        this.recordDiagnostics(instance, [renderDiagnostic(code,
            String(error instanceof Error ? error.message : error).slice(0, 512), compiled.producedTag)]);
    }

    private async prepareSelectionInputs(instance: HTMLElement, compiled: CompiledDeclaration,
        frames: readonly PatchFrame[], token: number): Promise<() => void> {
        const epochs = this.selectionInputEpochs.get(instance);
        const guard = (ids: ReadonlySet<string>) => {
            if (this.renderTokens.get(instance) !== token || !instance.isConnected || compiled.declarationScope.disposed)
                throw Error('Typed selection publication was superseded');
            for (const [reference, epoch] of epochs ?? []) {
                const child = reference.deref(); if (!child) continue;
                const id = (child as HTMLElement & { cemRenderNodeId?: string }).cemRenderNodeId;
                if (id && ids.has(id) && cemChoiceSelectInputRevision(child) !== epoch)
                    throw Error('Typed selection publication predates a local edit');
            }
        };
        const failed = (error: unknown): never => {
            if (this.renderTokens.get(instance) === token) {
                this.selectionInputFailure(instance, compiled, error);
                this.nextRenderToken(instance); // Refuse this entire publication, without partial DOM/form changes.
            }
            throw error;
        };
        try {
            const check = await prepareSelectionPublication(this.ensureRenderBounds(instance, this.ensureDataIsland(instance)), frames,
                tag => {
                    const target = this.declarationsByDocument.get(instance.ownerDocument)?.get(tag);
                    return target?.behavior === CEM_CHOICE_SELECT_CAPABILITY
                        && !target.declarationScope.disposed && this.declarationVisibleAt(target.declarationElement, instance);
                },
                (value, attribute) => this.renderSupport(compiled.declarationScope).readStringSequence(value, attribute, this.nativeValueLimits), guard);
            return () => { try { guard(new Set()); check(); } catch (error) { failed(error); } };
        } catch (error) { return failed(error); }
    }

    private processingPatchOptions(instance: HTMLElement, compiled: CompiledDeclaration): Parameters<typeof applyPatchFramesToRange>[4] {
        const behavior = compiled.behavior;
        const preserveRenderedAttribute = behavior?.preserveRenderedAttribute?.bind(behavior);
        return {
            validatePatchAttribute: (element, name, value) => {
                if (!applicationResources(instance)) return;
                if (behavior === CEM_LIVE_PREVIEW_CAPABILITY && element.localName === 'iframe')
                    checkApplicationPreviewFrameAttribute(name, value);
                else checkApplicationAttribute(element.localName.toLowerCase(), name, value, element.ownerDocument, element.namespaceURI);
            },
            preserveNativeCheckedState: this.nativeCheckedPreservations.get(instance),
            preserveNode: (node) => behavior?.preserveRenderedNode?.(instance, node) ?? false,
            preserveElementAttribute: (current, desired, attribute) =>
                (this.placementCoordinator?.preservesId(current, desired, attribute) ?? false)
                || preserveNativePopupAttribute(current, attribute)
                || (preserveRenderedAttribute?.(instance, current, desired, attribute) ?? false),
            preserveElementChildren: (current) =>
                (behavior?.preserveRenderedChildren?.(instance, current) ?? false) ||
                (this.declarationsByDocument.get(current.ownerDocument)?.has(current.localName) ?? false) &&
                directDataIsland(current) !== undefined,
            authoredChildContainer: (current) => this.authoredPayloadContainer(current),
            transientElementTags: [
                'cem-module-url',
                'module-url',
                'http-request',
                'repository-query',
                'storage-status',
                'local-storage',
                'location-element',
            ],
        };
    }

    private async commitProcessingFrames(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        island: HTMLTemplateElement,
        frames: Parameters<typeof applyPatchFramesToRange>[1],
        resourceControls: readonly CemProcessingResourceControl[],
        revision: Parameters<typeof applyPatchFramesToRange>[2],
        token: number,
        uses: readonly CemElementPlacementUse[] = [],
        hostPublication?: PreparedHostAttributePublication,
        current?: () => void,
    ): Promise<void> {
        const selectionGuard = await this.prepareSelectionInputs(instance, compiled, frames, token);
        if (this.restrictedPreview) validateLivePreviewFrames(frames);
        const marker = (node: SerializedNode): boolean => node.kind === 'element'
            && (Object.keys(node.attributes).some(name => name.startsWith('data-cem-placement-ref-')) || node.children.some(marker));
        const addsPlacement = frames.some(frame => frame.type === 'ops' && frame.ops.some(op =>
            op.op === 'setAttribute' ? op.value !== null && op.name.startsWith('data-cem-placement-ref-')
                : (op.op === 'reconcileChildren' || op.op === 'reconcileRoots') ? op.children.some(child => marker(child.node))
                    : 'node' in op && marker(op.node.node)));
        if (!uses.length && addsPlacement) throw new Error('Foreign placement patch needs fresh native admission');
        return this.publishElementPlacements(instance, token, uses, () => {
            current?.(); selectionGuard();
            return this.commitProcessingFramesUnchecked(instance, compiled, island, frames, resourceControls, revision, token, hostPublication);
        }).then(() => {
            if (this.checkpointPublicationFor(instance) && this.renderTokens.get(instance) === token) this.checkpointPublishedTokens.set(instance, token);
        });
    }
    private commitProcessingFramesUnchecked(
        instance: HTMLElement, compiled: CompiledDeclaration, island: HTMLTemplateElement,
        frames: Parameters<typeof applyPatchFramesToRange>[1], resourceControls: readonly CemProcessingResourceControl[],
        revision: Parameters<typeof applyPatchFramesToRange>[2], token: number, hostPublication?: PreparedHostAttributePublication,
    ): Promise<void> {
        const bounds = this.ensureRenderBounds(instance, island);
        const guarded = applicationResources(instance) ? guardApplicationFrames(frames, instance.ownerDocument, compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY) : frames;
        const patch = preparePatchFramesForRange(bounds, guarded, revision, instance.ownerDocument, this.processingPatchOptions(instance, compiled));
        const result = hostPublication ? hostPublication.publish(() => patch.commit(revision), result => result.status === 'applied') : patch.commit(revision);
        if (result.status !== 'applied') {
            this.recordDiagnostics(
                instance,
                result.diagnostics.map((diagnostic) =>
                    renderDiagnostic(diagnostic.code, diagnostic.message, compiled.producedTag),
                ),
            );
            throw new CemPatchCommitError(result.status);
        }
        this.bindRenderedSliceEventsInRange(instance, compiled, bounds);
        this.bindRenderedCustomValidityInRange(bounds);
        this.bindRenderedFormEventsInRange(instance, compiled, bounds);
        return this.bindProcessingResourceControls(instance, compiled, resourceControls, token);
    }

    private publishSuggestionRows(instance: HTMLElement, result: CemProcessingRenderDiffResult, token: number): void {
        this.committedSuggestionRows.delete(instance);
        const prepared = this.preparedSuggestionRows.get(result);
        if (!prepared) { if (result.suggestionPlacements?.length) throw new Error('Missing native row preparation'); return; }
        const bounds = this.renderBounds.get(instance);
        if (!bounds || !prepared.binding.valid) throw new Error('Native row publication expired');
        const byId = new Map<string, HTMLElement>(), required = new Set(prepared.rows.map(row => row.renderNodeId));
        let visited = 0;
        if (required.size) for (let root = bounds.start.nextSibling; root && root !== bounds.end; root = root.nextSibling) {
            const walker = instance.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
            for (let node: Node | null = root.nodeType === 1 ? root : walker.nextNode(); node; node = walker.nextNode()) {
                if (++visited > this.nativeValueLimits.maxValues) throw new Error('Native row DOM mapping exceeds bounds');
                const identity = (node as HTMLElement & { cemRenderNodeId?: string }).cemRenderNodeId;
                if (!identity || !required.has(identity) || !isDomInstance(node, 'HTMLElement')) continue;
                if (byId.has(identity)) throw new Error('Ambiguous native render node identity');
                byId.set(identity, node);
            }
        }
        const rows = Object.freeze(prepared.rows.map(({ native, renderNodeId }) => {
            const element = byId.get(renderNodeId);
            if (!element || element.getAttribute('role') !== 'option') throw new Error('Native row has no committed option shell');
            return Object.freeze({ native, element });
        }));
        const record: CemRenderedSuggestions = Object.freeze({ binding: prepared.binding, rows,
            current: () => this.committedSuggestionRows.get(instance) === record && this.renderTokens.get(instance) === token
                && instance.isConnected && this.nativeSuggestionsBindings.get(instance) === prepared.binding && prepared.binding.valid
                && rows.every(row => row.native.valid && row.element.isConnected && instance.contains(row.element)) });
        this.committedSuggestionRows.set(instance, record);
    }

    private publishElementPlacements<T>(instance: HTMLElement, token: number, uses: readonly CemElementPlacementUse[], commit: () => T): T {
        const live = this.nativeSuggestionsBindings.get(instance);
        if (live && !live.valid) throw new Error('Native publication authority was revoked before commit');
        const prepared = this.placementInputs.get(instance);
        if (!prepared || prepared.token !== token || !this.placementCoordinator) {
            if (uses.length) throw new Error('Foreign placement publication requires the current host coordinator');
            return commit();
        }
        return this.placementCoordinator.publish(instance, prepared.inputs, uses, commit, () => {
            this.processingRenderPlans.delete(instance); this.committedRenderPlans.delete(instance);
            this.recordDiagnostics(instance, [renderDiagnostic('cem-element.placement_invalidated', 'A referenced placement lost its admission', instance.localName)]);
        }, () => this.renderTokens.get(instance) === token && instance.isConnected);
    }

    private bindProcessingResourceControls(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        controls: readonly CemProcessingResourceControl[],
        token: number,
    ): Promise<void> {
        const modules = controls.filter(
            (control): control is Extract<CemProcessingResourceControl, { kind: 'module-url' }> =>
                control.kind === 'module-url',
        );
        const settled: Promise<void>[] = modules.length
            ? [this.startModuleUrlResources(instance, compiled, modules, token)]
            : [];
        const httpRequests = new Set<string>();
        const repositoryQueries = new Set<string>();
        const storageStatuses = new Set<string>();
        const localStorages = new Set<string>();
        for (const control of controls) {
            if (control.kind === 'local-storage') {
                localStorages.add(control.sliceName);
                this.bindLocalStorageResource(instance, compiled, control);
            }
            if (control.kind === 'http-request') {
                httpRequests.add(control.sliceName);
                settled.push(
                    this.startHttpRequestResource(instance, compiled, {
                        sliceName: control.sliceName,
                        authoredUrl: control.authoredUrl,
                        method: control.method,
                        headers: { ...control.headers },
                        expectedContentType: control.expectedContentType,
                        credentials: control.credentials,
                        cache: control.cache,
                        sourceMapRef: control.sourceMapRef,
                    }),
                );
            }
            if (control.kind === 'repository-query') {
                repositoryQueries.add(control.sliceName);
                settled.push(
                    this.startRepositoryQueryResource(instance, compiled, {
                        sliceName: control.sliceName,
                        repository: control.repository,
                        operation: control.operation,
                        parameters: control.parameters,
                        live: control.live,
                        cursor: control.cursor,
                        sourceMapRef: control.sourceMapRef,
                    }),
                );
            }
            if (control.kind === 'storage-status') {
                storageStatuses.add(control.sliceName);
                settled.push(
                    this.startStorageStatusResource(instance, compiled, {
                        sliceName: control.sliceName,
                        repository: control.repository,
                        live: control.live,
                        cursor: control.cursor,
                        sourceMapRef: control.sourceMapRef,
                    }),
                );
            }
        }
        const state = this.instanceStates.get(instance);
        for (const [slice, active] of Object.entries(state?.localStorageResources ?? {})) if (!localStorages.has(slice) && state) {
            active.destroy?.(); delete state.localStorageResources[slice];
        }
        for (const [slice, active] of Object.entries(state?.httpResources ?? {})) {
            if (!httpRequests.has(slice) && state) {
                this.releaseHttpResource(active);
                delete state.httpResources[slice];
                delete state.slices[slice];
                delete state.eventPayloads[slice];
            }
        }
        this.disposeMissingRepositoryResources(instance, repositoryQueries, storageStatuses);
        return settled.length === 0 ? Promise.resolve() : Promise.all(settled).then(() => undefined);
    }

    private async startModuleUrlResources(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        controls: readonly Extract<CemProcessingResourceControl, { kind: 'module-url' }>[],
        token: number,
    ): Promise<void> {
        // Commit siblings together: rendering one completion invalidates the
        // original render token and would discard its still-pending siblings.
        const results = await Promise.all(controls.map(async (control) => {
            let value: string | undefined;
            let error: unknown;
            try {
                const referrer = this.moduleUrlControlReferrer(
                    instance, control.referrer, control.referrerSelector,
                );
                value = await this.resolveModuleUrl(control.authoredSpecifier, instance, compiled, referrer);
            } catch (caught) {
                error = caught;
            }
            return { control, value, error };
        }));
        if (this.renderTokens.get(instance) !== token || !instance.isConnected) {
            return;
        }
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        let changed = false;
        const diagnostics: CemElementDiagnostic[] = [];
        for (const { control, value, error } of results) {
            const { sliceName, authoredSpecifier: specifier, referrer, referrerSelector } = control;
            if (error !== undefined || value === undefined) {
                if (Object.hasOwn(state.slices, sliceName)) {
                    delete state.slices[sliceName];
                    changed = true;
                }
                delete state.eventPayloads[sliceName];
                diagnostics.push(resourceDiagnostic(
                    'cem-element.module_url_resolve_failed',
                    `cem-module-url \`${specifier}\` could not be resolved: ${
                        error instanceof Error ? error.message : String(error)
                    }`,
                    compiled.producedTag,
                ));
            } else {
                if (state.slices[sliceName] !== value) {
                    state.slices[sliceName] = value;
                    changed = true;
                }
                state.eventPayloads[sliceName] = {
                    type: 'module-url',
                    src: specifier,
                    referrer,
                    ...(referrerSelector === undefined ? {} : { referrerSelector }),
                    value,
                };
            }
        }
        this.recordDiagnostics(instance, diagnostics);
        if (changed) {
            this.renderInstance(instance, compiled);
            await this.whenRenderSettled(instance);
        }
    }

    private nextRenderToken(instance: HTMLElement): number {
        this.checkpointOwners.get(instance)?.owner.invalidate();
        this.referenceInputControllers.get(instance)?.abort();
        this.publicationControllers.get(instance)?.abort();
        const token = (this.renderTokens.get(instance) ?? 0) + 1;
        this.renderTokens.set(instance, token);
        return token;
    }

    private renderFromDeclaration(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        snapshot: DataIslandSnapshot,
    ): RenderPlan | null {
        // UI adapter → processing layer → UI adapter: project the serializable template
        // source against a serializable data-island snapshot, then hand the scoped plan
        // to the DOM commit helper.
        try {
            const values = templateValues(snapshot, compiled.declaredAttributes);
            const input = { snapshot, values };
            const plan = projectTemplate(compiled.templateSource, input);
            const scoped = scopeRenderPlan(plan, this.currentScopeUid(instance, compiled), {
                payload: snapshot.payload,
                payloadStylesInstalled: !!this.retainedStylesheets,
            });
            this.recordDiagnostics(
                instance,
                scoped.diagnostics.map((diagnostic) => scopedCssDiagnostic(diagnostic, compiled.producedTag)),
            );
            this.recordGeneratedRenderPlanDiagnostics(instance, scoped.renderPlan, compiled.producedTag);
            return scoped.renderPlan;
        } catch (error) {
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.render_failed',
                    error instanceof Error ? error.message : 'render failed',
                    compiled.producedTag,
                ),
            ]);
            return null;
        }
    }

    private recordGeneratedRenderPlanDiagnostics(instance: HTMLElement, plan: RenderPlan, tag: string): void {
        if (!this.validateGeneratedIds) {
            return;
        }
        this.recordDiagnostics(
            instance,
            validateRenderPlanGeneratedIds(plan).map((diagnostic) => generatedRenderPlanIdDiagnostic(diagnostic, tag)),
        );
    }

    private ensureDataIsland(instance: HTMLElement): HTMLTemplateElement {
        const markedIslands = directDataIslands(instance);
        const directPayloadTemplates = Array.from(instance.children).filter(
            (child): child is HTMLTemplateElement =>
                child.localName === 'template' && child.getAttribute(DATA_ISLAND_ATTR) !== DATA_ISLAND_VALUE,
        );
        const meaningfulChildren = Array.from(instance.childNodes).filter(
            (child) => !isWhitespaceTextNode(child) && !isRenderBoundary(child),
        );
        const shape = analyzeInstanceLifecycleShape({
            markedIslandCount: markedIslands.length,
            unmarkedTemplateCount: directPayloadTemplates.length,
            meaningfulChildCount: meaningfulChildren.length,
        });

        if (markedIslands.length > 1) {
            const island = markedIslands[0];
            this.invalidInstancePayloads.add(instance);
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                instanceDiagnostic(
                    'cem-element.instance_island_count',
                    `instance \`${instance.localName}\` must own exactly one direct data island`,
                    instance.localName,
                    'error',
                ),
            ]);
            this.initializedInstances.add(instance);
            return island;
        }

        if (shape.mode === 'resume-island') {
            const island = markedIslands[0];
            if (island.hasAttribute(NATIVE_SSR_PROFILE_ATTR) && !this.initializedInstances.has(instance)) {
                throw new Error('cem.ssr.resume_pending');
            }
            const structureError = validateDataIslandStructure(island);
            if (structureError) {
                this.frozenSerializedInstances.add(instance);
                this.recordDiagnostics(instance, [
                    renderDiagnostic(structureError.code, structureError.message, instance.localName),
                ]);
                this.initializedInstances.add(instance);
                return island;
            }
            const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
            if (payload?.getAttribute(DATA_ISLAND_EXPLICIT_PAYLOAD_ATTR) === 'true') {
                this.explicitInstancePayloads.add(instance);
                if (!this.initializedInstances.has(instance) && payload.getAttribute('content-type') !== DATA_ISLAND_CEM_ML_CONTENT_TYPE) {
                    retainCapturedPayloadEnvelope(payload, instance.ownerDocument.createElement('template'));
                }
            }
            if (!this.initializedInstances.has(instance)) {
                if (instance.firstElementChild !== island) {
                    this.recordDiagnostics(instance, [
                        instanceDiagnostic(
                            'cem-element.instance_island_order',
                            `serialized data island for \`${instance.localName}\` was not the first direct element child`,
                            instance.localName,
                            'error',
                        ),
                    ]);
                    this.frozenSerializedInstances.add(instance);
                    this.initializedInstances.add(instance);
                    return island;
                }
                if (!this.adoptServerRenderedInstance(instance, island)) {
                    if (!this.frozenSerializedInstances.has(instance)) {
                        this.prepareProvisionalRenderBounds(instance, island);
                    }
                }
                this.initializedInstances.add(instance);
            }
            return island;
        }

        const island = instance.ownerDocument.createElement('template') as HTMLTemplateElement;
        island.setAttribute(DATA_ISLAND_ATTR, DATA_ISLAND_VALUE);
        const payload = ensureDataIslandStructure(island);

        if (shape.mode === 'capture-template-payload') {
            const envelope = directPayloadTemplates[0];
            payload.setAttribute(DATA_ISLAND_EXPLICIT_PAYLOAD_ATTR, 'true');
            this.explicitInstancePayloads.add(instance);
            instance.insertBefore(island, envelope);
            if (isCemMlPayloadTemplate(envelope)) {
                envelope.setAttribute('type', DATA_ISLAND_CEM_ML_CONTENT_TYPE);
                payload.setAttribute('content-type', DATA_ISLAND_CEM_ML_CONTENT_TYPE);
                payload.setAttribute('schema', envelope.getAttribute('data-cem-schema') ?? DATA_ISLAND_CEM_ML_SCHEMA);
                payload.appendChild(envelope);
            } else {
                payload.append(...Array.from(envelope.content.childNodes));
                retainCapturedPayloadEnvelope(payload, envelope);
                envelope.remove();
                this.rejectActiveCapturedPayload(instance, payload);
            }
            this.initializedInstances.add(instance);
            return island;
        }

        const hasUnenvelopedStyle = meaningfulChildren.some(
            (child) => child.nodeType === 1 && (child as Element).localName === STYLE_TAG,
        );
        if (hasUnenvelopedStyle) {
            this.recordDiagnostics(instance, [
                instanceDiagnostic(
                    'cem-element.instance_style_unenveloped',
                    `instance CSS for \`${instance.localName}\` must be inside its direct inert payload template`,
                    instance.localName,
                    'error',
                ),
            ]);
        }

        const sourceNodes = Array.from(instance.childNodes);
        instance.insertBefore(island, instance.firstChild);
        payload.append(...sourceNodes);
        this.rejectActiveCapturedPayload(instance, payload);
        if (shape.mode === 'invalid') {
            this.invalidInstancePayloads.add(instance);
            this.recordDiagnostics(
                instance,
                shape.diagnostics.map((code) =>
                    instanceDiagnostic(
                        code,
                        code === 'cem-element.instance_island_count'
                            ? `instance \`${instance.localName}\` must own exactly one direct data island`
                            : `instance payload for \`${instance.localName}\` mixes a direct inert template with live siblings; no mixed payload was rendered`,
                        instance.localName,
                        'error',
                    ),
                ),
            );
        }
        this.initializedInstances.add(instance);
        return island;
    }

    private rejectActiveCapturedPayload(instance: HTMLElement, payload: HTMLElement): void {
        if (!containsActiveIslandPayload(payload)) {
            return;
        }
        this.invalidInstancePayloads.add(instance);
        this.frozenSerializedInstances.add(instance);
        this.recordDiagnostics(instance, [
            renderDiagnostic(
                'cem-element.data_island_active_content_rejected',
                'the captured HTML payload contained executable script, event-handler, or javascript URL content',
                instance.localName,
            ),
        ]);
    }

    private prepareProvisionalRenderBounds(instance: HTMLElement, island: HTMLTemplateElement): void {
        const existing = directRenderBounds(instance);
        if (existing) {
            this.renderBounds.set(instance, existing);
            return;
        }
        const start = instance.ownerDocument.createComment('cem-render-start');
        const end = instance.ownerDocument.createComment('cem-render-end');
        instance.insertBefore(start, island.nextSibling);
        instance.appendChild(end);
        this.renderBounds.set(instance, { start, end });
    }

    private adoptServerRenderedInstance(instance: HTMLElement, island: HTMLTemplateElement): boolean {
        const parsed = readDataIslandHydrationData(island);
        const bounds = directRenderBounds(instance);
        if (!parsed.ok) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(parsed.code, parsed.message, instance.localName),
            ]);
            return false;
        }
        const snapshot = parsed.snapshot;

        const ingest = ingestContractVersion(snapshot.version, SNAPSHOT_SCHEMA_VERSION, this.runMode, 'data-snapshot');
        if (!ingest.accept) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.snapshot_version_rejected',
                    ingest.decision?.rationale ??
                        `SSR hydration data version ${String(snapshot.version)} is not understood by build ${SNAPSHOT_SCHEMA_VERSION} (${ingest.reason})`,
                    instance.localName,
                ),
            ]);
            return false;
        }

        if (
            snapshot.producedTag !== instance.localName ||
            snapshot.declarationTag !== this.declarationTag ||
            snapshot.outputTarget !== 'light-dom'
        ) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_data_invalid',
                    'SSR hydration data did not match the produced element',
                    instance.localName,
                ),
            ]);
            return false;
        }
        const profileMismatch = resolveAriaReferenceProfile(snapshot.ariaReferenceProfile) !== this.ariaReferenceProfile;
        if (snapshot.scopePolicyStamp !== this.scopePolicyStamp
            && !(profileMismatch && withoutAriaReferenceProfileStamp(snapshot.scopePolicyStamp) === withoutAriaReferenceProfileStamp(this.scopePolicyStamp))) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_scope_policy_mismatch',
                    `SSR hydration scope policy \`${snapshot.scopePolicyStamp}\` did not match runtime policy \`${this.scopePolicyStamp}\``,
                    instance.localName,
                ),
            ]);
            return false;
        }
        if (snapshot.privacyPolicyStamp !== this.privacyPolicyStamp) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_privacy_policy_mismatch',
                    `SSR hydration privacy policy \`${snapshot.privacyPolicyStamp}\` did not match runtime policy \`${this.privacyPolicyStamp}\``,
                    instance.localName,
                ),
            ]);
            return false;
        }

        reconcileHostAttributesFromIsland(instance, snapshot.hostAttributes);
        restoreNativeAttributeBindings(instance, snapshot.nativeAttributes ?? []);

        this.hydrationSnapshots.set(instance, snapshot);
        this.instanceIds.set(instance, snapshot.instanceId);
        this.dataRevisions.set(instance, parseDataRevision(snapshot.dataRevision));
        if (profileMismatch) {
            clearCemPlacementRelationships(instance);
            this.recordDiagnostics(instance, [renderDiagnostic(
                'cem-element.hydration_aria_profile_mismatch',
                'SSR ARIA reference profile differs from the runtime; rerendering from the understood data island',
                instance.localName, 'warning',
            )]);
            return false;
        }

        const browserDeclarationVersion = this.declarationForInstance(instance)?.declarationVersion;
        if (!snapshot.declarationVersion || !browserDeclarationVersion) {
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_declaration_version_missing',
                    'SSR output or the current browser declaration did not declare a component version; rerendering from the understood data island',
                    instance.localName,
                    'warning'
                ),
            ]);
            return false;
        }
        if (!areCemDeclarationVersionsCompatible(snapshot.declarationVersion, browserDeclarationVersion)) {
            this.recordDiagnostics(instance, [
                renderDiagnostic(
                    'cem-element.hydration_declaration_version_incompatible',
                    `SSR declaration version \`${snapshot.declarationVersion}\` is not compatible with browser declaration version \`${browserDeclarationVersion}\`; rerendering from the understood data island`,
                    instance.localName,
                    'warning'
                ),
            ]);
            return false;
        }

        if (!bounds) {
            return false;
        }
        const identityDiagnostics = hydrationRenderIdentityDiagnostics(
            instance,
            bounds,
            snapshot,
            this.validateGeneratedIds,
        );
        if (identityDiagnostics.length > 0) {
            this.frozenSerializedInstances.add(instance);
            this.recordDiagnostics(instance, identityDiagnostics);
            return false;
        }

        this.initializedInstances.add(instance);
        this.hydratedServerRenders.add(instance);
        this.renderBounds.set(instance, bounds);
        return true;
    }

    private ensureInstanceState(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        island: HTMLTemplateElement,
    ): InstanceState {
        const existing = this.instanceStates.get(instance);
        if (existing) {
            return existing;
        }

        const hydrationSnapshot = this.hydrationSnapshots.get(instance);
        const state: InstanceState = {
            nativeSlices: Object.fromEntries((hydrationSnapshot?.nativeSlices ?? []).map(b => [b.name, b])),
            slices: hydrationSnapshot
                ? templateValueRecord(hydrationSnapshot.slices)
                : Object.fromEntries(compiled.declaredSlices.map((slice) => [slice.name, slice.defaultValue])),
            eventPayloads: hydrationSnapshot?.eventPayloads ?? {},
            httpResources: {},
            repositoryQueryResources: {},
            storageStatusResources: {},
            localStorageResources: {},
            locationResources: {},
            resourceRevisions: resourceRevisionsFromSnapshot(hydrationSnapshot),
        };
        const restoredDrafts = this.recreatedProviderControls.get(instance)?.drafts;
        if (restoredDrafts) state.slices = { ...state.slices, ...restoredDrafts };
        resetUnretainedHttpEnvelopes(state.slices);
        const observer = island.ownerDocument.defaultView?.MutationObserver;
        if (observer) {
            // Observation targets are attached in `observeInstance` (on connect), so the
            // observer can be torn down on disconnect and re-attached on reconnect.
            state.observer = new observer((records) => {
                this.handleInstanceMutations(instance, compiled, island, state, records);
            });
        }
        this.instanceStates.set(instance, state);
        return state;
    }

    private handleInstanceMutations(instance: HTMLElement, compiled: CompiledDeclaration, island: HTMLTemplateElement,
        state: InstanceState, records: MutationRecord[]): void {
        const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
        if (records.some(record => record.target === payload
            || (record.type === 'childList' && record.target === payload?.parentNode)
            || (record.type === 'attributes' && record.attributeName === 'type' && record.target.parentNode === payload))) {
            this.observeInstance(instance, island, state);
        }
        if (this.retainedStylesheets && records.some(record => record.target === instance
            && record.type === 'attributes' && record.attributeName === STYLE_CONTEXT_ATTR)) {
            const verified = this.verifiedSsrStylesheetContexts.get(instance);
            if (verified === undefined) reconcileStylesheetContextMarker(instance);
            else if (verified === null) instance.removeAttribute(STYLE_CONTEXT_ATTR);
            else if (instance.getAttribute(STYLE_CONTEXT_ATTR) !== verified) instance.setAttribute(STYLE_CONTEXT_ATTR, verified);
        }
        const scopeMutated = records.some(
            (record) =>
                record.type === 'attributes'
                && record.target === instance
                && record.attributeName === PUBLIC_STYLE_SCOPE_ATTR,
        );
        if (scopeMutated) {
            this.restoreDeclarationScope(instance, compiled, true);
            state.observer?.takeRecords();
        }
        if (
            records.some(
                (record) =>
                    !(scopeMutated && record.target === instance && record.attributeName === PUBLIC_STYLE_SCOPE_ATTR)
                    && !(this.retainedStylesheets && record.target === instance && record.attributeName === STYLE_CONTEXT_ATTR)
                    && mutationInvalidatesInstance(record, instance, island),
            )
        ) {
            this.invalidateProducedInstance(instance, compiled);
        }
    }

    private bindRenderedSliceEvents(instance: HTMLElement, compiled: CompiledDeclaration, rendered: ParentNode,
        surfaceBody?: { owner: HTMLElement; signal: AbortSignal }): void {
        for (const element of Array.from(rendered.querySelectorAll('*'))) {
            this.bindRenderedSliceEventElement(instance, compiled, element, surfaceBody);
        }
    }

    private bindRenderedSliceEventsInRange(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        bounds: RenderBounds,
    ): void {
        for (const element of renderedElementsBetween(bounds, '*')) {
            this.bindRenderedSliceEventElement(instance, compiled, element);
        }
    }

    private bindRenderedSliceEventElement(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        element: Element,
        surfaceBody?: { owner: HTMLElement; signal: AbortSignal },
    ): void {
        const renderInstance = instance;
        if (this.canonicalSsrStateful.has(instance) && !this.ownsRenderedElement(instance, element)) return;
        const author = this.renderedSliceBindingOwner(instance, element);
        if (!author || (this.canonicalSsrStateful.has(author) && author !== instance
            && !this.canonicalSsrStateful.has(instance))) return;
        if (author !== instance) {
            const declaration = this.declarationForInstance(author);
            if (!declaration) return;
            instance = author;
            compiled = declaration;
        }
        const rawTargets = renderedBindingAttribute(element, 'slice') ?? '';
        const sliceNames = parseSliceTargets(rawTargets);
        const attributeNames = parseSliceAttributeTargets(rawTargets);
        this.initializeRenderedSliceDirective(instance, compiled, element, sliceNames);
        const target = element.localName === 'slice' && element.parentElement ? element.parentElement : element;
        const authoredEventNames = parseSliceEventNames(renderedBindingAttribute(element, 'slice-event') ?? '');
        const eventNames = authoredEventNames.length > 0 ? authoredEventNames : defaultSliceEventNames(target);
        const existing = this.sliceEventBindings.get(element);
        if ((sliceNames.length === 0 && attributeNames.length === 0) || eventNames.length === 0) {
            if (existing) {
                existing.captureAbort.abort();
                for (const eventName of existing.eventNames) {
                    existing.target.removeEventListener(eventName, existing.listener);
                }
                this.sliceEventBindings.delete(element);
            }
            return;
        }
        const expression = renderedBindingAttribute(element, 'slice-value');
        if (expression?.trim() === '$target.selectedValues' || target.localName === 'form' && eventNames.includes('reset'))
            observeNativeFormResets(element.ownerDocument);
        const nativeValue = renderedNativeAttributeBindings(element, ['slice-value']).find(b => b.name === 'slice-value')?.value;
        if (target.localName === 'form') {
            this.formSliceNames.set(target, sliceNames);
        }
        element.removeAttribute('slice');
        element.removeAttribute('slice-event');
        element.removeAttribute('slice-value');

        if (
            existing && existing.declaration === compiled &&
            existing.instance.deref() === instance &&
            existing.renderInstance.deref() === renderInstance &&
            existing.surfaceBody?.deref() === surfaceBody?.owner &&
            existing.surfaceSignal === surfaceBody?.signal &&
            existing.target === target &&
            stringArraysEqual(existing.sliceNames, sliceNames) &&
            stringArraysEqual(existing.attributeNames, attributeNames) &&
            stringArraysEqual(existing.eventNames, eventNames) &&
            existing.expression === expression &&
            sameNativeCemValue(existing.nativeValue, nativeValue)
        ) {
            return;
        }
        if (existing) {
            existing.captureAbort.abort();
            for (const eventName of existing.eventNames) {
                existing.target.removeEventListener(eventName, existing.listener);
            }
        }

        const authorRef = new WeakRef(instance);
        const renderRef = new WeakRef(renderInstance);
        const bodyRef = surfaceBody && new WeakRef(surfaceBody.owner);
        const surfaceSignal = surfaceBody?.signal;
        const captureAbort = new AbortController();
        let initialization: Event | undefined;
        const listener: EventListener = (event) => {
            const owner = authorRef.deref(), renderedBy = renderRef.deref();
            if (!owner || !renderedBy) return;
            const body = bodyRef?.deref();
            const withinOwner = bodyRef ? !!body?.isConnected && !surfaceSignal?.aborted && body.contains(element) : owner.contains(element);
            // First materialization binds before publication. Only this exact
            // internal dispatch may initialize a still-detached rendered node.
            if (event !== initialization && (!owner.isConnected || !renderedBy.isConnected || !element.isConnected || !withinOwner
                || this.renderedSliceBindingOwner(renderedBy, element) !== owner)) return;
            if (this.canonicalSsrStateful.has(owner)) {
                const form = (target as HTMLInputElement).form;
                if (event.target !== target || !canonicalSsrFormControl(target)
                    || !renderedBy.contains(element) || !this.ownsRenderedElement(renderedBy, element)
                    || (form && (!renderedBy.contains(form) || !this.ownsRenderedElement(renderedBy, form)))) return;
            }
            this.writeSlicesFromEvent(owner, compiled, sliceNames, attributeNames, expression, event, nativeValue, {
                target, signal: captureAbort.signal,
                current: () => !captureAbort.signal.aborted && owner.isConnected && renderedBy.isConnected
                    && element.isConnected && !compiled.declarationScope.disposed && this.declarationForInstance(owner) === compiled
                    && (bodyRef ? !!body?.isConnected && !surfaceSignal?.aborted && body.contains(element) : owner.contains(element))
                    && this.renderedSliceBindingOwner(renderedBy, element) === owner,
            });
        };
        for (const eventName of eventNames) {
            target.addEventListener(eventName, listener);
        }
        this.sliceEventBindings.set(element, {
            declaration: compiled, captureAbort,
            instance: authorRef,
            renderInstance: renderRef,
            surfaceBody: bodyRef,
            surfaceSignal,
            target,
            sliceNames,
            attributeNames,
            eventNames,
            expression,
            nativeValue,
            listener,
        });
        if (eventNames.includes('init')) {
            initialization = new Event('init', { bubbles: false });
            try { target.dispatchEvent(initialization); }
            finally { initialization = undefined; }
        }
    }

    /** Slot copies retain the author of their original payload, not the visual
     * container. Only renderer-issued weak identity witnesses can cross a DCE
     * boundary; serialized/public ID attributes never establish this authority.
     * Keep physical widget/resource ownership separate from slice authoring.
     */
    private renderedSliceBindingOwner(instance: HTMLElement, element: Element,
        lookup = (owner: HTMLElement, source: Element) => {
            const id = this.instanceIds.get(owner);
            return id ? checkpointRenderedNodeIdentity(source, id) : undefined;
        },
    ): HTMLElement | null {
        let source = element;
        let payloadOwner = instance;
        let visitedInstance = false;
        for (let ancestor: HTMLElement | null = element.parentElement; ; ancestor = ancestor.parentElement) {
            if (!ancestor) {
                if (visitedInstance || !this.ownsRenderedElement(instance, element)) break;
                // Initial fragments and deferred surface bodies are not yet
                // physically beneath their rendering instance.
                ancestor = instance;
            }
            if (ancestor === instance) visitedInstance = true;
            const nodeId = lookup(ancestor, source);
            if (!nodeId) continue;
            if (!nodeId.startsWith('payload-')) return ancestor;
            const island = directDataIsland(ancestor);
            const payload = island && directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
            if (!payload) return null;
            const key = capturedSliceControlKey(nodeId);
            if (key) {
                const declaration = this.declarationForInstance(ancestor);
                const original = declaration && this.renderSupport(declaration.declarationScope).capturedSliceControl(key);
                if (!original || !payload.contains(original)) return null;
                source = original;
                payloadOwner = ancestor;
                continue;
            }
            const path = nodeId.slice('payload-'.length).split('/');
            if (!path.every(part => /^(0|[1-9]\d*)$/u.test(part))) return null;
            let children: readonly Node[] = Array.from(payload.childNodes);
            let original: Node | undefined;
            for (const part of path) {
                original = children[Number(part)];
                if (!original) return null;
                children = original.nodeType === 1 ? payloadChildNodes(original as Element) : [];
            }
            if (original?.nodeType !== 1) return null;
            source = original as Element;
        }
        // A detached/serialized renderer origin cannot be adopted by its new
        // container. Unrendered authored HTML keeps its existing local context.
        if (source !== element && source.hasAttribute(RENDER_NODE_ID_ATTR)) return null;
        return this.ownsRenderedElement(instance, element) ? payloadOwner : null;
    }

    private initializeRenderedSliceDirective(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        element: Element,
        sliceNames: string[],
    ): void {
        if (element.localName !== 'slice' || sliceNames.length === 0) {
            return;
        }
        const authoredValue = renderedBindingAttribute(element, 'value');
        if (authoredValue === null) {
            return;
        }
        element.removeAttribute('value');
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const initialValue = parseLiteralValue(authoredValue);
        let changed = false;
        for (const sliceName of sliceNames) {
            if (state.slices[sliceName] !== null && state.slices[sliceName] !== undefined) {
                continue;
            }
            state.slices[sliceName] = initialValue;
            changed = true;
        }
        if (!changed || this.sliceInitializationRenders.has(instance)) {
            return;
        }
        this.sliceInitializationRenders.add(instance);
        queueMicrotask(() => {
            this.sliceInitializationRenders.delete(instance);
            if (instance.isConnected) {
                this.renderInstance(instance, compiled);
            }
        });
    }

    private bindRenderedCustomValidity(rendered: ParentNode): void {
        for (const element of Array.from(rendered.querySelectorAll('[custom-validity]'))) {
            this.bindRenderedCustomValidityElement(element);
        }
    }

    private bindRenderedCustomValidityInRange(bounds: RenderBounds): void {
        for (const element of renderedElementsBetween(bounds, '[custom-validity]')) {
            this.bindRenderedCustomValidityElement(element);
        }
    }

    private bindRenderedCustomValidityElement(element: Element): void {
        const expression = element.getAttribute('custom-validity');
        if (expression === null) {
            return;
        }
        this.customValidityExpressions.set(element, expression);
        element.removeAttribute('custom-validity');
    }

    private bindRenderedFormEvents(instance: HTMLElement, compiled: CompiledDeclaration, rendered: ParentNode): void {
        for (const element of Array.from(rendered.querySelectorAll('form'))) {
            this.bindRenderedFormEventElement(instance, compiled, element as HTMLFormElement);
        }
    }

    private bindRenderedFormEventsInRange(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        bounds: RenderBounds,
    ): void {
        for (const element of renderedElementsBetween(bounds, 'form')) {
            this.bindRenderedFormEventElement(instance, compiled, element as HTMLFormElement);
        }
    }

    private bindRenderedFormEventElement(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        form: HTMLFormElement,
    ): void {
        if (!this.ownsRenderedElement(instance, form)
            || this.canonicalSsrStateful.has(instance) && !canonicalSsrFormSurface(form)) return;
        const sliceNames = parseSliceTargets(form.getAttribute('slice') ?? '');
        if (sliceNames.length > 0) {
            this.formSliceNames.set(form, sliceNames);
            form.removeAttribute('slice');
        }
        if (!this.canonicalSsrStateful.has(instance) && !this.formNeedsRuntimeBinding(form)) {
            return;
        }

        const eventNames = ['input', 'change', 'submit'];
        const existing = this.formEventBindings.get(form);
        if (existing && existing.instance === instance && stringArraysEqual(existing.eventNames, eventNames)) {
            return;
        }
        if (existing) {
            for (const eventName of existing.eventNames) {
                form.removeEventListener(eventName, existing.listener);
            }
        }

        const listener: EventListener = (event) => {
            const canonical = this.canonicalSsrStateful.has(instance);
            if (canonical && (!instance.contains(form) || !this.ownsRenderedElement(instance, form))) return;
            if (canonical && event.type !== 'submit' && event.target !== form
                && (!isDomInstance(event.target, 'Element') || !this.ownsRenderedElement(instance, event.target)
                    || !canonicalSsrFormControl(event.target))) return;
            if (event.type === 'submit' && (canonical || !this.isFormCurrentlyValid(form))) {
                event.preventDefault();
            }
            this.renderInstance(instance, compiled);
        };
        for (const eventName of eventNames) {
            form.addEventListener(eventName, listener);
        }
        this.formEventBindings.set(form, { instance, eventNames, listener });
    }

    private formNeedsRuntimeBinding(form: HTMLFormElement): boolean {
        return (
            this.formSliceNames.has(form) ||
            this.customValidityExpressions.has(form) ||
            Array.from(form.querySelectorAll('input,select,textarea,button,fieldset')).some((element) =>
                this.customValidityExpressions.has(element),
            )
        );
    }

    private isFormCurrentlyValid(form: HTMLFormElement): boolean {
        const formMessage = this.customValidationMessages.get(form) ?? '';
        if (formMessage.length > 0) {
            return false;
        }
        return typeof form.checkValidity === 'function' ? form.checkValidity() : true;
    }

    private bindRenderedResourceSlices(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        rendered: ParentNode,
        token: number,
    ): Promise<void> {
        return this.bindRenderedResourceSliceElements(
            instance,
            compiled,
            Array.from(
                rendered.querySelectorAll(
                    'cem-module-url,module-url,http-request,repository-query,storage-status,local-storage,location-element',
                ),
            ),
            token,
        );
    }

    private bindRenderedResourceSlicesInRange(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        bounds: RenderBounds,
        token: number,
    ): Promise<void> {
        return this.bindRenderedResourceSliceElements(
            instance,
            compiled,
            renderedElementsBetween(
                bounds,
                'cem-module-url,module-url,http-request,repository-query,storage-status,local-storage,location-element',
            ),
            token,
        );
    }

    private bindRenderedResourceSliceElements(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        resourceElements: Element[],
        token: number,
    ): Promise<void> {
        const moduleTasks: Promise<RenderedResourceResult>[] = [];
        const resourcesSettled: Promise<void>[] = [];
        const repositoryQueries = new Set<string>();
        const storageStatuses = new Set<string>();
        const localStorageSlices = new Set<string>();
        let locationWriter = 0;
        for (const element of resourceElements) {
            if (!this.ownsRenderedElement(instance, element)) continue;
            const localName = element.localName;
            const sliceName = element.getAttribute('slice')?.trim() ?? '';
            const specifier = element.getAttribute('src')?.trim() ?? '';
            const referrerProperty = (element as Element & { referrer?: unknown }).referrer;
            const referrer =
                isDomNode(referrerProperty)
                    ? referrerProperty
                    : element.getAttribute('referrer')?.trim() || undefined;
            const referrerSelector = element.getAttribute('referrer-selector')?.trim() || undefined;
            const httpRequest = localName === 'http-request' ? readHttpRequestDeclaration(element) : null;
            const repositoryQuery = localName === 'repository-query' ? readRepositoryQueryDeclaration(element) : null;
            const storageStatus = localName === 'storage-status' ? readStorageStatusDeclaration(element) : null;
            const localStorage = localName === 'local-storage' ? readLocalStorageDeclaration(element) : null;
            const locationElement = localName === 'location-element' ? readLocationElementDeclaration(element) : null;
            element.remove();
            if (localName === 'cem-module-url' || localName === 'module-url') {
                if (!sliceName || !specifier) {
                    continue;
                }
                moduleTasks.push(
                    Promise.resolve()
                        .then(() => this.moduleUrlControlReferrer(instance, referrer, referrerSelector))
                        .then((resolvedReferrer) =>
                            this.resolveModuleUrl(specifier, instance, compiled, resolvedReferrer),
                        )
                        .then((value) => ({ kind: 'module-url' as const, sliceName, specifier, referrer, value }))
                        .catch((error: unknown) => ({
                            kind: 'module-url' as const,
                            sliceName,
                            specifier,
                            referrer,
                            error,
                        })),
                );
                continue;
            }
            if (httpRequest) {
                resourcesSettled.push(this.startHttpRequestResource(instance, compiled, httpRequest));
                continue;
            }
            if (repositoryQuery) {
                repositoryQueries.add(repositoryQuery.sliceName);
                resourcesSettled.push(this.startRepositoryQueryResource(instance, compiled, repositoryQuery));
                continue;
            }
            if (storageStatus) {
                storageStatuses.add(storageStatus.sliceName);
                resourcesSettled.push(this.startStorageStatusResource(instance, compiled, storageStatus));
                continue;
            }
            if (localStorage) {
                localStorageSlices.add(localStorage.sliceName);
                this.bindLocalStorageResource(instance, compiled, localStorage);
                continue;
            }
            if (locationElement) {
                this.bindLocationResource(instance, compiled, locationElement, locationWriter);
                if (locationElement.method) locationWriter += 1;
            }
        }
        const state = this.instanceStates.get(instance);
        for (const [name, active] of Object.entries(state?.localStorageResources ?? {})) {
            if (active.native && !localStorageSlices.has(name)) {
                active.destroy?.();
                if (state) delete state.localStorageResources[name];
            }
        }
        this.disposeMissingRepositoryResources(instance, repositoryQueries, storageStatuses);
        if (moduleTasks.length === 0 && resourcesSettled.length === 0) {
            return Promise.resolve();
        }

        const modulesSettled = Promise.all(moduleTasks).then(async (resolved) => {
            if (this.renderTokens.get(instance) !== token || !instance.isConnected) {
                return;
            }
            const island = this.ensureDataIsland(instance);
            const state = this.ensureInstanceState(instance, compiled, island);
            let changed = false;
            const diagnostics: CemElementDiagnostic[] = [];
            for (const result of resolved) {
                if (result.kind === 'module-url') {
                    if (result.error) {
                        if (Object.hasOwn(state.slices, result.sliceName)) {
                            delete state.slices[result.sliceName];
                            changed = true;
                        }
                        delete state.eventPayloads[result.sliceName];
                        diagnostics.push(
                            resourceDiagnostic(
                                'cem-element.module_url_resolve_failed',
                                `cem-module-url \`${result.specifier}\` could not be resolved: ${
                                    result.error instanceof Error ? result.error.message : String(result.error)
                                }`,
                                compiled.producedTag,
                            ),
                        );
                        continue;
                    }
                    if (state.slices[result.sliceName] !== result.value) {
                        state.slices[result.sliceName] = result.value;
                        changed = true;
                    }
                    state.eventPayloads[result.sliceName] = {
                        type: 'module-url',
                        src: result.specifier,
                        referrer:
                            typeof result.referrer === 'string' ? result.referrer : result.referrer?.baseURI,
                        value: result.value,
                    };
                    continue;
                }
            }
            this.recordDiagnostics(instance, diagnostics);
            if (changed) {
                this.renderInstance(instance, compiled);
                await this.whenRenderSettled(instance);
            }
        });
        return Promise.all([modulesSettled, ...resourcesSettled]).then(() => undefined);
    }

    private moduleUrlControlReferrer(
        instance: HTMLElement,
        referrer: CemModuleUrlReferrer | undefined,
        referrerSelector: string | undefined,
    ): CemModuleUrlReferrer | undefined {
        if (referrerSelector === undefined) {
            return referrer;
        }
        if (referrer !== undefined) {
            throw new Error('cem-module-url cannot combine `referrer` and `referrer-selector`');
        }
        let matches: Element[];
        try {
            matches = Array.from(instance.querySelectorAll(referrerSelector));
        } catch (error) {
            throw new Error(
                `cem-module-url referrer selector \`${referrerSelector}\` is invalid: ${
                    error instanceof Error ? error.message : String(error)
                }`,
                { cause: error },
            );
        }
        if (matches.length !== 1) {
            throw new Error(
                `cem-module-url referrer selector \`${referrerSelector}\` must match exactly one rendered descendant; matched ${matches.length}`,
            );
        }
        if (!this.moduleUrlContextForNode(matches[0])) {
            throw new Error(
                `cem-module-url referrer selector \`${referrerSelector}\` did not select a live CEM resolution context`,
            );
        }
        return matches[0];
    }

    private moduleUrlRoot(document: Document): CemBrowserModuleUrlRoot {
        const existing = this.browserModuleRoots.get(document);
        if (existing) {
            return existing;
        }
        const configured: CemBrowserModuleUrlRootOptions = typeof this.moduleUrlRootOption === 'function'
            ? this.moduleUrlRootOption(document)
            : this.moduleUrlRootOption ?? {};
        const root = createBrowserModuleUrlRoot(document, this.scopePolicyStamp, configured);
        this.browserModuleRoots.set(document, root);
        return root;
    }

    private ensureModuleUrlContext(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
    ): CemBrowserModuleUrlContext {
        const existing = this.moduleInstanceContexts.get(instance);
        if (existing) {
            return existing;
        }
        const root = this.moduleUrlRoot(instance.ownerDocument);
        const parent = this.parentModuleUrlContext(instance) ?? root.context;
        const context = createBrowserModuleUrlContext(
            parent,
            `${compiled.artifactId}:${++this.moduleContextSequence}`,
            compiled.resourceBaseUrl,
            compiled.resolverIdentity,
            this.scopePolicyStamp,
            compiled.moduleMap,
        );
        this.moduleInstanceContexts.set(instance, context);
        if (root.diagnostics.length > 0) {
            this.recordDiagnostics(
                instance,
                root.diagnostics.map((message) => resourceDiagnostic(
                    'cem-element.module_url_import_map_invalid',
                    message,
                    compiled.producedTag,
                )),
            );
        }
        return context;
    }

    private parentModuleUrlContext(instance: HTMLElement): CemBrowserModuleUrlContext | undefined {
        for (let parent = instance.parentElement; parent; parent = parent.parentElement) {
            const context = this.moduleInstanceContexts.get(parent as HTMLElement);
            if (context) {
                return context;
            }
        }
        return undefined;
    }

    private moduleUrlContextForNode(node: Node): CemBrowserModuleUrlContext | undefined {
        for (let current: Node | null = node; current; current = current.parentNode) {
            if (current.nodeType === 1) {
                const context = this.moduleInstanceContexts.get(current as HTMLElement);
                if (context) {
                    return context;
                }
            }
        }
        return undefined;
    }

    private moduleUrlContextView(
        context: CemBrowserModuleUrlContext,
    ): CemModuleUrlResolutionContext {
        const existing = this.moduleContextViews.get(context);
        if (existing) {
            return existing;
        }
        const view = Object.freeze({
            identity: context.identity,
            baseUrl: context.baseUrl,
            resolverIdentity: context.resolverIdentity,
            resourcePolicyStamp: context.resourcePolicyStamp,
        });
        this.moduleContextViews.set(context, view);
        return view;
    }

    private async resolveModuleUrl(
        specifier: string,
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        referrer?: CemModuleUrlReferrer,
    ): Promise<string> {
        return this.resolveModuleUrlInContext(
            specifier, instance.ownerDocument, this.ensureModuleUrlContext(instance, compiled),
            compiled.resourceBaseUrl, referrer, 'template-slice', compiled.declarationScope,
        );
    }

    private async resolveModuleUrlInContext(
        specifier: string,
        baseDocument: Document,
        currentContext: CemBrowserModuleUrlContext,
        resourceBaseUrl: string,
        referrer?: CemModuleUrlReferrer,
        purpose: CemModuleUrlResolutionRequest['purpose'] = 'template-slice',
        scope: CemDeclarationScope = this.declarationScopeOption ?? getDefaultCemDeclarationScope(baseDocument),
    ): Promise<string> {
        const contextualReferrer: CemModuleUrlResolutionReferrer | undefined = typeof referrer === 'string'
            ? { kind: 'url', value: referrer }
            : referrer
              ? (() => {
                    const context = this.moduleUrlContextForNode(referrer);
                    if (!context) {
                        throw new Error('the module URL referrer Node has no live CEM resolution context');
                    }
                    return { kind: 'context' as const, context };
                })()
              : undefined;
        const referrerKey =
            contextualReferrer?.kind === 'url'
                ? `url:${contextualReferrer.value}`
                : contextualReferrer
                  ? `context:${contextualReferrer.context.identity}`
                  : 'contextual';
        const key = `${purpose}\n${currentContext.identity}\n${referrerKey}\n${specifier}`;
        const cached = this.moduleUrls.get(key);
        if (cached) {
            return cached;
        }
        const request: CemModuleUrlResolutionRequest = {
            purpose,
            authoredSpecifier: specifier,
            currentContext: this.moduleUrlContextView(currentContext),
            ...(contextualReferrer === undefined
                ? {}
                : {
                      referrer: contextualReferrer.kind === 'url'
                          ? contextualReferrer
                          : {
                                kind: 'context' as const,
                                context: this.moduleUrlContextView(
                                    contextualReferrer.context as CemBrowserModuleUrlContext,
                                ),
                            },
                  }),
        };
        const resolved = this.resolveScopedModuleUrlOption
            ? Promise.resolve(this.resolveScopedModuleUrlOption(request)).then((value) =>
                  resolvedModuleUrlString(typeof value === 'string' ? value : value.resolvedUrl),
              )
            : this.resolveModuleUrlOption
              ? this.resolveCompatibilityModuleUrl(
                    specifier,
                    referrer,
                    baseDocument,
                    resourceBaseUrl,
                ).then(resolvedModuleUrlString)
              : resolveBrowserModuleUrl(
                    currentContext,
                    specifier,
                    contextualReferrer?.kind === 'context'
                        ? { kind: 'context', context: contextualReferrer.context as CemBrowserModuleUrlContext }
                        : contextualReferrer,
                    this.renderSupport(scope).resolveCemModuleUrl,
                ).then((resolution) => resolution.resolvedUrl);
        this.moduleUrls.set(key, resolved);
        if (purpose === 'template-import') {
            void resolved.catch(() => {
                if (this.moduleUrls.get(key) === resolved) this.moduleUrls.delete(key);
            });
        }
        return resolved;
    }

    private async resolveCompatibilityModuleUrl(
        specifier: string,
        referrer: CemModuleUrlReferrer | undefined,
        baseDocument: Document,
        resourceBaseUrl: string,
    ): Promise<string> {
        if (isDomNode(referrer)) {
            throw new Error(
                'a Node module referrer requires the scope-aware `resolveScopedModuleUrl` host capability',
            );
        }
        let effectiveReferrer = resourceBaseUrl;
        if (referrer !== undefined) {
            const absolute = absoluteUrl(referrer);
            if (absolute) {
                effectiveReferrer = absolute;
            } else {
                effectiveReferrer = String(
                    this.resolveModuleUrlOption
                        ? await this.resolveModuleUrlOption(referrer, baseDocument, resourceBaseUrl)
                        : defaultResolveModuleUrl(referrer, resourceBaseUrl),
                );
            }
        }
        return String(
            this.resolveModuleUrlOption
                ? await this.resolveModuleUrlOption(specifier, baseDocument, effectiveReferrer, referrer)
                : defaultResolveModuleUrl(specifier, effectiveReferrer),
        );
    }

    private startRepositoryQueryResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: RepositoryQueryDeclaration,
    ): Promise<void> {
        if (this.recreatedProviderControls.has(instance)) return Promise.resolve();
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const key = repositoryQueryResourceKey(declaration);
        const existing = state.repositoryQueryResources[declaration.sliceName];
        if (existing?.key === key) {
            return existing.settled;
        }
        if (existing) {
            existing.controller.abort();
            existing.unsubscribe?.();
        }

        const active: ActiveRepositoryQueryResource = {
            live: declaration.live,
            key,
            revision: 0,
            cursor: 0,
            controller: new AbortController(),
            settled: Promise.resolve(),
            refreshQueued: false,
        };
        state.repositoryQueryResources[declaration.sliceName] = active;
        try {
            active.cursor = repositoryCursor(declaration.cursor);
            if (declaration.live) {
                active.unsubscribe = this.requireRepositoryRegistry().subscribe(
                    declaration.repository,
                    active.cursor,
                    (change) => this.queueRepositoryQueryRefresh(instance, compiled, declaration, active, change),
                );
            }
            active.settled = this.refreshRepositoryQuery(instance, compiled, declaration, active);
        } catch (error) {
            active.settled = this.failRepositoryQueryInitialization(
                instance,
                compiled,
                state,
                declaration,
                active,
                error,
            );
        }
        return active.settled;
    }

    private refreshRepositoryQuery(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: RepositoryQueryDeclaration,
        active: ActiveRepositoryQueryResource,
    ): Promise<void> {
        const state = this.instanceStates.get(instance);
        if (!state || state.repositoryQueryResources[declaration.sliceName] !== active) {
            return Promise.resolve();
        }
        active.controller.abort();
        active.controller = new AbortController();
        const revision = (state.resourceRevisions[declaration.sliceName] ?? 0) + 1;
        active.revision = revision;
        state.resourceRevisions[declaration.sliceName] = revision;

        let request: CemRepositoryRequest;
        try {
            request = repositoryRequest(declaration, revision);
        } catch (error) {
            return this.failRepositoryQueryInitialization(
                instance,
                compiled,
                state,
                declaration,
                active,
                error,
                revision,
            );
        }
        this.writeRepositoryQueryEnvelope(instance, compiled, state, declaration.sliceName, {
            kind: 'repository-query',
            state: 'scheduled',
            resourceRevision: revision,
            changeCursor: active.cursor,
            request,
            repositoryRevision: null,
            data: null,
            diagnostics: [],
        });
        this.scheduleResourceRerender(instance, compiled, declaration.sliceName, revision);

        return this.runRepositoryQuery(instance, compiled, declaration, active, request, revision);
    }

    private async runRepositoryQuery(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: RepositoryQueryDeclaration,
        active: ActiveRepositoryQueryResource,
        request: CemRepositoryRequest,
        revision: number,
    ): Promise<void> {
        try {
            const result = await this.requireRepositoryRegistry().query(request, active.controller.signal);
            if (!this.isActiveRepositoryQuery(instance, declaration.sliceName, active, revision)) {
                return;
            }
            const diagnostics = repositoryDiagnostics(
                result.diagnostics,
                compiled.producedTag,
                declaration.sourceMapRef,
            );
            this.updateRepositoryQueryAndRerender(instance, compiled, declaration.sliceName, active, revision, {
                kind: 'repository-query',
                state: 'loaded',
                resourceRevision: revision,
                changeCursor: active.cursor,
                request,
                repositoryRevision: result.repositoryRevision,
                data: result.value,
                diagnostics,
            });
        } catch (error) {
            if (!this.isActiveRepositoryQuery(instance, declaration.sliceName, active, revision)) {
                return;
            }
            const diagnostic = repositoryResourceErrorDiagnostic(
                error,
                'query_failed',
                `repository-query ${declaration.repository}/${declaration.operation} failed`,
                compiled.producedTag,
                declaration.sourceMapRef,
            );
            this.updateRepositoryQueryAndRerender(instance, compiled, declaration.sliceName, active, revision, {
                kind: 'repository-query',
                state: 'failed',
                resourceRevision: revision,
                changeCursor: active.cursor,
                request,
                repositoryRevision: null,
                data: null,
                diagnostics: [diagnostic],
            });
        }
    }

    private failRepositoryQueryInitialization(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: RepositoryQueryDeclaration,
        active: ActiveRepositoryQueryResource,
        error: unknown,
        suppliedRevision?: number,
    ): Promise<void> {
        active.unsubscribe?.();
        active.unsubscribe = undefined;
        const revision = suppliedRevision ?? (state.resourceRevisions[declaration.sliceName] ?? 0) + 1;
        active.revision = revision;
        state.resourceRevisions[declaration.sliceName] = revision;
        const request = repositoryRequestWithoutParameters(declaration, revision);
        const diagnostic = repositoryResourceErrorDiagnostic(
            error,
            'declaration_invalid',
            `repository-query ${declaration.repository}/${declaration.operation} is invalid`,
            compiled.producedTag,
            declaration.sourceMapRef,
        );
        this.writeRepositoryQueryEnvelope(instance, compiled, state, declaration.sliceName, {
            kind: 'repository-query',
            state: 'failed',
            resourceRevision: revision,
            changeCursor: active.cursor,
            request,
            repositoryRevision: null,
            data: null,
            diagnostics: [diagnostic],
        });
        this.scheduleResourceRerender(instance, compiled, declaration.sliceName, revision);
        return Promise.resolve();
    }

    private queueRepositoryQueryRefresh(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: RepositoryQueryDeclaration,
        active: ActiveRepositoryQueryResource,
        change: CemRepositoryChange,
    ): void {
        if (change.cursor <= active.cursor) {
            return;
        }
        active.cursor = change.cursor;
        if (active.refreshQueued) {
            return;
        }
        active.refreshQueued = true;
        queueMicrotask(() => {
            active.refreshQueued = false;
            if (!this.isCurrentRepositoryQuery(instance, declaration.sliceName, active)) {
                return;
            }
            active.settled = this.refreshRepositoryQuery(instance, compiled, declaration, active);
        });
    }

    private isCurrentRepositoryQuery(
        instance: HTMLElement,
        sliceName: string,
        active: ActiveRepositoryQueryResource,
    ): boolean {
        return (
            instance.isConnected && this.instanceStates.get(instance)?.repositoryQueryResources[sliceName] === active
        );
    }

    private isActiveRepositoryQuery(
        instance: HTMLElement,
        sliceName: string,
        active: ActiveRepositoryQueryResource,
        revision: number,
    ): boolean {
        return (
            this.isCurrentRepositoryQuery(instance, sliceName, active) &&
            active.revision === revision &&
            !active.controller.signal.aborted
        );
    }

    private updateRepositoryQueryAndRerender(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        sliceName: string,
        active: ActiveRepositoryQueryResource,
        revision: number,
        envelope: CemRepositoryQueryEnvelope,
    ): void {
        if (!this.isActiveRepositoryQuery(instance, sliceName, active, revision)) {
            return;
        }
        const state = this.instanceStates.get(instance);
        if (!state) {
            return;
        }
        this.writeRepositoryQueryEnvelope(instance, compiled, state, sliceName, envelope);
        this.scheduleResourceRerender(instance, compiled, sliceName, revision);
    }

    private writeRepositoryQueryEnvelope(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        sliceName: string,
        envelope: CemRepositoryQueryEnvelope,
    ): void {
        state.slices[sliceName] = envelope;
        state.eventPayloads[sliceName] = {
            type: 'repository-query',
            state: envelope.state,
            resourceRevision: envelope.resourceRevision,
            changeCursor: envelope.changeCursor,
            request: envelope.request,
            repositoryRevision: envelope.repositoryRevision,
            diagnostics: envelope.diagnostics,
        };
        this.recordDiagnostics(instance, envelope.diagnostics);
    }

    private startStorageStatusResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: StorageStatusDeclaration,
    ): Promise<void> {
        if (this.recreatedProviderControls.has(instance)) return Promise.resolve();
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const key = storageStatusResourceKey(declaration);
        const existing = state.storageStatusResources[declaration.sliceName];
        if (existing?.key === key) {
            return existing.settled;
        }
        existing?.unsubscribe?.();

        const active: ActiveStorageStatusResource = {
            live: declaration.live,
            key,
            revision: 0,
            cursor: 0,
            settled: Promise.resolve(),
            refreshQueued: false,
        };
        state.storageStatusResources[declaration.sliceName] = active;
        try {
            active.cursor = repositoryCursor(declaration.cursor);
            if (declaration.live) {
                active.unsubscribe = this.requireRepositoryRegistry().subscribe(
                    declaration.repository,
                    active.cursor,
                    (change) => this.queueStorageStatusRefresh(instance, compiled, declaration, active, change),
                );
            }
            active.settled = this.refreshStorageStatus(instance, compiled, declaration, active);
        } catch (error) {
            active.settled = this.failStorageStatusInitialization(
                instance,
                compiled,
                state,
                declaration,
                active,
                error,
            );
        }
        return active.settled;
    }

    private refreshStorageStatus(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: StorageStatusDeclaration,
        active: ActiveStorageStatusResource,
    ): Promise<void> {
        const state = this.instanceStates.get(instance);
        if (!state || state.storageStatusResources[declaration.sliceName] !== active) {
            return Promise.resolve();
        }
        const revision = (state.resourceRevisions[declaration.sliceName] ?? 0) + 1;
        active.revision = revision;
        state.resourceRevisions[declaration.sliceName] = revision;
        this.writeStorageStatusEnvelope(instance, compiled, state, declaration.sliceName, {
            kind: 'storage-status',
            state: 'scheduled',
            resourceRevision: revision,
            changeCursor: active.cursor,
            repository: declaration.repository,
            data: null,
            diagnostics: [],
        });
        this.scheduleResourceRerender(instance, compiled, declaration.sliceName, revision);
        return this.runStorageStatus(instance, compiled, declaration, active, revision);
    }

    private async runStorageStatus(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: StorageStatusDeclaration,
        active: ActiveStorageStatusResource,
        revision: number,
    ): Promise<void> {
        try {
            const result = await this.requireRepositoryRegistry().status(declaration.repository);
            if (!this.isActiveStorageStatus(instance, declaration.sliceName, active, revision)) {
                return;
            }
            const diagnostics = repositoryDiagnostics(
                result.diagnostics,
                compiled.producedTag,
                declaration.sourceMapRef,
            );
            this.updateStorageStatusAndRerender(instance, compiled, declaration.sliceName, active, revision, {
                kind: 'storage-status',
                state: 'loaded',
                resourceRevision: revision,
                changeCursor: active.cursor,
                repository: declaration.repository,
                data: result,
                diagnostics,
            });
        } catch (error) {
            if (!this.isActiveStorageStatus(instance, declaration.sliceName, active, revision)) {
                return;
            }
            const diagnostic = repositoryResourceErrorDiagnostic(
                error,
                'status_failed',
                `storage-status ${declaration.repository} failed`,
                compiled.producedTag,
                declaration.sourceMapRef,
            );
            this.updateStorageStatusAndRerender(instance, compiled, declaration.sliceName, active, revision, {
                kind: 'storage-status',
                state: 'failed',
                resourceRevision: revision,
                changeCursor: active.cursor,
                repository: declaration.repository,
                data: null,
                diagnostics: [diagnostic],
            });
        }
    }

    private failStorageStatusInitialization(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: StorageStatusDeclaration,
        active: ActiveStorageStatusResource,
        error: unknown,
    ): Promise<void> {
        const revision = (state.resourceRevisions[declaration.sliceName] ?? 0) + 1;
        active.revision = revision;
        state.resourceRevisions[declaration.sliceName] = revision;
        const diagnostic = repositoryResourceErrorDiagnostic(
            error,
            'declaration_invalid',
            `storage-status ${declaration.repository} is invalid`,
            compiled.producedTag,
            declaration.sourceMapRef,
        );
        this.writeStorageStatusEnvelope(instance, compiled, state, declaration.sliceName, {
            kind: 'storage-status',
            state: 'failed',
            resourceRevision: revision,
            changeCursor: active.cursor,
            repository: declaration.repository,
            data: null,
            diagnostics: [diagnostic],
        });
        this.scheduleResourceRerender(instance, compiled, declaration.sliceName, revision);
        return Promise.resolve();
    }

    private queueStorageStatusRefresh(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: StorageStatusDeclaration,
        active: ActiveStorageStatusResource,
        change: CemRepositoryChange,
    ): void {
        if (change.cursor <= active.cursor) {
            return;
        }
        active.cursor = change.cursor;
        if (active.refreshQueued) {
            return;
        }
        active.refreshQueued = true;
        queueMicrotask(() => {
            active.refreshQueued = false;
            if (!this.isCurrentStorageStatus(instance, declaration.sliceName, active)) {
                return;
            }
            active.settled = this.refreshStorageStatus(instance, compiled, declaration, active);
        });
    }

    private isCurrentStorageStatus(
        instance: HTMLElement,
        sliceName: string,
        active: ActiveStorageStatusResource,
    ): boolean {
        return instance.isConnected && this.instanceStates.get(instance)?.storageStatusResources[sliceName] === active;
    }

    private isActiveStorageStatus(
        instance: HTMLElement,
        sliceName: string,
        active: ActiveStorageStatusResource,
        revision: number,
    ): boolean {
        return this.isCurrentStorageStatus(instance, sliceName, active) && active.revision === revision;
    }

    private updateStorageStatusAndRerender(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        sliceName: string,
        active: ActiveStorageStatusResource,
        revision: number,
        envelope: CemStorageStatusEnvelope,
    ): void {
        if (!this.isActiveStorageStatus(instance, sliceName, active, revision)) {
            return;
        }
        const state = this.instanceStates.get(instance);
        if (!state) {
            return;
        }
        this.writeStorageStatusEnvelope(instance, compiled, state, sliceName, envelope);
        this.scheduleResourceRerender(instance, compiled, sliceName, revision);
    }

    private writeStorageStatusEnvelope(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        sliceName: string,
        envelope: CemStorageStatusEnvelope,
    ): void {
        state.slices[sliceName] = envelope;
        state.eventPayloads[sliceName] = {
            type: 'storage-status',
            state: envelope.state,
            resourceRevision: envelope.resourceRevision,
            changeCursor: envelope.changeCursor,
            repository: envelope.repository,
            diagnostics: envelope.diagnostics,
        };
        this.recordDiagnostics(instance, envelope.diagnostics);
    }

    private disposeMissingRepositoryResources(
        instance: HTMLElement,
        repositoryQueries: ReadonlySet<string>,
        storageStatuses: ReadonlySet<string>,
    ): void {
        const state = this.instanceStates.get(instance);
        if (!state) {
            return;
        }
        for (const [sliceName, active] of Object.entries(state.repositoryQueryResources)) {
            if (repositoryQueries.has(sliceName)) {
                continue;
            }
            active.controller.abort();
            active.unsubscribe?.();
            delete state.repositoryQueryResources[sliceName];
        }
        for (const [sliceName, active] of Object.entries(state.storageStatusResources)) {
            if (storageStatuses.has(sliceName)) {
                continue;
            }
            active.unsubscribe?.();
            delete state.storageStatusResources[sliceName];
        }
    }

    private requireRepositoryRegistry(): CemRepositoryReader {
        if (!this.repositoryRegistry) {
            throw new RepositoryResourceError(
                'cem-element.repository_registry_unavailable',
                'no read-only repository registry was provided to the CEM runtime',
            );
        }
        return this.repositoryRegistry;
    }

    private bindLocalStorageResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: LocalStorageDeclaration,
    ): void {
        const restore = this.recreatedProviderControls.get(instance);
        if (restore && (declaration.storageType !== 'text' || !this.recreatedControlCurrent(instance, restore))) return;
        const storage = this.restrictedPreview ? null : resolveLocalStorage(instance);
        if (!storage) {
            this.recordDiagnostics(instance, [
                resourceDiagnostic(
                    'cem-element.local_storage_unavailable',
                    `local-storage key \`${declaration.key}\` cannot be read in this browser context`,
                    compiled.producedTag,
                    'warning',
                ),
            ]);
            return;
        }

        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        let active: ActiveLocalStorageResource | undefined = state.localStorageResources[declaration.sliceName];
        if (active && (active.storage !== storage || !sameLocalStorageDeclaration(active, declaration))) {
            active.destroy?.();
            delete state.localStorageResources[declaration.sliceName];
            active = undefined;
        }

        if (storage.readOnly) {
            const edited = active && !active.native && !resourceValuesEqual(state.slices[declaration.sliceName], active.lastValue);
            if (declaration.initialValue !== undefined || edited) {
                this.recordDiagnostics(instance, [resourceDiagnostic('cem-element.local_storage_read_only',
                    'The application has read-only access to this store', compiled.producedTag, 'warning')]);
                declaration = { ...declaration, initialValue: undefined };
                if (active && edited) {
                    active.destroy?.();
                    delete state.localStorageResources[declaration.sliceName];
                    active = undefined;
                }
            }
        }

        if (declaration.storageType === 'json') {
            this.bindNativeJsonStorage(instance, compiled, state, declaration, storage, active);
            return;
        }
        delete state.nativeSlices[declaration.sliceName];

        let source: LocalStorageSliceSource = 'retained';
        let nextValue: unknown;
        let nextRawValue: string | null;
        let needsRerender = false;

        const writeAllowed = !restore || restore.inputEpoch === restore.owner.executionEpoch().signal &&
            restore.inputStorage === storage && restore.storageWrites.get(declaration.key) !== restore.sequence;
        if (declaration.initialValue !== undefined && writeAllowed) {
            nextValue = localStorageStringToValue(
                declaration.storageType,
                declaration.initialValue,
                instance.ownerDocument,
            );
            nextRawValue = localStorageValueToString(declaration.storageType, nextValue);
            this.writeCheckpointStorage(instance, storage, declaration.key, nextRawValue);
            source = 'value-attribute';
            needsRerender = this.writeLocalStorageSlice(state, declaration, nextValue, nextRawValue, source, active);
        } else if (!active) {
            nextRawValue = storage.getItem(declaration.key);
            nextValue = localStorageStringToValue(declaration.storageType, nextRawValue, instance.ownerDocument);
            source = 'initial-read';
            needsRerender = this.writeLocalStorageSlice(state, declaration, nextValue, nextRawValue, source, active);
        } else {
            const sliceValue = state.slices[declaration.sliceName];
            if (!resourceValuesEqual(sliceValue, active.lastValue)) {
                nextValue = sliceValue;
                nextRawValue = localStorageValueToString(declaration.storageType, nextValue);
                if (writeAllowed) this.writeCheckpointStorage(instance, storage, declaration.key, nextRawValue);
                else {
                    nextRawValue = storage.getItem(declaration.key);
                    nextValue = localStorageStringToValue(declaration.storageType, nextRawValue, instance.ownerDocument);
                    needsRerender = !resourceValuesEqual(sliceValue, nextValue);
                }
                source = writeAllowed ? 'slice-write' : 'initial-read';
                this.writeLocalStorageSlice(state, declaration, nextValue, nextRawValue, source, active);
            } else {
                nextValue = active.lastValue;
                nextRawValue = active.lastRawValue;
            }
        }

        active = this.ensureActiveLocalStorageResource(instance, compiled, state, declaration, storage, nextValue, nextRawValue);
        if (source !== 'retained') {
            this.writeLocalStorageEventPayload(state, declaration, nextValue, nextRawValue, source);
            active.lastValue = nextValue;
            active.lastRawValue = nextRawValue;
        }
        if (needsRerender) {
            queueMicrotask(() => {
                if (instance.isConnected) {
                    this.renderInstance(instance, compiled);
                }
            });
        }
    }

    private bindNativeJsonStorage(
        instance: HTMLElement, compiled: CompiledDeclaration, state: InstanceState,
        declaration: LocalStorageDeclaration, storage: ResourceStorage,
        existing: ActiveLocalStorageResource | undefined,
    ): void {
        const name = declaration.sliceName;
        const valueJob = async (native: NativeJsonStorageState, input: CemProcessingValueInput) => {
            const host = this.processingHost(compiled);
            const job = host.value(input);
            const cancel = () => { void host.cancel({ targetJobId: job.jobId, reason: 'superseded' }).result.catch(() => undefined); };
            native.cancel = cancel;
            try { return await job.result; }
            finally { if (native.cancel === cancel) native.cancel = undefined; }
        };
        const report = (error: unknown): void => {
            this.recordDiagnostics(instance, [resourceDiagnostic('cem-element.local_storage_json_invalid',
                `local-storage key \`${declaration.key}\`: ${String(error)}`, compiled.producedTag, 'error')]);
        };
        const sameBinding = (a?: NativeCemSliceBinding, b?: NativeCemSliceBinding) =>
            a?.attribute === b?.attribute && sameNativeCemValue(a?.value, b?.value);
        if (existing?.native) {
            const native = existing.native;
            if (native.disposed) return;
            const eventRevision = (state.eventPayloads[name] as { revision?: number } | undefined)?.revision ?? 0;
            const bindingChanged = !sameBinding(state.nativeSlices[name], native.value) || !Object.is(state.slices[name], native.scalar) || eventRevision !== native.eventRevision;
            if (declaration.initialValue !== native.initialValue || (declaration.initialValue !== undefined && bindingChanged)) {
                existing.destroy?.();
                delete state.localStorageResources[name];
            } else {
                const binding = state.nativeSlices[name];
                const scalar = state.slices[name];
                if (!bindingChanged) return;
                if (storage.readOnly) {
                    native.eventRevision = eventRevision;
                    if (native.value) state.nativeSlices[name] = native.value;
                    else delete state.nativeSlices[name];
                    state.slices[name] = native.scalar;
                    this.recordDiagnostics(instance, [resourceDiagnostic('cem-element.local_storage_read_only',
                        'The application has read-only access to this store', compiled.producedTag, 'warning')]);
                    this.renderInstance(instance, compiled);
                    return;
                }
                native.eventRevision = eventRevision;
                const revision = ++native.revision;
                native.cancel?.();
                const previous = native.acceptedValue;
                native.value = binding;
                native.scalar = scalar;
                const raw = existing.lastRawValue;
                native.checkpointPending = true;
                native.pending = (async () => {
                    try {
                        let text: string | null = null;
                        if (binding) {
                            const result = await valueJob(native, { action: 'export-json',
                                value: binding.value, attribute: binding.attribute,
                                scopePolicyStamp: this.scopePolicyStamp, limits: this.nativeValueLimits });
                            if (!('text' in result)) throw new TypeError('Expected native JSON export');
                            text = result.text;
                        } else if (scalar !== null && scalar !== undefined) {
                            throw new TypeError('JSON storage writes require native CEM values');
                        }
                        if (!isCurrent()) return;
                        // An unobserved external writer wins over an older native edit.
                        if (storage.getItem(declaration.key) !== raw) {
                            existing.destroy?.();
                            delete state.localStorageResources[name];
                            this.renderInstance(instance, compiled);
                            return;
                        }
                        this.writeCheckpointStorage(instance, storage, declaration.key, text);
                        existing.lastRawValue = text;
                        native.acceptedValue = binding;
                        this.writeLocalStorageEventPayload(state, declaration, null, text, 'slice-write');
                        this.renderInstance(instance, compiled);
                    } catch (error) {
                        if (!isCurrent()) return;
                        if (previous) state.nativeSlices[name] = previous;
                        else delete state.nativeSlices[name];
                        state.slices[name] = null;
                        native.value = previous;
                        native.scalar = null;
                        report(error);
                        this.renderInstance(instance, compiled);
                    }
                })().finally(() => {
                    if (native.revision !== revision) return;
                    native.checkpointPending = false;
                    if (this.checkpointPublicationFor(instance) && instance.isConnected && !native.disposed) this.renderInstance(instance, compiled);
                });
                function isCurrent(): boolean {
                    return !native.disposed && native.revision === revision && instance.isConnected && !compiled.declarationScope.disposed && resolveLocalStorage(instance) === storage;
                }
                return;
            }
        }
        const native: NativeJsonStorageState = {
            revision: 0,
            eventRevision: (state.eventPayloads[name] as { revision?: number } | undefined)?.revision ?? 0,
            scalar: null, initialValue: declaration.initialValue, disposed: false,
        };
        const active: ActiveLocalStorageResource = {
            storage, key: declaration.key, storageType: 'json', live: declaration.live,
            lastValue: null, lastRawValue: null, native,
        };
        state.localStorageResources[name] = active;
        const read = (raw: string | null, source: LocalStorageSliceSource) => {
            const revision = ++native.revision;
            native.cancel?.();
            native.eventRevision = (state.eventPayloads[name] as { revision?: number } | undefined)?.revision ?? 0;
            active.lastRawValue = raw;
            state.slices[name] = null;
            delete state.nativeSlices[name];
            native.value = undefined;
            native.acceptedValue = undefined;
            native.scalar = null;
            native.checkpointPending = true;
                native.pending = (async () => {
                try {
                    if (raw !== null) {
                        const result = await valueJob(native, { action: 'import',
                            bytes: new TextEncoder().encode(raw).buffer, contentType: 'application/json',
                            sourceUri: `local-storage:${encodeURIComponent(declaration.key)}`,
                            scopePolicyStamp: this.scopePolicyStamp, limits: this.nativeValueLimits });
                        if (!('value' in result)) throw new TypeError('Expected native document import');
                        if (!isCurrent()) return;
                        const binding = { name, value: result.value };
                        native.value = binding;
                        native.acceptedValue = binding;
                        state.nativeSlices[name] = binding;
                    }
                    if (!isCurrent()) return;
                    if (source === 'value-attribute') this.writeCheckpointStorage(instance, storage, declaration.key, raw);
                    this.writeLocalStorageEventPayload(state, declaration, null, raw, source);
                } catch (error) {
                    if (!isCurrent()) return;
                    report(error);
                    this.writeLocalStorageEventPayload(state, declaration, null, raw, source);
                }
                if (isCurrent()) this.renderInstance(instance, compiled);
            })().finally(() => {
                    if (native.revision !== revision) return;
                    native.checkpointPending = false;
                    if (this.checkpointPublicationFor(instance) && instance.isConnected && !native.disposed) this.renderInstance(instance, compiled);
                });
            function isCurrent(): boolean {
                return !native.disposed && native.revision === revision && instance.isConnected && !compiled.declarationScope.disposed && resolveLocalStorage(instance) === storage;
            }
        };
        const unsubscribe = declaration.live ? storage.subscribe(declaration.key, () => {
            if (!instance.isConnected || resolveLocalStorage(instance) !== storage) return;
            const raw = storage.getItem(declaration.key);
            if (raw !== active.lastRawValue) read(declaration.initialValue ?? raw, declaration.initialValue === undefined ? 'storage-event' : 'value-attribute');
        }) : undefined;
        const removeScopeListeners: (() => void)[] = [];
        active.destroy = () => {
            if (native.disposed) return;
            native.disposed = true;
            native.revision++;
            native.cancel?.();
            unsubscribe?.();
            for (const remove of removeScopeListeners.splice(0)) remove();
        };
        for (let scope: CemDeclarationScope | null = compiled.declarationScope; scope; scope = scope.parent) {
            removeScopeListeners.push(onCemDeclarationScopeDispose(scope, active.destroy));
        }
        if (!native.disposed) read(declaration.initialValue ?? storage.getItem(declaration.key), declaration.initialValue === undefined ? 'initial-read' : 'value-attribute');
    }

    private writeLocalStorageSlice(
        state: InstanceState,
        declaration: LocalStorageDeclaration,
        value: unknown,
        rawValue: string | null,
        source: LocalStorageSliceSource,
        active: ActiveLocalStorageResource | undefined,
    ): boolean {
        const changed = !resourceValuesEqual(state.slices[declaration.sliceName], value);
        if (changed) {
            state.slices[declaration.sliceName] = value;
        }
        this.writeLocalStorageEventPayload(state, declaration, value, rawValue, source);
        if (active) {
            active.lastValue = value;
            active.lastRawValue = rawValue;
        }
        return changed;
    }

    private writeLocalStorageEventPayload(
        state: InstanceState,
        declaration: LocalStorageDeclaration,
        value: unknown,
        rawValue: string | null,
        source: LocalStorageSliceSource,
    ): void {
        state.eventPayloads[declaration.sliceName] = {
            ...((state.eventPayloads[declaration.sliceName] as { revision?: number } | undefined)?.revision !== undefined
                ? { revision: (state.eventPayloads[declaration.sliceName] as { revision: number }).revision } : {}),
            type: 'local-storage',
            key: declaration.key,
            storageType: declaration.storageType,
            live: declaration.live,
            source,
            value,
            rawValue,
        };
    }

    private ensureActiveLocalStorageResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: LocalStorageDeclaration,
        storage: ResourceStorage,
        value: unknown,
        rawValue: string | null,
    ): ActiveLocalStorageResource {
        const existing = state.localStorageResources[declaration.sliceName];
        if (existing) {
            return existing;
        }
        const active: ActiveLocalStorageResource = {
            storage, key: declaration.key,
            storageType: declaration.storageType,
            live: declaration.live,
            lastValue: value,
            lastRawValue: rawValue,
            ...(declaration.storageType === 'text' ? { textBinding: {
                storage, declaration: Object.freeze({ ...declaration }),
            } } : {}),
        };
        if (declaration.live) {
            active.destroy = this.bindLocalStorageLiveListener(instance, compiled, state, declaration, active);
        }
        state.localStorageResources[declaration.sliceName] = active;
        return active;
    }

    private bindLocalStorageLiveListener(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: LocalStorageDeclaration,
        active: ActiveLocalStorageResource,
    ): () => void {
        const storage = this.restrictedPreview ? null : resolveLocalStorage(instance);
        if (!storage) {
            return () => undefined;
        }
        const unsubscribe = storage.subscribe(declaration.key, () => {
            const restored = this.checkpointResumedProcessing.get(instance);
            if (resolveLocalStorage(instance) !== storage || this.checkpointStorageParked.has(instance) || !instance.isConnected || compiled.declarationScope.disposed
                || this.declarationForInstance(instance) !== compiled || state.localStorageResources[declaration.sliceName] !== active
                || restored && (!restored.context.active() || restored.context.signal.aborted)) return;
            const rawValue = storage.getItem(declaration.key);
            const value = localStorageStringToValue(declaration.storageType, rawValue, instance.ownerDocument);
            active.lastValue = value;
            active.lastRawValue = rawValue;
            if (this.writeLocalStorageSlice(state, declaration, value, rawValue, 'storage-event', active)) {
                this.renderInstance(instance, compiled);
            }
        });
        const signal = this.checkpointResumedProcessing.get(instance)?.context.signal;
        const destroy = () => {
            unsubscribe();
            signal?.removeEventListener('abort', destroy);
        };
        signal?.addEventListener('abort', destroy, { once: true });
        return destroy;
    }

    private bindLocationResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: LocationElementDeclaration,
        writer: number,
    ): void {
        const window = this.restrictedPreview ? null : instance.ownerDocument.defaultView;
        let location: ApplicationLocation | undefined;
        try { location = applicationResources(instance)?.location; }
        catch {
            this.recordDiagnostics(instance, [resourceDiagnostic('cem-element.location_unavailable',
                'Application location binding is unavailable', compiled.producedTag, 'warning')]);
            return;
        }
        if (!window) {
            this.recordDiagnostics(instance, [
                resourceDiagnostic(
                    'cem-element.location_unavailable',
                    'location-element cannot read a URL in this browser context',
                    compiled.producedTag,
                    'warning',
                ),
            ]);
            return;
        }

        if (declaration.method) {
            let consumed = this.locationWriteTriggers.get(instance);
            if (!consumed) {
                consumed = new Map();
                this.locationWriteTriggers.set(instance, consumed);
            }
            if (this.checkpointWriteAllowed(instance, writer, declaration.trigger) && consumeLocationWriteTrigger(consumed, writer, declaration.trigger)) {
                if (this.checkpointPublicationFor(instance) && declaration.trigger === undefined) {
                    let implicit = this.checkpointImplicitWriters.get(instance);
                    if (!implicit) { implicit = new Set(); this.checkpointImplicitWriters.set(instance, implicit); }
                    implicit.add(writer);
                }
                const acknowledge = this.beginCheckpointEffect(instance);
                const writeDiagnostics = writeLocationTarget(window, instance.ownerDocument, declaration, compiled.producedTag, location);
                if (!writeDiagnostics.length) acknowledge?.();
                this.recordDiagnostics(instance, writeDiagnostics);
            }
        }
        if (!declaration.sliceName) {
            return;
        }
        const readDeclaration: LocationReadDeclaration = { ...declaration, sliceName: declaration.sliceName };

        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const key = locationResourceKey(window, instance.ownerDocument, readDeclaration, location);
        let active: ActiveLocationResource | undefined = state.locationResources[readDeclaration.sliceName];
        if (active && (active.key !== key || active.location !== location)) {
            active.destroy?.();
            delete state.locationResources[readDeclaration.sliceName];
            active = undefined;
        }

        if (active) {
            return;
        }

        const value = readLocationValue(window, instance.ownerDocument, readDeclaration, location);
        const changed = this.writeLocationSlice(state, readDeclaration, value, 'initial-read', active);
        active = this.ensureActiveLocationResource(instance, compiled, state, readDeclaration, key, value, location);
        active.lastValue = value;
        if (changed) {
            queueMicrotask(() => {
                if (instance.isConnected) {
                    this.renderInstance(instance, compiled);
                }
            });
        }
    }

    private writeLocationSlice(
        state: InstanceState,
        declaration: LocationElementDeclaration,
        value: unknown,
        source: LocationSliceSource,
        active: ActiveLocationResource | undefined,
    ): boolean {
        if (!declaration.sliceName) {
            return false;
        }
        const changed = !resourceValuesEqual(state.slices[declaration.sliceName], value);
        if (changed) {
            state.slices[declaration.sliceName] = value;
        }
        state.eventPayloads[declaration.sliceName] = {
            type: 'location-element',
            href: declaration.href ?? null,
            live: declaration.live,
            source,
            value,
        };
        if (active) {
            active.lastValue = value;
        }
        return changed;
    }

    private ensureActiveLocationResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: LocationReadDeclaration,
        key: string,
        value: unknown,
        location?: ApplicationLocation,
    ): ActiveLocationResource {
        const existing = state.locationResources[declaration.sliceName];
        if (existing) {
            return existing;
        }
        const active: ActiveLocationResource = {
            key, location,
            live: declaration.live,
            lastValue: value,
        };
        if (declaration.live && declaration.href === undefined) {
            active.destroy = this.bindLocationLiveListener(instance, compiled, state, declaration, active);
        }
        state.locationResources[declaration.sliceName] = active;
        return active;
    }

    private bindLocationLiveListener(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        declaration: LocationReadDeclaration,
        active: ActiveLocationResource,
    ): () => void {
        const window = instance.ownerDocument.defaultView;
        if (!window) {
            return () => undefined;
        }
        const location = active.location;
        const listener = () => {
            if (!instance.isConnected) return;
            try { if (applicationResources(instance)?.location !== location) return; }
            catch { return; } // Retired or reparented owner.
            const value = readLocationValue(window, instance.ownerDocument, declaration, location);
            if (this.writeLocationSlice(state, declaration, value, 'location-event', active)) {
                this.renderInstance(instance, compiled);
            }
        };
        if (location) {
            return location.subscribe(listener);
        }
        ensureTrackedLocation(window);
        window.addEventListener('popstate', listener);
        window.addEventListener('hashchange', listener);
        window.addEventListener(LOCATION_EVENT, listener);
        const navigation = (window as Window & { navigation?: EventTarget }).navigation;
        navigation?.addEventListener('navigate', listener);
        return () => {
            window.removeEventListener('popstate', listener);
            window.removeEventListener('hashchange', listener);
            window.removeEventListener(LOCATION_EVENT, listener);
            navigation?.removeEventListener('navigate', listener);
        };
    }

    private httpNativeBinding(active: ActiveHttpResource) {
        const prepared = this.checkpointHttpBindings.get(active);
        return prepared && this.admittedCheckpointBinding(prepared.binding) ? prepared : active;
    }

    private releaseHttpResource(active: ActiveHttpResource): void {
        active.stopGrantWatch?.(); active.stopGrantWatch = undefined;
        active.checkpointSource = undefined;
        active.controller.abort();
        const native = this.httpNativeBinding(active);
        if (native.document && native.host) void native.host.document({ action: 'release', handle: native.document }).result.catch(() => undefined);
        this.checkpointHttpBindings.delete(active); active.document = undefined;
    }

    private httpRenderResources(instance: HTMLElement, snapshot: DataIslandSnapshot) {
        const resources = this.instanceStates.get(instance)?.httpResources ?? {};
        const loaded = Object.entries(resources).flatMap(([slice, active]) => {
            const envelope = snapshot.slices[slice] as CemHttpResourceEnvelope | undefined;
            const handle = this.httpNativeBinding(active).document;
            return envelope?.state === 'loaded' && envelope.resourceRevision === active.revision
                ? [{ slice, active, handle }] : [];
        });
        return {
            documents: loaded.flatMap(({ slice, handle }) => handle ? [{ slice, handle }] : []),
            current: () => {
                if (!loaded.length) return;
                const owner = applicationResources(instance);
                for (const { slice, active, handle } of loaded) {
                    active.grantSignal?.throwIfAborted();
                    if (active.execution?.current() === false) throw Error('HTTP resource app epoch retired');
                    if (!instance.isConnected || resources[slice] !== active || active.controller.signal.aborted
                        || owner !== active.owner || owner?.policy.network.binding?.signal !== active.grantSignal
                        || this.httpNativeBinding(active).document !== handle)
                        throw Error('HTTP resource authority changed before worker use');
                }
            },
        };
    }

    private startHttpRequestResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: HttpRequestDeclaration,
    ): Promise<void> {
        if (this.recreatedProviderControls.has(instance) && !['GET', 'HEAD'].includes(declaration.method.toUpperCase())) return Promise.resolve();
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const key = httpRequestCacheKey({
            baseUrl: compiled.resourceBaseUrl,
            scope: this.currentScopeUid(instance, compiled),
            declaration,
            policy: this.httpResourcePolicy,
        });
        const active = state.httpResources[declaration.sliceName];
        let owner: ReturnType<typeof applicationResources> | undefined;
        try { owner = applicationResources(instance); } catch { /* Admission failure is published by the request below. */ }
        const grantSignal = owner?.policy.network.binding?.signal;
        const execution = owner?.executionEpoch();
        if (execution?.current() === false) return Promise.resolve();
        if (active?.key === key && active.owner === owner && active.grantSignal === grantSignal && active.execution === execution) {
            return active.settled;
        }
        if (active) this.releaseHttpResource(active);

        const revision = (state.resourceRevisions[declaration.sliceName] ?? 0) + 1;
        state.resourceRevisions[declaration.sliceName] = revision;
        const controller = new AbortController();
        const pending = this.httpRequestEnvelope({
            declaration,
            revision,
            state: 'scheduled',
            request: unresolvedHttpRequestMetadata(
                declaration,
                this.scopePolicyStamp,
                this.currentScopeUid(instance, compiled),
            ),
            data: null,
            diagnostics: [],
        });
        this.writeHttpResourceEnvelope(instance, compiled, state, declaration.sliceName, pending);
        this.scheduleResourceRerender(instance, compiled, declaration.sliceName, revision);

        const settled = this.runHttpRequestResource(instance, compiled, declaration, key, revision, controller);
        state.httpResources[declaration.sliceName] = { key, revision, controller, settled, owner, grantSignal, execution };
        return settled;
    }

    private async resolveHttpResourceUrl(
        request: CemResourceResolutionRequest,
        baseDocument: Document,
    ): Promise<CemResourceResolution> {
        const result = await Promise.resolve(
            this.resolveResourceUrlOption
                ? this.resolveResourceUrlOption(request, baseDocument)
                : defaultResolveResourceUrl(request, baseDocument, this.scopePolicyStamp, this.httpResourcePolicy),
        );
        if (typeof result === 'string') {
            return {
                authoredUrl: request.authoredUrl,
                resolvedUrl: result,
                resolverIdentity: `host:${baseDocument.baseURI}`,
                resourcePolicyStamp: this.scopePolicyStamp,
                contextIdentity: request.contextIdentity,
            };
        }
        return { ...result, contextIdentity: result.contextIdentity ?? request.contextIdentity };
    }

    private async runHttpRequestResource(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        declaration: HttpRequestDeclaration,
        key: string,
        revision: number,
        controller: AbortController,
    ): Promise<void> {
        let timeout: ReturnType<typeof setTimeout> | undefined;
        let lease: ReturnType<typeof applicationNetworkLease> = null;
        try {
            lease = applicationNetworkLease(instance);
            if (declaration.method !== 'GET' && declaration.method !== 'HEAD') {
                throw new HttpResourceError(
                    'cem-element.http_request_method_unsupported',
                    `method ${declaration.method} is not supported; use GET or HEAD`,
                );
            }
            const method = declaration.method;
            const resolutionRequest: CemResourceResolutionRequest = {
                kind: 'http-request',
                authoredUrl: declaration.authoredUrl,
                baseUrl: compiled.resourceBaseUrl,
                declarationScopeId: this.currentScopeUid(instance, compiled),
                contextIdentity: this.currentScopeUid(instance, compiled),
                method,
                headers: declaration.headers,
                ...(declaration.expectedContentType ? { expectedContentTypes: [declaration.expectedContentType] } : {}),
                expectedContentType: declaration.expectedContentType,
            };
            const resolution = await this.resolveHttpResourceUrl(resolutionRequest, instance.ownerDocument);
            if (!this.isActiveHttpResource(instance, declaration.sliceName, key, revision)) {
                return;
            }
            if (this.httpResourcePolicy.timeoutMs > 0) {
                timeout = setTimeout(() => controller.abort(), this.httpResourcePolicy.timeoutMs);
            }
            const request: CemHttpRequest = {
                authoredUrl: resolution.authoredUrl,
                baseUrl: compiled.resourceBaseUrl,
                resolvedUrl: resolution.resolvedUrl,
                resolverIdentity: resolution.resolverIdentity,
                resourcePolicyStamp: resolution.resourcePolicyStamp,
                contextIdentity: resolutionRequest.contextIdentity,
                method,
                headers: declaration.headers,
                expectedContentTypes: resolutionRequest.expectedContentTypes,
                credentials: declaration.credentials,
                cache: declaration.cache,
                expectedContentType: declaration.expectedContentType ?? resolution.contentTypeHint,
                policy: this.httpResourcePolicy,
                signal: lease ? AbortSignal.any([controller.signal, lease.signal]) : controller.signal,
            };
            if (!lease && applicationResources(instance)) throw new Error('HTTP resource owner changed');
            const requestMetadata = httpRequestMetadata(request);
            const loaded = await (lease ? defaultLoadHttpResource(request, lease, this.applicationHttpHop)
                : (this.loadHttpResourceOption ?? defaultLoadHttpResource)(request));
            if (!this.isActiveHttpResource(instance, declaration.sliceName, key, revision)) {
                await loaded.body[Symbol.asyncIterator]().return?.();
                return;
            }
            lease?.current();
            this.updateHttpResourceAndRerender(instance, compiled, declaration.sliceName, revision, {
                declaration,
                revision,
                state: 'in-progress',
                request: requestMetadata,
                response: loaded.response,
                data: null,
                diagnostics: [],
            });
            const bytes = await readByteStream(loaded.body, request.policy.maxResponseBytes, request.signal);
            lease?.current();
            const sourceId = httpResourceSourceId(request, loaded.response,
                loaded.response.contentType ?? request.expectedContentType ?? null, bytes);
            const host = this.processingHost(compiled);
            const handle: CemProcessingDocumentHandle = {
                documentKey: crypto.randomUUID(),
                instanceId: this.instanceId(instance),
                scopePolicyStamp: this.scopePolicyStamp,
            };
            const current = () => {
                request.signal.throwIfAborted();
                lease?.current();
                const active = this.instanceStates.get(instance)?.httpResources[declaration.sliceName];
                if (!this.isActiveHttpResource(instance, declaration.sliceName, key, revision)
                    || applicationResources(instance) !== active?.owner) throw Error('HTTP resource owner changed');
            };
            const source = method === 'HEAD' ? undefined : {
                bytes: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
                contentType: loaded.response.contentType ?? request.expectedContentType ?? '',
                sourceUri: loaded.response.url || request.resolvedUrl,
            };
            current();
            if (source) {
                try {
                    await host.document({ action: 'retain', handle, ...source }, current).result;
                } catch (error) {
                    // The processing host releases unsuccessful imports.
                    // Report revocation through the original lease.
                    current();
                    this.updateHttpResourceAndRerender(instance, compiled, declaration.sliceName, revision, {
                        declaration, revision, state: 'failed', request: requestMetadata,
                        response: loaded.response, sourceId, data: null,
                        diagnostics: [resourceDiagnostic('cem-element.http_request_parse_failed',
                            String(error instanceof Error ? error.message : error), compiled.producedTag,
                            'error', httpSourceMapRef(sourceId))],
                    });
                    return;
                }
                try { current(); }
                catch (error) {
                    void host.document({ action: 'release', handle }).result.catch(() => undefined);
                    throw error;
                }
            }
            const active = this.instanceStates.get(instance)!.httpResources[declaration.sliceName];
            if (source) {
                active.document = handle;
                active.host = host;
                if (this.checkpointPublicationFor(instance)) active.checkpointSource = source;
            }
            if (lease) {
                const signal = lease.signal;
                const revoke = () => {
                    if (this.instanceStates.get(instance)?.httpResources[declaration.sliceName] !== active) return;
                    this.releaseHttpResource(active);
                    if (!this.isActiveHttpResource(instance, declaration.sliceName, key, revision)) return;
                    this.updateHttpResourceAndRerender(instance, compiled, declaration.sliceName, revision, {
                        declaration, revision, state: 'failed',
                        request: unresolvedHttpRequestMetadata(declaration, this.scopePolicyStamp, this.currentScopeUid(instance, compiled)),
                        data: null,
                        diagnostics: [resourceDiagnostic('cem-element.network_grant_revoked', 'HTTP resource grant was revoked',
                            compiled.producedTag, 'warning', declaration.sourceMapRef)],
                    });
                };
                signal.addEventListener('abort', revoke, { once: true });
                active.stopGrantWatch = () => signal.removeEventListener('abort', revoke);
            }
            this.updateHttpResourceAndRerender(instance, compiled, declaration.sliceName, revision, {
                declaration, revision, state: 'loaded', request: requestMetadata,
                response: loaded.response, sourceId, data: null, diagnostics: [],
            });
        } catch (error) {
            // Synchronous admission failures can precede installation of the active revision.
            await Promise.resolve();
            if (!this.isActiveHttpResource(instance, declaration.sliceName, key, revision)) {
                return;
            }
            const aborted = controller.signal.aborted || !!lease?.signal.aborted;
            const diagnosticCode = lease?.signal.aborted ? 'cem-element.network_grant_revoked' :
                error instanceof HttpResourceError
                    ? error.code
                    : aborted
                      ? 'cem-element.http_request_aborted'
                      : 'cem-element.http_request_load_failed';
            this.updateHttpResourceAndRerender(instance, compiled, declaration.sliceName, revision, {
                declaration,
                revision,
                state: 'failed',
                request: unresolvedHttpRequestMetadata(
                    declaration,
                    this.scopePolicyStamp,
                    this.currentScopeUid(instance, compiled),
                ),
                data: null,
                diagnostics: [
                    resourceDiagnostic(
                        diagnosticCode,
                        `http-request \`${declaration.authoredUrl}\` failed: ${
                            error instanceof Error ? error.message : String(error)
                        }`,
                        compiled.producedTag,
                        aborted ? 'warning' : 'error',
                        declaration.sourceMapRef,
                    ),
                ],
            });
        } finally {
            if (timeout) {
                clearTimeout(timeout);
            }
        }
    }

    private httpRequestEnvelope(input: {
        declaration: HttpRequestDeclaration;
        revision: number;
        state: CemHttpResourceState;
        request: CemHttpResourceEnvelope['request'];
        response?: CemHttpResponseHead;
        sourceId?: CemHttpResourceSourceId;
        data: null;
        diagnostics: CemElementDiagnostic[];
    }): CemHttpResourceEnvelope {
        return {
            kind: 'http-request',
            state: input.state,
            resourceRevision: input.revision,
            contextIdentity: input.request.contextIdentity,
            resourcePolicyStamp: input.request.resourcePolicyStamp,
            expectedContentTypes: input.request.expectedContentTypes,
            request: input.request,
            response: input.response,
            sourceId: input.sourceId,
            data: input.data,
            diagnostics: input.diagnostics,
        };
    }

    private writeHttpResourceEnvelope(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        state: InstanceState,
        sliceName: string,
        envelope: CemHttpResourceEnvelope,
    ): void {
        state.slices[sliceName] = envelope;
        state.eventPayloads[sliceName] = {
            type: 'http-request',
            state: envelope.state,
            resourceRevision: envelope.resourceRevision,
            request: envelope.request,
            response: envelope.response,
            sourceId: envelope.sourceId,
            diagnostics: envelope.diagnostics,
        };
        this.recordDiagnostics(instance, envelope.diagnostics);
    }

    private updateHttpResourceAndRerender(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        sliceName: string,
        revision: number,
        input: Parameters<CemElementRuntime['httpRequestEnvelope']>[0],
    ): void {
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        if (state.resourceRevisions[sliceName] !== revision || !instance.isConnected) {
            return;
        }
        this.writeHttpResourceEnvelope(instance, compiled, state, sliceName, this.httpRequestEnvelope(input));
        this.scheduleResourceRerender(instance, compiled, sliceName, revision);
    }

    private scheduleResourceRerender(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        sliceName: string,
        revision: number,
    ): void {
        queueMicrotask(() => {
            if (instance.isConnected && this.instanceStates.get(instance)?.resourceRevisions[sliceName] === revision) {
                this.renderInstance(instance, compiled);
            }
        });
    }

    private isActiveHttpResource(instance: HTMLElement, sliceName: string, key: string, revision: number): boolean {
        const active = this.instanceStates.get(instance)?.httpResources[sliceName];
        return Boolean(active && active.key === key && active.revision === revision && instance.isConnected && active.execution?.current() !== false);
    }

    private writeSlicesFromEvent(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        sliceNames: string[],
        attributeNames: string[],
        expression: string | null,
        event: Event,
        nativeValue?: NativeCemValue,
        capture?: { target: Element; signal: AbortSignal; current(): boolean },
        preparedReset?: { value: TemplateValue; payload: SerializedEventPayload },
    ): void {
        if (isCemParameterEvent(event) || compiled.declarationScope.disposed) return;
        try { if (applicationResources(instance)?.executionEpoch().current() === false) return; }
        catch { return; }
        const island = this.ensureDataIsland(instance);
        const state = this.ensureInstanceState(instance, compiled, island);
        const restore = this.recreatedProviderControls.get(instance);
        const resetKeys = [...sliceNames.map(name => `s:${name}`), ...attributeNames.map(name => `a:${name}`)];
        if (!preparedReset && capture && event.type === 'reset' && event.target === capture.target
            && isDomInstance(capture.target, 'HTMLFormElement')
            && (nativeValue || expression?.trim() !== '$target.selectedValues')) {
            let resets = this.formResetPublications.get(instance);
            if (!resets) {
                resets = new FormResetPublications(); this.formResetPublications.set(instance, resets);
                const owned = resets;
                owned.onStop = onCemDeclarationScopeDispose(compiled.declarationScope, () => owned.stop());
            }
            const value = nativeValue ? null : evaluateSliceEventValue(expression, event, state.slices);
            const payload = serializeEventPayload(event, value);
            const native = nativeValue && { ...nativeValue, artifact: nativeValue.artifact.slice(0) };
            const lease = captureConnection([instance, capture.target], capture.signal);
            resets.defer(event, resetKeys, () => event.eventPhase === Event.NONE && !event.defaultPrevented
                && lease.current() && capture.current(), keys => {
                this.writeSlicesFromEvent(instance, compiled,
                    sliceNames.filter(name => keys.includes(`s:${name}`)), attributeNames.filter(name => keys.includes(`a:${name}`)),
                    expression, event, native, undefined, { value, payload });
            }, lease.release);
            this.renderInstance(instance, compiled);
            return;
        }
        const resetObservation = !preparedReset ? this.formResetPublications.get(instance)?.observe(resetKeys) : undefined;
        if (resetObservation && capture) {
            const form = this.elementInternals.get(capture.target as HTMLElement)?.form ?? nativeFormOwner(capture.target);
            resetObservation.resetEvent = currentNativeFormReset(form);
        }
        if (!nativeValue && expression?.trim() === '$target.selectedValues' && capture) {
            let captures = this.nativeSliceCaptures.get(instance);
            if (!captures) {
                captures = new OrderedNativeSliceCaptures(); this.nativeSliceCaptures.set(instance, captures);
                const owned = captures;
                owned.onStop = onCemDeclarationScopeDispose(compiled.declarationScope, () => owned.stop());
            }
            // Copy now, publish with the validated value. Failed UTF-16 must not
            // leak through scalar event metadata into the next native render.
            const payloads = new Map<string, SerializedEventPayload>();
            const revisions = new Map(sliceNames.map(name => [name,
                captures.revision(name, (state.eventPayloads[name] as { revision?: number } | undefined)?.revision ?? 0)]));
            const lease = captureConnection([instance, capture.target], capture.signal);
            let captured: ReturnType<typeof captureNativeSelectedStrings> | undefined;
            const current = () => {
                try { return this.nativeSliceCaptures.get(instance) === captures && lease.current() && capture.current()
                    && (!captured || captured.current()) && applicationResources(instance)?.executionEpoch().current() !== false; }
                catch { return false; }
            };
            captures.submit(sliceNames.length ? sliceNames : ['@invalid-selection-target'], () => {
                if (event.target !== capture.target) throw Error('Typed selection requires the exact subscribed control target');
                if (!sliceNames.length || attributeNames.length) throw Error('Typed selection requires slice targets only');
                captured = captureNativeSelectedStrings(capture.target, this.nativeValueLimits);
                if (resetObservation) resetObservation.resetEvent = captured.resetEvent;
                for (const name of sliceNames) {
                    const payload = serializeEventPayload(event, null, captured.scalar);
                    payload.revision = revisions.get(name)!; payloads.set(name, payload);
                }
                return this.renderSupport(compiled.declarationScope).captureStringSequence(captured.units, captured.lengths, this.nativeValueLimits, current);
            }, current, (names, value) => {
                for (const name of names) {
                    state.nativeSlices[name] = { name, value };
                    state.slices[name] = null;
                    state.eventPayloads[name] = payloads.get(name)!;
                }
            }, error => {
                const code = 'cem-element.selected_values_capture_failed';
                this.diagnostics.set(instance, (this.diagnostics.get(instance) ?? []).filter(d => d.code !== code));
                this.recordDiagnostics(instance, [renderDiagnostic(code,
                    String(error instanceof Error ? error.message : error).slice(0, 512), compiled.producedTag)]);
            }, lease.signal, () => { captured?.release(); lease.release(); });
            this.renderInstance(instance, compiled, 0, true);
            return;
        }
        this.nativeSliceCaptures.get(instance)?.supersede(sliceNames);
        const sliceValue = preparedReset ? preparedReset.value : nativeValue ? null : evaluateSliceEventValue(expression, event, state.slices);
        if (restore && sliceNames.some(name => Object.hasOwn(restore.drafts, name) &&
            (nativeValue || !resourceValuesEqual(state.slices[name], sliceValue)))) {
            const freshEdit = !nativeValue && event.isTrusted && ['input', 'change'].includes(event.type);
            if (freshEdit) restore.sequence++;
            restore.inputEpoch = freshEdit ? restore.owner.executionEpoch().signal : undefined;
            restore.inputStorage = freshEdit ? resolveLocalStorage(instance) : undefined;
        }
        let changed = false;
        for (const sliceName of sliceNames) {
            if (nativeValue) state.nativeSlices[sliceName] = { name: sliceName, value: nativeValue, attribute: 'slice-value' };
            else delete state.nativeSlices[sliceName];

            const eventPayload = preparedReset ? { ...preparedReset.payload } : serializeEventPayload(event, sliceValue);
            const previousRevision = (state.eventPayloads[sliceName] as { revision?: number } | undefined)?.revision;
            const previous = typeof previousRevision === 'number' ? previousRevision : 0;
            eventPayload.revision = this.nativeSliceCaptures.get(instance)?.revision(sliceName, previous) ?? previous + 1;
            if (JSON.stringify(state.eventPayloads[sliceName]) !== JSON.stringify(eventPayload)) {
                state.eventPayloads[sliceName] = eventPayload;
                changed = true;
            }
            if (state.slices[sliceName] !== sliceValue) {
                state.slices[sliceName] = sliceValue;
                changed = true;
            }
        }
        if (nativeValue && attributeNames.length) {
            this.recordDiagnostics(instance, [renderDiagnostic('cem-element.slice_attribute_native_target',
                'Native slice-value events require a slice target; bind component attributes through CEMT attribute construction.', compiled.producedTag)]);
        }
        const attributeValue = sliceValue === null ? '' : String(sliceValue);
        for (const attributeName of nativeValue ? [] : attributeNames) {
            if (instance.getAttribute(attributeName) === attributeValue) {
                continue;
            }
            try {
                instance.setAttribute(attributeName, attributeValue);
                changed = true;
            } catch (error) {
                this.recordDiagnostics(instance, [
                    renderDiagnostic(
                        'cem-element.slice_attribute_update_failed',
                        `could not write slice target attribute \`${attributeName}\`: ${
                            error instanceof Error ? error.message : String(error)
                        }`,
                        compiled.producedTag,
                    ),
                ]);
            }
        }
        state.observer?.takeRecords();
        if (changed) {
            this.renderInstance(instance, compiled);
        }
    }

    private ensureInstanceScope(instance: HTMLElement, compiled: CompiledDeclaration): string {
        const existing = instance.getAttribute(DATA_CEM_RENDER_SCOPE_ATTR) ?? this.retainedRenderedScope(instance);
        const scopeUid = existing && existing.length > 0 ? existing : compiled.scopeUid;
        if (instance.getAttribute(DATA_CEM_RENDER_SCOPE_ATTR) !== scopeUid) {
            instance.setAttribute(DATA_CEM_RENDER_SCOPE_ATTR, scopeUid);
        }
        this.restoreDeclarationScope(instance, compiled, false);
        return scopeUid;
    }

    private restoreDeclarationScope(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        mutation: boolean,
    ): void {
        const expected = compiled.sharedStyleScope;
        const current = instance.getAttribute(PUBLIC_STYLE_SCOPE_ATTR);
        if (current === expected) {
            return;
        }
        if (mutation || current !== null || this.hydratedServerRenders.has(instance)) {
            this.recordDiagnostics(instance, [
                instanceDiagnostic(
                    'cem-element.scope_mutation_restored',
                    expected === null
                        ? `removed instance-owned \`scope="${current ?? ''}"\`; declaration \`${compiled.producedTag}\` has no shared CSS scope`
                        : `restored declaration-owned \`scope="${expected}"\` on \`${compiled.producedTag}\``,
                    compiled.producedTag,
                ),
            ]);
        }
        if (expected === null) {
            instance.removeAttribute(PUBLIC_STYLE_SCOPE_ATTR);
        } else {
            instance.setAttribute(PUBLIC_STYLE_SCOPE_ATTR, expected);
        }
    }

    private installDeclarationStylesheets(compiled: CompiledDeclaration): void {
        if (this.retainedStylesheets || compiled.declarationElement.hasAttribute(SSR_STYLESHEETS_RECEIPT)) return;
        if (hasStaticTemplateImport(compiled.cemMlSource ?? '') && !compiled.moduleClosureReady) return;
        if (!compiled.stylesheetsReady) {
            return;
        }
        const ownership = styleOwnership(compiled);
        const installed = ownership.styles;
        if (installed) {
            ownership.reconcile();
            return;
        }

        const managed: HTMLStyleElement[] = [];
        const diagnostics: CemElementDiagnostic[] = [];
        const resolutions = resolveDeclarationStylesheetScopes(
            compiled.sharedStyleScope,
            compiled.stylesheets.map((stylesheet) => stylesheet.scope),
        );
        const guarded = !!applicationResources(compiled.declarationElement);
        compiled.stylesheets.forEach((stylesheet, index) => {
            if (guarded && !applicationCssIsNetworkFree(stylesheet.css)) return;
            const resolution = resolutions[index];
            if (!resolution || resolution.kind === 'invalid') {
                diagnostics.push(
                    declarationDiagnostic(
                        'cem-element.stylesheet_scope_mismatch',
                        `stylesheet scope \`${resolution?.scope ?? ''}\` must exactly match declaration scope \`${compiled.sharedStyleScope ?? ''}\``,
                        compiled.producedTag,
                    ),
                );
                return;
            }

            const shared = resolution.kind === 'shared';
            const rewritten = scopeCssText(stylesheet.css, `${compiled.scopeUid}-s${index + 1}`, {
                scopeRootSelector: shared
                    ? `[scope="${cssAttributeString(resolution.scope)}"]:has(> template[data-cem-island="instance"])`
                    : compiled.producedTag,
            });
            diagnostics.push(
                ...rewritten.diagnostics.map((diagnostic) => scopedCssDiagnostic(diagnostic, compiled.producedTag)),
            );
            if (rewritten.css.length === 0) {
                return;
            }
            const style = compiled.declarationElement.ownerDocument.createElement('style');
            style.setAttribute('data-cem-declaration-style', shared ? 'shared' : 'private');
            if (shared) {
                style.setAttribute('data-cem-style-scope', resolution.scope);
            }
            style.textContent = rewritten.css;
            managed.push(style);
        });
        ownership.setStyles(managed);
        if (diagnostics.length > 0) {
            this.recordDiagnostics(compiled.declarationElement, diagnostics);
        }
    }

    private currentScopeUid(instance: HTMLElement, compiled: CompiledDeclaration): string {
        return instance.getAttribute(DATA_CEM_RENDER_SCOPE_ATTR) || compiled.scopeUid;
    }

    private retainedRenderedScope(instance: HTMLElement): string | null {
        const bounds = this.renderBounds.get(instance);
        if (!bounds) {
            return null;
        }
        return firstRenderedElementBetween(bounds)?.getAttribute(DATA_CEM_RENDER_SCOPE_ATTR) ?? null;
    }

    private async commitRenderPlan(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        island: HTMLTemplateElement,
        renderPlan: RenderPlan,
        token: number,
        uses: readonly CemElementPlacementUse[] = [],
        hostPublication?: PreparedHostAttributePublication,
        current?: () => void,
    ): Promise<void> {
        const selectionGuard = await this.prepareSelectionInputs(instance, compiled,
            diffRenderPlansToPatchFrames(this.committedRenderPlans.get(instance) ?? null, renderPlan), token);
        if (this.restrictedPreview) validateLivePreviewNodes(renderPlan.nodes);
        if (applicationResources(instance)) renderPlan = guardApplicationPlan(renderPlan, instance.ownerDocument, compiled.behavior === CEM_LIVE_PREVIEW_CAPABILITY);
        if (!uses.length && placementRoutes(renderPlan).length) throw new Error('Foreign placement plan needs fresh native admission');
        return this.publishElementPlacements(instance, token, uses, () => {
            current?.(); selectionGuard();
            return this.commitRenderPlanUnchecked(instance, compiled, island, renderPlan, token, hostPublication);
        }).then(() => {
            if (this.checkpointPublicationFor(instance) && this.renderTokens.get(instance) === token) this.checkpointPublishedTokens.set(instance, token);
        });
    }
    private commitRenderPlanUnchecked(
        instance: HTMLElement, compiled: CompiledDeclaration, island: HTMLTemplateElement, renderPlan: RenderPlan, token: number, hostPublication?: PreparedHostAttributePublication,
    ): Promise<void> {
        const previous = this.committedRenderPlans.get(instance) ?? null;
        if (hostPublication) {
            const bounds = this.ensureRenderBounds(instance, island);
            const revision = renderPlanIdentity(renderPlan);
            const patch = preparePatchFramesForRange(bounds, diffRenderPlansToPatchFrames(previous, renderPlan), revision, instance.ownerDocument, this.processingPatchOptions(instance, compiled));
            const result = hostPublication.publish(() => patch.commit(revision), result => result.status === 'applied');
            if (result.status !== 'applied') throw new CemPatchCommitError(result.status);
            this.committedRenderPlans.set(instance, renderPlan);
            this.bindRenderedSliceEventsInRange(instance, compiled, bounds);
            this.bindRenderedCustomValidityInRange(bounds);
            this.bindRenderedFormEventsInRange(instance, compiled, bounds);
            return this.bindRenderedResourceSlicesInRange(instance, compiled, bounds, token);
        }

        if (
            previous &&
            !renderPlansHaveDomChanges(previous, renderPlan) &&
            !renderPlanRequiresCommit(renderPlan)
        ) {
            this.committedRenderPlans.set(instance, renderPlan);
            return Promise.resolve();
        }

        const behavior = compiled.behavior;
        const preserveRenderedAttribute = behavior?.preserveRenderedAttribute?.bind(behavior);
        const preserveElementAttribute = (current: Element, desired: Element, attribute: Attr) =>
            (this.placementCoordinator?.preservesId(current, desired, attribute) ?? false)
            || preserveNativePopupAttribute(current, attribute)
            || (preserveRenderedAttribute?.(instance, current, desired, attribute) ?? false);
        const mergeOptions = {
            preserveNativeCheckedState: this.nativeCheckedPreservations.get(instance),
            preserveNode: (node: Node) => behavior?.preserveRenderedNode?.(instance, node) ?? false,
            preserveElementAttribute,
            preserveElementChildren: (current: Element) =>
                (behavior?.preserveRenderedChildren?.(instance, current) ?? false) ||
                (this.declarationsByDocument.get(current.ownerDocument)?.has(current.localName) ?? false) &&
                directDataIsland(current) !== undefined,
            authoredChildContainer: (current: Element) => this.authoredPayloadContainer(current),
            transientElementTags: [
                'cem-module-url',
                'module-url',
                'http-request',
                'repository-query',
                'storage-status',
                'local-storage',
                'location-element',
            ],
        };
        if (previous) {
            const bounds = this.ensureRenderBounds(instance, island);
            const result = applyRenderPlanToRange(bounds, renderPlan, instance.ownerDocument, mergeOptions);
            this.recordDiagnostics(
                instance,
                result.diagnostics.map((diagnostic) => renderPlanApplyDiagnostic(diagnostic, compiled.producedTag)),
            );
            this.bindRenderedSliceEventsInRange(instance, compiled, bounds);
            this.bindRenderedCustomValidityInRange(bounds);
            this.bindRenderedFormEventsInRange(instance, compiled, bounds);
            const resourcesSettled = this.bindRenderedResourceSlicesInRange(instance, compiled, bounds, token);
            this.committedRenderPlans.set(instance, renderPlan);
            return resourcesSettled;
        }

        const fragment = materializeRenderPlan(renderPlan, instance.ownerDocument);
        this.bindRenderedSliceEvents(instance, compiled, fragment);
        this.bindRenderedCustomValidity(fragment);
        this.bindRenderedFormEvents(instance, compiled, fragment);
        const resourcesSettled = this.bindRenderedResourceSlices(instance, compiled, fragment, token);
        this.replaceRenderedContent(instance, island, fragment);
        this.committedRenderPlans.set(instance, renderPlan);
        return resourcesSettled;
    }

    private replaceRenderedContent(
        instance: HTMLElement,
        island: HTMLTemplateElement,
        rendered: DocumentFragment,
    ): void {
        const bounds = this.ensureRenderBounds(instance, island);
        let current = bounds.start.nextSibling;
        while (current && current !== bounds.end) {
            const next = current.nextSibling;
            current.parentNode?.removeChild(current);
            current = next;
        }
        instance.insertBefore(rendered, bounds.end);
    }

    private ensureRenderBounds(instance: HTMLElement, island: HTMLTemplateElement): RenderBounds {
        const existing = this.renderBounds.get(instance);
        if (existing?.start.parentNode === instance && existing.end.parentNode === instance) {
            return existing;
        }

        const start = instance.ownerDocument.createComment('cem-render-start');
        const end = instance.ownerDocument.createComment('cem-render-end');
        const insertBefore = island.nextSibling;
        instance.insertBefore(start, insertBefore);
        instance.insertBefore(end, insertBefore);
        const bounds = { start, end };
        this.renderBounds.set(instance, bounds);
        return bounds;
    }

    private createSnapshot(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        island: HTMLTemplateElement,
    ): DataIslandSnapshot {
        const dataRevision = this.nextDataRevision(instance);
        const state = this.instanceStates.get(instance);
        const baseForms = this.captureRenderedForms(instance);
        const baseSnapshot = this.snapshotFromCapturedForms(instance, compiled, island, dataRevision, state, baseForms);
        if (!this.applyRenderedCustomValidity(instance, baseSnapshot)) {
            return baseSnapshot;
        }
        return this.snapshotFromCapturedForms(
            instance,
            compiled,
            island,
            dataRevision,
            state,
            this.captureRenderedForms(instance),
        );
    }

    private snapshotFromCapturedForms(
        instance: HTMLElement,
        compiled: CompiledDeclaration,
        island: HTMLTemplateElement,
        dataRevision: string,
        state: InstanceState | undefined,
        forms: CapturedRenderedForms,
        persist = true,
        instanceId = this.instanceId(instance),
    ): DataIslandSnapshot {
        const slices = { ...(state?.slices ?? {}) };
        for (const [name, mirror] of Object.entries(forms.sliceMirrors)) {
            slices[name] = isPlainRecord(slices[name])
                ? { ...(slices[name] as Record<string, unknown>), ...mirror }
                : mirror;
        }
        const snapshot: DataIslandSnapshot = {
            version: SNAPSHOT_SCHEMA_VERSION,
            instanceId,
            producedTag: compiled.producedTag,
            declarationTag: compiled.declarationTag,
            ...(compiled.declarationVersion === null
                ? {}
                : { declarationVersion: compiled.declarationVersion }),
            templateArtifactId: compiled.artifactId,
            dataRevision,
            outputTarget: 'light-dom',
            sourceMapMode: compiled.pinnedDeclaration?.metadata.template.sourceMapMode ?? 'dev',
            scopePolicyStamp: this.scopePolicyStamp,
            ariaReferenceProfile: this.ariaReferenceProfile,
            privacyPolicyStamp: this.privacyPolicyStamp,
            hostAttributes: hostAttributes(instance),
            nativeAttributes: renderedNativeAttributeBindings(instance),
            nativeSlices: Object.values(state?.nativeSlices ?? {}),
            dataset: datasetEntries(instance),
            payload: this.invalidInstancePayloads.has(instance)
                ? emptySerializedPayload()
                : serializePayload(island, this.explicitInstancePayloads.has(instance)),
            slices,
            formData: forms.formData,
            validationState: forms.validationState,
            eventPayloads: { ...(state?.eventPayloads ?? {}) },
            resourceState: portableResourceState(state),
        };
        if (persist) writeDataIslandHydrationData(island, snapshot);
        snapshot.dataIsland = serializeDataIsland(island);
        if (persist) this.instanceStates.get(instance)?.observer?.takeRecords();
        return snapshot;
    }

    private applyRenderedCustomValidity(instance: HTMLElement, snapshot: DataIslandSnapshot): boolean {
        const bounds = this.renderBounds.get(instance);
        if (!bounds) {
            return false;
        }
        let applied = false;
        for (const element of renderedElementsBetween(bounds, 'form,input,select,textarea,button,fieldset')) {
            if (!this.ownsRenderedElement(instance, element)) continue;
            const expression = this.customValidityExpressions.get(element) ?? element.getAttribute('custom-validity');
            if (expression === null || expression === undefined) {
                continue;
            }
            const result = evaluateCustomValidityExpression(
                expression,
                snapshot,
                element,
                this.formKeyForElement(instance, element),
            );
            const message = customValidityMessage(result);
            this.customValidationMessages.set(element, message);
            setElementCustomValidity(element, message);
            applied = true;
        }
        return applied;
    }

    private formKeyForElement(instance: HTMLElement, element: Element): string | null {
        const form =
            element.localName === 'form'
                ? (element as HTMLFormElement)
                : ((element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | HTMLButtonElement).form ??
                  null);
        if (!form) {
            return null;
        }
        const bounds = this.renderBounds.get(instance);
        const forms = bounds ? renderedElementsBetween(bounds, 'form')
            .filter(form => this.ownsRenderedElement(instance, form)) : [];
        const index = Math.max(0, forms.indexOf(form));
        return renderedFormKey(form, this.formSliceNames.get(form), index);
    }

    private ownsRenderedElement(instance: HTMLElement, element: Element): boolean {
        for (let parent = element.parentElement; parent && parent !== instance; parent = parent.parentElement) {
            if (directDataIsland(parent) || parent.ownerDocument.defaultView?.customElements.get(parent.localName)) return false;
        }
        return true;
    }

    private captureRenderedForms(instance: HTMLElement, bounds = this.renderBounds.get(instance), proving = false): CapturedRenderedForms {
        const canonical = proving || this.canonicalSsrStateful.has(instance);
        const captured: CapturedRenderedForms = canonical
            ? { formData: Object.create(null), validationState: Object.create(null), sliceMirrors: Object.create(null) }
            : { formData: {}, validationState: {}, sliceMirrors: {} };
        if (!bounds) {
            return captured;
        }
        const forms = renderedElementsBetween(bounds, 'form')
            .filter(form => this.ownsRenderedElement(instance, form));
        if (proving) {
            const controls = renderedElementsBetween(bounds, 'input,textarea,select,button,fieldset')
                .filter(control => this.ownsRenderedElement(instance, control));
            if (controls.some(control => {
                const form = (control as HTMLInputElement).form;
                return !canonicalSsrFormControl(control) || (form && !forms.includes(form));
            })) {
                throw new Error('cem.ssr.resume_form_owner');
            }
        }
        for (const [index, element] of forms.entries()) {
            const form = element as HTMLFormElement;
            if (canonical && !canonicalSsrFormSurface(form)) {
                if (proving) throw new Error('cem.ssr.resume_form_owner');
                continue;
            }
            const names = this.formSliceNames.get(form);
            const key = renderedFormKey(form, names, index);
            const controls = canonical ? renderedFormControls(form).filter(control =>
                form.contains(control) && this.ownsRenderedElement(instance, control) && canonicalSsrFormControl(control)) : undefined;
            if (proving && (controls?.length !== form.elements.length || Object.hasOwn(captured.formData, key))) {
                throw new Error('cem.ssr.resume_form_owner');
            }
            const formData = controls ? serializeCanonicalSsrFormData(controls) : serializeRenderedFormData(form);
            const validation = serializeRenderedFormValidation(form, this.customValidationMessages, controls);
            captured.formData[key] = formData;
            captured.validationState[key] = validation;
            captured.sliceMirrors[key] = {
                formData,
                valid: validation.valid,
                validationMessage: validation.validationMessage,
            };
        }
        return captured;
    }

    private instanceId(instance: HTMLElement): string {
        const existing = this.instanceIds.get(instance);
        if (existing) {
            return existing;
        }
        const id = `cem-instance-${crypto.randomUUID()}`;
        this.instanceIds.set(instance, id);
        return id;
    }

    private nextDataRevision(instance: HTMLElement): string {
        const resumed = this.checkpointResumeRevisions.get(instance);
        if (resumed !== undefined) {
            this.checkpointResumeRevisions.delete(instance);
            if (!resumed.active() || resumed.signal.aborted || (this.checkpointEventSequences.get(instance) ?? 0) !== resumed.receipt.acceptedEventSequence
                || String(this.dataRevisions.get(instance) ?? 0) !== resumed.receipt.dataRevision) throw new Error('cem.checkpoint.resume.stale');
            return resumed.receipt.dataRevision;
        }
        const revision = (this.dataRevisions.get(instance) ?? 0) + 1;
        this.dataRevisions.set(instance, revision);
        return String(revision);
    }

    private declarationForInstance(instance: HTMLElement): CompiledDeclaration | undefined {
        const declaration = this.declarationsByDocument.get(instance.ownerDocument)?.get(instance.localName);
        return declaration && this.declarationVisibleAt(declaration.declarationElement, instance) ? declaration : undefined;
    }

    private declarationsForDocument(document: Document): Map<string, CompiledDeclaration> {
        const existing = this.declarationsByDocument.get(document);
        if (existing) {
            return existing;
        }
        const declarations = new Map<string, CompiledDeclaration>();
        this.declarationsByDocument.set(document, declarations);
        return declarations;
    }

    private validateGeneratedDeclarationIds(compiled: CompiledDeclaration): boolean {
        if (!this.validateGeneratedIds) {
            return true;
        }
        let valid = true;
        for (const generated of generatedDeclarationIds(compiled)) {
            const key = `${generated.kind}:${generated.id}`;
            const owner = this.generatedIdOwners.get(key);
            if (owner && owner !== compiled.declarationElement) {
                this.recordDiagnostics(compiled.declarationElement, [
                    declarationDiagnostic(
                        generated.code,
                        `generated ${generated.label} \`${generated.id}\` is already used in this runtime output scope`,
                        compiled.producedTag,
                    ),
                ]);
                valid = false;
                continue;
            }
            this.generatedIdOwners.set(key, compiled.declarationElement);
        }
        return valid;
    }

    private releaseGeneratedDeclarationIds(compiled: CompiledDeclaration): void {
        if (!this.validateGeneratedIds) {
            return;
        }
        for (const generated of generatedDeclarationIds(compiled)) {
            const key = `${generated.kind}:${generated.id}`;
            if (this.generatedIdOwners.get(key) === compiled.declarationElement) {
                this.generatedIdOwners.delete(key);
            }
        }
    }

    private recordDiagnostics(target: object, diagnostics: CemElementDiagnostic[]): void {
        if (diagnostics.length === 0) {
            return;
        }
        const current = this.diagnostics.get(target) ?? [];
        current.push(...diagnostics);
        this.diagnostics.set(target, current);
        for (const diagnostic of diagnostics) {
            if (diagnostic.severity === 'fatal' || diagnostic.severity === 'error') {
                this.logger?.error?.(diagnostic.message);
            } else {
                this.logger?.warn?.(diagnostic.message);
            }
        }
    }
}

interface GeneratedDeclarationId {
    kind: 'scope' | 'template-artifact' | 'anonymous-custom-element-name';
    id: string;
    code: string;
    label: string;
}

function generatedDeclarationIds(compiled: CompiledDeclaration): GeneratedDeclarationId[] {
    const ids: GeneratedDeclarationId[] = [
        {
            kind: 'scope',
            id: compiled.scopeUid,
            code: 'cem-element.scope_uid_duplicate',
            label: 'scope UID',
        },
        {
            kind: 'template-artifact',
            id: compiled.artifactId,
            code: 'cem-element.template_artifact_id_duplicate',
            label: 'template artifact ID',
        },
    ];
    if (compiled.anonymousTag) {
        ids.push({
            kind: 'anonymous-custom-element-name',
            id: compiled.producedTag,
            code: 'cem-element.anonymous_tag_duplicate',
            label: 'anonymous custom-element name',
        });
    }
    return ids;
}

function analyzeDeclarationElement(element: HTMLElement): DeclarationShapeResult {
    const anonymousSrcPayload =
        element.hasAttribute('data-cem-anonymous-declaration')
        && Boolean(element.getAttribute('src')?.trim());
    return analyzeDeclarationShape({
        tag: element.getAttribute('tag'),
        version: element.hasAttribute('version') ? element.getAttribute('version') : undefined,
        src: element.getAttribute('src'),
        directTemplateCount: anonymousSrcPayload ? 0 : directTemplateChildren(element).length,
        directLiveNodeCount: anonymousSrcPayload ? 0 : directLiveNodeCount(element),
    });
}

function isXsltParameter(node: Node): node is Element {
    return node.nodeType === 1 && (node as Element).localName === 'xslt-param';
}

function readXsltOptions(declaration: HTMLElement, mode: CemDeclarationTemplateLanguage,
    diagnostics: CemElementDiagnostic[], tag: string): CemXsltComponentOptions | null {
    const parameters = Array.from(declaration.children).filter(isXsltParameter);
    const entrypoint = declaration.getAttribute('xslt-template')?.trim();
    const invalid = (message: string) => diagnostics.push(declarationDiagnostic('cem-element.xslt_parameters_invalid', message, tag));
    if (mode !== 'xslt') {
        if (entrypoint !== undefined || parameters.length) invalid('xslt-template and xslt-param require an XSLT declaration');
        return null;
    }
    if (entrypoint === '') invalid('xslt-template requires a nonempty template name');
    if (parameters.length && !entrypoint) invalid('xslt-param requires an explicit xslt-template entrypoint');
    return {
        ...(entrypoint ? { entrypoint } : {}),
        parameters: parameters.map((parameter) => {
            const name = parameter.getAttribute('name')?.trim() ?? '';
            const select = parameter.getAttribute('select')?.trim() ?? '';
            if (!name || !select || parameter.children.length || parameter.textContent?.trim()
                || Object.keys(payloadAttributes(parameter)).some((name) => !['name', 'select'].includes(name))) {
                invalid('xslt-param requires only a name and a CEM-QL select expression');
            }
            return { name, select };
        }),
    };
}

function compileInlineDeclaration(
    declarationElement: HTMLElement,
    producedTag: string,
    template: HTMLTemplateElement,
    options: InlineDeclarationCompileOptions,
): CompiledDeclaration {
    const mode = options.source.templateLanguage ?? templateMode(template);
    const diagnostics: CemElementDiagnostic[] = [];
    const linkBase = options.pinnedDeclaration?.metadata.linkBase ?? declarationElement.getAttribute('link-base')?.trim() ?? 'document';
    if (linkBase !== 'source' && linkBase !== 'document') {
        diagnostics.push(declarationDiagnostic('cem-element.link_base_invalid',
            'link-base requires source or document', producedTag));
    }
    const linkBaseUrl = linkBase === 'source' ? options.source.resourceBaseUrl : null;

    const rawTemplateSource = readInlineTemplateSource(template, mode);
    const domStyles =
        mode === 'dom'
            ? extractDomDeclarationStylesheets(rawTemplateSource, producedTag)
            : { nodes: rawTemplateSource, stylesheets: [], diagnostics: [] };
    const templateSource = domStyles.nodes;
    diagnostics.push(...domStyles.diagnostics);
    const sharedStyleScope = declarationSharedStyleScope(declarationElement, producedTag, options.pinnedDeclaration?.metadata.scope);
    diagnostics.push(...sharedStyleScope.diagnostics);
    // DOM-parity templates extract their declarations here for the synchronous projection path.
    // CEM-ML and legacy-XSLT templates render through the cem_ql WASM boundary,
    // which owns declared attributes/defaults (seed_declaration_defaults binds even unset ones).
    const scanDeclarations = mode === 'dom';
    const declaredAttributes = scanDeclarations ? extractAttributeDeclarationsFromSource(templateSource) : [];
    const declaredSlices = scanDeclarations ? extractSliceDeclarationsFromSource(templateSource) : [];

    // Legacy HTML+XSLT templates are transpiled to canonical CEM-ML by the CEM-owned engine
    // (`convertLegacyTemplate`, cem_ml via the cem_ql WASM module) and then ride the same WASM render
    // path as hand-migrated templates. The conversion is async (WASM), so the raw markup is retained
    // and lowered lazily on first render (see {@link renderViaWasm}) — `cemMlSource` starts null.
    const cemMlSource = mode === 'cem-ml' ? templateSourceText(template) : null;
    const legacySource =
        mode === 'legacy-xslt'
            ? options.source.templateSource
                ?? (template.innerHTML.trim().length > 0
                    ? template.innerHTML
                    : templateSourceText(template))
            : null;
    const xsltSource = mode === 'xslt' ? options.source.templateSource ?? templateSourceText(template) : null;
    const xsltOptions = readXsltOptions(declarationElement, mode, diagnostics, producedTag);
    if (mode === 'xslt' && options.source.templateSource === undefined && template.content.children.length > 0) {
        diagnostics.push(declarationDiagnostic('cem-element.xslt_source_invalid',
            'inline XSLT requires XML source text (escape markup), or load a stylesheet through src', producedTag));
    }
    const wasmEligible = mode === 'cem-ml' || mode === 'legacy-xslt' || mode === 'xslt';
    const occurrencePath = declarationOccurrencePath(declarationElement);
    const sourceText = options.pinnedDeclaration?.metadataHash ?? xsltSource ?? sourceTextForUidSeed(template, mode, cemMlSource, legacySource);
    const xpathFunctionsRef = template.getAttribute('xpath-functions')?.trim() ?? null;
    if (xpathFunctionsRef !== null && (!xpathFunctionsRef || mode !== 'cem-ml')) {
        diagnostics.push(declarationDiagnostic('cem-element.xpath_functions_invalid',
            'xpath-functions requires a nonempty reference on a CEM-ML template', producedTag));
    }
    const languageRegistrationSource = xsltOptions !== null ? JSON.stringify([sourceText, xsltOptions, options.source.resourceBaseUrl, options.source.resolverIdentity])
        : xpathFunctionsRef === null ? sourceText
        : JSON.stringify([sourceText, xpathFunctionsRef, options.source.resourceBaseUrl, options.source.resolverIdentity]);
    const registrationSource = linkBaseUrl === null ? languageRegistrationSource
        : JSON.stringify([languageRegistrationSource, { linkBase: 'source', sourceUrl: linkBaseUrl }]);
    const sourceHash = sourceHashSeedDigest({
        declarationTag: options.declarationTag,
        producedTag,
        mode,
        sourceText,
    });
    const registration = analyzeDeclarationRegistrationIdentity({
        payloadContract: options.payloadContract,
        tag: producedTag,
        declarationVersion: options.declarationVersion,
        resolvedTemplateSource: registrationSource,
        templateLanguage: mode,
        hasBehavior: options.behavior !== undefined,
        behaviorIdentity: options.behaviorIdentity,
        scopePolicyStamp: options.scopePolicyStamp,
        sharedStyleScope: sharedStyleScope.value,
    });
    diagnostics.push(...registration.diagnostics);
    const uidSeedResolution = resolveDeclarationUidSeed(
        {
            declarationElement,
            declarationTag: options.declarationTag,
            producedTag,
            template,
            mode,
            occurrencePath,
            sourceText,
            sourceHash,
        },
        options,
    );
    return {
        payloadContract: options.payloadContract,
        pinnedDeclaration: options.pinnedDeclaration,
        declarationElement,
        linkBaseUrl,
        declarationTag: options.declarationTag,
        declarationVersion: options.declarationVersion,
        producedTag,
        anonymousTag: declarationElement.hasAttribute('data-cem-anonymous-declaration'),
        uidSeed: uidSeedResolution.seed,
        uidSeedSource: uidSeedResolution.source,
        occurrencePath,
        sourceHash,
        registrationIdentity: registration.registrationIdentity,
        declarationScope: options.declarationScope,
        sharedStyleScope: sharedStyleScope.value,
        scopeUid: generateScopeUid({ producedTag, uidSeed: uidSeedResolution.seed, occurrencePath }),
        artifactId: `template-artifact-${++artifactSequence}`,
        sourceRef: options.source.sourceRef,
        resolverIdentity: options.source.resolverIdentity,
        resourceBaseUrl: options.source.resourceBaseUrl,
        moduleMap: options.pinnedDeclaration?.metadata.moduleMap ?? null,
        xpathFunctionsRef,
        template,
        templateSource,
        mode,
        cemMlSource,
        legacySource,
        xsltSource,
        xsltOptions,
        wasmEligible,
        declaredAttributes,
        declaredSlices,
        stylesheets: options.pinnedDeclaration?.stylesheets ?? [],
        stylesheetsReady: Boolean(options.pinnedDeclaration) || (mode === 'dom' && domStyles.stylesheets.length === 0),
        ...(options.pinnedDeclaration ? { legacyRuntimeResources: false, moduleClosureReady: true } : {}),
        domStylesheetSources: mode === 'dom' ? domStyles.stylesheets : undefined,
        diagnostics,
        behavior: options.behavior,
    };
}

function declarationSharedStyleScope(
    declarationElement: HTMLElement,
    producedTag: string,
    override?: string | null,
): { value: string | null; diagnostics: CemElementDiagnostic[] } {
    const result = resolveDeclarationStyleScope(
        override !== undefined ? override !== null : declarationElement.hasAttribute('scope'),
        override !== undefined ? override : declarationElement.getAttribute('scope'),
    );
    if (!result.valid) {
        return {
            value: null,
            diagnostics: [
                declarationDiagnostic(
                    'cem-element.stylesheet_scope_invalid',
                    'declaration `scope` must be one non-empty CSS identifier',
                    producedTag,
                ),
            ],
        };
    }
    return { value: result.scope, diagnostics: [] };
}

function extractDomDeclarationStylesheets(
    nodes: readonly TemplateSourceNode[],
    producedTag: string,
): {
    nodes: TemplateSourceNode[];
    stylesheets: CemDomStylesheetSource[];
    diagnostics: CemElementDiagnostic[];
} {
    const stylesheets: CemDomStylesheetSource[] = [];
    const diagnostics: CemElementDiagnostic[] = [];
    const visit = (sourceNodes: readonly TemplateSourceNode[]): TemplateSourceNode[] => {
        const retained: TemplateSourceNode[] = [];
        for (const node of sourceNodes) {
            if (node.kind !== 'element') {
                retained.push(node);
                continue;
            }
            if (node.tag === 'template' && node.namespace === null) {
                retained.push(node);
                continue;
            }
            if (node.tag === 'style' && node.namespace === null) {
                const scope = node.attributes.find((attribute) => attribute.name === 'scope')?.value ?? null;
                const contentType = node.attributes.find((attribute) => attribute.name === 'type')?.value ?? null;
                const dynamic =
                    scope?.includes('{$') || contentType?.includes('{$') ||
                    node.children.some(
                        (child) => child.kind === 'element' || (child.kind === 'text' && child.text.includes('{$')),
                    );
                if (dynamic) {
                    diagnostics.push(
                        declarationDiagnostic(
                            'cem-element.stylesheet_dynamic_unsupported',
                            'declaration stylesheet content, `scope`, and `type` must be static',
                            producedTag,
                        ),
                    );
                    continue;
                }
                stylesheets.push({
                    scope,
                    contentType,
                    css: node.children
                        .map((child) =>
                            child.kind === 'text' ? child.text : child.kind === 'comment' ? `/*${child.text}*/` : '',
                        )
                        .join(''),
                });
                continue;
            }
            retained.push({ ...node, children: visit(node.children) });
        }
        return retained;
    };
    return { nodes: visit(nodes), stylesheets, diagnostics };
}

interface InlineDeclarationCompileOptions {
    payloadContract: CemRetainedPayloadContract | null;
    pinnedDeclaration?: AdmittedCompiledDeclaration;
    scopePolicyStamp: string;
    declarationTag: string;
    declarationVersion: string | null;
    declarationScope: CemDeclarationScope;
    source: ResolvedDeclarationSource;
    uidSeed?: CemElementRuntimeOptions['uidSeed'];
    uidSeedFallback: NonNullable<CemElementRuntimeOptions['uidSeedFallback']>;
    behavior?: CemProducedElementBehavior;
    behaviorIdentity?: string;
}

interface ResolvedUidSeed {
    seed: string | null;
    source: CompiledDeclaration['uidSeedSource'];
}

function resolveDeclarationUidSeed(
    input: CemElementUidSeedInput,
    options: InlineDeclarationCompileOptions,
): ResolvedUidSeed {
    if (input.declarationElement.hasAttribute(UID_SEED_ATTR)) {
        return {
            seed: input.declarationElement.getAttribute(UID_SEED_ATTR) ?? '',
            source: 'declaration',
        };
    }

    const hostSeed = resolveHostUidSeed(input, options.uidSeed);
    if (hostSeed !== null) {
        return {
            seed: hostSeed,
            source: 'host',
        };
    }

    if (options.uidSeedFallback === 'source-hash') {
        return {
            seed: `source-${input.sourceHash}`,
            source: 'source-hash',
        };
    }

    return {
        seed: null,
        source: 'runtime',
    };
}

function resolveHostUidSeed(input: CemElementUidSeedInput, option: CemElementRuntimeOptions['uidSeed']): string | null {
    if (option === undefined) {
        return null;
    }
    const value = typeof option === 'function' ? option(input) : option;
    return value === undefined || value === null ? null : value;
}

function sourceTextForUidSeed(
    template: HTMLTemplateElement,
    mode: CompiledDeclaration['mode'],
    cemMlSource: string | null,
    legacySource: string | null,
): string {
    if (mode === 'cem-ml') {
        return cemMlSource ?? '';
    }
    if (mode === 'legacy-xslt') {
        return legacySource ?? '';
    }
    return template.innerHTML;
}

function sourceHashSeedDigest(input: {
    declarationTag: string;
    producedTag: string;
    mode: CompiledDeclaration['mode'];
    sourceText: string;
}): string {
    return edgeContentAddress('template-artifact', input).digest;
}

/**
 * Read the synchronous template source for a declaration. DOM-parity templates lower
 * through the browser DOM parser into a serializable source tree. CEM-ML templates render
 * through the cem_ql WASM boundary — which owns parsing, declaration metadata, defaults,
 * and diagnostics — so no synchronous source is read for them.
 */
function readInlineTemplateSource(
    template: HTMLTemplateElement,
    mode: CompiledDeclaration['mode'],
): TemplateSourceNode[] {
    // Legacy-XSLT templates are parsed + lowered by the engine from raw markup (see
    // compileInlineDeclaration), so no synchronous source tree is read for them here.
    return mode === 'dom' ? readTemplateSource(template.content) : [];
}

function templateMode(template: HTMLTemplateElement): CompiledDeclaration['mode'] {
    return decideCemDeclarationTemplateLanguage({
        type: template.getAttribute('type'),
        lang: template.getAttribute('lang'),
        source: templateSourceText(template),
    });
}

/**
 * The raw CEM-ML source text of a template. Inline templates carry it as set `textContent`;
 * templates parsed via the DOM/DOMParser (e.g. external `src` documents) hold it in
 * `.content`, where `textContent` is empty.
 */
function templateSourceText(template: HTMLTemplateElement): string {
    const content = template.content.textContent ?? '';
    return content.length > 0 ? content : (template.textContent ?? '');
}

function extractAttributeDeclarationsFromSource(source: readonly TemplateSourceNode[]): AttributeDeclaration[] {
    const declarations: AttributeDeclaration[] = [];
    for (const child of source) {
        if (child.kind !== 'element' || child.tag !== 'attribute') {
            continue;
        }
        const name = child.attributes.find((attribute) => attribute.name === 'name')?.value.trim();
        if (!name) {
            continue;
        }
        const text = child.children
            .map((node) => (node.kind === 'text' ? node.text : ''))
            .join('')
            .trim();
        declarations.push({
            name,
            defaultValue: text.length > 0 ? text : null,
        });
    }
    return declarations;
}

function extractSliceDeclarationsFromSource(source: readonly TemplateSourceNode[]): SliceDeclaration[] {
    const declarations: SliceDeclaration[] = [];
    for (const child of source) {
        if (child.kind !== 'element' || child.tag !== 'slice') {
            continue;
        }
        const name = child.attributes.find((attribute) => attribute.name === 'name')?.value.trim();
        if (!name) {
            continue;
        }
        const text = child.children
            .map((node) => (node.kind === 'text' ? node.text : ''))
            .join('')
            .trim();
        declarations.push({
            name,
            defaultValue: parseLiteralValue(text),
        });
    }
    return declarations;
}

function directTemplateChildren(element: Element): HTMLTemplateElement[] {
    return Array.from(element.children).filter((child): child is HTMLTemplateElement => child.localName === 'template');
}

function declarationOccurrencePath(element: Element): string {
    const indexes: number[] = [];
    let current: Element | null = element;
    while (current) {
        const parent: Element | null = current.parentElement;
        if (!parent) {
            indexes.unshift(0);
            break;
        }
        indexes.unshift(Array.from(parent.children).indexOf(current));
        current = parent;
    }
    return indexes.join('.');
}

export function deterministicAnonymousTag(element: HTMLElement, scopePolicyStamp = DEFAULT_SCOPE_POLICY_STAMP): string {
    const template = directTemplateChildren(element)[0];
    const identity = {
        declarationTag: element.localName,
        scopePolicyStamp,
        uidSeed: element.getAttribute(UID_SEED_ATTR) ?? '',
        occurrencePath: declarationOccurrencePath(element),
        src: element.getAttribute('src') ?? '',
        ...(element.getAttribute('link-base')?.trim() === 'source' ? { linkBase: 'source' } : {}),
        source: template ? template.innerHTML || templateSourceText(template) : '',
    };
    const hex = [0, 1]
        .map((salt) => edgeContentAddress('template-artifact', { ...identity, salt }).digest)
        .join('')
        .padEnd(32, '0')
        .slice(0, 32)
        .split('');
    hex[12] = '8';
    hex[16] = '8';
    const uuid = [
        hex.slice(0, 8).join(''),
        hex.slice(8, 12).join(''),
        hex.slice(12, 16).join(''),
        hex.slice(16, 20).join(''),
        hex.slice(20, 32).join(''),
    ].join('-');
    return `cem-${uuid}`;
}

interface SrcReference {
    local: boolean;
    path: string;
    id: string;
}

/**
 * Split a declaration `src` into its document path and fragment id. A reference with an
 * empty path (`src="#id"`) targets the same document; anything else (`./file.html#tag`)
 * is an external reference.
 */
function parseSrcReference(src: string): SrcReference {
    const hashIndex = src.indexOf('#');
    if (hashIndex < 0) {
        return { local: false, path: src, id: '' };
    }
    const path = src.slice(0, hashIndex);
    return { local: path === '', path, id: src.slice(hashIndex + 1) };
}

/** Fast-path hint only: native preflight parses and validates the actual import graph. */
function hasStaticTemplateImport(source: string): boolean {
    return /\{\s*import(?:\s|@|\|)/u.test(source);
}

function resolveNestedDeclarationSrc(path: string, resourceBaseUrl: string): string {
    if (path.startsWith('@')) {
        return path;
    }
    try {
        return new URL(path, resourceBaseUrl).href;
    } catch {
        return path;
    }
}

/**
 * Default external `src` loader: resolve the path against the declaring document's base URL
 * and `fetch` it. Bare module specifiers are resolved by the shared module-map resolver
 * before reaching this loader.
 */
async function defaultLoadSrcDocument(path: string, baseDocument: Document): Promise<CemSrcDocumentLoadResult> {
    let url: string;
    try {
        url = new URL(path, baseDocument.baseURI).href;
    } catch {
        throw new Error(`cannot resolve \`${path}\`; bare module specifiers need a host \`loadSrcDocument\``);
    }
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP ${response.status} for ${url}`);
    }
    return {
        body: responseBody(response),
        resolvedUrl: response.url || url,
        resolverIdentity: `document-base:${baseDocument.baseURI}`,
        contentType: response.headers.get('content-type') ?? undefined,
    };
}

function fallbackSrcDocumentLoadResult(path: string, baseDocument: Document, html: string): CemSrcDocumentLoadResult {
    const urlLike = isUrlLikeSpecifier(path);
    return {
        body: textByteStream(html),
        resolvedUrl: urlLike ? new URL(path, baseDocument.baseURI).href : path,
        resolverIdentity: urlLike ? `document-base:${baseDocument.baseURI}` : `host-loader:${baseDocument.baseURI}`,
    };
}

function srcDocumentSource(
    path: string,
    baseDocument: Document,
    loaded: CemSrcDocumentLoadResult,
): ResolvedDeclarationSource {
    const urlLike = isUrlLikeSpecifier(path);
    let resourceBaseUrl = baseDocument.baseURI;
    try {
        const resolved = new URL(loaded.resolvedUrl, baseDocument.baseURI);
        resolved.hash = '';
        resourceBaseUrl = resolved.href;
    } catch {
        // A bare host specifier needs an explicit resolved URL to change the base.
    }
    return {
        sourceRef: {
            kind: urlLike ? 'url' : 'specifier',
            value: urlLike ? resourceBaseUrl : path,
        },
        resolverIdentity: loaded.resolverIdentity,
        resourceBaseUrl,
        contentType: mediaType(loaded.contentType),
    };
}

function validateStandaloneXsltDocument(document: Document, specifier: string): void {
    const parserError = Array.from(document.getElementsByTagName('*')).find(
        (element) => element.localName === 'parsererror',
    );
    if (parserError) {
        throw new ExternalDeclarationSourceError(
            'cem-element.src_xslt_invalid',
            `XSLT declaration source \`${specifier}\` is not well-formed XML: ${parserError.textContent?.trim() ?? 'parse error'}`,
        );
    }

    const root = document.documentElement;
    if (
        !root
        || root.namespaceURI !== XSLT_NAMESPACE
        || (root.localName !== 'stylesheet' && root.localName !== 'transform')
    ) {
        throw new ExternalDeclarationSourceError(
            'cem-element.src_xslt_invalid',
            `XSLT declaration source \`${specifier}\` must have an xsl:stylesheet or xsl:transform root in ${XSLT_NAMESPACE}`,
        );
    }
    if (root.getAttribute('version')?.trim() !== '3.0') {
        throw new ExternalDeclarationSourceError(
            'cem-element.src_xslt_invalid',
            `XSLT declaration source \`${specifier}\` requires XSLT version 3.0`,
        );
    }
    const hasTemplate = Array.from(root.children).some(
        (element) => element.namespaceURI === XSLT_NAMESPACE && ['template', 'import', 'include'].includes(element.localName),
    );
    if (!hasTemplate) {
        throw new ExternalDeclarationSourceError(
            'cem-element.src_xslt_invalid',
            `XSLT declaration source \`${specifier}\` must declare a top-level template, import or include`,
        );
    }
}

async function readTextStream(body: AsyncIterable<Uint8Array>, maxBytes = Number.MAX_SAFE_INTEGER): Promise<string> {
    let byteCount = 0;
    const decoder = new TextDecoder('utf-8');
    let text = '';
    for await (const chunk of body) {
        byteCount += chunk.byteLength;
        if (byteCount > maxBytes) throw new Error('source stream exceeds byte limit');
        text += decoder.decode(chunk, { stream: true });
    }
    return text + decoder.decode();
}

async function* textByteStream(text: string): AsyncIterable<Uint8Array> {
    yield new TextEncoder().encode(text);
}

function defaultResolveModuleUrl(specifier: string, resourceBaseUrl: string): string {
    const trimmed = specifier.trim();
    if (trimmed === '') {
        return '';
    }
    if (isUrlLikeSpecifier(trimmed)) {
        return new URL(trimmed, resourceBaseUrl).href;
    }
    throw new Error(
        `cannot resolve \`${specifier}\`; bare module specifiers need a host \`resolveScopedModuleUrl\``,
    );
}

function resolvedModuleUrlString(value: string): string {
    const resolved = absoluteUrl(String(value).trim());
    if (!resolved) {
        throw new Error(`module URL resolver returned a non-absolute URL \`${String(value)}\``);
    }
    return resolved;
}

function absoluteUrl(value: string): string | null {
    try {
        return new URL(value).href;
    } catch {
        return null;
    }
}

function isDomNode(value: unknown): value is Node {
    return typeof value === 'object'
        && value !== null
        && typeof (value as { nodeType?: unknown }).nodeType === 'number'
        && typeof (value as { nodeName?: unknown }).nodeName === 'string';
}

function readHttpRequestDeclaration(element: Element): HttpRequestDeclaration | null {
    const sliceName = element.getAttribute('slice')?.trim();
    const authoredUrl = element.getAttribute('url')?.trim();
    if (!sliceName || !authoredUrl) {
        return null;
    }
    return {
        sliceName,
        authoredUrl,
        method: (element.getAttribute('method')?.trim() || 'GET').toUpperCase(),
        headers: httpRequestHeaders(element),
        expectedContentType: optionalAttribute(element, 'content-type'),
        credentials: optionalAttribute(element, 'credentials'),
        cache: optionalAttribute(element, 'cache'),
    };
}

function readRepositoryQueryDeclaration(element: Element): RepositoryQueryDeclaration | null {
    const sliceName = element.getAttribute('slice')?.trim();
    const repository = element.getAttribute('repository')?.trim();
    const operation = element.getAttribute('operation')?.trim();
    if (!sliceName || !repository || !operation) {
        return null;
    }
    return {
        sliceName,
        repository,
        operation,
        parameters: optionalAttribute(element, 'parameters'),
        live: booleanAttribute(element, 'live'),
        cursor: optionalAttribute(element, 'cursor'),
    };
}

function readStorageStatusDeclaration(element: Element): StorageStatusDeclaration | null {
    const sliceName = element.getAttribute('slice')?.trim();
    const repository = element.getAttribute('repository')?.trim();
    if (!sliceName || !repository) {
        return null;
    }
    return {
        sliceName,
        repository,
        live: booleanAttribute(element, 'live'),
        cursor: optionalAttribute(element, 'cursor'),
    };
}

function repositoryQueryResourceKey(declaration: RepositoryQueryDeclaration): string {
    return JSON.stringify([
        declaration.repository,
        declaration.operation,
        declaration.parameters ?? null,
        declaration.live,
        declaration.cursor ?? null,
    ]);
}

function storageStatusResourceKey(declaration: StorageStatusDeclaration): string {
    return JSON.stringify([declaration.repository, declaration.live, declaration.cursor ?? null]);
}

function repositoryRequest(declaration: RepositoryQueryDeclaration, revision: number): CemRepositoryRequest {
    let parameters: unknown;
    if (declaration.parameters !== undefined) {
        try {
            parameters = JSON.parse(declaration.parameters);
        } catch (error) {
            throw new RepositoryResourceError(
                'cem-element.repository_parameters_invalid',
                `repository-query parameters must be valid JSON: ${error instanceof Error ? error.message : String(error)}`,
            );
        }
    }
    return {
        protocolVersion: CEM_REPOSITORY_PROTOCOL_VERSION,
        repository: declaration.repository,
        operation: declaration.operation,
        requestRevision: revision,
        ...(declaration.parameters === undefined ? {} : { parameters }),
    };
}

function repositoryRequestWithoutParameters(
    declaration: RepositoryQueryDeclaration,
    revision: number,
): CemRepositoryRequest {
    return {
        protocolVersion: CEM_REPOSITORY_PROTOCOL_VERSION,
        repository: declaration.repository,
        operation: declaration.operation,
        requestRevision: revision,
    };
}

function repositoryCursor(value: string | undefined): number {
    if (value === undefined) {
        return 0;
    }
    if (!/^\d+$/.test(value)) {
        throw new RepositoryResourceError(
            'cem-element.repository_cursor_invalid',
            'repository cursor must be a non-negative safe integer',
        );
    }
    const cursor = Number(value);
    if (!Number.isSafeInteger(cursor)) {
        throw new RepositoryResourceError(
            'cem-element.repository_cursor_invalid',
            'repository cursor must be a non-negative safe integer',
        );
    }
    return cursor;
}

function repositoryDiagnostics(
    diagnostics: readonly CemRepositoryDiagnostic[],
    tag: string,
    sourceMapRef?: SourceMapRef,
): CemElementDiagnostic[] {
    return diagnostics.map((diagnostic) =>
        resourceDiagnostic(diagnostic.code, diagnostic.message, tag, diagnostic.severity, sourceMapRef),
    );
}

function repositoryResourceErrorDiagnostic(
    error: unknown,
    fallback: 'query_failed' | 'status_failed' | 'declaration_invalid',
    prefix: string,
    tag: string,
    sourceMapRef?: SourceMapRef,
): CemElementDiagnostic {
    const aborted = error instanceof DOMException && error.name === 'AbortError';
    const code =
        typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
            ? error.code
            : aborted
              ? 'cem-element.repository_query_aborted'
              : `cem-element.repository_${fallback}`;
    const message = error instanceof Error ? error.message : String(error);
    return resourceDiagnostic(code, `${prefix}: ${message}`, tag, aborted ? 'warning' : 'error', sourceMapRef);
}

class RepositoryResourceError extends Error {
    constructor(
        readonly code: string,
        message: string,
    ) {
        super(message);
        this.name = 'RepositoryResourceError';
    }
}

function readLocalStorageDeclaration(element: Element): LocalStorageDeclaration | null {
    const sliceName = element.getAttribute('slice')?.trim();
    const key = element.getAttribute('key')?.trim();
    if (!sliceName || !key) {
        return null;
    }
    return {
        sliceName,
        key,
        storageType: element.getAttribute('type')?.trim() || 'text',
        live: booleanAttribute(element, 'live'),
        initialValue: element.hasAttribute('value') ? (element.getAttribute('value') ?? '') : undefined,
    };
}

function readLocationElementDeclaration(element: Element): LocationElementDeclaration | null {
    const sliceName = element.getAttribute('slice')?.trim();
    const method = element.getAttribute('method')?.trim();
    const src = element.getAttribute('src')?.trim();
    if (!sliceName && (!method || !src)) {
        return null;
    }
    const href = element.getAttribute('href')?.trim();
    return {
        ...(sliceName ? { sliceName } : {}),
        href: href && href.length > 0 ? href : undefined,
        live: booleanAttribute(element, 'live'),
        ...(method && method.length > 0 ? { method } : {}),
        ...(src && src.length > 0 ? { src } : {}),
        trigger: element.hasAttribute('trigger') ? element.getAttribute('trigger') ?? '' : undefined,
    };
}

function httpRequestHeaders(element: Element): Record<string, string> {
    const headers: Record<string, string> = {};
    for (const attribute of Array.from(element.attributes)) {
        if (attribute.name.startsWith('header-')) {
            const headerName = attribute.name.slice('header-'.length).trim().toLowerCase();
            if (headerName) {
                headers[headerName] = attribute.value;
            }
        }
    }
    return headers;
}

function booleanAttribute(element: Element, name: string): boolean {
    if (!element.hasAttribute(name)) {
        return false;
    }
    const value = element.getAttribute(name)?.trim().toLowerCase();
    return value !== 'false' && value !== '0';
}

function optionalAttribute(element: Element, name: string): string | undefined {
    const value = element.getAttribute(name)?.trim();
    return value && value.length > 0 ? value : undefined;
}

type LocalStorageSliceSource = 'initial-read' | 'value-attribute' | 'slice-write' | 'storage-event' | 'retained';
type LocationSliceSource = 'initial-read' | 'location-event';

function sameLocalStorageDeclaration(
    active: ActiveLocalStorageResource,
    declaration: LocalStorageDeclaration,
): boolean {
    return (
        active.key === declaration.key &&
        active.storageType === declaration.storageType &&
        active.live === declaration.live
    );
}

function locationResourceKey(window: Window, document: Document, declaration: LocationElementDeclaration, location?: ApplicationLocation): string {
    return stableJson({
        scope: declaration.href === undefined ? (location ? 'application' : 'window.location') : 'href',
        href: declaration.href ?? null,
        baseUrl: location ? (declaration.href === undefined ? null : location.href) : document.baseURI,
        live: declaration.href === undefined ? declaration.live : false,
        origin: declaration.href === undefined && !location ? window.location.origin : null,
    });
}

function readLocationValue(
    window: Window,
    document: Document,
    declaration: LocationElementDeclaration,
    location?: ApplicationLocation,
): Record<string, unknown> {
    const source = declaration.href !== undefined ? 'href' : location ? 'application' : 'window';
    try {
        const url =
            declaration.href === undefined
                ? new URL(location?.href ?? window.location.href)
                : new URL(declaration.href, location?.href ?? document.baseURI);
        return locationUrlToRecord(url, source);
    } catch (error) {
        return {
            kind: 'location',
            source,
            href: declaration.href ?? null,
            params: {},
            paramEntries: [],
            error: error instanceof Error ? error.message : String(error),
        };
    }
}

function locationUrlToRecord(url: URL, source: 'window' | 'application' | 'href'): Record<string, unknown> {
    const params: Record<string, string[]> = {};
    const paramEntries: { name: string; value: string; values: string[]; text: string }[] = [];
    const seen = new Set<string>();
    for (const name of url.searchParams.keys()) {
        if (seen.has(name)) {
            continue;
        }
        seen.add(name);
        const values = url.searchParams.getAll(name);
        params[name] = values;
        paramEntries.push({
            name,
            value: values[0] ?? '',
            values,
            text: values.join(','),
        });
    }
    return {
        kind: 'location',
        source,
        href: url.href,
        origin: url.origin,
        protocol: url.protocol,
        username: url.username,
        password: url.password,
        host: url.host,
        hostname: url.hostname,
        port: url.port,
        pathname: url.pathname,
        search: url.search,
        hash: url.hash,
        params,
        paramEntries,
    };
}

function writeLocationTarget(
    window: Window,
    document: Document,
    declaration: LocationElementDeclaration,
    tag: string,
    location?: ApplicationLocation,
): CemElementDiagnostic[] {
    const method = declaration.method?.trim();
    const src = declaration.src?.trim();
    if (!method || !src) {
        return [];
    }
    if (!isSupportedLocationWriteMethod(method)) {
        return [
            resourceDiagnostic(
                'cem-element.location_method_unsupported',
                `location-element method \`${method}\` is not supported`,
                tag,
                'error',
            ),
        ];
    }
    try {
        if (location) {
            location.write(method, src);
            return [];
        }
        ensureTrackedLocation(window);
        const currentHref = window.location.href;
        if (method === 'location.hash') {
            const nextHash = src.startsWith('#') || src === '' ? src : `#${src}`;
            if (window.location.hash !== nextHash) {
                window.location.hash = nextHash;
                scheduleLocationChange(window, method);
            }
            return [];
        }

        const nextUrl = new URL(src, currentHref || document.baseURI);
        if (currentHref === nextUrl.href) {
            return [];
        }
        switch (method) {
            case 'location.href':
                window.location.href = src;
                scheduleLocationChange(window, method);
                break;
            case 'location.assign':
                window.location.assign(src);
                scheduleLocationChange(window, method);
                break;
            case 'location.replace':
                window.location.replace(src);
                scheduleLocationChange(window, method);
                break;
            case 'history.pushState':
                window.history.pushState({}, '', nextUrl.href);
                break;
            case 'history.replaceState':
                window.history.replaceState({}, '', nextUrl.href);
                break;
        }
    } catch (error) {
        return [
            resourceDiagnostic(
                'cem-element.location_write_failed',
                `location-element method \`${method}\` failed for \`${src}\`: ${
                    error instanceof Error ? error.message : String(error)
                }`,
                tag,
                'error',
            ),
        ];
    }
    return [];
}

function isSupportedLocationWriteMethod(method: string): boolean {
    return (
        method === 'location.href' ||
        method === 'location.hash' ||
        method === 'location.assign' ||
        method === 'location.replace' ||
        method === 'history.pushState' ||
        method === 'history.replaceState'
    );
}

function ensureTrackedLocation(window: Window): void {
    if (locationTrackers.has(window)) {
        return;
    }
    const historyRecord = window.history as unknown as Record<string, (...args: unknown[]) => unknown>;
    for (const method of ['back', 'forward', 'go', 'pushState', 'replaceState']) {
        const original = historyRecord[method];
        if (typeof original !== 'function') {
            continue;
        }
        try {
            historyRecord[method] = function trackedHistoryMethod(...args: unknown[]): unknown {
                const result = original.apply(window.history, args);
                scheduleLocationChange(window, method);
                return result;
            };
        } catch {
            // Some hosts expose immutable History methods; native location events still work.
        }
    }
    locationTrackers.add(window);
}

function scheduleLocationChange(window: Window, method: string): void {
    queueMicrotask(() => dispatchLocationChange(window, method));
}

function dispatchLocationChange(window: Window, method: string): void {
    const CustomEventCtor = ((window as Window & typeof globalThis).CustomEvent ?? CustomEvent) as typeof CustomEvent;
    window.dispatchEvent(new CustomEventCtor(LOCATION_EVENT, { detail: { method } }));
}

function localStorageStringToValue(type: string, rawValue: string | null, document: Document): unknown {
    const storageType = type || 'text';
    if (rawValue === null) {
        return null;
    }
    if (storageType === 'text') {
        return rawValue;
    }
    if (storageType === 'json') throw new TypeError('JSON storage requires native CEM import');
    const input = document.createElement('input');
    input.setAttribute('type', storageType);
    if (storageType === 'number') {
        input.value = rawValue;
        return Number.isNaN(input.valueAsNumber) ? null : input.valueAsNumber;
    }
    if (storageType === 'date') {
        const date = new Date(rawValue);
        if (Number.isNaN(date.getTime())) {
            return null;
        }
        input.valueAsDate = date;
        return input.value || null;
    }
    input.value = rawValue;
    return input.value || null;
}

function localStorageValueToString(type: string, value: unknown): string | null {
    if (value === undefined || value === null) {
        return null;
    }
    if (type === 'json') throw new TypeError('JSON storage requires native CEM export');
    if (type === 'number') {
        const number = typeof value === 'number' ? value : Number(value);
        return Number.isNaN(number) ? null : String(number);
    }
    return String(value);
}

function resourceValuesEqual(left: unknown, right: unknown): boolean {
    if (Object.is(left, right)) {
        return true;
    }
    if (isPlainRecord(left) || Array.isArray(left) || isPlainRecord(right) || Array.isArray(right)) {
        return stableJson(left) === stableJson(right);
    }
    return false;
}

function defaultResolveResourceUrl(
    request: CemResourceResolutionRequest,
    _baseDocument: Document,
    resourcePolicyStamp: string,
    policy: CemHttpResourcePolicy,
): CemResourceResolution {
    const trimmed = request.authoredUrl.trim();
    if (!isUrlLikeSpecifier(trimmed)) {
        throw new Error(`cannot resolve \`${request.authoredUrl}\`; bare resource specifiers need a host resolver`);
    }
    const resolvedUrl = new URL(trimmed, request.baseUrl).href;
    if (!policy.allowCrossOrigin) {
        const baseOrigin = new URL(request.baseUrl).origin;
        const resolvedOrigin = new URL(resolvedUrl).origin;
        if (baseOrigin !== resolvedOrigin) {
            throw new Error(`cross-origin http-request \`${request.authoredUrl}\` requires host policy`);
        }
    }
    return {
        authoredUrl: request.authoredUrl,
        resolvedUrl,
        resolverIdentity: `document-base:${request.baseUrl}`,
        resourcePolicyStamp,
        contextIdentity: request.contextIdentity,
    };
}

function unresolvedHttpRequestMetadata(
    declaration: HttpRequestDeclaration,
    resourcePolicyStamp: string,
    contextIdentity: string,
): CemHttpResourceEnvelope['request'] {
    return {
        authoredUrl: declaration.authoredUrl,
        url: declaration.authoredUrl,
        resolvedUrl: declaration.authoredUrl,
        resolverIdentity: 'unresolved',
        resourcePolicyStamp,
        contextIdentity,
        method: declaration.method,
        headers: declaration.headers,
        ...(declaration.expectedContentType ? { expectedContentTypes: [declaration.expectedContentType] } : {}),
    };
}

function httpRequestMetadata(request: CemHttpRequest): CemHttpResourceEnvelope['request'] {
    return {
        authoredUrl: request.authoredUrl,
        url: request.resolvedUrl,
        resolvedUrl: request.resolvedUrl,
        resolverIdentity: request.resolverIdentity,
        resourcePolicyStamp: request.resourcePolicyStamp,
        contextIdentity: request.contextIdentity,
        method: request.method,
        headers: { ...request.headers },
        expectedContentTypes: request.expectedContentTypes,
    };
}

function mediaType(contentType: string | null | undefined): string | null {
    const trimmed = contentType?.split(';', 1)[0]?.trim().toLowerCase() ?? '';
    return trimmed.length > 0 ? trimmed : null;
}

function resetUnretainedHttpEnvelopes(slices: Record<string, unknown>): void {
    for (const [name, value] of Object.entries(slices)) {
        if (isPlainRecord(value) && value.kind === 'http-request') {
            // Ephemeral native owners cannot be restored from serialized metadata.
            slices[name] = { ...value, state: 'scheduled', data: null };
        }
    }
}

// Transport-byte fingerprint only; no text decoding or document parsing.
function hashResponseBytes(bytes: Uint8Array): string {
    let hash = 2166136261;
    for (const byte of bytes) hash = Math.imul(hash ^ byte, 16777619);
    return `${bytes.byteLength}:${(hash >>> 0).toString(16)}`;
}

function httpResourceSourceId(
    request: CemHttpRequest,
    response: CemHttpResponseHead,
    contentType: string | null,
    bodyBytes?: Uint8Array,
): CemHttpResourceSourceId {
    const responseIdentityHash =
        bodyBytes === undefined
            ? undefined
            : edgeContentAddress('sanitized-snapshot', {
                  url: response.url,
                  status: response.status,
                  contentType,
                  bodyHash: hashResponseBytes(bodyBytes),
              }).digest;
    const id = edgeContentAddress('sanitized-snapshot', {
        authoredUrl: request.authoredUrl,
        resolvedUrl: request.resolvedUrl,
        finalUrl: response.url,
        resolverIdentity: request.resolverIdentity,
        resourcePolicyStamp: request.resourcePolicyStamp,
        contextIdentity: request.contextIdentity,
        method: request.method,
        contentType,
        responseIdentityHash,
    }).digest;
    return {
        kind: 'http-response',
        id: `http-source-${id}`,
        authoredUrl: request.authoredUrl,
        resolvedUrl: request.resolvedUrl,
        finalUrl: response.url,
        resolverIdentity: request.resolverIdentity,
        resourcePolicyStamp: request.resourcePolicyStamp,
        contextIdentity: request.contextIdentity,
        method: request.method,
        contentType,
        responseIdentityHash,
        redacted: false,
    };
}

function httpSourceMapRef(sourceId: CemHttpResourceSourceId): SourceMapRef {
    return { fidelity: 'declaration-only', frame: `http:${sourceId.id}` };
}

function httpRequestCacheKey(input: {
    baseUrl: string;
    scope: string;
    declaration: HttpRequestDeclaration;
    policy: CemHttpResourcePolicy;
}): string {
    return stableJson({
        baseUrl: input.baseUrl,
        scope: input.scope,
        url: input.declaration.authoredUrl,
        method: input.declaration.method,
        headers: input.declaration.headers,
        contentType: input.declaration.expectedContentType,
        credentials: input.declaration.credentials,
        cache: input.declaration.cache,
        policy: input.policy,
    });
}

function stableJson(value: unknown): string {
    if (Array.isArray(value)) {
        return `[${value.map(stableJson).join(',')}]`;
    }
    if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        return `{${Object.keys(record)
            .sort()
            .map((key) => `${JSON.stringify(key)}:${stableJson(record[key])}`)
            .join(',')}}`;
    }
    return JSON.stringify(value);
}

function isUrlLikeSpecifier(specifier: string): boolean {
    return (
        specifier.startsWith('.') ||
        specifier.startsWith('/') ||
        specifier.startsWith('#') ||
        /^[A-Za-z][A-Za-z0-9+.-]*:/.test(specifier)
    );
}

/** The declaration template a `src` reference loads: the target itself, its first template child, or the target subtree. */
function templateFromTarget(target: Element | null, document: Document, declarationTag: string): HTMLTemplateElement | undefined {
    if (!target) {
        return undefined;
    }
    const sourceTemplate = target.localName === 'template' ? target : directTemplateChildren(target)[0];
    if (sourceTemplate) {
        const template = document.importNode(sourceTemplate, true) as HTMLTemplateElement;
        const owner = sourceTemplate.parentElement;
        if (owner?.localName === 'cem-element' || owner?.localName === declarationTag) {
            const header = payloadContractHeader(owner);
            resolveRetainedPayloadContract(header, payloadContractHeader(sourceTemplate));
            if (!CEM_PAYLOAD_HEADER_NAMES.some(name => template.hasAttribute(name)))
                for (const [name, value] of Object.entries(header)) template.setAttribute(name, value);
        }
        if (!template.hasAttribute('capability')
            && (owner?.localName === 'cem-element' || owner?.localName === declarationTag)) {
            const capability = owner.getAttribute('capability');
            // Retain only the selected template's declaration metadata on the clone.
            // Never change the cached document or infer behavior from other wrappers.
            if (capability !== null) template.setAttribute('capability', capability);
        }
        return template;
    }
    return templateFromNodes([target], document);
}

function payloadContractHeader(element: Element): Record<string, string> {
    return Object.fromEntries(CEM_PAYLOAD_HEADER_NAMES.filter(name => element.hasAttribute(name))
        .map(name => [name, element.getAttribute(name) ?? '']));
}

function templateFromDocument(sourceDocument: Document, document: Document): HTMLTemplateElement | undefined {
    const bodyNodes = sourceDocument.body ? Array.from(sourceDocument.body.childNodes) : [];
    const sourceNodes =
        bodyNodes.length > 0 ? bodyNodes : sourceDocument.documentElement ? [sourceDocument.documentElement] : [];
    if (sourceNodes.length === 0) {
        return undefined;
    }
    const meaningfulNodes = sourceNodes.filter(
        (node) => node.nodeType !== 3 || (node.textContent?.trim() ?? '').length > 0,
    );
    if (meaningfulNodes.length === 1) {
        const only = meaningfulNodes[0];
        if (only.nodeType === 1 && (only as Element).localName === 'template') {
            return document.importNode(only, true) as HTMLTemplateElement;
        }
    }
    return templateFromNodes(sourceNodes, document);
}

function templateFromNodes(nodes: readonly Node[], document: Document): HTMLTemplateElement {
    const template = document.createElement('template') as HTMLTemplateElement;
    for (const node of nodes) {
        template.content.append(document.importNode(node, true));
    }
    return template;
}

function directDataIslands(element: Element): HTMLTemplateElement[] {
    return Array.from(element.children).filter(
        (child): child is HTMLTemplateElement =>
            child.localName === 'template' && child.getAttribute(DATA_ISLAND_ATTR) === DATA_ISLAND_VALUE,
    );
}

function directDataIsland(element: Element): HTMLTemplateElement | undefined {
    return directDataIslands(element)[0];
}

function isWhitespaceTextNode(node: Node): boolean {
    return node.nodeType === 3 && (node.textContent?.trim() ?? '').length === 0;
}

function mutationInvalidatesInstance(
    record: MutationRecord,
    instance: HTMLElement,
    island: HTMLTemplateElement,
): boolean {
    if (record.target === instance) {
        return true;
    }
    return !isNestedRuntimePayloadMutation(record.target, island);
}

function isNestedRuntimePayloadMutation(target: Node, island: HTMLTemplateElement): boolean {
    let current: Node | null = target.nodeType === 1 ? target : target.parentNode;
    while (current && current !== island.content) {
        if (current.nodeType === 1) {
            const element = current as Element;
            if (directDataIsland(element)) {
                return true;
            }
        }
        current = current.parentNode;
    }
    return false;
}

function directRenderBounds(element: Element): RenderBounds | undefined {
    let start: Comment | undefined;
    for (const child of Array.from(element.childNodes)) {
        if (isRenderStartBoundary(child)) {
            start = child;
            continue;
        }
        if (start && isRenderEndBoundary(child)) {
            return { start, end: child };
        }
    }
    return undefined;
}

type HydrationSnapshotParseResult =
    | { ok: true; snapshot: DataIslandSnapshot }
    | { ok: false; code: string; message: string };
type DataIslandValidationError = Extract<HydrationSnapshotParseResult, { ok: false }>;

function validateDataIslandStructure(island: HTMLTemplateElement): DataIslandValidationError | undefined {
    const meaningfulRoots = Array.from(island.content.childNodes).filter(
        (node) => node.nodeType === 1 || (node.nodeType === 3 && (node.textContent?.trim() ?? '').length > 0),
    );
    if (
        meaningfulRoots.length !== 1
        || meaningfulRoots[0].nodeType !== 1
        || (meaningfulRoots[0] as Element).localName !== DATA_ISLAND_ROOT_TAG
    ) {
        return {
            ok: false,
            code: 'cem-element.data_island_context_root_invalid',
            message: `the marked data island must contain exactly one ${DATA_ISLAND_ROOT_TAG} context root`,
        };
    }
    const root = meaningfulRoots[0] as Element;
    if (!root.getAttribute('version')) {
        return {
            ok: false,
            code: 'cem-element.data_island_version_missing',
            message: 'the data-island context root did not declare its contract version',
        };
    }
    for (const [prefix, namespace] of Object.entries(DATA_ISLAND_NAMESPACE_BINDINGS)) {
        if (root.getAttribute(`xmlns:${prefix}`) !== namespace) {
            return {
                ok: false,
                code: 'cem-element.data_island_namespace_invalid',
                message: `the data-island namespace binding ${prefix} did not resolve to ${namespace}`,
            };
        }
    }
    const children = Array.from(root.children);
    if (children.length !== DATA_ISLAND_SECTION_ORDER.length) {
        return {
            ok: false,
            code: 'cem-element.data_island_parts_invalid',
            message: 'the data-island context root did not contain every required singleton part',
        };
    }
    for (const [index, name] of DATA_ISLAND_SECTION_ORDER.entries()) {
        const expected = DATA_ISLAND_PARTS[name].tag;
        if (children[index]?.localName !== expected) {
            return {
                ok: false,
                code: 'cem-element.data_island_part_order_invalid',
                message: `data-island part ${index + 1} must be ${expected}`,
            };
        }
    }
    const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
    if (!payload) {
        return {
            ok: false,
            code: 'cem-element.data_island_payload_missing',
            message: 'the data-island payload part was missing',
        };
    }
    const contentType = canonicalDataIslandPayloadType(payload.getAttribute('content-type'));
    const schema = payload.getAttribute('schema');
    if (
        (contentType === DATA_ISLAND_HTML_CONTENT_TYPE && schema !== DATA_ISLAND_HTML_SCHEMA)
        || (contentType === DATA_ISLAND_CEM_ML_CONTENT_TYPE && !schema)
        || (contentType !== DATA_ISLAND_HTML_CONTENT_TYPE && contentType !== DATA_ISLAND_CEM_ML_CONTENT_TYPE)
    ) {
        return {
            ok: false,
            code: 'cem-element.data_island_payload_identity_invalid',
            message: 'the data-island payload content type and schema did not identify an admitted language boundary',
        };
    }
    if (contentType === DATA_ISLAND_CEM_ML_CONTENT_TYPE) {
        const templates = Array.from(payload.children).filter(
            (child) => child.localName === 'template' && isCemMlPayloadTemplate(child),
        );
        const meaningful = Array.from(payload.childNodes).filter(
            (node) => node.nodeType === 1 || (node.nodeType === 3 && (node.textContent?.trim() ?? '').length > 0),
        );
        if (templates.length !== 1 || meaningful.length !== 1) {
            return {
                ok: false,
                code: 'cem-element.data_island_cem_ml_payload_invalid',
                message: 'a CEM-ML payload must contain exactly one template[type="text/cem-ml"] source boundary',
            };
        }
    } else if (containsActiveIslandPayload(payload)) {
        return {
            ok: false,
            code: 'cem-element.data_island_active_content_rejected',
            message: 'the serialized HTML payload contained executable script, event-handler, or javascript URL content',
        };
    }
    const attributes = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.attributes);
    const dataset = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.dataset);
    if (!sameStringRecord(dataset, datasetFromAttributeRecord(attributes, island.ownerDocument))) {
        return {
            ok: false,
            code: 'cem-element.data_island_dataset_mismatch',
            message: 'the dataset part did not match the canonical data-* attribute projection',
        };
    }
    return undefined;
}

function canonicalDataIslandPayloadType(value: string | null): string | null {
    return value === 'cem-ml' ? DATA_ISLAND_CEM_ML_CONTENT_TYPE : value;
}

function isCemMlPayloadTemplate(element: Element): boolean {
    const type = element.getAttribute('type')?.trim().toLowerCase();
    return type === 'cem-ml' || type === DATA_ISLAND_CEM_ML_CONTENT_TYPE;
}

function islandCemPayloadTemplate(island: HTMLTemplateElement): HTMLTemplateElement | undefined {
    const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
    if (!payload || canonicalDataIslandPayloadType(payload.getAttribute('content-type')) !== DATA_ISLAND_CEM_ML_CONTENT_TYPE) {
        return undefined;
    }
    return directTemplateChildren(payload).find(template =>
        template.namespaceURI === XHTML_NAMESPACE && isCemMlPayloadTemplate(template));
}

function containsActiveIslandPayload(payload: Element): boolean {
    const activeUrlAttributes = new Set(['action', 'data', 'formaction', 'href', 'src', 'xlink:href']);
    const pending = [payload];
    while (pending.length > 0) {
        const element = pending.pop();
        if (!element) {
            continue;
        }
        if (element !== payload && element.localName === 'script') {
            return true;
        }
        for (const attribute of Array.from(element.attributes)) {
            const name = attribute.name.toLowerCase();
            const value = Array.from(attribute.value.toLowerCase())
                .filter((character) => character.charCodeAt(0) > 0x20)
                .join('');
            if (
                name.startsWith('on')
                || name === 'srcdoc'
                || (activeUrlAttributes.has(name) && value.startsWith('javascript:'))
            ) {
                return true;
            }
        }
        pending.push(...Array.from(element.children));
        if (element.localName === 'template' && 'content' in element) {
            pending.push(...Array.from((element as HTMLTemplateElement).content.children));
        }
    }
    return false;
}

function datasetFromAttributeRecord(
    attributes: Record<string, unknown>,
    document: Document,
): Record<string, string> {
    const probe = document.createElement('div');
    for (const [name, value] of Object.entries(attributes)) {
        if (!name.toLowerCase().startsWith('data-') || (typeof value !== 'string' && value !== true)) {
            continue;
        }
        try {
            probe.setAttribute(name, value === true ? '' : value);
        } catch {
            return {};
        }
    }
    return datasetEntries(probe);
}

function sameStringRecord(left: Record<string, unknown>, right: Record<string, string>): boolean {
    const leftEntries = Object.entries(left).sort(([a], [b]) => a.localeCompare(b));
    const rightEntries = Object.entries(right).sort(([a], [b]) => a.localeCompare(b));
    return leftEntries.length === rightEntries.length
        && leftEntries.every(([key, value], index) =>
            key === rightEntries[index]?.[0] && value === rightEntries[index]?.[1],
        );
}

function readDataIslandHydrationData(island: HTMLTemplateElement): HydrationSnapshotParseResult {
    const structureError = validateDataIslandStructure(island);
    if (structureError) {
        return structureError;
    }
    const hydrationSection = directIslandSection(island, DATA_ISLAND_SECTIONS.hydration);
    if (!hydrationSection || hydrationSection.children.length === 0) {
        return {
            ok: false,
            code: 'cem-element.hydration_data_missing',
            message: 'the serialized data island did not contain DOM-native hydration data',
        };
    }
    const hydration = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.hydration);
    const serializedHostAttributes = readIslandRecordSection(island, DATA_ISLAND_SECTIONS.attributes);
    const contextVersion = directIslandContextRoot(island)?.getAttribute('version');
    if (typeof hydration.version !== 'string' || hydration.version !== contextVersion) {
        return {
            ok: false,
            code: 'cem-element.data_island_version_mismatch',
            message: 'the context-root and hydration-data contract versions did not match',
        };
    }
    if (hydration.checkpointControls !== undefined || hydration.checkpointRuntime !== undefined) return { ok: false,
        code: 'cem-element.checkpoint_resume_required',
        message: 'checkpoint control state requires explicit native/domain resume admission' };
    const sourceMapMode = hydration.sourceMapMode;
    if (hydration.outputTarget !== 'light-dom') {
        return {
            ok: false,
            code: 'cem-element.hydration_data_invalid',
            message: 'DOM-native hydration data did not declare the light-DOM output target',
        };
    }
    const snapshot: DataIslandSnapshot = {
        version: typeof hydration.version === 'string' ? hydration.version : undefined,
        instanceId: typeof hydration.instanceId === 'string' ? hydration.instanceId : '',
        producedTag: typeof hydration.producedTag === 'string' ? hydration.producedTag : '',
        declarationTag: typeof hydration.declarationTag === 'string' ? hydration.declarationTag : '',
        declarationVersion:
            typeof hydration.declarationVersion === 'string' ? hydration.declarationVersion : undefined,
        templateArtifactId:
            typeof hydration.templateArtifactId === 'string' ? hydration.templateArtifactId : '',
        dataRevision: typeof hydration.dataRevision === 'string' ? hydration.dataRevision : '',
        renderAttempt: typeof hydration.renderAttempt === 'number' ? hydration.renderAttempt : undefined,
        outputTarget: 'light-dom',
        sourceMapMode: sourceMapMode === 'dev' || sourceMapMode === 'prod' ? sourceMapMode : undefined,
        ariaReferenceProfile: hydration.ariaReferenceProfile as CemAriaReferenceProfile | undefined,
        scopePolicyStamp:
            typeof hydration.scopePolicyStamp === 'string' ? hydration.scopePolicyStamp : '',
        privacyPolicyStamp:
            typeof hydration.privacyPolicyStamp === 'string' ? hydration.privacyPolicyStamp : '',
        hostAttributes: serializedHostAttributes as Record<string, string>,
        nativeSlices: hydration.nativeSlices === undefined ? [] : importNativeCemSlices(hydration.nativeSlices),
        nativeAttributes: hydration.nativeAttributes === undefined ? [] : importNativeCemAttributes(hydration.nativeAttributes),
        dataset: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.dataset) as Record<string, string>,
        payload: serializePayload(
            island,
            ensureIslandSection(island, DATA_ISLAND_SECTIONS.payload).getAttribute(
                DATA_ISLAND_EXPLICIT_PAYLOAD_ATTR,
            ) === 'true',
        ),
        slices: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.slices),
        formData: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.formData),
        validationState: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.validationState),
        eventPayloads: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.eventPayloads),
        resourceState: readIslandRecordSection(island, DATA_ISLAND_SECTIONS.resources),
        dataIsland: serializeDataIsland(island),
    };
    if (!isDataIslandSnapshot(snapshot)) {
        return {
            ok: false,
            code: 'cem-element.hydration_data_invalid',
            message: 'DOM-native hydration data was incomplete or invalid',
        };
    }
    return { ok: true, snapshot };
}

function hydrationRenderIdentityDiagnostics(
    instance: HTMLElement,
    bounds: RenderBounds,
    snapshot: DataIslandSnapshot,
    validateGeneratedIds = false,
): CemElementDiagnostic[] {
    const firstRenderedElement = firstRenderedElementBetween(bounds);
    if (!firstRenderedElement) {
        return [
            renderDiagnostic(
                'cem-element.hydration_render_plan_missing',
                'SSR hydration render boundaries did not contain a retained render-plan root element',
                instance.localName,
            ),
        ];
    }
    const diagnostics: CemElementDiagnostic[] = [];
    const artifactId = firstRenderedElement.getAttribute(RENDER_TEMPLATE_ARTIFACT_ID_ATTR);
    if (!artifactId) {
        diagnostics.push(
            renderDiagnostic(
                'cem-element.hydration_render_plan_identity_missing',
                'SSR hydration retained render root was missing template artifact identity',
                instance.localName,
            ),
        );
    } else if (artifactId !== snapshot.templateArtifactId) {
        diagnostics.push(
            renderDiagnostic(
                'cem-element.hydration_template_artifact_mismatch',
                `SSR hydration retained template artifact \`${artifactId}\` did not match snapshot artifact \`${snapshot.templateArtifactId}\``,
                instance.localName,
            ),
        );
    }
    const dataRevision = firstRenderedElement.getAttribute(RENDER_DATA_REVISION_ATTR);
    if (!dataRevision) {
        diagnostics.push(
            renderDiagnostic(
                'cem-element.hydration_render_revision_missing',
                'SSR hydration retained render root was missing data revision identity',
                instance.localName,
            ),
        );
    } else if (dataRevision !== snapshot.dataRevision) {
        diagnostics.push(
            renderDiagnostic(
                'cem-element.hydration_render_revision_mismatch',
                `SSR hydration retained data revision \`${dataRevision}\` did not match snapshot revision \`${snapshot.dataRevision}\``,
                instance.localName,
            ),
        );
    }
    const sourceMapModeDiagnostic = hydrationSourceMapModeDiagnostic(instance, firstRenderedElement, snapshot);
    if (sourceMapModeDiagnostic) {
        diagnostics.push(sourceMapModeDiagnostic);
    }
    if (validateGeneratedIds) {
        diagnostics.push(...hydrationGeneratedIdDiagnostics(instance, bounds));
    }
    return diagnostics;
}

function hydrationGeneratedIdDiagnostics(instance: HTMLElement, bounds: RenderBounds): CemElementDiagnostic[] {
    const diagnostics: CemElementDiagnostic[] = [];
    const renderNodeIds = new Map<string, Element>();
    const stylesheetIds = new Map<string, Element>();
    for (const element of renderedElementsBetween(bounds, '*')) {
        const renderNodeId = element.getAttribute(RENDER_NODE_ID_ATTR);
        if (!renderNodeId) {
            continue;
        }
        const existing = renderNodeIds.get(renderNodeId);
        if (existing && existing !== element) {
            diagnostics.push(
                renderDiagnostic(
                    'cem-element.hydration_render_node_id_duplicate',
                    `SSR hydration retained duplicate render-node ID \`${renderNodeId}\``,
                    instance.localName,
                ),
            );
        } else {
            renderNodeIds.set(renderNodeId, element);
        }
        if (element.localName !== 'style') {
            continue;
        }
        const existingStylesheet = stylesheetIds.get(renderNodeId);
        if (existingStylesheet && existingStylesheet !== element) {
            diagnostics.push(
                renderDiagnostic(
                    'cem-element.hydration_stylesheet_id_duplicate',
                    `SSR hydration retained duplicate stylesheet ID \`${renderNodeId}\``,
                    instance.localName,
                ),
            );
        } else {
            stylesheetIds.set(renderNodeId, element);
        }
    }
    return diagnostics;
}

function hydrationSourceMapModeDiagnostic(
    instance: HTMLElement,
    firstRenderedElement: Element,
    snapshot: DataIslandSnapshot,
): CemElementDiagnostic | undefined {
    if (!snapshot.sourceMapMode) {
        return undefined;
    }
    const retainedFidelity = firstRenderedElement.getAttribute(SOURCE_FIDELITY_ATTR);
    if (snapshot.sourceMapMode === 'dev') {
        if (!isSourceMapFidelity(retainedFidelity)) {
            return renderDiagnostic(
                'cem-element.hydration_source_map_mode_mismatch',
                'SSR hydration snapshot expected dev source metadata but the retained render root did not carry source fidelity',
                instance.localName,
            );
        }
        return undefined;
    }
    if (retainedFidelity !== null) {
        return renderDiagnostic(
            'cem-element.hydration_source_map_mode_mismatch',
            'SSR hydration snapshot expected prod source metadata policy but the retained render root carried source fidelity',
            instance.localName,
        );
    }
    return undefined;
}

function firstRenderedElementBetween(bounds: RenderBounds): Element | undefined {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        if (current.nodeType === 1) {
            return current as Element;
        }
        current = current.nextSibling;
    }
    return undefined;
}

function renderedElementsBetween(bounds: RenderBounds, selector: string): Element[] {
    const elements: Element[] = [];
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        if (current.nodeType === 1) {
            const element = current as Element;
            if (element.matches(selector)) {
                elements.push(element);
            }
            elements.push(...Array.from(element.querySelectorAll(selector)));
        }
        current = current.nextSibling;
    }
    return elements.filter(element => !isCemParameterElement(element));
}

function renderedFormKey(form: HTMLFormElement, sliceNames: string[] | undefined, index: number): string {
    const firstSliceName = sliceNames?.find((name) => name.length > 0);
    return (
        firstSliceName ??
        form.getAttribute('slice')?.trim() ??
        form.getAttribute('name')?.trim() ??
        (form.getAttribute('id') ?? '').trim() ??
        `form${index + 1}`
    );
}

function serializeRenderedFormData(form: HTMLFormElement): SerializedFormData {
    const data: SerializedFormData = {};
    const FormDataCtor = form.ownerDocument.defaultView?.FormData;
    if (!FormDataCtor) {
        return data;
    }
    try {
        for (const [name, value] of new FormDataCtor(form).entries()) {
            appendSerializedFormDataValue(data, name, serializeFormDataValue(value));
        }
    } catch {
        // Some browser-hosted forms can throw while controls are mid-mutation; keep the
        // snapshot transport-safe and let the next event/render capture a stable form.
    }
    return data;
}

function canonicalSsrFormSurface(form: HTMLFormElement): boolean {
    // Named controls can replace the DOM properties and methods on their form.
    return ['elements', 'attributes', 'childNodes', 'parentElement', 'ownerDocument',
        'namespaceURI', 'localName', 'nodeType', 'getAttribute', 'setAttribute', 'removeAttribute',
        'hasAttribute', 'contains', 'addEventListener', 'removeEventListener']
        .every(name => !Object.hasOwn(form, name));
}

function canonicalSsrFormControl(control: Element): boolean {
    if (isCemParameterElement(control) || control.namespaceURI !== XHTML_NAMESPACE || !control.matches('input, textarea, select, button, fieldset')) return false;
    const field = control as HTMLInputElement;
    if (isDomInstance(control, 'HTMLInputElement')
        && !['text', 'search', 'email', 'url', 'tel', 'number', 'range', 'checkbox', 'radio'].includes(control.type)) return false;
    if (isDomInstance(control, 'HTMLButtonElement') && control.type !== 'button') return false;
    return (!field.form || canonicalSsrFormSurface(field.form) && field.form.contains(control))
        && !control.hasAttribute('form') && !control.hasAttribute('dirname')
        && !field.validity?.customError
        && !isCemCredentialControl(control) && (!field.form || !isCemCredentialControl(field.form));
}

function matchesCanonicalSsrFormOwners(controls: readonly { element: Element; form: Element | null }[]): boolean {
    return controls.every(({ element, form }) => isDomInstance(element, 'HTMLFormElement')
        ? !form && canonicalSsrFormSurface(element)
        : canonicalSsrFormControl(element) && (element as HTMLInputElement).form === form);
}

function capturedSliceControlKey(renderNodeId: string | undefined): string | undefined {
    return renderNodeId?.match(/^payload-(dom-\d+):/u)?.[1];
}

/** A read of local successful controls does not dispatch a formdata event. */
function serializeCanonicalSsrFormData(controls: readonly Element[]): SerializedFormData {
    const data: SerializedFormData = Object.create(null);
    for (const control of controls) {
        const name = control.getAttribute('name');
        if (!name || control.matches(':disabled, button, fieldset')) continue;
        if (isDomInstance(control, 'HTMLSelectElement')) {
            for (const option of control.selectedOptions) {
                if (!option.matches(':disabled')) appendSerializedFormDataValue(data, name, option.value);
            }
        } else if (isDomInstance(control, 'HTMLTextAreaElement')
            || isDomInstance(control, 'HTMLInputElement')
                && (!['radio', 'checkbox'].includes(control.type) || control.checked)) {
            appendSerializedFormDataValue(data, name, control.value);
        }
    }
    return data;
}

function appendSerializedFormDataValue(data: SerializedFormData, name: string, value: string): void {
    const existing = data[name];
    if (existing === undefined) {
        data[name] = value;
    } else if (Array.isArray(existing)) {
        existing.push(value);
    } else {
        data[name] = [existing, value];
    }
}

function serializeFormDataValue(value: FormDataEntryValue): string {
    return typeof value === 'string' ? value : value.name;
}

function serializeRenderedFormValidation(
    form: HTMLFormElement,
    customMessages: WeakMap<Element, string>,
    renderedControls = renderedFormControls(form),
): SerializedFormValidation {
    const controls: Record<string, SerializedControlValidation> = {};
    const formMessage = customMessages.get(form) ?? '';
    let valid = formMessage.length === 0;
    let validationMessage = formMessage;
    for (const [index, control] of renderedControls.entries()) {
        const serialized = serializeRenderedControlValidation(control, customMessages);
        controls[uniqueFormControlKey(controls, control, index)] = serialized;
        if (!serialized.valid) {
            valid = false;
            validationMessage ||= serialized.validationMessage;
        }
    }
    return { valid, validationMessage, controls };
}

function renderedFormControls(form: HTMLFormElement): Element[] {
    return Array.from(form.elements).filter(
        (control): control is Element => (control as Element | undefined)?.nodeType === 1 && !isCemParameterElement(control),
    );
}

function uniqueFormControlKey(
    controls: Record<string, SerializedControlValidation>,
    control: Element,
    index: number,
): string {
    const base =
        control.getAttribute('name')?.trim() ||
        control.id.trim() ||
        control.getAttribute('data-role')?.trim() ||
        `${control.localName}${index + 1}`;
    if (!(base in controls)) {
        return base;
    }
    let suffix = 2;
    while (`${base}-${suffix}` in controls) {
        suffix += 1;
    }
    return `${base}-${suffix}`;
}

function serializeRenderedControlValidation(
    control: Element,
    customMessages: WeakMap<Element, string>,
): SerializedControlValidation {
    const controlRecord = control as Element & {
        checked?: boolean;
        disabled?: boolean;
        required?: boolean;
        type?: string;
        value?: string;
        validationMessage?: string;
        validity?: ValidityState;
        willValidate?: boolean;
    };
    const validity = serializeValidityState(controlRecord.validity);
    const customMessage = customMessages.get(control) ?? '';
    return {
        tag: control.localName,
        name: control.getAttribute('name'),
        type: controlRecord.type ?? control.getAttribute('type'),
        value: typeof controlRecord.value === 'string' ? controlRecord.value : control.getAttribute('value'),
        checked: typeof controlRecord.checked === 'boolean' ? controlRecord.checked : null,
        disabled: controlRecord.disabled === true,
        required: controlRecord.required === true || control.hasAttribute('required'),
        willValidate: controlRecord.willValidate === true,
        valid: customMessage.length > 0 ? false : (validity.valid ?? true),
        validationMessage: customMessage || controlRecord.validationMessage || '',
        validity,
    };
}

function serializeValidityState(validity: ValidityState | undefined): Record<string, boolean> {
    if (!validity) {
        return { valid: true };
    }
    return {
        badInput: validity.badInput,
        customError: validity.customError,
        patternMismatch: validity.patternMismatch,
        rangeOverflow: validity.rangeOverflow,
        rangeUnderflow: validity.rangeUnderflow,
        stepMismatch: validity.stepMismatch,
        tooLong: validity.tooLong,
        tooShort: validity.tooShort,
        typeMismatch: validity.typeMismatch,
        valid: validity.valid,
        valueMissing: validity.valueMissing,
    };
}

function isDataIslandSnapshot(value: unknown): value is DataIslandSnapshot {
    if (!value || typeof value !== 'object') {
        return false;
    }
    const record = value as Partial<DataIslandSnapshot>;
    return (
        typeof record.instanceId === 'string' &&
        record.instanceId.length > 0 &&
        typeof record.producedTag === 'string' &&
        record.producedTag.length > 0 &&
        typeof record.declarationTag === 'string' &&
        record.declarationTag.length > 0 &&
        (record.declarationVersion === undefined || typeof record.declarationVersion === 'string') &&
        typeof record.templateArtifactId === 'string' &&
        record.templateArtifactId.length > 0 &&
        typeof record.dataRevision === 'string' &&
        record.dataRevision.length > 0 &&
        record.outputTarget === 'light-dom' &&
        (record.sourceMapMode === undefined || isSourceMapMode(record.sourceMapMode)) &&
        (record.ariaReferenceProfile === undefined || record.ariaReferenceProfile === DEFAULT_ARIA_REFERENCE_PROFILE || record.ariaReferenceProfile === 'wai-aria-1.3-wd-20260604') &&
        typeof record.scopePolicyStamp === 'string' &&
        record.scopePolicyStamp.length > 0 &&
        typeof record.privacyPolicyStamp === 'string' &&
        record.privacyPolicyStamp.length > 0 &&
        isPlainRecord(record.hostAttributes) &&
        isPlainRecord(record.dataset) &&
        isPlainRecord(record.slices) &&
        (record.formData === undefined || isPlainRecord(record.formData)) &&
        isPlainRecord(record.validationState) &&
        isPlainRecord(record.eventPayloads) &&
        (record.resourceState === undefined || isPlainRecord(record.resourceState))
    );
}

function isSourceMapMode(value: unknown): value is SourceMapMode {
    return value === 'dev' || value === 'prod';
}

function isSourceMapFidelity(value: unknown): value is SourceMapFidelity {
    return value === 'author-byte-exact' || value === 'dom-canonical' || value === 'declaration-only';
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function parseDataRevision(value: string): number {
    const revision = Number.parseInt(value, 10);
    return Number.isFinite(revision) && revision > 0 ? revision : 0;
}

function directLiveNodeCount(element: Element): number {
    return Array.from(element.childNodes).filter((node) => {
        if (node.nodeType === 1) {
            const child = node as Element;
            return child.localName !== 'template' && !isXsltParameter(node)
                && !(child.localName === 'style' && child.hasAttribute('data-cem-declaration-style')
                    && child.hasAttribute('data-cem-style-key') && child.hasAttribute('data-cem-style-index'));
        }
        if (node.nodeType === 3) {
            return (node.textContent?.trim() ?? '').length > 0;
        }
        return node.nodeType !== 8;
    }).length;
}

function matchesLiveSsrStylesheet(style: HTMLStyleElement): boolean {
    const live = style.sheet;
    const Sheet = style.ownerDocument.defaultView?.CSSStyleSheet;
    if (!Sheet || !live || style.disabled || live.disabled) return false;
    try {
        // Native admission checked the literal bytes. Also verify the installed
        // rule list, since CSSOM edits need not change the element's text.
        const expected = new Sheet();
        expected.replaceSync(style.textContent ?? '');
        return live.cssRules.length === expected.cssRules.length
            && Array.from(live.cssRules).every((rule, index) => rule.cssText === expected.cssRules[index].cssText);
    } catch {
        return false;
    }
}

function cssAttributeString(value: string): string {
    return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function declarationScopeDiagnostic(error: unknown, tag?: string): CemElementDiagnostic {
    if (error instanceof CemDeclarationScopeError) {
        return declarationDiagnostic(error.code, error.message, tag);
    }
    return declarationDiagnostic(
        'cem-element.scope_invalid',
        `logical CEM declaration scope validation failed: ${error instanceof Error ? error.message : String(error)}`,
        tag,
    );
}

function declarationDiagnostic(code: string, message: string, tag?: string): CemElementDiagnostic {
    return {
        code,
        severity: 'error',
        source: 'declaration',
        message,
        tag,
        sourceMapRef: { fidelity: 'declaration-only', frame: `decl:${tag ?? 'unknown'}` },
    };
}

function renderDiagnostic(
    code: string,
    message: string,
    tag?: string,
    severity: CemElementDiagnosticSeverity = 'error',
): CemElementDiagnostic {
    return {
        code,
        severity,
        source: 'render',
        message,
        tag,
    };
}

function instanceDiagnostic(
    code: string,
    message: string,
    tag?: string,
    severity: CemElementDiagnosticSeverity = 'warning',
): CemElementDiagnostic {
    return {
        code,
        severity,
        source: 'instance',
        message,
        tag,
    };
}

function resourceDiagnostic(
    code: string,
    message: string,
    tag?: string,
    severity: CemElementDiagnosticSeverity = 'warning',
    sourceMapRef?: SourceMapRef,
): CemElementDiagnostic {
    return {
        code,
        severity,
        source: 'render',
        message,
        tag,
        sourceMapRef,
    };
}

function scopedCssDiagnostic(diagnostic: ScopedCssRewriteDiagnostic, tag: string): CemElementDiagnostic {
    return {
        code: diagnostic.code,
        severity: diagnostic.severity,
        source: 'render',
        message: diagnostic.message,
        tag,
    };
}

function generatedRenderPlanIdDiagnostic(
    diagnostic: GeneratedRenderPlanIdDiagnostic,
    tag: string,
): CemElementDiagnostic {
    return {
        code: diagnostic.code,
        severity: diagnostic.severity,
        source: 'render',
        message: diagnostic.message,
        tag,
    };
}

function renderPlanApplyDiagnostic(diagnostic: RenderPlanApplyDiagnostic, tag: string): CemElementDiagnostic {
    return {
        code: diagnostic.code,
        severity: diagnostic.severity,
        source: 'render',
        message: diagnostic.message,
        tag,
    };
}

function renderPlanRequiresCommit(plan: RenderPlan): boolean {
    const visit = (node: RenderPlan['nodes'][number]): boolean => {
        if (node.kind !== 'element') {
            return false;
        }
        return (
            (node.tag === 'select' && node.attributes.some(attribute => attribute.name === 'value')) ||
            node.tag === 'cem-module-url' ||
            node.tag === 'module-url' ||
            node.tag === 'http-request' ||
            node.tag === 'repository-query' ||
            node.tag === 'storage-status' ||
            node.tag === 'local-storage' ||
            node.tag === 'location-element' ||
            node.children.some(visit)
        );
    };
    return plan.nodes.some(visit);
}

function containsLegacyRuntimeResourceDirective(source: string): boolean {
    return /\{\s*(?:local-storage|location-element)(?=\s|@|\||\})/.test(source);
}

function containsModuleMapPrelude(source: string): boolean {
    return /\{\s*module-map(?=\s|@|\||\})/.test(source);
}

function templateValues(
    snapshot: DataIslandSnapshot,
    declarations: AttributeDeclaration[],
): Record<string, TemplateValue> {
    const values: Record<string, TemplateValue> = Object.create(null);
    for (const declaration of declarations) {
        values[declaration.name] = declaration.defaultValue;
    }
    for (const [name, value] of Object.entries(snapshot.hostAttributes)) {
        values[name] = value;
    }
    for (const [name, value] of Object.entries(snapshot.slices)) {
        values[name] = toTemplateValue(value);
    }
    // Runtime identity is available without adding a DOM attribute or CSS property.
    values.instanceID = snapshot.instanceId;
    addTemplateValuePaths(values, 'datadom', dataDocumentFromSnapshot(snapshot));
    addTemplateValuePaths(values, 'island', snapshot.dataIsland ?? emptySerializedPayload());
    return values;
}

function wasmTemplateData(snapshot: DataIslandSnapshot, declarations: AttributeDeclaration[]): Record<string, unknown> {
    const datadom = dataDocumentFromSnapshot(snapshot);
    // Native slot indexing is authoritative on native render routes.
    delete datadom.slots;
    return {
        ...templateValues(snapshot, declarations),
        datadom,
        island: snapshot.dataIsland ?? emptySerializedPayload(),
    };
}

function dataDocumentFromSnapshot(snapshot: DataIslandSnapshot): Record<string, unknown> {
    const elementsByAttribute = dataDocumentElementsByAttribute(snapshot);
    return {
        attributes: snapshot.hostAttributes,
        dataset: snapshot.dataset,
        elementsByAttribute,
        payload: snapshot.payload,
        slots: snapshot.payload.slots,
        data: snapshot.payload.dataByValue,
        options: snapshot.payload.optionsByValue,
        dataItems: snapshot.payload.data,
        optionItems: snapshot.payload.options,
        slices: snapshot.slices,
        formData: snapshot.formData ?? {},
        validationState: snapshot.validationState,
        eventPayloads: snapshot.eventPayloads,
        resourceState: snapshot.resourceState ?? {},
        island: snapshot.dataIsland ?? emptySerializedPayload(),
    };
}

function dataDocumentElementsByAttribute(snapshot: DataIslandSnapshot): Record<string, SerializedPayloadElement[]> {
    const byAttribute: Record<string, SerializedPayloadElement[]> = Object.create(null);
    for (const [name, elements] of Object.entries(snapshot.payload.elementsByAttribute)) {
        byAttribute[name] = [...elements];
    }
    const hostElement: SerializedPayloadElement = {
        key: 'host',
        tag: snapshot.producedTag,
        namespace: null,
        text: '',
        attributes: Object.fromEntries(
            Object.entries(snapshot.hostAttributes)
                .filter((entry): entry is [string, string | boolean] => entry[1] !== null)
                .map(([name, value]) => [name, value === true ? '' : value === false ? 'false' : value]),
        ),
        slot: '',
    };
    for (const name of Object.keys(hostElement.attributes)) {
        (byAttribute[name] ??= []).push(hostElement);
    }
    return byAttribute;
}

function cloneJsonSnapshotField(value: unknown): unknown {
    if (value === undefined) {
        return {};
    }
    return structuredClone(value);
}

function redactedSnapshotField(field: DataIslandSnapshotExportField): unknown {
    return field === 'payload' ? emptySerializedPayload() : {};
}

function emptySerializedPayload(): SerializedPayload {
    return {
        text: '',
        childCount: 0,
        nodes: [],
        slots: {},
        elementsByAttribute: {},
        data: [],
        options: [],
        dataByValue: {},
        optionsByValue: {},
    };
}

function addTemplateValuePaths(values: Record<string, TemplateValue>, prefix: string, value: unknown): void {
    if (
        value === null ||
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        typeof value === 'number' ||
        typeof value === 'undefined'
    ) {
        values[prefix] = toTemplateValue(value);
        return;
    }
    if (Array.isArray(value)) {
        return;
    }
    if (typeof value !== 'object') {
        values[prefix] = toTemplateValue(value);
        return;
    }
    for (const [name, child] of Object.entries(value)) {
        addTemplateValuePaths(values, `${prefix}.${name}`, child);
    }
}

function runtimeSupportDiagnostic(diagnostic: RuntimeSupportDiagnostic, tag: string): CemElementDiagnostic {
    return {
        code: diagnostic.code,
        severity: diagnostic.severity,
        source: 'render',
        message: diagnostic.message,
        tag,
        sourceMapRef: runtimeSupportSourceMapRef(diagnostic, tag),
    };
}

function declarationRuntimeSupportDiagnostic(diagnostic: RuntimeSupportDiagnostic, tag: string): CemElementDiagnostic {
    return {
        code: diagnostic.code,
        severity: diagnostic.severity,
        source: 'declaration',
        message: diagnostic.message,
        tag,
        sourceMapRef: runtimeSupportSourceMapRef(diagnostic, tag),
    };
}

function runtimeSupportSourceMapRef(diagnostic: RuntimeSupportDiagnostic, tag: string): SourceMapRef {
    return diagnostic.sourceMapRef ?? { fidelity: 'declaration-only', frame: `decl:${tag}` };
}

interface CustomValidityEvalContext {
    snapshot: DataIslandSnapshot;
    datadom: Record<string, unknown>;
    formKey: string | null;
}

function evaluateCustomValidityExpression(
    expression: string,
    snapshot: DataIslandSnapshot,
    element: Element,
    formKey: string | null,
): unknown {
    void element;
    return evaluateCustomValidityValue(unwrapExpression(expression), {
        snapshot,
        datadom: dataDocumentFromSnapshot(snapshot),
        formKey,
    });
}

function customValidityMessage(value: unknown): string {
    if (value === true || value === null || value === undefined) {
        return '';
    }
    if (value === false) {
        return 'invalid';
    }
    return String(value);
}

function setElementCustomValidity(element: Element, message: string): void {
    const control = element as Element & { setCustomValidity?: (message: string) => void };
    if (typeof control.setCustomValidity === 'function') {
        control.setCustomValidity(message);
    }
}

function evaluateCustomValidityValue(expression: string, context: CustomValidityEvalContext): unknown {
    const body = stripBalancedOuterParens(expression.trim());
    const fallback = splitTopLevelOperator(body, '??');
    if (fallback) {
        const value = evaluateCustomValidityValue(fallback.left, context);
        // Keep the legacy boolean/message rule, but retain values used inside
        // another expression (for example str:length(value ?? "")).
        return truthyCustomValidityValue(value)
            ? value
            : evaluateCustomValidityValue(fallback.right, context);
    }

    const orParts = splitTopLevelWord(body, 'or');
    if (orParts.length > 1) {
        return orParts.some((part) => truthyCustomValidityValue(evaluateCustomValidityValue(part, context)));
    }
    const andParts = splitTopLevelWord(body, 'and');
    if (andParts.length > 1) {
        return andParts.every((part) => truthyCustomValidityValue(evaluateCustomValidityValue(part, context)));
    }

    const notArg = functionArgument(body, 'not');
    if (notArg !== null) {
        return !truthyCustomValidityValue(evaluateCustomValidityValue(notArg, context));
    }

    const comparison = splitTopLevelComparison(body);
    if (comparison) {
        const left = evaluateCustomValidityValue(comparison.left, context);
        const right = evaluateCustomValidityValue(comparison.right, context);
        return compareCustomValidityValues(left, comparison.operator, right);
    }

    const lengthArg = functionArgument(body, 'string-length') ?? functionArgument(body, 'str:length');
    if (lengthArg !== null) {
        return [...String(evaluateCustomValidityValue(lengthArg, context) ?? '')].length;
    }

    const concatArgs = parseConcatArguments(body);
    if (concatArgs) {
        return concatArgs.map((part) => String(evaluateCustomValidityValue(part, context) ?? '')).join('');
    }

    const literal = quotedLiteral(body);
    if (literal) {
        return body.trim().slice(1, -1);
    }
    if (body === 'true') {
        return true;
    }
    if (body === 'false') {
        return false;
    }
    if (/^-?\d+(?:\.\d+)?$/.test(body)) {
        return Number(body);
    }

    return resolveCustomValidityPathOrLiteral(body, context);
}

function truthyCustomValidityValue(value: unknown): boolean {
    return value !== false && value !== null && value !== undefined && value !== '' && value !== 0 && value !== 'false';
}

function compareCustomValidityValues(left: unknown, operator: string, right: unknown): boolean {
    const leftNumber = Number(left);
    const rightNumber = Number(right);
    const numeric = Number.isFinite(leftNumber) && Number.isFinite(rightNumber);
    const leftComparable = numeric ? leftNumber : String(left ?? '');
    const rightComparable = numeric ? rightNumber : String(right ?? '');
    switch (operator) {
        case '=':
        case '==':
            return leftComparable === rightComparable;
        case '!=':
            return leftComparable !== rightComparable;
        case '>':
            return leftComparable > rightComparable;
        case '<':
            return leftComparable < rightComparable;
        case '>=':
            return leftComparable >= rightComparable;
        case '<=':
            return leftComparable <= rightComparable;
        default:
            return false;
    }
}

function resolveCustomValidityPathOrLiteral(path: string, context: CustomValidityEvalContext): unknown {
    const body = path.trim();
    if (body.startsWith('/datadom/slice/')) {
        const parts = body.slice('/datadom/slice/'.length).split('/').filter(Boolean);
        return resolveLegacySlicePath(parts, context);
    }
    if (body.startsWith('/datadom/slices/')) {
        const parts = body.slice('/datadom/slices/'.length).split('/').filter(Boolean);
        return resolveObjectPath(context.snapshot.slices, parts.map(legacyPathSegment));
    }
    if (body.startsWith('/datadom/form-data/') || body.startsWith('/datadom/formData/')) {
        const prefix = body.startsWith('/datadom/form-data/') ? '/datadom/form-data/' : '/datadom/formData/';
        const parts = body.slice(prefix.length).split('/').filter(Boolean).map(legacyPathSegment);
        return resolveObjectPath(context.snapshot.formData ?? {}, parts);
    }
    if (body.startsWith('datadom.')) {
        return resolveObjectPath(context.datadom, body.slice('datadom.'.length).split('.'));
    }
    if (body.startsWith('//form-data/') || body.startsWith('//formData/')) {
        const prefix = body.startsWith('//form-data/') ? '//form-data/' : '//formData/';
        return resolveCurrentFormData(body.slice(prefix.length).split('/').filter(Boolean), context);
    }
    if (body.startsWith('//slice/')) {
        return resolveObjectPath(context.snapshot.slices, body.slice('//slice/'.length).split('/').filter(Boolean));
    }
    if (body.startsWith('//')) {
        const parts = body.slice(2).split('/').filter(Boolean);
        return resolveShorthandCustomValidityPath(parts, context);
    }
    // An unresolved recognized data path is empty, not a literal message.
    // Preserve the existing bare-message behavior only for non-path values.
    return body;
}

function resolveLegacySlicePath(parts: string[], context: CustomValidityEvalContext): unknown {
    if (parts.length === 0) {
        return undefined;
    }
    const [sliceName, next, ...rest] = parts.map(legacyPathSegment);
    if (next === 'form-data' || next === 'formData') {
        return resolveObjectPath(context.snapshot.formData?.[sliceName] ?? {}, rest);
    }
    return resolveObjectPath(context.snapshot.slices, [sliceName, next, ...rest].filter(Boolean));
}

function resolveCurrentFormData(parts: string[], context: CustomValidityEvalContext): unknown {
    const normalized = parts.map(legacyPathSegment);
    if (context.formKey) {
        const value = resolveObjectPath(context.snapshot.formData?.[context.formKey] ?? {}, normalized);
        if (value !== undefined) {
            return value;
        }
    }
    for (const formData of Object.values(context.snapshot.formData ?? {})) {
        const value = resolveObjectPath(formData, normalized);
        if (value !== undefined) {
            return value;
        }
    }
    return undefined;
}

function resolveShorthandCustomValidityPath(parts: string[], context: CustomValidityEvalContext): unknown {
    if (parts.length === 0) {
        return undefined;
    }
    const normalized = parts.map(legacyPathSegment);
    const [first, ...rest] = normalized;
    const sliceValue = resolveObjectPath(context.snapshot.slices, normalized);
    if (sliceValue !== undefined) {
        return sliceValue;
    }
    if (context.formKey) {
        const value = resolveObjectPath(context.snapshot.formData?.[context.formKey] ?? {}, normalized);
        if (value !== undefined) {
            return value;
        }
    }
    for (const formData of Object.values(context.snapshot.formData ?? {})) {
        const value = resolveObjectPath(formData, normalized);
        if (value !== undefined) {
            return value;
        }
    }
    return rest.length === 0 ? context.snapshot.slices[first] : undefined;
}

function resolveObjectPath(root: unknown, parts: readonly string[]): unknown {
    let current = root;
    for (const part of parts) {
        if (!isPlainRecord(current)) {
            return undefined;
        }
        current = current[part];
    }
    return current;
}

function legacyPathSegment(segment: string): string {
    return segment === 'form-data' ? 'formData' : segment.replace(/^@/, '');
}

function functionArgument(value: string, name: string): string | null {
    const prefix = `${name}(`;
    if (!value.startsWith(prefix) || !value.endsWith(')')) {
        return null;
    }
    return stripBalancedOuterParens(value.slice(name.length));
}

function splitTopLevelComparison(value: string): { left: string; operator: string; right: string } | null {
    for (const operator of ['>=', '<=', '!=', '==', '=', '>', '<']) {
        const split = splitTopLevelOperator(value, operator);
        if (split) {
            return { ...split, operator };
        }
    }
    return null;
}

function splitTopLevelOperator(value: string, operator: string): { left: string; right: string } | null {
    const index = topLevelOperatorIndex(value, operator);
    return index >= 0
        ? { left: value.slice(0, index).trim(), right: value.slice(index + operator.length).trim() }
        : null;
}

function splitTopLevelWord(value: string, word: string): string[] {
    const parts: string[] = [];
    let start = 0;
    let depth = 0;
    let quote: string | null = null;
    for (let index = 0; index < value.length; index += 1) {
        const char = value[index];
        if ((char === '"' || char === "'") && quote === null) {
            quote = char;
            continue;
        }
        if (char === quote) {
            quote = null;
            continue;
        }
        if (quote !== null) {
            continue;
        }
        if (char === '(') depth += 1;
        if (char === ')') depth = Math.max(0, depth - 1);
        if (
            depth === 0 &&
            value.slice(index, index + word.length) === word &&
            isWordBoundary(value[index - 1]) &&
            isWordBoundary(value[index + word.length])
        ) {
            parts.push(value.slice(start, index).trim());
            start = index + word.length;
            index += word.length - 1;
        }
    }
    if (start === 0) {
        return [value];
    }
    parts.push(value.slice(start).trim());
    return parts;
}

function topLevelOperatorIndex(value: string, operator: string): number {
    let depth = 0;
    let quote: string | null = null;
    for (let index = 0; index <= value.length - operator.length; index += 1) {
        const char = value[index];
        if ((char === '"' || char === "'") && quote === null) {
            quote = char;
            continue;
        }
        if (char === quote) {
            quote = null;
            continue;
        }
        if (quote !== null) {
            continue;
        }
        if (char === '(') depth += 1;
        if (char === ')') depth = Math.max(0, depth - 1);
        if (depth === 0 && value.slice(index, index + operator.length) === operator) {
            return index;
        }
    }
    return -1;
}

function stripBalancedOuterParens(value: string): string {
    let current = value.trim();
    while (current.startsWith('(') && current.endsWith(')') && enclosesWholeExpression(current)) {
        current = current.slice(1, -1).trim();
    }
    return current;
}

function enclosesWholeExpression(value: string): boolean {
    let depth = 0;
    let quote: string | null = null;
    for (let index = 0; index < value.length; index += 1) {
        const char = value[index];
        if ((char === '"' || char === "'") && quote === null) {
            quote = char;
            continue;
        }
        if (char === quote) {
            quote = null;
            continue;
        }
        if (quote !== null) {
            continue;
        }
        if (char === '(') depth += 1;
        if (char === ')') depth -= 1;
        if (depth === 0 && index < value.length - 1) {
            return false;
        }
    }
    return depth === 0;
}

function isWordBoundary(value: string | undefined): boolean {
    return value === undefined || !/[A-Za-z0-9_-]/.test(value);
}

/** Event values come from native, form-associated or admitted plaintext controls. */
function formControlEventValue(target: EventTarget | null): string | null {
    const plaintext = cemPlaintextEditorEventValue(target);
    if (plaintext !== undefined) return plaintext;
    if (isDomInstance(target, 'HTMLButtonElement') || isDomInstance(target, 'HTMLInputElement') || isDomInstance(target, 'HTMLTextAreaElement') || isDomInstance(target, 'HTMLSelectElement')) {
        return target.value;
    }
    if (isDomInstance(target, 'HTMLElement') && (target.constructor as typeof HTMLElement & { formAssociated?: boolean }).formAssociated === true) {
        const value = (target as HTMLElement & { value?: unknown }).value;
        return typeof value === 'string' ? value : null;
    }
    const button = isDomInstance(target, 'Element') ? target.closest('button') : null;
    if (isDomInstance(button, 'HTMLButtonElement')) {
        return button.value;
    }
    return null;
}

function evaluateSliceEventValue(
    expression: string | null,
    event: Event,
    slices: Record<string, unknown>,
): TemplateValue {
    const target = event.target ?? event.currentTarget;
    if (isDomInstance(target, 'HTMLInputElement') && (target.type === 'checkbox' || target.type === 'radio')) {
        const readsChecked = expression !== null && isExplicitCheckedExpression(expression);
        if (!target.checked && !readsChecked) {
            return '';
        }
    }
    if (expression === null) {
        return formControlEventValue(target) ?? (isDomInstance(target, 'Element') ? target.getAttribute('value') : null);
    }
    return evaluateSliceValue(expression, event, slices);
}

function isExplicitCheckedExpression(expression: string): boolean {
    const body = unwrapExpression(expression);
    return body === '$target.checked' || body === '@checked' || body === '//@checked';
}

function evaluateSliceValue(expression: string, event: Event, slices: Record<string, unknown>): TemplateValue {
    const body = unwrapExpression(expression);
    const concatArgs = parseConcatArguments(body);
    if (concatArgs) {
        return concatArgs.map((part) => toTemplateValue(evaluateSliceAtom(part, event, slices)) ?? '').join('');
    }
    const arithmetic = parseSliceArithmetic(body);
    if (arithmetic) {
        const leftValue = evaluateSliceAtom(arithmetic.left, event, slices);
        const rightValue = evaluateSliceAtom(arithmetic.right, event, slices);
        if (arithmetic.operator === '+') {
            const leftIsString = isStringSliceAtom(arithmetic.left);
            const rightIsString = isStringSliceAtom(arithmetic.right);
            if (leftIsString && rightIsString) {
                return `${toTemplateValue(leftValue) ?? ''}${toTemplateValue(rightValue) ?? ''}`;
            }
            if (leftIsString || rightIsString) {
                return null;
            }
        }
        const left = sliceNumberValue(leftValue);
        const right = sliceNumberValue(rightValue);
        return String(arithmetic.operator === '+' ? left + right : left - right);
    }
    return toTemplateValue(evaluateSliceAtom(body, event, slices));
}

function evaluateSliceAtom(expression: string, event: Event, slices: Record<string, unknown>): unknown {
    const body = unwrapExpression(expression);
    const target = event.target ?? event.currentTarget;
    if (body === '$event.type') {
        return event.type;
    }
    if (body === '$target.checked') {
        return isDomInstance(target, 'HTMLInputElement') ? target.checked : null;
    }
    if (body === '$target.value') {
        return formControlEventValue(target);
    }
    if (/^\$[A-Za-z_][\w.-]*$/.test(body)) {
        return toTemplateValue(slices[body.slice(1)]);
    }
    const eventAlias = body.match(/^\/\/@([A-Za-z_][\w.-]*)$/) ?? body.match(/^@([A-Za-z_][\w.-]*)$/);
    if (eventAlias) {
        return eventAliasValue(eventAlias[1], event, target);
    }
    const sliceReference = sliceReferenceName(body);
    if (sliceReference) {
        return toTemplateValue(slices[sliceReference]);
    }
    return parseLiteralValue(body);
}

function renderedBindingAttribute(element: Element, name: string): string | null {
    const rendered = renderedPlanAttributeValue(element, name);
    return rendered === undefined ? element.getAttribute(name) : rendered;
}

function parseSliceTargets(value: string): string[] {
    return Array.from(
        new Set(
            value
                .split('|')
                .map((part) => part.trim())
                .filter((part) => part.length > 0 && !part.startsWith('/datadom/attributes/')),
        ),
    );
}

function parseSliceAttributeTargets(value: string): string[] {
    const prefix = '/datadom/attributes/';
    return Array.from(
        new Set(
            value
                .split('|')
                .map((part) => part.trim())
                .filter((part) => part.startsWith(prefix))
                .map((part) => part.slice(prefix.length))
                .filter((name) => /^[A-Za-z_:][A-Za-z0-9:._-]*$/.test(name)),
        ),
    );
}

function defaultSliceEventNames(target: Element): string[] {
    return target.matches('input, textarea, select') ? ['change'] : [];
}

function parseSliceEventNames(value: string): string[] {
    return Array.from(
        new Set(
            value
                .split(/\s+/)
                .map((part) => part.trim())
                .filter((part) => part.length > 0),
        ),
    );
}

function stringArraysEqual(left: readonly string[], right: readonly string[]): boolean {
    return left.length === right.length && left.every((value, index) => value === right[index]);
}

function parseSliceArithmetic(value: string): { left: string; operator: '+' | '-'; right: string } | null {
    if (quotedLiteral(value)) {
        return null;
    }
    const spacedMatch = value.match(/^(.+?)\s+([+-])\s+(.+)$/);
    if (spacedMatch) {
        return { left: spacedMatch[1].trim(), operator: spacedMatch[2] as '+' | '-', right: spacedMatch[3].trim() };
    }
    const compactMatch = value.match(/^(\/\/(?:slice\/)?[A-Za-z_][\w.]*)([+-])(.+)$/);
    if (!compactMatch) {
        return null;
    }
    return { left: compactMatch[1].trim(), operator: compactMatch[2] as '+' | '-', right: compactMatch[3].trim() };
}

function isStringSliceAtom(value: string): boolean {
    const body = unwrapExpression(value);
    if (quotedLiteral(body) || body === '$event.type' || body === '$target.value') {
        return true;
    }
    const eventAlias = body.match(/^\/\/@([A-Za-z_][\w.-]*)$/) ?? body.match(/^@([A-Za-z_][\w.-]*)$/);
    return eventAlias?.[1] === 'type' || eventAlias?.[1] === 'value';
}

function parseConcatArguments(value: string): string[] | null {
    const match = value.match(/^concat\((.*)\)$/);
    if (!match) {
        return null;
    }
    const args: string[] = [];
    let current = '';
    let quote: string | null = null;
    for (const char of match[1]) {
        if ((char === '"' || char === "'") && quote === null) {
            quote = char;
            current += char;
            continue;
        }
        if (char === quote) {
            quote = null;
            current += char;
            continue;
        }
        if (char === ',' && quote === null) {
            args.push(current.trim());
            current = '';
            continue;
        }
        current += char;
    }
    if (current.trim().length > 0) {
        args.push(current.trim());
    }
    return args;
}

function eventAliasValue(name: string, event: Event, target: EventTarget | null): unknown {
    if (name === 'value') {
        return formControlEventValue(target) ?? (isDomInstance(target, 'Element') ? target.getAttribute('value') : null);
    }
    if (name === 'checked') {
        return isDomInstance(target, 'HTMLInputElement') ? target.checked : null;
    }
    const record = event as unknown as Record<string, unknown>;
    const value = record[name];
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : null;
}

function sliceReferenceName(value: string): string | null {
    const normalized = value.trim();
    const match = normalized.match(/^\/\/(?:slice\/)?([A-Za-z_][\w.-]*)(?:\/text\(\))?$/);
    return match?.[1] ?? null;
}

function sliceNumberValue(value: unknown): number {
    if (value === null || value === undefined || value === '') {
        return 0;
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
}

function quotedLiteral(value: string): boolean {
    return /^(['"]).*\1$/.test(value.trim());
}

function serializeEventPayload(event: Event, sliceValue: TemplateValue, capturedTargetValue?: string): SerializedEventPayload {
    const payload: SerializedEventPayload = {
        type: event.type,
        bubbles: event.bubbles,
        cancelable: event.cancelable,
        composed: event.composed,
        target: serializeEventTarget(event.target, capturedTargetValue),
        currentTarget: serializeEventTarget(event.currentTarget, capturedTargetValue),
        sliceValue,
    };
    if (event instanceof CustomEvent) {
        const detail = cloneJsonSafe(event.detail);
        if (detail !== undefined) {
            payload.detail = detail;
        }
    }
    if (event instanceof MouseEvent) {
        payload.pageX = event.pageX;
        payload.pageY = event.pageY;
        payload.clientX = event.clientX;
        payload.clientY = event.clientY;
        payload.offsetX = event.offsetX;
        payload.offsetY = event.offsetY;
        payload.screenX = event.screenX;
        payload.screenY = event.screenY;
        payload.button = event.button;
        payload.buttons = event.buttons;
    }
    return payload;
}

function serializeEventTarget(target: EventTarget | null, capturedValue?: string): SerializedEventTarget | null {
    if (!isDomInstance(target, 'Element')) {
        return null;
    }
    return {
        tag: target.localName,
        id: target.getAttribute('id'),
        name: target.getAttribute('name'),
        type: isDomInstance(target, 'HTMLInputElement') ? target.type : target.getAttribute('type'),
        value: capturedValue ?? formControlEventValue(target),
        checked: isDomInstance(target, 'HTMLInputElement') ? target.checked : null,
        dataset: isDomInstance(target, 'HTMLElement') ? datasetEntries(target) : {},
    };
}

function cloneJsonSafe(value: unknown): unknown {
    if (value === undefined) {
        return undefined;
    }
    try {
        return structuredClone(value);
    } catch {
        return undefined;
    }
}

function unwrapExpression(expression: string): string {
    const trimmed = expression.trim();
    const wrapped = trimmed.match(/^\{\s*(.*?)\s*\}$/);
    return (wrapped?.[1] ?? trimmed).trim();
}

function parseLiteralValue(value: string): TemplateValue {
    const trimmed = value.trim();
    if (trimmed === '') {
        return null;
    }
    if (trimmed === 'true') {
        return true;
    }
    if (trimmed === 'false') {
        return false;
    }
    const quoted = trimmed.match(/^(['"])(.*)\1$/);
    if (quoted) {
        return quoted[2];
    }
    return trimmed;
}

function toTemplateValue(value: unknown): TemplateValue {
    if (value === null || typeof value === 'string' || typeof value === 'boolean') {
        return value;
    }
    if (value === undefined) {
        return null;
    }
    return String(value);
}

function templateValueRecord(value: Record<string, unknown>): Record<string, unknown> {
    return cloneJsonSnapshotField(value) as Record<string, unknown>;
}

function portableResourceState(state: InstanceState | undefined): Record<string, unknown> {
    if (!state) {
        return {};
    }
    const resources: Record<string, unknown> = {
        revisions: { ...state.resourceRevisions },
    };
    for (const [name, active] of Object.entries(state.httpResources)) {
        resources[`http:${name}`] = {
            kind: 'http',
            key: active.key,
            revision: active.revision,
            status: 'waiting',
        };
    }
    for (const [name, active] of Object.entries(state.repositoryQueryResources)) {
        resources[`repository:${name}`] = {
            kind: 'repository-query',
            key: active.key,
            revision: active.revision,
            cursor: active.cursor,
            status: 'waiting',
            live: active.unsubscribe !== undefined,
        };
    }
    for (const [name, active] of Object.entries(state.storageStatusResources)) {
        resources[`storage-status:${name}`] = {
            kind: 'storage-status',
            key: active.key,
            revision: active.revision,
            cursor: active.cursor,
            status: 'waiting',
            live: active.unsubscribe !== undefined,
        };
    }
    for (const [name, active] of Object.entries(state.localStorageResources)) {
        resources[`local-storage:${name}`] = {
            kind: 'local-storage',
            key: active.key,
            storageType: active.storageType,
            live: active.live,
            lastValue: cloneJsonSafe(active.lastValue),
            lastRawValue: active.lastRawValue,
        };
    }
    for (const [name, active] of Object.entries(state.locationResources)) {
        resources[`location:${name}`] = {
            kind: 'location',
            key: active.key,
            live: active.live,
            lastValue: cloneJsonSafe(active.lastValue),
        };
    }
    return resources;
}

function resourceRevisionsFromSnapshot(snapshot: DataIslandSnapshot | undefined): Record<string, number> {
    const revisions = snapshot?.resourceState?.revisions;
    if (!isPlainRecord(revisions)) {
        return {};
    }
    return Object.fromEntries(
        Object.entries(revisions).filter((entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] >= 0,
        ),
    );
}

function hostAttributes(instance: HTMLElement): Record<string, string> {
    return Object.assign(Object.create(null), Object.fromEntries(Array.from(instance.attributes)
        .filter(attribute => attribute.name !== STYLE_CONTEXT_ATTR)
        .map(attribute => [attribute.name, attribute.value])));
}

function reconcileHostAttributesFromIsland(
    instance: HTMLElement,
    attributes: Record<string, string | boolean | null>,
): void {
    const canonicalNames = new Set(Object.keys(attributes));
    for (const attribute of Array.from(instance.attributes)) {
        if (!canonicalNames.has(attribute.name)) {
            instance.removeAttribute(attribute.name);
        }
    }
    for (const [name, value] of Object.entries(attributes)) {
        if (value === null) {
            instance.removeAttribute(name);
        } else {
            instance.setAttribute(name, value === true ? '' : String(value));
        }
    }
}

function datasetEntries(instance: HTMLElement): Record<string, string> {
    return Object.assign(Object.create(null), Object.fromEntries(Object.entries(instance.dataset)
        .filter((entry): entry is [string, string] => entry[0] !== 'cemCssContext' && entry[1] !== undefined)));
}

function directIslandContextRoot(island: HTMLTemplateElement): HTMLElement | undefined {
    const children = Array.from(island.content.children);
    return children.length === 1 && children[0].localName === DATA_ISLAND_ROOT_TAG
        ? (children[0] as HTMLElement)
        : undefined;
}

function ensureIslandContextRoot(island: HTMLTemplateElement): HTMLElement {
    const existing = directIslandContextRoot(island);
    if (existing) {
        return existing;
    }
    const root = island.ownerDocument.createElement(DATA_ISLAND_ROOT_TAG);
    root.setAttribute('version', SNAPSHOT_SCHEMA_VERSION);
    for (const [prefix, namespace] of Object.entries(DATA_ISLAND_NAMESPACE_BINDINGS)) {
        root.setAttribute(`xmlns:${prefix}`, namespace);
    }
    island.content.appendChild(root);
    return root;
}

function directIslandSection(island: HTMLTemplateElement, name: string): HTMLElement | undefined {
    const part = DATA_ISLAND_PARTS[name as DataIslandSectionName];
    const root = directIslandContextRoot(island);
    if (!root || !part) {
        return undefined;
    }
    return Array.from(root.children).find(
        (child): child is HTMLElement => child.localName === part.tag,
    );
}

function ensureIslandSection(island: HTMLTemplateElement, name: string): HTMLElement {
    const part = DATA_ISLAND_PARTS[name as DataIslandSectionName];
    if (!part) {
        throw new Error(`unknown data-island part ${name}`);
    }
    const existing = directIslandSection(island, name);
    if (existing) {
        return existing;
    }
    const section = island.ownerDocument.createElement(part.tag);
    if (name === DATA_ISLAND_SECTIONS.payload) {
        section.setAttribute('content-type', DATA_ISLAND_HTML_CONTENT_TYPE);
        section.setAttribute('schema', DATA_ISLAND_HTML_SCHEMA);
    }
    ensureIslandContextRoot(island).appendChild(section);
    return section;
}

function ensureDataIslandStructure(island: HTMLTemplateElement): HTMLElement {
    const existingPayload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
    if (existingPayload) {
        const root = ensureIslandContextRoot(island);
        const orderedParts = DATA_ISLAND_SECTION_ORDER.map((name) => ensureIslandSection(island, name));
        root.replaceChildren(...orderedParts);
        return existingPayload;
    }

    const legacyPayload = Array.from(island.content.childNodes);
    for (const node of legacyPayload) {
        node.parentNode?.removeChild(node);
    }
    ensureIslandContextRoot(island);
    for (const name of DATA_ISLAND_SECTION_ORDER) {
        ensureIslandSection(island, name);
    }
    const payload = ensureIslandSection(island, DATA_ISLAND_SECTIONS.payload);
    payload.append(...legacyPayload);
    return payload;
}

function replaceIslandRecordSection(
    island: HTMLTemplateElement,
    name: string,
    value: Record<string, unknown>,
): void {
    const section = ensureIslandSection(island, name);
    section.replaceChildren();
    if (name === DATA_ISLAND_SECTIONS.attributes) {
        for (const [attributeName, entry] of Object.entries(value)) {
            if (entry === undefined || entry === null || (typeof entry !== 'string' && typeof entry !== 'boolean')) {
                continue;
            }
            const attribute = section.ownerDocument.createElement(DATA_ISLAND_PARTS.attributes.valueTag);
            attribute.setAttribute('name', attributeName);
            attribute.setAttribute('value', entry === true ? '' : String(entry));
            section.appendChild(attribute);
        }
        return;
    }
    if (name === DATA_ISLAND_SECTIONS.dataset) {
        for (const [key, entry] of Object.entries(value)) {
            if (typeof entry !== 'string') {
                continue;
            }
            const datasetEntry = section.ownerDocument.createElement(DATA_ISLAND_PARTS.dataset.valueTag);
            datasetEntry.setAttribute('key', key);
            datasetEntry.setAttribute('value', entry);
            section.appendChild(datasetEntry);
        }
        return;
    }
    const valueTag = DATA_ISLAND_PARTS[name as DataIslandSectionName].valueTag;
    for (const [key, entry] of Object.entries(value)) {
        appendIslandValue(section, key, entry, valueTag);
    }
}

function appendIslandValue(parent: Element, name: string, value: unknown, valueTag: string): void {
    if (value === undefined) {
        return;
    }
    const element = parent.ownerDocument.createElement(valueTag);
    element.setAttribute('name', name);
    if (value === null) {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'null');
    } else if (Array.isArray(value)) {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'array');
        value.forEach((item, index) => appendIslandValue(element, String(index), item, valueTag));
    } else if (typeof value === 'object') {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'record');
        for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
            appendIslandValue(element, key, item, valueTag);
        }
    } else if (typeof value === 'boolean') {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'boolean');
        element.textContent = value ? 'true' : 'false';
    } else if (typeof value === 'number') {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'number');
        element.textContent = Number.isFinite(value) ? String(value) : '';
    } else {
        element.setAttribute(DATA_ISLAND_VALUE_TYPE_ATTR, 'string');
        element.textContent = String(value);
    }
    parent.appendChild(element);
}

function readIslandRecordSection(island: HTMLTemplateElement, name: string): Record<string, unknown> {
    const section = directIslandSection(island, name);
    if (!section) {
        return {};
    }
    if (name === DATA_ISLAND_SECTIONS.attributes) {
        return Object.fromEntries(
            Array.from(section.children)
                .filter((child) => child.localName === DATA_ISLAND_PARTS.attributes.valueTag)
                .map((child) => [child.getAttribute('name') ?? '', child.getAttribute('value') ?? '']),
        );
    }
    if (name === DATA_ISLAND_SECTIONS.dataset) {
        return Object.fromEntries(
            Array.from(section.children)
                .filter((child) => child.localName === DATA_ISLAND_PARTS.dataset.valueTag)
                .map((child) => [child.getAttribute('key') ?? '', child.getAttribute('value') ?? '']),
        );
    }
    const valueTag = DATA_ISLAND_PARTS[name as DataIslandSectionName].valueTag;
    return Object.fromEntries(
        Array.from(section.children)
            .filter((child) => child.localName === valueTag)
            .map((child) => [child.getAttribute('name') ?? '', readIslandValue(child, valueTag)]),
    );
}

function readIslandValue(element: Element, valueTag: string): unknown {
    switch (element.getAttribute(DATA_ISLAND_VALUE_TYPE_ATTR)) {
        case 'null':
            return null;
        case 'boolean':
            return element.textContent === 'true';
        case 'number': {
            const value = Number(element.textContent ?? '');
            return Number.isFinite(value) ? value : null;
        }
        case 'array':
            return Array.from(element.children)
                .filter((child) => child.localName === valueTag)
                .sort(
                    (left, right) =>
                        Number(left.getAttribute('name') ?? 0) - Number(right.getAttribute('name') ?? 0),
                )
                .map((child) => readIslandValue(child, valueTag));
        case 'record':
            return Object.fromEntries(
                Array.from(element.children)
                    .filter((child) => child.localName === valueTag)
                    .map((child) => [child.getAttribute('name') ?? '', readIslandValue(child, valueTag)]),
            );
        default:
            return element.textContent ?? '';
    }
}

function dataIslandHydrationFields(snapshot: DataIslandSnapshot): Record<string, unknown> {
    return {
        version: snapshot.version ?? SNAPSHOT_SCHEMA_VERSION,
        instanceId: snapshot.instanceId,
        producedTag: snapshot.producedTag,
        declarationTag: snapshot.declarationTag,
        declarationVersion: snapshot.declarationVersion,
        templateArtifactId: snapshot.templateArtifactId,
        dataRevision: snapshot.dataRevision,
        renderAttempt: snapshot.renderAttempt,
        outputTarget: snapshot.outputTarget,
        sourceMapMode: snapshot.sourceMapMode,
        scopePolicyStamp: snapshot.scopePolicyStamp,
        ariaReferenceProfile: snapshot.ariaReferenceProfile,
        privacyPolicyStamp: snapshot.privacyPolicyStamp,
        ...(snapshot.checkpointControls ? { checkpointControls: snapshot.checkpointControls.version } : {}),
        ...(snapshot.checkpointRuntime ? { checkpointRuntime: snapshot.checkpointRuntime.version } : {}),
        ...(snapshot.nativeSlices?.length ? { nativeSlices: exportNativeCemSlices(snapshot.nativeSlices) } : {}),
        ...(snapshot.nativeAttributes?.length ? { nativeAttributes: exportNativeCemAttributes(snapshot.nativeAttributes) } : {}),
    };
}

export function writeDataIslandHydrationData(
    island: HTMLTemplateElement,
    snapshot: DataIslandSnapshot,
): void {
    ensureDataIslandStructure(island);
    ensureIslandContextRoot(island).setAttribute('version', snapshot.version ?? SNAPSHOT_SCHEMA_VERSION);
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.hydration, dataIslandHydrationFields(snapshot));
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.attributes, snapshot.hostAttributes);
    replaceIslandRecordSection(
        island,
        DATA_ISLAND_SECTIONS.dataset,
        datasetFromAttributeRecord(snapshot.hostAttributes, island.ownerDocument),
    );
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.slices, snapshot.slices);
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.resources, snapshot.resourceState ?? {});
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.formData, snapshot.checkpointControls
        ? { forms: snapshot.formData ?? {}, controls: snapshot.checkpointControls, ...(snapshot.checkpointRuntime ? { capability: snapshot.checkpointRuntime.capability } : {}) } : snapshot.formData ?? {});
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.validationState, snapshot.validationState);
    replaceIslandRecordSection(island, DATA_ISLAND_SECTIONS.eventPayloads, snapshot.eventPayloads);
}

function serializePayload(island: HTMLTemplateElement, includeStyles = false): SerializedPayload {
    const payload = directIslandSection(island, DATA_ISLAND_SECTIONS.payload);
    return serializePayloadNodes(payload?.childNodes ?? island.content.childNodes, includeStyles);
}

function serializeDataIsland(island: HTMLTemplateElement): SerializedPayload {
    return serializePayloadNodes(island.content.childNodes, true);
}

function serializePayloadNodes(source: NodeListOf<ChildNode> | Node[], includeStyles: boolean): SerializedPayload {
    const sourceNodes = Array.from(source);
    const nodes = sourceNodes
        .map((node, index) => serializePayloadNode(node, String(index), includeStyles, new Map()))
        .filter((node): node is SerializedPayloadNode => node !== undefined);
    const slots: Record<string, SerializedPayloadNode[]> = Object.create(null);
    for (const node of nodes) {
        const slot = payloadSlotName(node);
        if (slot === null) {
            continue;
        }
        (slots[slot] ??= []).push(node);
    }
    const data = collectPayloadChoices(nodes, 'data');
    const options = collectPayloadChoices(nodes, 'option');
    return {
        text: nodes.map(nodeText).join(''),
        childCount: sourceNodes.length,
        nodes,
        slots,
        elementsByAttribute: payloadElementsByAttribute(nodes),
        data,
        options,
        dataByValue: choicesByValue(data),
        optionsByValue: choicesByValue(options),
    };
}

function serializePayloadNode(
    node: Node,
    key: string,
    includeStyles: boolean,
    inheritedNamespaces: ReadonlyMap<string, string>,
): SerializedPayloadNode | undefined {
    if (node.nodeType === 3) {
        const text = node.textContent ?? '';
        return text.trim().length > 0 ? { kind: 'text', key, text } : undefined;
    }
    if (node.nodeType === 8) {
        return { kind: 'comment', key, text: node.textContent ?? '' };
    }
    if (node.nodeType !== 1) {
        return undefined;
    }

    const element = node as Element;
    if (!includeStyles && element.localName === STYLE_TAG) {
        return undefined;
    }
    const childNodes = payloadChildNodes(element);
    const namespaces = new Map(inheritedNamespaces);
    for (const attribute of Array.from(element.attributes)) {
        if (attribute.name === 'xmlns') {
            namespaces.set('', attribute.value);
        } else if (attribute.name.startsWith('xmlns:')) {
            namespaces.set(attribute.name.slice('xmlns:'.length), attribute.value);
        }
    }
    const [prefix] = element.localName.includes(':') ? element.localName.split(':', 1) : [''];
    const semanticNamespace = namespaces.get(prefix);
    return {
        kind: 'element',
        key,
        tag: element.localName,
        namespace:
            semanticNamespace ?? (element.namespaceURI === XHTML_NAMESPACE ? null : element.namespaceURI),
        attributes: payloadAttributes(element),
        slot: element.getAttribute('slot') ?? '',
        children: childNodes
            .map((child, index) => serializePayloadNode(child, `${key}/${index}`, includeStyles, namespaces))
            .filter((child): child is SerializedPayloadNode => child !== undefined),
    };
}

function payloadChildNodes(element: Element): Node[] {
    if (element.localName === 'template' && 'content' in element) {
        return Array.from((element as HTMLTemplateElement).content.childNodes);
    }
    const island = directDataIsland(element);
    if (island) {
        return Array.from(
            directIslandSection(island, DATA_ISLAND_SECTIONS.payload)?.childNodes ??
                island.content.childNodes,
        );
    }
    return Array.from(element.childNodes).filter((child) => {
        if (isRenderBoundary(child)) {
            return false;
        }
        if (child.nodeType !== 1) {
            return true;
        }
        const childElement = child as Element;
        return (
            !(
                childElement.localName === 'template' &&
                childElement.getAttribute(DATA_ISLAND_ATTR) === DATA_ISLAND_VALUE
            )
        );
    });
}

function payloadAttributes(element: Element): Record<string, string> {
    return Object.fromEntries(
        Array.from(element.attributes)
            .filter((attribute) => !RUNTIME_PAYLOAD_ATTRIBUTE_NAMES.has(attribute.name))
            .map((attribute) => [attribute.name, attribute.value]),
    );
}

function payloadSlotName(node: SerializedPayloadNode): string | null {
    if (node.kind === 'element') {
        return node.slot;
    }
    if (node.kind === 'text') {
        return '';
    }
    return null;
}

function collectPayloadChoices(
    nodes: readonly SerializedPayloadNode[],
    kind: SerializedPayloadChoice['kind'],
    group: string | null = null,
): SerializedPayloadChoice[] {
    const choices: SerializedPayloadChoice[] = [];
    for (const node of nodes) {
        if (node.kind !== 'element') {
            continue;
        }
        const nextGroup = node.tag === 'optgroup' ? (node.attributes.label ?? null) : group;
        if (node.tag === kind) {
            const text = nodeText(node).trim();
            choices.push({
                kind,
                key: node.key,
                value: node.attributes.value ?? text,
                label: node.attributes.label ?? text,
                text,
                attributes: node.attributes,
                group,
            });
        }
        choices.push(...collectPayloadChoices(node.children, kind, nextGroup));
    }
    return choices;
}

function choicesByValue(choices: readonly SerializedPayloadChoice[]): Record<string, SerializedPayloadChoice> {
    const byValue: Record<string, SerializedPayloadChoice> = {};
    for (const choice of choices) {
        if (isTemplatePathSegment(choice.value)) {
            byValue[choice.value] = choice;
        }
    }
    return byValue;
}

function payloadElementsByAttribute(
    nodes: readonly SerializedPayloadNode[],
): Record<string, SerializedPayloadElement[]> {
    const byAttribute: Record<string, SerializedPayloadElement[]> = Object.create(null);
    for (const element of collectPayloadElements(nodes)) {
        for (const name of Object.keys(element.attributes)) {
            // Append to the fresh index: copying the growing group for every
            // element makes large payload/hydration snapshots allocate quadratically.
            (byAttribute[name] ??= []).push(element);
        }
    }
    return byAttribute;
}

function collectPayloadElements(nodes: readonly SerializedPayloadNode[]): SerializedPayloadElement[] {
    const elements: SerializedPayloadElement[] = [];
    for (const node of nodes) {
        if (node.kind !== 'element') {
            continue;
        }
        elements.push({
            key: node.key,
            tag: node.tag,
            namespace: node.namespace,
            text: nodeText(node),
            attributes: node.attributes,
            slot: node.slot,
        });
        elements.push(...collectPayloadElements(node.children));
    }
    return elements;
}

function isTemplatePathSegment(value: string): boolean {
    return /^[A-Za-z_][\w.-]*$/.test(value);
}

function nodeText(node: SerializedPayloadNode): string {
    if (node.kind === 'text' || node.kind === 'comment') {
        return node.text;
    }
    return node.children.map(nodeText).join('');
}

function isRenderBoundary(node: Node): boolean {
    return isRenderStartBoundary(node) || isRenderEndBoundary(node);
}

function isRenderStartBoundary(node: Node): node is Comment {
    return node.nodeType === 8 && node.textContent === 'cem-render-start';
}

function isRenderEndBoundary(node: Node): node is Comment {
    return node.nodeType === 8 && node.textContent === 'cem-render-end';
}
