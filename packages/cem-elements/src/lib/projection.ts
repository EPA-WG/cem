import { isStructuralContainer } from './structural-container.js';
import type { CheckpointRenderProjection } from './checkpoint-interactions.js';
import { ariaReferenceProfileKey, type CemAriaReferenceProfile } from './aria-reference-profile.js';
import { sameNativeCemValue, type NativeCemValue, type NativeCemAttributeBinding } from "./native-values.js";
/**
 * Processing-layer projection boundary for `<cem-element>` (design §4.1/§4.2).
 *
 * The UI adapter (runtime) never lowers templates inline. It crosses this boundary in
 * three steps:
 *
 *   1. {@link readTemplateSource} — the "available parser": the browser DOM parser has
 *      already lowered the declaration `<template>`; this reads its `content` into a
 *      serializable {@link TemplateSourceNode} tree. Live `Node` references stop here.
 *   2. {@link projectTemplate} — the processing layer proper: a pure function that takes
 *      the serializable source plus a serializable data-island snapshot/revision input
 *      and emits a serializable {@link RenderPlan}. It touches no live DOM,
 *      `customElements`, or browser handles, so the same call can later run in a
 *      worker/WASM/edge host unchanged.
 *   3. {@link materializeRenderPlan} — the UI adapter again: turns the render plan into a
 *      live light-DOM `DocumentFragment` for the runtime to commit.
 *
 * CEM-ML curly templates lower through the cem_ql WASM render boundary before entering
 * this same render-plan materialization path.
 */

import { ingestContractVersion, type DispositionDecision, type RunMode } from './disposition.js';

const XHTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const XLINK_NAMESPACE = 'http://www.w3.org/1999/xlink';
const XML_NAMESPACE = 'http://www.w3.org/XML/1998/namespace';
const ATTRIBUTE_DECLARATION_TAG = 'attribute';
const SLICE_DECLARATION_TAG = 'slice';
const RENDER_NODE_ID_ATTR = 'data-cem-render-node-id';
const TEMPLATE_ARTIFACT_ID_ATTR = 'data-cem-template-artifact-id';
const DATA_REVISION_ATTR = 'data-cem-data-revision';
const SOURCE_FIDELITY_ATTR = 'data-cem-source-fidelity';
const SOURCE_FRAME_ATTR = 'data-cem-source-frame';
export const DATA_CEM_RENDER_SCOPE_ATTR = 'data-cem-render-scope';
const STYLE_TAG = 'style';
const SCRIPT_TAG = 'script';
const PAYLOAD_RENDER_NODE_ID_PREFIX = 'payload-';
const PAYLOAD_STYLESHEET_RENDER_NODE_ID_PREFIX = 'payload-style-';
const CEM_SCOPE_LOWER_LIMIT = [
    ':scope :has(> template[data-cem-island="instance"]) > *',
    '[slot]:not(input) > *',
].join(',\n');
const KEYFRAMES_AT_RULE = /@(-webkit-)?keyframes\s+([A-Za-z_][\w-]*)/g;
const UNSUPPORTED_SCOPED_CSS_AT_RULES = [
    'scope',
    'font-face',
    'property',
    'counter-style',
    'font-palette-values',
    'page',
    'namespace',
] as const;

export type TemplateValue = string | boolean | null;
export type SourceMapFidelity = 'author-byte-exact' | 'dom-canonical' | 'declaration-only';

export interface SourceMapRef {
    fidelity: SourceMapFidelity;
    frame: string;
}

export interface TemplateSourceAttribute {
    name: string;
    value: string;
}

export type TemplateSourceNode =
    | { kind: 'text'; text: string; sourceMapRef?: SourceMapRef }
    | { kind: 'comment'; text: string; sourceMapRef?: SourceMapRef }
    | {
          kind: 'element';
          namespace: string | null;
          tag: string;
          attributes: TemplateSourceAttribute[];
          children: TemplateSourceNode[];
          sourceMapRef?: SourceMapRef;
      };

export interface RenderPlanAttribute {
    name: string;
    value: string;
    nativeValue?: NativeCemValue;
}

export type RenderPlanNode =
    | { kind: 'text'; text: string; renderNodeId?: string; sourceMapRef?: SourceMapRef }
    | { kind: 'comment'; text: string; renderNodeId?: string; sourceMapRef?: SourceMapRef }
    | {
          kind: 'element';
          namespace: string | null;
          tag: string;
          attributes: RenderPlanAttribute[];
          renderNodeId: string;
          children: RenderPlanNode[];
          sourceMapRef?: SourceMapRef;
      };

/** Render-engine / patch-transport schema version (FF-6 SemVer axis, BR-VC-5). */
export const RENDER_ENGINE_VERSION = '1.8.0';

/** Edge render-state record schema version (FF-6 SemVer axis, BR-VC-5). */
export const EDGE_RENDER_STATE_VERSION = '1.1.0';

const renderedAttributeValues = new WeakMap<Element, Map<string, string>>();
// An explicit payload template is an authored boundary even after capture moves
// its content into the child's inert data island. Keep its patch identity and
// route its children to that canonical container, never to the child's output.
const capturedPayloadEnvelopes = new WeakMap<Node, HTMLTemplateElement>();
const capturedEnvelopeContents = new WeakMap<Element, Node>();
// Current authored-container edges bridge inert template/island boundaries.
// Weak keys retain neither preceding plans nor replaced payload owners.
const authoredInputParents = new WeakMap<Node, Node>();
export function retainCapturedPayloadEnvelope(payload: Element, envelope: HTMLTemplateElement): void {
    capturedPayloadEnvelopes.set(payload, envelope);
    capturedEnvelopeContents.set(envelope, payload);
}

function authoredPlanChildren(container: Node, children: readonly RenderPlanNode[]): readonly RenderPlanNode[] {
    const envelope = capturedPayloadEnvelopes.get(container);
    const meaningful = children.filter(node => node.kind !== 'text' || node.text.trim());
    const desired = meaningful[0];
    if (!envelope || meaningful.length !== 1 || desired?.kind !== 'element' || desired.tag !== 'template') return children;
    mirrorRenderIdentity(envelope, desired.renderNodeId);
    return desired.children;
}

// Authored light-DOM inputs and a custom element's rendered output have different owners.
const renderedDynamicBoundaries = new WeakMap<Node, { id: string; kind: 'start' | 'end' }>();
const renderedTextValues = new WeakMap<Node, string>();
const renderedChildren = new WeakMap<Element, { plan?: readonly RenderPlanNode[]; nodes: ChildNode[]; owner?: string; origin?: CheckpointRenderProjection['origin'] }>();
const renderedRangeOwners = new WeakMap<Comment, { end: Comment; parent: Node; owner: string; rootIds: string[] }>();
function isRegisteredCustomElement(element: Element): boolean {
    return element.namespaceURI === XHTML_NAMESPACE
        && !!element.ownerDocument.defaultView?.customElements.get(element.localName);
}
function rememberRenderedChildren(element: Element, plan: readonly RenderPlanNode[], owner: RenderPlan): void {
    renderedChildren.set(element, { plan, nodes: Array.from(renderPlanElementChildContainer(element).childNodes), owner: renderPlanOwnerKey(owner), origin: checkpointProjectionOrigin(owner) });
}

type NativeAttributeRecord = { value: NativeCemValue; projection: string; checkpoint?: NativeCemValue };
type NativeAttributeStore = WeakMap<Element, Map<string, NativeAttributeRecord>>;
const NATIVE_ATTRIBUTE_STORE = Symbol.for('cem.native-attribute-store.v1');
// Source and packaged runtimes may coexist on one page. Their components must
// read the same native handoff without exposing an AST as JavaScript records.
const nativeAttributeEnvironment = globalThis as typeof globalThis & { [NATIVE_ATTRIBUTE_STORE]?: NativeAttributeStore };
const nativeAttributeValues = nativeAttributeEnvironment[NATIVE_ATTRIBUTE_STORE] ??= new WeakMap();
// One bounded immutable byte witness per published buffer, shared by its attribute roots.
const nativeCheckpointBytes = new WeakMap<ArrayBuffer, ArrayBuffer>();
function nativeAttributeRecord(value: NativeCemValue, projection: string): NativeAttributeRecord {
    if (value.artifact.byteLength > 256 * 1024) return { value, projection };
    let artifact = nativeCheckpointBytes.get(value.artifact);
    if (!artifact) { artifact = value.artifact.slice(0); nativeCheckpointBytes.set(value.artifact, artifact); }
    return { value, projection, checkpoint: { kind: value.kind, artifact, contentHash: value.contentHash, index: value.index } };
}
function sameCheckpointBytes(a: ArrayBuffer, b: ArrayBuffer): boolean {
    if (a === b) return true;
    if (a.byteLength !== b.byteLength) return false;
    const x = new Uint8Array(a), y = new Uint8Array(b);
    return x.every((byte, index) => byte === y[index]);
}
/** Read private committed capsules. A filtered-away or changed value blocks capture. */
export function checkpointRenderedNativeAttributeBindings(element: Element, checked = new Map<ArrayBuffer, boolean>()): readonly NativeCemAttributeBinding[] | undefined {
    const bindings: NativeCemAttributeBinding[] = [];
    for (const [name, record] of nativeAttributeValues.get(element) ?? []) {
        const { value, checkpoint } = record;
        if (!checkpoint || value.kind !== 'cem-native-value-v1' || value.contentHash !== checkpoint.contentHash || value.index !== checkpoint.index
            || renderPlanAttributeValue(element, name) !== record.projection) return undefined;
        let current = checked.get(value.artifact);
        if (current === undefined) { current = sameCheckpointBytes(value.artifact, checkpoint.artifact); checked.set(value.artifact, current); }
        if (!current) return undefined;
        bindings.push({ name, value: checkpoint });
    }
    return bindings;
}
/** Retained native attributes, separate from their final browser string projection. */
export function renderedNativeAttributeBindings(element: Element, consumedAttributes: readonly string[] = []): NativeCemAttributeBinding[] {
    return [...(nativeAttributeValues.get(element) ?? [])].filter(([name, record]) => {
        const projected = renderPlanAttributeValue(element, name);
        // A binding adapter may consume an attribute after wiring its listener.
        // Its native capsule is still owned by the retained plan, not by DOM text.
        return (projected ?? (consumedAttributes.includes(name) ? renderedPlanAttributeValue(element, name) : null)) === record.projection;
    }).map(([name, record]) => ({ name, value: record.value }));
}
export function restoreNativeAttributeBindings(element: Element, bindings: readonly NativeCemAttributeBinding[]): void {
    nativeAttributeValues.set(element, new Map(bindings.map(({ name, value }) => [name, nativeAttributeRecord(value, renderPlanAttributeValue(element, name) ?? '')])));
}
function syncNativeAttributes(element: Element, attributes: readonly RenderPlanAttribute[]): void {
    const previous = nativeAttributeValues.get(element);
    const next = new Map<string, NativeAttributeRecord>();
    for (const attribute of attributes) {
        if (attribute.nativeValue) next.set(attribute.name, nativeAttributeRecord(attribute.nativeValue, attribute.value));
    }
    nativeAttributeValues.set(element, next);
    // Metadata may change while the projected string stays identical. A normal
    // attribute mutation wakes the existing produced-component lifecycle.
    if (element.isConnected) for (const name of new Set([...(previous?.keys() ?? []), ...next.keys()])) {
        if (!sameNativeCemValue(previous?.get(name)?.value, next.get(name)?.value)) {
            const value = renderPlanAttributeValue(element, name);
            if (value !== null) setRenderPlanAttribute(element, name, value);
        }
    }
}


/**
 * Read the latest render-plan value for an attribute even when the UI adapter
 * intentionally removes that attribute from the visible DOM after binding it.
 * `undefined` means the element is not owned by a render plan; `null` means the
 * current plan does not contain the attribute.
 */
export function renderedPlanAttributeValue(element: Element, name: string): string | null | undefined {
    const attributes = renderedAttributeValues.get(element);
    return attributes ? (attributes.get(name) ?? null) : undefined;
}

export interface RenderPlan {
    ariaReferenceProfile?: CemAriaReferenceProfile;
    producedTag: string;
    instanceId: string;
    templateArtifactId: string;
    dataRevision: string;
    renderAttempt?: number;
    outputTarget: 'light-dom';
    scopePolicyStamp: string;
    nodes: RenderPlanNode[];
}

export interface RenderPlanDomRange {
    start: Comment;
    end: Comment;
}

const nativeCheckedEdits = new WeakMap<HTMLInputElement, number>();
const observedCheckedDocuments = new WeakSet<Document>();
let nativeCheckedRevision = 0;
/** Capture native edits separately from asynchronous authored/default state. */
export function captureNativeCheckedEdits(document: Document): (element: Element) => boolean {
    if (!observedCheckedDocuments.has(document)) {
        observedCheckedDocuments.add(document);
        document.addEventListener('input', event => {
            const input = event.target;
            if (!(input instanceof HTMLInputElement) || !['checkbox', 'radio'].includes(input.type)) return;
            const revision = ++nativeCheckedRevision;
            nativeCheckedEdits.set(input, revision);
            if (input.type === 'radio' && input.name) {
                for (const peer of (input.getRootNode() as ParentNode).querySelectorAll<HTMLInputElement>('input[type=radio]')) {
                    if (peer.name === input.name && peer.form === input.form) nativeCheckedEdits.set(peer, revision);
                }
            }
        }, true);
    }
    const revision = nativeCheckedRevision;
    return element => (nativeCheckedEdits.get(element as HTMLInputElement) ?? 0) > revision;
}

let preserveNativeCheckedState: ((element: Element) => boolean) | undefined;
function beginNativeCheckedRefresh(options: RenderedFragmentMergeOptions): () => void {
    const previous = preserveNativeCheckedState;
    preserveNativeCheckedState = options.preserveNativeCheckedState;
    return () => { preserveNativeCheckedState = previous; };
}
function protectNativeCheckedEdit(element: Element, name: string): boolean {
    if (name !== 'checked' || element.localName !== 'input' || !preserveNativeCheckedState?.(element)) return false;
    // Mark the live state dirty before changing its default so the browser's
    // radio group algorithm cannot select an older authored default either.
    const input = element as HTMLInputElement;
    const checked = input.checked;
    input.checked = checked;
    return true;
}

export interface RenderedFragmentMergeOptions {
    /** A native user edit newer than the authored render snapshot keeps its live checked state. */
    preserveNativeCheckedState?: (element: Element) => boolean;
    /**
     * Retain an attribute that exists on the current DOM element but is absent
     * from the desired render output. The predicate claims only the exact
     * current attribute it receives; explicitly desired attributes always win.
     * The predicate is an ownership check and must not mutate DOM or render
     * state.
     */
    preserveElementAttribute?: (current: Element, desired: Element, attribute: Attr) => boolean;
    preserveElementChildren?: (current: Element, desired: Element) => boolean;
    /** Parent-owned inert input container behind a preserved child component. */
    authoredChildContainer?: (current: Element) => Node | undefined;
    /** Exact runtime-owned nodes excluded from authored reconciliation and patch lookup. */
    preserveNode?: (current: Node) => boolean;
}

export interface RenderPlanApplyOptions extends RenderedFragmentMergeOptions {
    validatePatchAttribute?: (element: Element, name: string, value: string | null) => void;
    dynamicTextRanges?: boolean;
    transientElementTags?: readonly string[];
}

export interface RenderPlanApplyDiagnostic {
    code: string;
    severity: 'info' | 'warning';
    reason: 'first-render' | 'recovery';
    message: string;
}

export interface RenderPlanApplyResult {
    mode: 'patch' | 'replaceScope';
    diagnostics: RenderPlanApplyDiagnostic[];
}

export interface PatchFramesApplyDiagnostic {
    code: string;
    severity: 'warning' | 'error';
    message: string;
}

export interface PatchFramesApplyResult {
    status: 'applied' | 'stale' | 'aborted';
    diagnostics: PatchFramesApplyDiagnostic[];
}

export interface ScopedCssRewriteDiagnostic {
    code: string;
    severity: 'warning';
    message: string;
}

export interface ScopedCssRewriteResult {
    css: string;
    diagnostics: ScopedCssRewriteDiagnostic[];
}

export interface ScopedRenderPlanResult {
    renderPlan: RenderPlan;
    diagnostics: ScopedCssRewriteDiagnostic[];
}

export interface ScopeRenderPlanOptions {
    /** Native payload CSS is installed as host children outside the render range. */
    payloadStylesInstalled?: boolean;
    /** Serialized inert instance payload. Its styles become managed host children. */
    payload?: unknown;
}

export interface ScopeCssTextOptions {
    /** Omit for an inline style whose parent is the native scope root. */
    scopeRootSelector?: string;
    /** Instance rules receive the intentional generated `:scope` prefix. */
    instance?: boolean;
}

export interface DeclarationStyleScopeResult {
    scope: string | null;
    valid: boolean;
}

export type DeclarationStylesheetScopeResolution =
    | { kind: 'private'; scope: null }
    | { kind: 'shared'; scope: string }
    | { kind: 'invalid'; scope: string };

export type GeneratedRenderPlanIdKind = 'render-node' | 'stylesheet';

export interface GeneratedRenderPlanIdDiagnostic {
    code: string;
    severity: 'warning';
    kind: GeneratedRenderPlanIdKind;
    id: string;
    firstPath: string;
    duplicatePath: string;
    message: string;
}

export interface RenderRevision {
    ariaReferenceProfile?: CemAriaReferenceProfile;
    instanceId: string;
    dataRevision: string;
    templateArtifactId: string;
    scopePolicyStamp: string;
    outputTarget: 'light-dom';
    renderAttempt?: number;
}

export interface RenderPlanIdentity extends RenderRevision {
    producedTag: string;
}

export type DomPatchTarget = { kind: 'render-node'; id: string };

export type SerializedNode =
    | {
          kind: 'element';
          renderNodeId: string;
          tagName: string;
          namespace?: string | null;
          attributes: Record<string, string>;
          nativeAttributes?: Record<string, NativeCemValue>;
          children: SerializedNode[];
          sourceMapRef?: SourceMapRef;
      }
    | { kind: 'text'; renderNodeId: string; text: string; sourceMapRef?: SourceMapRef }
    | { kind: 'comment'; renderNodeId: string; text: string; sourceMapRef?: SourceMapRef };

export type PatchNodePayload = {
    encoding: 'structured-node-v1';
    node: SerializedNode;
};

export type DomPatchOp =
    | { op: 'replace'; target: DomPatchTarget; node: PatchNodePayload }
    | { op: 'reconcileChildren'; target: DomPatchTarget; children: PatchNodePayload[] }
    | { op: 'reconcileRoots'; children: PatchNodePayload[] }
    | { op: 'setText'; target: DomPatchTarget; value: string }
    | { op: 'setAttribute'; target: DomPatchTarget; name: string; value: string | null; nativeValue?: NativeCemValue }
    | {
          op: 'replaceScope';
          scopeId: string;
          node: PatchNodePayload;
          reason: 'first-render' | 'fallback' | 'policy' | 'recovery';
      };

export type PatchFrame =
    | { type: 'begin'; transactionId: string; revision: RenderRevision; renderEngineVersion?: string }
    | { type: 'ops'; transactionId: string; batchIndex: number; ops: DomPatchOp[] }
    | { type: 'commit'; transactionId: string; nextRenderPlan: RenderPlanIdentity };

export interface EdgePatchOptions {
    batchSize?: number;
    transactionId?: string;
    /** HTML restoration preserves element attributes, but not in-memory text/comment IDs. Defaults to true. */
    textNodeIdsAvailable?: boolean;
}

export type EdgeContentKind = 'template-artifact' | 'render-plan' | 'rendered-html' | 'sanitized-snapshot' | 'stylesheets';

export interface EdgeContentAddress {
    kind: EdgeContentKind;
    algorithm: 'stable-json-fnv1a64-v1' | 'stable-json-fnv1a64-binary-v2';
    digest: string;
    key: string;
}

export interface EdgeRenderStateRecord {
    storageModel: 'content-addressed-cache-with-revision-pointer-v1';
    schemaVersion?: string;
    stateKey: string;
    producedTag: string;
    instanceId: string;
    templateArtifactId: string;
    scopePolicyStamp: string;
    privacyPolicyStamp?: string;
    renderRevision: RenderRevision;
    currentTemplateArtifact?: EdgeContentAddress;
    currentRenderPlan: EdgeContentAddress;
    currentSnapshot?: EdgeContentAddress;
    currentHtml?: EdgeContentAddress;
    currentStylesheets?: EdgeContentAddress;
    etag: string;
}

export interface EdgeRenderStateInput {
    renderPlan: RenderPlan;
    templateArtifact?: unknown;
    sanitizedSnapshot?: unknown;
    renderedHtml?: string;
    stylesheetState?: unknown;
    privacyPolicyStamp?: string;
    stateKey?: string;
}

export type EdgeContentReadResult<T = unknown> =
    | { ok: true; address: EdgeContentAddress; value: T }
    | { ok: false; reason: 'missing-content'; address: EdgeContentAddress }
    | {
          ok: false;
          reason: 'content-address-mismatch';
          expected: EdgeContentAddress;
          actual: EdgeContentAddress;
      };

export type EdgeRenderStateContentField =
    | 'currentTemplateArtifact'
    | 'currentRenderPlan'
    | 'currentSnapshot'
    | 'currentHtml'
    | 'currentStylesheets';

export interface EdgeRenderStateContents {
    record: EdgeRenderStateRecord;
    templateArtifact?: unknown;
    renderPlan: RenderPlan;
    sanitizedSnapshot?: unknown;
    renderedHtml?: string;
    stylesheetState?: unknown;
}

export type EdgeRenderStateContentsReadResult =
    | { ok: true; contents: EdgeRenderStateContents }
    | {
          ok: false;
          reason: 'schema-version-unsupported';
          record: EdgeRenderStateRecord;
          decision?: DispositionDecision;
      }
    | {
          ok: false;
          reason: 'missing-content';
          record: EdgeRenderStateRecord;
          field: EdgeRenderStateContentField;
          address: EdgeContentAddress;
      }
    | {
          ok: false;
          reason: 'content-address-mismatch';
          record: EdgeRenderStateRecord;
          field: EdgeRenderStateContentField;
          expected: EdgeContentAddress;
          actual: EdgeContentAddress;
      };

export type EdgeRenderStateWriteResult =
    | { ok: true; record: EdgeRenderStateRecord }
    | { ok: false; reason: 'etag-mismatch'; current: EdgeRenderStateRecord | undefined };

export interface EdgeRenderStateWriteOptions {
    expectedEtag?: string;
    /** Create-only pointer precondition. Returns the current record when one already exists. */
    ifAbsent?: true;
}

export interface EdgeRenderStateAdvanceOptions extends EdgeRenderStateWriteOptions {
    patchOptions?: EdgePatchOptions;
}

export interface EdgeProjectionAdvanceInput {
    source: readonly TemplateSourceNode[];
    projection: TemplateProjectionInput;
    sanitizedSnapshot?: unknown;
    renderedHtml?: string;
    privacyPolicyStamp?: string;
    stateKey?: string;
}

export interface EdgeRenderStateStore {
    putContent(kind: EdgeContentKind, value: unknown): EdgeContentAddress;
    getContent<T = unknown>(address: EdgeContentAddress): T | undefined;
    readRecord(stateKey: string): EdgeRenderStateRecord | undefined;
    writeRecord(record: EdgeRenderStateRecord, options?: EdgeRenderStateWriteOptions): EdgeRenderStateWriteResult;
    writeRenderState(input: EdgeRenderStateInput, options?: EdgeRenderStateWriteOptions): EdgeRenderStateWriteResult;
}

export type EdgeRenderStateAdvanceResult =
    | {
          ok: true;
          previousRenderPlan: RenderPlan | null;
          frames: PatchFrame[];
          record: EdgeRenderStateRecord;
      }
    | { ok: false; reason: 'etag-mismatch'; current: EdgeRenderStateRecord | undefined }
    | {
          ok: false;
          reason: 'missing-render-plan';
          current: EdgeRenderStateRecord;
          address: EdgeContentAddress;
      }
    | {
          ok: false;
          reason: 'content-address-mismatch';
          current: EdgeRenderStateRecord;
          expected: EdgeContentAddress;
          actual: EdgeContentAddress;
      }
    | {
          ok: false;
          reason: 'render-revision-mismatch';
          current: EdgeRenderStateRecord;
          actual: RenderPlanIdentity;
      };

export interface ProjectionPayload {
    nodes?: ProjectionPayloadNode[];
    slots?: Record<string, ProjectionPayloadNode[]>;
}

export type ProjectionPayloadNode =
    | { kind: 'text'; key: string; text: string }
    | { kind: 'comment'; key: string; text: string }
    | {
          kind: 'element';
          key: string;
          tag: string;
          namespace: string | null;
          attributes: Record<string, string>;
          children: ProjectionPayloadNode[];
      };

export interface TemplateProjectionSnapshot {
    ariaReferenceProfile?: CemAriaReferenceProfile;
    instanceId: string;
    producedTag: string;
    templateArtifactId: string;
    dataRevision: string;
    renderAttempt?: number;
    outputTarget: 'light-dom';
    scopePolicyStamp: string;
    hostAttributes: Record<string, string | boolean | null>;
    dataset: Record<string, string>;
    payload: unknown;
    slices: Record<string, unknown>;
    formData?: Record<string, unknown>;
    validationState: Record<string, unknown>;
    eventPayloads: Record<string, unknown>;
}

export interface TemplateProjectionInput {
    snapshot: TemplateProjectionSnapshot;
    values: Record<string, TemplateValue>;
}

/**
 * Read a declaration template's already-parsed `content` into a serializable source
 * tree. This is the only place the projection boundary touches live DOM on the way in.
 */
export function readTemplateSource(content: ParentNode): TemplateSourceNode[] {
    const nodes: TemplateSourceNode[] = [];
    for (const [index, child] of Array.from(content.childNodes).entries()) {
        const node = readSourceNode(child, `dom:${index}`);
        if (node) {
            nodes.push(node);
        }
    }
    return nodes;
}

function readSourceNode(source: Node, frame: string): TemplateSourceNode | undefined {
    const sourceMapRef: SourceMapRef = { fidelity: 'dom-canonical', frame };
    if (source.nodeType === 3) {
        return { kind: 'text', text: source.textContent ?? '', sourceMapRef };
    }
    if (source.nodeType === 8) {
        return { kind: 'comment', text: source.textContent ?? '', sourceMapRef };
    }
    if (source.nodeType !== 1) {
        return undefined;
    }

    const element = source as Element;
    if (element.localName === SCRIPT_TAG) {
        return undefined;
    }
    const childContainer =
        element.localName === 'template' && 'content' in element
            ? (element as HTMLTemplateElement).content
            : element;
    return {
        kind: 'element',
        namespace: element.namespaceURI && element.namespaceURI !== XHTML_NAMESPACE ? element.namespaceURI : null,
        tag: element.localName,
        attributes: Array.from(element.attributes).map((attribute) => ({
            name: attribute.name,
            value: attribute.value,
        })),
        children: Array.from(childContainer.childNodes)
            .map((child, index) => readSourceNode(child, `${frame}/${index}`))
            .filter((node): node is TemplateSourceNode => node !== undefined),
        sourceMapRef,
    };
}

/**
 * Pure processing-layer projection: serializable source + data snapshot → a
 * serializable render plan. No live DOM, no browser handles.
 *
 * Top-level `<attribute>` declaration nodes are dropped — they configure the produced
 * element rather than producing visible output.
 */
export function projectTemplate(source: readonly TemplateSourceNode[], input: TemplateProjectionInput): RenderPlan {
    return projectTemplateWith(source, input, projectNode, isTopLevelNonOutputNode);
}

export function renderPlanIdentity(plan: RenderPlan): RenderPlanIdentity {
    return {
        producedTag: plan.producedTag,
        instanceId: plan.instanceId,
        dataRevision: plan.dataRevision,
        templateArtifactId: plan.templateArtifactId,
        scopePolicyStamp: plan.scopePolicyStamp,
        ...(plan.ariaReferenceProfile === undefined ? {} : { ariaReferenceProfile: plan.ariaReferenceProfile }),
        outputTarget: plan.outputTarget,
        ...(plan.renderAttempt === undefined ? {} : { renderAttempt: plan.renderAttempt }),
    };
}

export function diffRenderPlansToPatchFrames(
    previous: RenderPlan | null,
    next: RenderPlan,
    options: EdgePatchOptions = {},
): PatchFrame[] {
    const batchSize = options.batchSize ?? 16;
    const transactionId = options.transactionId ?? patchTransactionId(next);
    const ops = diffRenderPlans(previous, next, options.textNodeIdsAvailable);
    const frames: PatchFrame[] = [
        {
            type: 'begin',
            transactionId,
            revision: renderPlanIdentity(next),
            renderEngineVersion: RENDER_ENGINE_VERSION,
        },
    ];

    for (let index = 0; index < ops.length; index += batchSize) {
        frames.push({
            type: 'ops',
            transactionId,
            batchIndex: index / batchSize,
            ops: ops.slice(index, index + batchSize),
        });
    }

    frames.push({ type: 'commit', transactionId, nextRenderPlan: renderPlanIdentity(next) });
    return frames;
}

export function renderPlansHaveDomChanges(previous: RenderPlan | null, next: RenderPlan): boolean {
    return diffRenderPlans(previous, next).length > 0;
}

export function edgeContentAddress(kind: EdgeContentKind, value: unknown): EdgeContentAddress {
    assertProcessingBoundaryValue(value, `${kind} content`);
    const binaries = new Map<ArrayBuffer, string>();
    const digest = stableJsonDigest(value, binaries);
    const algorithm = binaries.size ? 'stable-json-fnv1a64-binary-v2' : 'stable-json-fnv1a64-v1';
    return {
        kind,
        algorithm,
        digest,
        key: `${kind}:${algorithm}:${digest}`,
    };
}

export function assertProcessingBoundaryValue(value: unknown, label = 'processing boundary value'): void {
    const failure = findProcessingBoundaryViolation(value, label);
    if (failure) {
        throw new TypeError(failure);
    }
}

function findProcessingBoundaryViolation(value: unknown, path: string): string | null {
    if (
        value === null ||
        value === undefined ||
        typeof value === 'string' ||
        typeof value === 'number' ||
        typeof value === 'boolean'
    ) {
        return null;
    }
    if (typeof value === 'function' || typeof value === 'symbol' || typeof value === 'bigint') {
        return `${path} contains non-transport value ${typeof value}`;
    }
    if (Array.isArray(value)) {
        for (const [index, item] of value.entries()) {
            const failure = findProcessingBoundaryViolation(item, `${path}[${index}]`);
            if (failure) {
                return failure;
            }
        }
        return null;
    }
    if (value instanceof ArrayBuffer) {
        return null;
    }
    if (typeof value === 'object') {
        const prototype = Object.getPrototypeOf(value);
        if (prototype !== Object.prototype && prototype !== null) {
            const name = prototype?.constructor?.name ?? 'unknown';
            return `${path} contains non-plain object ${name}`;
        }
        for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
            const failure = findProcessingBoundaryViolation(item, `${path}.${key}`);
            if (failure) {
                return failure;
            }
        }
        return null;
    }
    return `${path} contains unsupported value`;
}

export function createEdgeRenderStateRecord(input: EdgeRenderStateInput): EdgeRenderStateRecord {
    const identity = renderPlanIdentity(input.renderPlan);
    const currentRenderPlan = edgeContentAddress('render-plan', input.renderPlan);
    const recordWithoutEtag = {
        storageModel: 'content-addressed-cache-with-revision-pointer-v1' as const,
        schemaVersion: EDGE_RENDER_STATE_VERSION,
        stateKey: input.stateKey ?? edgeRenderStateKey(identity),
        producedTag: input.renderPlan.producedTag,
        instanceId: input.renderPlan.instanceId,
        templateArtifactId: input.renderPlan.templateArtifactId,
        scopePolicyStamp: input.renderPlan.scopePolicyStamp,
        privacyPolicyStamp: input.privacyPolicyStamp,
        renderRevision: identity,
        currentTemplateArtifact:
            input.templateArtifact !== undefined
                ? edgeContentAddress('template-artifact', input.templateArtifact)
                : undefined,
        currentRenderPlan,
        currentSnapshot:
            input.sanitizedSnapshot !== undefined
                ? edgeContentAddress('sanitized-snapshot', input.sanitizedSnapshot)
                : undefined,
        currentHtml:
            input.renderedHtml !== undefined ? edgeContentAddress('rendered-html', input.renderedHtml) : undefined,
        currentStylesheets: input.stylesheetState !== undefined ? edgeContentAddress('stylesheets', input.stylesheetState) : undefined,
    };
    return {
        ...recordWithoutEtag,
        etag: edgeContentAddress('render-plan', recordWithoutEtag).digest,
    };
}

export function edgeRenderStateRevisionMatches(
    record: EdgeRenderStateRecord,
    expectedRevision: RenderRevision,
): boolean {
    return renderRevisionKey(record.renderRevision) === renderRevisionKey(expectedRevision);
}

export function readEdgeContent<T = unknown>(
    store: EdgeRenderStateStore,
    address: EdgeContentAddress,
): EdgeContentReadResult<T> {
    const value = store.getContent<T>(address);
    if (value === undefined) {
        return { ok: false, reason: 'missing-content', address };
    }
    const actual = edgeContentAddress(address.kind, value);
    if (actual.key !== address.key) {
        return { ok: false, reason: 'content-address-mismatch', expected: address, actual };
    }
    return { ok: true, address, value };
}

export function readEdgeRenderStateContents(
    store: EdgeRenderStateStore,
    record: EdgeRenderStateRecord,
    mode: RunMode = 'application',
): EdgeRenderStateContentsReadResult {
    // BR-VC-9: the edge render-state record is a data/security contract. If the
    // persisted record declares a schema version this build does not fully
    // understand (higher MINOR = unknown optional features, or a MAJOR mismatch
    // = must-understand), apply the run-mode disposition before trusting it. An
    // application/build-SSR run rejects rather than honoring/dropping unknown
    // fields from a record written by a newer engine.
    const ingest = ingestContractVersion(record.schemaVersion, EDGE_RENDER_STATE_VERSION, mode, 'edge-render-state');
    if (!ingest.accept) {
        return { ok: false, reason: 'schema-version-unsupported', record, decision: ingest.decision };
    }

    const renderPlan = readEdgeContent<RenderPlan>(store, record.currentRenderPlan);
    if (!renderPlan.ok) {
        return edgeContentFailureToRecordFailure(record, 'currentRenderPlan', renderPlan);
    }

    const contents: EdgeRenderStateContents = {
        record,
        renderPlan: renderPlan.value,
    };

    if (record.currentTemplateArtifact) {
        const templateArtifact = readEdgeContent(store, record.currentTemplateArtifact);
        if (!templateArtifact.ok) {
            return edgeContentFailureToRecordFailure(record, 'currentTemplateArtifact', templateArtifact);
        }
        contents.templateArtifact = templateArtifact.value;
    }
    if (record.currentSnapshot) {
        const sanitizedSnapshot = readEdgeContent(store, record.currentSnapshot);
        if (!sanitizedSnapshot.ok) {
            return edgeContentFailureToRecordFailure(record, 'currentSnapshot', sanitizedSnapshot);
        }
        contents.sanitizedSnapshot = sanitizedSnapshot.value;
    }
    if (record.currentHtml) {
        const renderedHtml = readEdgeContent<string>(store, record.currentHtml);
        if (!renderedHtml.ok) {
            return edgeContentFailureToRecordFailure(record, 'currentHtml', renderedHtml);
        }
        contents.renderedHtml = renderedHtml.value;
    }

    if (record.currentStylesheets) {
        const stylesheets = readEdgeContent(store, record.currentStylesheets);
        if (!stylesheets.ok) return edgeContentFailureToRecordFailure(record, 'currentStylesheets', stylesheets);
        contents.stylesheetState = stylesheets.value;
    }

    return { ok: true, contents };
}

function edgeContentFailureToRecordFailure(
    record: EdgeRenderStateRecord,
    field: EdgeRenderStateContentField,
    failure: Exclude<EdgeContentReadResult, { ok: true }>,
): EdgeRenderStateContentsReadResult {
    if (failure.reason === 'missing-content') {
        return {
            ok: false,
            reason: 'missing-content',
            record,
            field,
            address: failure.address,
        };
    }
    return {
        ok: false,
        reason: 'content-address-mismatch',
        record,
        field,
        expected: failure.expected,
        actual: failure.actual,
    };
}

export function advanceEdgeRenderState(
    store: EdgeRenderStateStore,
    input: EdgeRenderStateInput,
    options: EdgeRenderStateAdvanceOptions = {},
): EdgeRenderStateAdvanceResult {
    const stateKey = input.stateKey ?? edgeRenderStateKey(renderPlanIdentity(input.renderPlan));
    const current = store.readRecord(stateKey);
    let previousRenderPlan: RenderPlan | null = null;
    if (current) {
        const storedPreviousPlan = readEdgeContent<RenderPlan>(store, current.currentRenderPlan);
        if (!storedPreviousPlan.ok && storedPreviousPlan.reason === 'missing-content') {
            return {
                ok: false,
                reason: 'missing-render-plan',
                current,
                address: current.currentRenderPlan,
            };
        }
        if (!storedPreviousPlan.ok) {
            return {
                ok: false,
                reason: 'content-address-mismatch',
                current,
                expected: storedPreviousPlan.expected,
                actual: storedPreviousPlan.actual,
            };
        }
        const actualRevision = renderPlanIdentity(storedPreviousPlan.value);
        if (renderRevisionKey(actualRevision) !== renderRevisionKey(current.renderRevision)) {
            return {
                ok: false,
                reason: 'render-revision-mismatch',
                current,
                actual: actualRevision,
            };
        }
        previousRenderPlan = storedPreviousPlan.value;
    }
    const expectedEtag = options.expectedEtag ?? current?.etag;
    const write = store.writeRenderState({ ...input, stateKey }, expectedEtag === undefined ? {} : { expectedEtag });
    if (!write.ok) {
        return write;
    }
    return {
        ok: true,
        previousRenderPlan,
        frames: diffRenderPlansToPatchFrames(previousRenderPlan, input.renderPlan, options.patchOptions),
        record: write.record,
    };
}

export function projectAndAdvanceEdgeRenderState(
    store: EdgeRenderStateStore,
    input: EdgeProjectionAdvanceInput,
    options: EdgeRenderStateAdvanceOptions = {},
): EdgeRenderStateAdvanceResult {
    return advanceEdgeRenderState(
        store,
        {
            renderPlan: projectTemplate(input.source, input.projection),
            templateArtifact: input.source,
            sanitizedSnapshot: input.sanitizedSnapshot,
            renderedHtml: input.renderedHtml,
            privacyPolicyStamp: input.privacyPolicyStamp,
            stateKey: input.stateKey,
        },
        options,
    );
}

export class InMemoryEdgeRenderStateStore implements EdgeRenderStateStore {
    private readonly contents = new Map<string, unknown>();
    private readonly records = new Map<string, EdgeRenderStateRecord>();

    putContent(kind: EdgeContentKind, value: unknown): EdgeContentAddress {
        const address = edgeContentAddress(kind, value);
        this.contents.set(address.key, cloneStableJsonValue(value));
        return address;
    }

    getContent<T = unknown>(address: EdgeContentAddress): T | undefined {
        const value = this.contents.get(address.key);
        return value === undefined ? undefined : (cloneStableJsonValue(value) as T);
    }

    readRecord(stateKey: string): EdgeRenderStateRecord | undefined {
        const record = this.records.get(stateKey);
        return record ? (cloneStableJsonValue(record) as EdgeRenderStateRecord) : undefined;
    }

    writeRecord(record: EdgeRenderStateRecord, options: EdgeRenderStateWriteOptions = {}): EdgeRenderStateWriteResult {
        const current = this.records.get(record.stateKey);
        if (
            (options.ifAbsent === true && current !== undefined) ||
            (options.expectedEtag !== undefined && current?.etag !== options.expectedEtag)
        ) {
            return {
                ok: false,
                reason: 'etag-mismatch',
                current: current ? (cloneStableJsonValue(current) as EdgeRenderStateRecord) : undefined,
            };
        }
        const stored = cloneStableJsonValue(record) as EdgeRenderStateRecord;
        this.records.set(record.stateKey, stored);
        return { ok: true, record: cloneStableJsonValue(stored) as EdgeRenderStateRecord };
    }

    writeRenderState(
        input: EdgeRenderStateInput,
        options: EdgeRenderStateWriteOptions = {},
    ): EdgeRenderStateWriteResult {
        if (input.templateArtifact !== undefined) {
            this.putContent('template-artifact', input.templateArtifact);
        }
        this.putContent('render-plan', input.renderPlan);
        if (input.sanitizedSnapshot !== undefined) {
            this.putContent('sanitized-snapshot', input.sanitizedSnapshot);
        }
        if (input.renderedHtml !== undefined) {
            this.putContent('rendered-html', input.renderedHtml);
        }
        if (input.stylesheetState !== undefined) this.putContent('stylesheets', input.stylesheetState);
        return this.writeRecord(createEdgeRenderStateRecord(input), options);
    }
}

function projectTemplateWith(
    source: readonly TemplateSourceNode[],
    input: TemplateProjectionInput,
    project: (
        source: TemplateSourceNode,
        input: TemplateProjectionInput,
        nextRenderNodeId: () => string,
    ) => RenderPlanNode[],
    isTopLevelNonOutput: (node: TemplateSourceNode) => boolean,
): RenderPlan {
    let renderNodeSequence = 0;
    const nextRenderNodeId = (): string => {
        renderNodeSequence += 1;
        return `${input.snapshot.producedTag}-${renderNodeSequence}`;
    };

    const nodes: RenderPlanNode[] = [];
    for (const sourceNode of source) {
        if (isTopLevelNonOutput(sourceNode)) {
            continue;
        }
        nodes.push(...project(sourceNode, input, nextRenderNodeId));
    }
    const plan: RenderPlan = {
        producedTag: input.snapshot.producedTag,
        instanceId: input.snapshot.instanceId,
        templateArtifactId: input.snapshot.templateArtifactId,
        dataRevision: input.snapshot.dataRevision,
        ...(input.snapshot.renderAttempt === undefined ? {} : { renderAttempt: input.snapshot.renderAttempt }),
        outputTarget: input.snapshot.outputTarget,
        scopePolicyStamp: input.snapshot.scopePolicyStamp,
        ...(input.snapshot.ariaReferenceProfile === undefined ? {} : { ariaReferenceProfile: input.snapshot.ariaReferenceProfile }),
        nodes,
    };
    return projectSlotsInRenderPlan(plan, input.snapshot.payload);
}

function projectNode(
    source: TemplateSourceNode,
    input: TemplateProjectionInput,
    nextRenderNodeId: () => string,
    inertTemplateContent = false,
): RenderPlanNode[] {
    if (source.kind === 'text') {
        return [{
            kind: 'text',
            text: inertTemplateContent ? source.text : interpolateText(source.text, input.values),
            sourceMapRef: source.sourceMapRef,
        }];
    }
    if (source.kind === 'comment') {
        return [{ kind: 'comment', text: source.text, sourceMapRef: source.sourceMapRef }];
    }

    const attributes: RenderPlanAttribute[] = [];
    for (const attribute of source.attributes) {
        const resolved = inertTemplateContent
            ? { ...attribute }
            : resolveAttribute(attribute.name, attribute.value, input.values);
        if (resolved) {
            attributes.push(resolved);
        }
    }

    return [
        {
            kind: 'element',
            namespace: source.namespace,
            tag: source.tag,
            attributes,
            renderNodeId: nextRenderNodeId(),
            // A nested template belongs to its eventual consumer. Outer bindings
            // must not evaluate either its source text or its descendant attributes.
            children: source.children.flatMap((child) => projectNode(
                child, input, nextRenderNodeId, inertTemplateContent || isHtmlTemplate(source),
            )),
            sourceMapRef: source.sourceMapRef,
        },
    ];
}

function isHtmlTemplate(node: { tag: string; namespace: string | null }): boolean {
    return node.tag === 'template' && (node.namespace === null || node.namespace === XHTML_NAMESPACE);
}

function isHtmlStyle(node: { tag: string; namespace: string | null }): boolean {
    return node.tag === STYLE_TAG && (node.namespace === null || node.namespace === XHTML_NAMESPACE);
}

/**
 * Pure render-plan lowering for declarative slots. It replaces rendered `<slot>`
 * elements with serialized payload nodes assigned to that slot, or with the
 * slot's already-rendered fallback children when no payload is assigned.
 */
export function projectSlotsInRenderPlan(plan: RenderPlan, payload: unknown): RenderPlan {
    const slotPayload = coerceProjectionPayload(payload);
    if (!slotPayload) {
        return plan;
    }
    return {
        ...plan,
        nodes: projectSlotNodes(plan.nodes, slotPayload),
    };
}

/**
 * Stamp a render plan with a generated scope identity and rewrite template-local
 * `<style>` nodes so light-DOM rendering gets the same containment model in the
 * browser, SSR, and edge render paths.
 */
export function scopeRenderPlan(
    plan: RenderPlan,
    scopeUid: string,
    options: ScopeRenderPlanOptions = {},
): ScopedRenderPlanResult {
    const diagnostics: ScopedCssRewriteDiagnostic[] = [];
    const payloadStyles = options.payloadStylesInstalled ? [] : collectPayloadStyles(options.payload);
    const planNodes = stripPayloadStyleNodes(plan.nodes);
    return {
        renderPlan: {
            ...plan,
            nodes: scopeRenderNodes(
                [...payloadStyles, ...planNodes],
                plan.producedTag,
                scopeUid,
                diagnostics,
                true,
                false,
            ),
        },
        diagnostics,
    };
}

export function scopeCssText(css: string, scopeUid: string, options: ScopeCssTextOptions = {}): ScopedCssRewriteResult {
    const diagnostics: ScopedCssRewriteDiagnostic[] = [];
    let scoped = css;

    scoped = scoped.replace(/@import\b[^;]*;?/gi, (statement) => {
        diagnostics.push({
            code: 'cem.scoped_css.import_unsupported',
            severity: 'warning',
            message: `scoped CSS suppresses unsupported @import statement: ${statement.trim()}`,
        });
        return '';
    });

    for (const atRule of UNSUPPORTED_SCOPED_CSS_AT_RULES) {
        const before = scoped;
        scoped = stripUnsupportedAtRule(scoped, atRule);
        if (scoped !== before) {
            diagnostics.push({
                code:
                    atRule === 'scope'
                        ? 'cem.scoped_css.authored_scope_unsupported'
                        : 'cem.scoped_css.global_construct_unsupported',
                severity: 'warning',
                message:
                    atRule === 'scope'
                        ? 'scoped CSS suppresses authored outer @scope because CEM owns the component boundary'
                        : `scoped CSS suppresses unsupported global @${atRule} construct`,
            });
        }
    }

    const beforeLayers = scoped;
    scoped = stripUnsupportedAtRule(scoped, 'layer');
    if (scoped !== beforeLayers) {
        diagnostics.push({
            code: 'cem.scoped_css.layer_unsupported',
            severity: 'warning',
            message: 'scoped library CSS suppresses authored cascade layers',
        });
    }

    const keyframeRenames = new Map<string, string>();
    scoped = scoped.replace(KEYFRAMES_AT_RULE, (_statement: string, vendor: string | undefined, name: string) => {
        const scopedName = `${name}-${cssIdentifier(scopeUid)}`;
        keyframeRenames.set(name, scopedName);
        return `@${vendor ?? ''}keyframes ${scopedName}`;
    });
    scoped = rewriteAnimationReferences(scoped, keyframeRenames);

    let globalAliasDiagnostic = false;
    scoped = scoped
        .replace(/:host\(([^)]*)\)/g, options.instance ? ':scope$1' : ':where(:scope)$1')
        .replace(/:host(?![-_A-Za-z0-9])/g, options.instance ? ':scope' : ':where(:scope)')
        .replace(/:global\(([^)]*)\)/g, (_match, selector: string) => {
            globalAliasDiagnostic = true;
            return `${options.instance ? ':scope' : ':where(:scope)'}${selector}`;
        })
        .replace(/:global(?![-_A-Za-z0-9])/g, () => {
            globalAliasDiagnostic = true;
            return options.instance ? ':scope' : ':where(:scope)';
        })
        .replace(/:root(?![-_A-Za-z0-9])/g, () => {
            globalAliasDiagnostic = true;
            return options.instance ? ':scope' : ':where(:scope)';
        });

    if (globalAliasDiagnostic) {
        diagnostics.push({
            code: 'cem.scoped_css.global_alias',
            severity: 'warning',
            message: 'scoped CSS treats :global and :root as :host aliases',
        });
    }

    const validated = rewriteManagedRuleList(scoped, options.instance === true, diagnostics).trim();
    const prelude = options.scopeRootSelector === undefined
        ? `@scope to (\n${indentCss(CEM_SCOPE_LOWER_LIMIT)}\n)`
        : `@scope (\n    ${options.scopeRootSelector}\n) to (\n${indentCss(CEM_SCOPE_LOWER_LIMIT)}\n)`;
    return {
        css: validated.length > 0 ? `${prelude} {\n${indentCss(validated)}\n}` : '',
        diagnostics,
    };
}

/**
 * Normalize the optional public declaration style scope without involving DOM
 * or registration side effects. A present scope is exactly one ASCII policy
 * identifier beginning with a letter.
 */
export function resolveDeclarationStyleScope(present: boolean, value: string | null): DeclarationStyleScopeResult {
    if (!present) {
        return { scope: null, valid: true };
    }
    const scope = value?.trim() ?? '';
    return /^[A-Za-z][A-Za-z0-9_-]*$/.test(scope) ? { scope, valid: true } : { scope: null, valid: false };
}

/**
 * Resolve every static declaration stylesheet through the presence-based
 * private/shared matrix. Invalid explicit styles never change how valid bare
 * styles resolve.
 */
export function resolveDeclarationStylesheetScopes(
    declarationScope: string | null,
    stylesheetScopes: readonly (string | null)[],
): DeclarationStylesheetScopeResolution[] {
    const hasMatchingExplicitScope =
        declarationScope !== null &&
        stylesheetScopes.some((scope) => scope !== null && scope.trim() === declarationScope);

    return stylesheetScopes.map((scope) => {
        if (scope !== null) {
            const normalized = scope.trim();
            return declarationScope !== null && normalized === declarationScope
                ? { kind: 'shared', scope: declarationScope }
                : { kind: 'invalid', scope: normalized };
        }
        return declarationScope !== null && !hasMatchingExplicitScope
            ? { kind: 'shared', scope: declarationScope }
            : { kind: 'private', scope: null };
    });
}

export function validateRenderPlanGeneratedIds(plan: RenderPlan): GeneratedRenderPlanIdDiagnostic[] {
    const diagnostics: GeneratedRenderPlanIdDiagnostic[] = [];
    const renderNodeIds = new Map<string, string>();
    const stylesheetIds = new Map<string, string>();

    const visit = (node: RenderPlanNode, path: string): void => {
        if (node.kind !== 'element') {
            if (node.renderNodeId) {
                recordGeneratedRenderPlanId(renderNodeIds, diagnostics, {
                    kind: 'render-node', id: node.renderNodeId, path,
                    code: 'cem.render_plan.generated_render_node_id_duplicate',
                    label: 'render-node ID',
                });
            }
            return;
        }
        recordGeneratedRenderPlanId(renderNodeIds, diagnostics, {
            kind: 'render-node',
            id: node.renderNodeId,
            path,
            code: 'cem.render_plan.generated_render_node_id_duplicate',
            label: 'render-node ID',
        });
        if (isHtmlStyle(node)) {
            recordGeneratedRenderPlanId(stylesheetIds, diagnostics, {
                kind: 'stylesheet',
                id: node.renderNodeId,
                path,
                code: 'cem.render_plan.generated_stylesheet_id_duplicate',
                label: 'stylesheet ID',
            });
        }
        node.children.forEach((child, index) => visit(child, `${path}.${index}`));
    };

    plan.nodes.forEach((node, index) => visit(node, String(index)));
    return diagnostics;
}

function recordGeneratedRenderPlanId(
    seen: Map<string, string>,
    diagnostics: GeneratedRenderPlanIdDiagnostic[],
    input: {
        kind: GeneratedRenderPlanIdKind;
        id: string;
        path: string;
        code: string;
        label: string;
    },
): void {
    const firstPath = seen.get(input.id);
    if (firstPath !== undefined) {
        diagnostics.push({
            code: input.code,
            severity: 'warning',
            kind: input.kind,
            id: input.id,
            firstPath,
            duplicatePath: input.path,
            message: `generated ${input.label} \`${input.id}\` is duplicated in render-plan paths ${firstPath} and ${input.path}`,
        });
        return;
    }
    seen.set(input.id, input.path);
}

function projectSlotNodes(nodes: readonly RenderPlanNode[], payload: ProjectionPayload): RenderPlanNode[] {
    const out: RenderPlanNode[] = [];
    for (const node of nodes) {
        if (node.kind !== 'element' || isHtmlTemplate(node)) {
            out.push(node);
            continue;
        }
        if (node.tag === 'slot') {
            const name = node.attributes.find((attribute) => attribute.name === 'name')?.value ?? '';
            const projected = collectProjectedSlotPayload(payload, name);
            out.push(...(projected.length > 0 ? projected : node.children));
            continue;
        }
        out.push({
            ...node,
            children: projectSlotNodes(node.children, payload),
        });
    }
    return out;
}

function collectProjectedSlotPayload(payload: ProjectionPayload, name: string): RenderPlanNode[] {
    const projected: RenderPlanNode[] = [];
    for (const node of payload.slots?.[name] ?? []) {
        if (node.kind === 'element' && isHtmlStyle(node)) {
            continue;
        }
        projected.push(payloadNodeToRenderNode(node, name, true));
    }
    return projected;
}

function payloadNodeToRenderNode(node: ProjectionPayloadNode, slotName?: string, projectedRoot = false): RenderPlanNode {
    if (node.kind === 'text') {
        return { kind: 'text', text: node.text };
    }
    if (node.kind === 'comment') {
        return { kind: 'comment', text: node.text };
    }
    return {
        kind: 'element',
        namespace: node.namespace,
        tag: node.tag,
        attributes: Object.entries({
            ...node.attributes,
            ...(projectedRoot ? { slot: slotName ?? '' } : {}),
        }).map(([name, value]) => ({ name, value })),
        renderNodeId: `payload-${node.key}`,
        children: node.children.map((child) => payloadNodeToRenderNode(child)),
    };
}

function coerceProjectionPayload(payload: unknown): ProjectionPayload | null {
    if (!payload || typeof payload !== 'object') {
        return null;
    }
    const { nodes, slots } = payload as ProjectionPayload;
    if ((!nodes || !Array.isArray(nodes)) && (!slots || typeof slots !== 'object')) {
        return null;
    }
    return {
        ...(Array.isArray(nodes) ? { nodes } : {}),
        ...(slots && typeof slots === 'object' ? { slots } : {}),
    };
}

/** Extract authored CSS text only; native adoption owns CSS parsing. */
export function payloadStylesheetSources(payload: unknown): Array<{ css: string; scope: null }> {
    return collectPayloadStyles(payload).flatMap(node => node.kind === 'element' ? [{
        css: node.children.map(child => child.kind === 'text' ? child.text
            : child.kind === 'comment' ? `/*${child.text}*/` : '').join(''), scope: null,
    }] : []);
}

function collectPayloadStyles(payload: unknown): RenderPlanNode[] {
    const projection = coerceProjectionPayload(payload);
    if (!projection?.nodes) {
        return [];
    }
    const styles: RenderPlanNode[] = [];
    const visit = (nodes: readonly ProjectionPayloadNode[]): void => {
        for (const node of nodes) {
            if (node.kind !== 'element' || isHtmlTemplate(node)) {
                continue;
            }
            if (isHtmlStyle(node)) {
                styles.push({
                    kind: 'element',
                    namespace: null,
                    tag: STYLE_TAG,
                    attributes: [],
                    renderNodeId: `${PAYLOAD_STYLESHEET_RENDER_NODE_ID_PREFIX}${node.key}`,
                    children: node.children.flatMap((child): RenderPlanNode[] => {
                        if (child.kind === 'text') {
                            return [{ kind: 'text', text: child.text }];
                        }
                        if (child.kind === 'comment') {
                            return [{ kind: 'comment', text: child.text }];
                        }
                        return [];
                    }),
                });
                continue;
            }
            visit(node.children);
        }
    };
    visit(projection.nodes);
    return styles;
}

function stripPayloadStyleNodes(nodes: readonly RenderPlanNode[]): RenderPlanNode[] {
    const stripped: RenderPlanNode[] = [];
    for (const node of nodes) {
        if (node.kind !== 'element') {
            stripped.push(node);
            continue;
        }
        if (isHtmlStyle(node) && isPayloadRenderNode(node)) {
            continue;
        }
        stripped.push({
            ...node,
            children: isHtmlTemplate(node) ? node.children : stripPayloadStyleNodes(node.children),
        });
    }
    return stripped;
}

function scopeRenderNodes(
    nodes: readonly RenderPlanNode[],
    producedTag: string,
    scopeUid: string,
    diagnostics: ScopedCssRewriteDiagnostic[],
    stampScope: boolean,
    inertTemplateContent: boolean,
): RenderPlanNode[] {
    return nodes.map((node) => {
        if (node.kind !== 'element') {
            return node;
        }

        if (isHtmlStyle(node) && !inertTemplateContent) {
            const payload = isPayloadRenderNode(node);
            const rewritten = scopeStyleNode(
                node,
                payload ? `${scopeUid}-${node.renderNodeId}` : scopeUid,
                payload ? { instance: true } : { scopeRootSelector: producedTag },
            );
            diagnostics.push(...rewritten.diagnostics);
            return {
                ...node,
                attributes: node.attributes,
                children: [
                    {
                        kind: 'text',
                        text: rewritten.css,
                        sourceMapRef: firstTextSourceMapRef(node.children) ?? node.sourceMapRef,
                    },
                ],
            };
        }

        return {
            ...node,
            attributes: stampScope
                ? withRenderPlanAttribute(node.attributes, DATA_CEM_RENDER_SCOPE_ATTR, scopeUid)
                : node.attributes,
            children: scopeRenderNodes(
                node.children,
                producedTag,
                scopeUid,
                diagnostics,
                false,
                inertTemplateContent || isHtmlTemplate(node),
            ),
        };
    });
}

function scopeStyleNode(
    node: Extract<RenderPlanNode, { kind: 'element' }>,
    scopeUid: string,
    options: ScopeCssTextOptions,
): ScopedCssRewriteResult {
    const css = node.children
        .map((child) => {
            if (child.kind === 'text') {
                return child.text;
            }
            return child.kind === 'comment' ? `/*${child.text}*/` : '';
        })
        .join('');
    return scopeCssText(css, scopeUid, options);
}

function isPayloadRenderNode(node: RenderPlanNode): boolean {
    return node.kind === 'element' && (
        node.renderNodeId.startsWith(PAYLOAD_RENDER_NODE_ID_PREFIX)
        || node.renderNodeId.startsWith(PAYLOAD_STYLESHEET_RENDER_NODE_ID_PREFIX)
    );
}

function firstTextSourceMapRef(nodes: readonly RenderPlanNode[]): SourceMapRef | undefined {
    for (const node of nodes) {
        if ((node.kind === 'text' || node.kind === 'comment') && node.sourceMapRef) {
            return node.sourceMapRef;
        }
    }
    return undefined;
}

function withRenderPlanAttribute(
    attributes: readonly RenderPlanAttribute[],
    name: string,
    value: string,
): RenderPlanAttribute[] {
    let replaced = false;
    const next = attributes.map((attribute) => {
        if (attribute.name !== name) {
            return attribute;
        }
        replaced = true;
        return { name, value };
    });
    return replaced ? next : [...next, { name, value }];
}

type CssSpecificity = readonly [ids: number, classes: number, types: number];

function rewriteManagedRuleList(
    css: string,
    instance: boolean,
    diagnostics: ScopedCssRewriteDiagnostic[],
): string {
    let output = '';
    let cursor = 0;
    while (cursor < css.length) {
        const delimiter = nextCssRuleDelimiter(css, cursor);
        if (!delimiter) {
            output += css.slice(cursor);
            break;
        }
        if (delimiter.char === ';') {
            output += css.slice(cursor, delimiter.index + 1);
            cursor = delimiter.index + 1;
            continue;
        }

        const blockEnd = matchingBraceIndex(css, delimiter.index);
        if (blockEnd < 0) {
            output += css.slice(cursor);
            break;
        }
        const rawPrelude = css.slice(cursor, delimiter.index);
        const leading = rawPrelude.match(/^(?:(?:\s+)|(?:\/\*[\s\S]*?\*\/))*/)?.[0] ?? '';
        const prelude = rawPrelude.slice(leading.length).trim();
        const body = css.slice(delimiter.index + 1, blockEnd);
        if (prelude.startsWith('@')) {
            const atRule = /^@(-webkit-)?([\w-]+)/i.exec(prelude)?.[2]?.toLowerCase() ?? '';
            const grouping = new Set(['media', 'supports', 'container', 'document', 'starting-style']);
            const rewrittenBody = grouping.has(atRule)
                ? rewriteManagedRuleList(body, instance, diagnostics)
                : body;
            output += `${leading}${prelude} {${rewrittenBody}}`;
            cursor = blockEnd + 1;
            continue;
        }

        const selectors = splitCssSelectorList(prelude)
            .map((selector) => selector.trim())
            .filter((selector) => selector.length > 0)
            .filter((selector) => managedSelectorAllowed(selector, instance, diagnostics))
            .map((selector) => prefixInstanceSelector(selector, instance));
        if (selectors.length > 0) {
            output += `${leading}${selectors.join(', ')} {${stripImportantDeclarations(body, diagnostics)}}`;
        } else {
            output += leading;
        }
        cursor = blockEnd + 1;
    }
    return output;
}

function nextCssRuleDelimiter(css: string, start: number): { index: number; char: '{' | ';' } | null {
    let quote: string | null = null;
    let comment = false;
    let parentheses = 0;
    let brackets = 0;
    for (let index = start; index < css.length; index += 1) {
        const char = css[index];
        const next = css[index + 1];
        if (comment) {
            if (char === '*' && next === '/') {
                comment = false;
                index += 1;
            }
            continue;
        }
        if (quote) {
            if (char === '\\') {
                index += 1;
            } else if (char === quote) {
                quote = null;
            }
            continue;
        }
        if (char === '/' && next === '*') {
            comment = true;
            index += 1;
            continue;
        }
        if (char === '"' || char === "'") {
            quote = char;
            continue;
        }
        if (char === '(') parentheses += 1;
        else if (char === ')') parentheses = Math.max(0, parentheses - 1);
        else if (char === '[') brackets += 1;
        else if (char === ']') brackets = Math.max(0, brackets - 1);
        else if (parentheses === 0 && brackets === 0 && (char === '{' || char === ';')) {
            return { index, char };
        }
    }
    return null;
}

function splitCssSelectorList(selectorList: string): string[] {
    const selectors: string[] = [];
    let start = 0;
    let quote: string | null = null;
    let parentheses = 0;
    let brackets = 0;
    for (let index = 0; index < selectorList.length; index += 1) {
        const char = selectorList[index];
        if (quote) {
            if (char === '\\') index += 1;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '"' || char === "'") {
            quote = char;
        } else if (char === '(') {
            parentheses += 1;
        } else if (char === ')') {
            parentheses = Math.max(0, parentheses - 1);
        } else if (char === '[') {
            brackets += 1;
        } else if (char === ']') {
            brackets = Math.max(0, brackets - 1);
        } else if (char === ',' && parentheses === 0 && brackets === 0) {
            selectors.push(selectorList.slice(start, index));
            start = index + 1;
        }
    }
    selectors.push(selectorList.slice(start));
    return selectors;
}

function managedSelectorAllowed(
    selector: string,
    instance: boolean,
    diagnostics: ScopedCssRewriteDiagnostic[],
): boolean {
    if (selectorContainsId(selector)) {
        diagnostics.push({
            code: 'cem.scoped_css.id_selector_unsupported',
            severity: 'warning',
            message: `scoped library CSS suppresses ID selector \`${selector}\``,
        });
        return false;
    }
    if (selectorManufacturesSpecificity(selector)) {
        diagnostics.push({
            code: 'cem.scoped_css.manufactured_specificity_unsupported',
            severity: 'warning',
            message: `scoped library CSS suppresses repeated specificity token in \`${selector}\``,
        });
        return false;
    }
    const specificity = selectorSpecificity(selector);
    if (!instance && compareSpecificity(specificity, [0, 2, 1]) > 0) {
        diagnostics.push({
            code: 'cem.scoped_css.specificity_unsupported',
            severity: 'warning',
            message: `scoped library selector \`${selector}\` exceeds the 0-2-1 specificity ceiling`,
        });
        return false;
    }
    return true;
}

function prefixInstanceSelector(selector: string, instance: boolean): string {
    if (!instance || /^:scope(?![-_A-Za-z0-9])/.test(selector)) {
        return selector;
    }
    return `:scope ${selector}`;
}

function stripImportantDeclarations(
    body: string,
    diagnostics: ScopedCssRewriteDiagnostic[],
): string {
    let found = false;
    const rewritten = body.replace(
        /(^|;)\s*[-_A-Za-z][-_A-Za-z0-9]*\s*:[^;{}]*!\s*important\s*;?/gi,
        (_declaration, separator: string) => {
            found = true;
            return separator;
        },
    );
    if (found) {
        diagnostics.push({
            code: 'cem.scoped_css.important_unsupported',
            severity: 'warning',
            message: 'scoped library CSS suppresses declarations that use !important',
        });
    }
    return rewritten;
}

function selectorContainsId(selector: string): boolean {
    let quote: string | null = null;
    let bracketDepth = 0;
    for (let index = 0; index < selector.length; index += 1) {
        const char = selector[index];
        if (quote) {
            if (char === '\\') index += 1;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '"' || char === "'") quote = char;
        else if (char === '[') bracketDepth += 1;
        else if (char === ']') bracketDepth = Math.max(0, bracketDepth - 1);
        else if (char === '#' && bracketDepth === 0 && /[-_A-Za-z]/.test(selector[index + 1] ?? '')) return true;
    }
    return false;
}

function selectorManufacturesSpecificity(selector: string): boolean {
    const compounds = selector.split(/\s+|[>+~]/);
    for (const compound of compounds) {
        const tokens = compound.match(/\.[-_A-Za-z][-_A-Za-z0-9]*|\[[^\]]+\]/g) ?? [];
        if (new Set(tokens).size !== tokens.length) {
            return true;
        }
    }
    return false;
}

function selectorSpecificity(selector: string): CssSpecificity {
    let ids = 0;
    let classes = 0;
    let types = 0;
    let expectsType = true;
    for (let index = 0; index < selector.length; index += 1) {
        const char = selector[index];
        if (/\s|[>+~]/.test(char)) {
            expectsType = true;
            continue;
        }
        if (char === '*') {
            expectsType = false;
            continue;
        }
        if (char === '#') {
            ids += 1;
            index = consumeCssIdentifier(selector, index + 1) - 1;
            expectsType = false;
            continue;
        }
        if (char === '.') {
            classes += 1;
            index = consumeCssIdentifier(selector, index + 1) - 1;
            expectsType = false;
            continue;
        }
        if (char === '[') {
            classes += 1;
            index = matchingDelimiterIndex(selector, index, '[', ']');
            expectsType = false;
            continue;
        }
        if (char === ':') {
            const pseudoElement = selector[index + 1] === ':';
            const nameStart = index + (pseudoElement ? 2 : 1);
            const nameEnd = consumeCssIdentifier(selector, nameStart);
            const name = selector.slice(nameStart, nameEnd).toLowerCase();
            const functionStart = selector[nameEnd] === '(' ? nameEnd : -1;
            if (pseudoElement) {
                types += 1;
            } else if (name !== 'where' && !['is', 'not', 'has'].includes(name)) {
                classes += 1;
            }
            if (functionStart >= 0) {
                const functionEnd = matchingDelimiterIndex(selector, functionStart, '(', ')');
                if (name !== 'where' && ['is', 'not', 'has'].includes(name)) {
                    const nested = maxSelectorListSpecificity(selector.slice(functionStart + 1, functionEnd));
                    ids += nested[0];
                    classes += nested[1];
                    types += nested[2];
                }
                index = functionEnd;
            } else {
                index = nameEnd - 1;
            }
            expectsType = false;
            continue;
        }
        if (expectsType && /[-_A-Za-z]/.test(char)) {
            types += 1;
            index = consumeCssIdentifier(selector, index) - 1;
            expectsType = false;
            continue;
        }
        expectsType = false;
    }
    return [ids, classes, types];
}

function maxSelectorListSpecificity(selectorList: string): CssSpecificity {
    return splitCssSelectorList(selectorList)
        .map(selectorSpecificity)
        .reduce<CssSpecificity>((maximum, current) => compareSpecificity(current, maximum) > 0 ? current : maximum, [0, 0, 0]);
}

function compareSpecificity(left: CssSpecificity, right: CssSpecificity): number {
    return left[0] - right[0] || left[1] - right[1] || left[2] - right[2];
}

function consumeCssIdentifier(value: string, start: number): number {
    let index = start;
    while (index < value.length && /[-_A-Za-z0-9]/.test(value[index])) index += 1;
    return index;
}

function matchingDelimiterIndex(value: string, openIndex: number, open: string, close: string): number {
    let depth = 0;
    let quote: string | null = null;
    for (let index = openIndex; index < value.length; index += 1) {
        const char = value[index];
        if (quote) {
            if (char === '\\') index += 1;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '"' || char === "'") quote = char;
        else if (char === open) depth += 1;
        else if (char === close) {
            depth -= 1;
            if (depth === 0) return index;
        }
    }
    return value.length - 1;
}

function rewriteAnimationReferences(css: string, renames: ReadonlyMap<string, string>): string {
    if (renames.size === 0) {
        return css;
    }
    return css
        .replace(
            /((?:-webkit-)?animation-name\s*:\s*)([^;{}]+)/gi,
            (_match, prefix: string, value: string) => `${prefix}${replaceCssValueNames(value, renames)}`,
        )
        .replace(
            /((?:-webkit-)?animation\s*:\s*)([^;{}]+)/gi,
            (_match, prefix: string, value: string) => `${prefix}${replaceCssValueNames(value, renames)}`,
        );
}

function replaceCssValueNames(value: string, renames: ReadonlyMap<string, string>): string {
    let rewritten = value;
    for (const [name, scopedName] of renames) {
        rewritten = rewritten.replace(
            new RegExp(`(^|[^-_A-Za-z0-9])(${escapeRegExp(name)})(?=$|[^-_A-Za-z0-9])`, 'g'),
            (_match, prefix: string) => `${prefix}${scopedName}`,
        );
    }
    return rewritten;
}

function stripUnsupportedAtRule(css: string, atRule: string): string {
    if (atRule === 'namespace') {
        return css.replace(/@namespace\b[^;]*;?/gi, '');
    }

    const atRulePattern = new RegExp(`@${escapeRegExp(atRule)}\\b`, 'gi');
    let output = '';
    let cursor = 0;
    let match: RegExpExecArray | null;
    while ((match = atRulePattern.exec(css)) !== null) {
        output += css.slice(cursor, match.index);
        const blockStart = css.indexOf('{', atRulePattern.lastIndex);
        const statementEnd = css.indexOf(';', atRulePattern.lastIndex);
        if (blockStart < 0 || (statementEnd >= 0 && statementEnd < blockStart)) {
            cursor = statementEnd >= 0 ? statementEnd + 1 : css.length;
            atRulePattern.lastIndex = cursor;
            continue;
        }
        const blockEnd = matchingBraceIndex(css, blockStart);
        cursor = blockEnd >= 0 ? blockEnd + 1 : css.length;
        atRulePattern.lastIndex = cursor;
    }
    return output + css.slice(cursor);
}

function matchingBraceIndex(css: string, openIndex: number): number {
    let depth = 0;
    let quote: string | null = null;
    let comment = false;
    for (let index = openIndex; index < css.length; index += 1) {
        const char = css[index];
        const next = css[index + 1];
        if (comment) {
            if (char === '*' && next === '/') {
                comment = false;
                index += 1;
            }
            continue;
        }
        if (quote) {
            if (char === '\\') index += 1;
            else if (char === quote) quote = null;
            continue;
        }
        if (char === '/' && next === '*') {
            comment = true;
            index += 1;
            continue;
        }
        if (char === '"' || char === "'") {
            quote = char;
            continue;
        }
        if (char === '{') {
            depth += 1;
        } else if (char === '}') {
            depth -= 1;
            if (depth === 0) {
                return index;
            }
        }
    }
    return -1;
}

function indentCss(css: string): string {
    return css
        .split(/\r?\n/)
        .map((line) => (line.length > 0 ? `    ${line}` : ''))
        .join('\n');
}

function cssIdentifier(value: string): string {
    const sanitized = value
        .toLowerCase()
        .replace(/[^-_a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    return sanitized.length > 0 ? sanitized : 'scope';
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Materialize a render plan into a live light-DOM fragment. UI-adapter side: this is the
 * only place the projection boundary touches live DOM on the way out.
 */
function checkpointProjectionOrigin(plan: RenderPlanIdentity): CheckpointRenderProjection['origin'] {
    return { instanceId: plan.instanceId, templateArtifactId: plan.templateArtifactId, dataRevision: plan.dataRevision, scopePolicyStamp: plan.scopePolicyStamp };
}
/** Copy only committed renderer records into the named checkpoint transport.
 * Live nodes are checked against private witnesses; their content is never imported as source. */
function checkpointRenderedChildProjection(template: Element): CheckpointRenderProjection | undefined {
    let count = 0, valid = true, bytes = 0;
    const entries: CheckpointRenderProjection['entries'] = [];
    const nativeArtifacts: NonNullable<CheckpointRenderProjection['nativeArtifacts']> = [];
    const artifacts = new Map<ArrayBuffer, number>(), byHash = new Map<string, { artifact: ArrayBuffer; index: number }>(), checked = new Map<ArrayBuffer, boolean>();
    const nativeIndex = (value: NativeCemValue): { artifact: number; index: number } | undefined => {
        let artifact = artifacts.get(value.artifact);
        if (artifact === undefined) {
            const previous = byHash.get(value.contentHash);
            if (previous) {
                if (!sameCheckpointBytes(previous.artifact, value.artifact)) { valid = false; return; }
                artifact = previous.index;
            } else {
                bytes += value.artifact.byteLength;
                if (bytes > 256 * 1024 || nativeArtifacts.length >= 64) { valid = false; return; }
                artifact = nativeArtifacts.length;
                let binary = ''; for (const byte of new Uint8Array(value.artifact)) binary += String.fromCharCode(byte);
                nativeArtifacts.push({ contentHash: value.contentHash, base64: btoa(binary) });
                byHash.set(value.contentHash, { artifact: value.artifact, index: artifact });
            }
            artifacts.set(value.artifact, artifact);
        }
        return { artifact, index: value.index };
    };
    const visit = (parent: Element, depth: number): void => {
        const record = renderedChildren.get(parent), container = renderPlanElementChildContainer(parent);
        if (!valid || !record?.owner || depth > 64 || record.nodes.length !== container.childNodes.length) { valid = false; return; }
        for (const [index, node] of record.nodes.entries()) {
            if (++count > 4096 || node !== container.childNodes[index]) { valid = false; return; }
            const id = (node as Node & { cemRenderNodeId?: string }).cemRenderNodeId;
            if (!id) { valid = false; return; }
            const boundary = renderedDynamicBoundaries.get(node);
            if (boundary) {
                if (node.nodeType !== 8 || node.textContent !== `cem-${boundary.kind}:${boundary.id}` || id !== `${boundary.id}:${boundary.kind}`) { valid = false; return; }
                entries.push({ kind: boundary.kind === 'start' ? 'range-start' : 'range-end', nodeId: id, rangeId: boundary.id }); continue;
            }
            if (node.nodeType !== 1) {
                const text = renderedTextValues.get(node);
                if (text === undefined || node.textContent !== text) { valid = false; return; }
                bytes += id.length + text.length;
                entries.push({ kind: node.nodeType === 3 ? 'text' : 'comment', nodeId: id, text }); continue;
            }
            const element = node as Element, attributes = renderedAttributeValues.get(element);
            const native = checkpointRenderedNativeAttributeBindings(element, checked);
            if (!attributes || !native || native.some(binding => !attributes.has(binding.name)) || element.getAttribute(RENDER_NODE_ID_ATTR) !== id
                || [...attributes].some(([name, value]) => element.getAttribute(name) !== value)
                || [...element.attributes].some(attribute => !attributes.has(attribute.name)
                    && ![RENDER_NODE_ID_ATTR, TEMPLATE_ARTIFACT_ID_ATTR, DATA_REVISION_ATTR, SOURCE_FIDELITY_ATTR, SOURCE_FRAME_ATTR].includes(attribute.name))) { valid = false; return; }
            if ([...attributes].some(([name,value]) => name.toLowerCase() === 'type' && ['password','file'].includes(value.toLowerCase())
                || name.toLowerCase() === 'autocomplete' && value.toLowerCase().split(/\s+/).some(token => ['current-password','new-password','one-time-code'].includes(token)))) { valid = false; return; }
            bytes += id.length + element.localName.length + [...attributes].reduce((sum, [name,value]) => sum + name.length + value.length, 0);
            entries.push({ kind: 'element', nodeId: id, namespace: element.namespaceURI, tag: element.localName,
                attributes: [...attributes].map(([name,value]) => {
                    const binding = native.find(binding => binding.name === name);
                    return { name,value, ...(binding ? { nativeValue: nativeIndex(binding.value) } : {}) };
                }) });
            visit(element, depth + 1); entries.push({ kind: 'end' });
        }
    };
    visit(template, 0);
    const origin = renderedChildren.get(template)?.origin;
    return valid && origin && entries.length <= 4096 && bytes <= 256 * 1024 ? { version: 'cem-render-projection/1', origin: { ...origin }, entries, ...(nativeArtifacts.length ? { nativeArtifacts } : {}) } : undefined;
}
export function checkpointRenderedTemplateProjection(template: HTMLTemplateElement): CheckpointRenderProjection | undefined {
    return checkpointRenderedChildProjection(template);
}
/** Private native witnesses, never a recapture of authored or mutated option DOM. */
export function checkpointRenderedDatalistOrigin(target: HTMLDataListElement): CheckpointRenderProjection['origin'] | undefined {
    const attributes = renderedAttributeValues.get(target), projection = checkpointRenderedChildProjection(target);
    const nodeId = (target as Element & { cemRenderNodeId?: string }).cemRenderNodeId;
    if (!projection || projection.nativeArtifacts?.length || !attributes || !nodeId || renderedNativeAttributeBindings(target).length || target.getAttribute(RENDER_NODE_ID_ATTR) !== nodeId
        || [...attributes].some(([name, value]) => target.getAttribute(name) !== value)
        || [...target.attributes].some(attribute => !attributes.has(attribute.name)
            && !['id', RENDER_NODE_ID_ATTR, TEMPLATE_ARTIFACT_ID_ATTR, DATA_REVISION_ATTR, SOURCE_FIDELITY_ATTR, SOURCE_FRAME_ATTR].includes(attribute.name))) return undefined;
    return projection.origin;
}
export function renderedTemplateCheckpointKey(template: HTMLTemplateElement): string | undefined {
    const projection = checkpointRenderedTemplateProjection(template);
    return projection && JSON.stringify(projection);
}
/** Materialize derived template output while retaining native attribute capsules.
 * This copies browser projection, never recaptures instance data or invents native authority.
 */
export function materializeRenderedTemplate(template: HTMLTemplateElement): DocumentFragment {
    const fragment = template.ownerDocument.importNode(template.content, true);
    const copy = (source: Node, target: Node): void => {
        (target as Node & { cemRenderNodeId?: string }).cemRenderNodeId = (source as Node & { cemRenderNodeId?: string }).cemRenderNodeId;
        const boundary = renderedDynamicBoundaries.get(source); if (boundary) renderedDynamicBoundaries.set(target, { ...boundary });
        const text = renderedTextValues.get(source); if (text !== undefined) renderedTextValues.set(target, text);
        if (source.nodeType === 1 && target.nodeType === 1) {
            const original = source as Element, element = target as Element;
            const identity = checkpointNodeIdentities.get(original); if (identity && checkpointRenderedNodeIdentity(original)) checkpointNodeIdentities.set(element, { ...identity });
            restoreNativeAttributeBindings(element, renderedNativeAttributeBindings(original));
            const attributes = renderedAttributeValues.get(original);
            if (attributes) renderedAttributeValues.set(element, new Map(attributes));
        }
        const a = source.nodeType === 1 ? renderPlanElementChildContainer(source as Element) : source;
        const b = target.nodeType === 1 ? renderPlanElementChildContainer(target as Element) : target;
        Array.from(a.childNodes).forEach((child, index) => copy(child, b.childNodes[index]));
        if (source.nodeType === 1 && target.nodeType === 1) {
            const record = renderedChildren.get(source as Element);
            if (record) renderedChildren.set(target as Element, { nodes: [...b.childNodes], owner: record.owner, origin: record.origin && { ...record.origin } });
        }
    };
    copy(template.content, fragment);
    return fragment;
}

export function materializeRenderPlan(plan: RenderPlan, document: Document): DocumentFragment {
    plan = structuredClone(plan);
    const fragment = document.createDocumentFragment();
    for (const node of plan.nodes) {
        fragment.appendChild(materializeNode(node, plan, document));
    }
    return fragment;
}

export function mergeRenderedFragmentIntoRange(
    bounds: RenderPlanDomRange,
    rendered: DocumentFragment,
    options: RenderedFragmentMergeOptions = {},
): void {
    const parent = bounds.start.parentNode;
    if (!parent || bounds.end.parentNode !== parent) {
        throw new Error('cem-element render bounds are not attached to the same parent');
    }
    const focus = captureRenderRangeFocus(bounds);
    const finishSelectRefresh = beginSelectRefresh();
    const finishCheckedRefresh = beginNativeCheckedRefresh(options);
    try {
        mergeChildNodes(
            parent,
            bounds.start.nextSibling as ChildNode | null,
            bounds.end,
            Array.from(rendered.childNodes),
            options,
        );
    } finally {
        finishCheckedRefresh();
        finishSelectRefresh();
        refreshControlledSelectsInRange(bounds, options);
        restoreRenderRangeFocus(focus);
    }
}

export function applyRenderPlanToRange(
    bounds: RenderPlanDomRange,
    plan: RenderPlan,
    document: Document,
    options: RenderPlanApplyOptions = {},
): RenderPlanApplyResult {
    return applyOwnedRenderPlanToRange(bounds, plan, document, options);
}

function applyOwnedRenderPlanToRange(bounds: RenderPlanDomRange, plan: RenderPlan, document: Document,
    options: RenderPlanApplyOptions, rootReconciliation = false): RenderPlanApplyResult {
    const parent = bounds.start.parentNode;
    if (!parent || bounds.end.parentNode !== parent) {
        throw new Error('cem-element render bounds are not attached to the same parent');
    }

    plan = structuredClone(plan);
    const owner = renderPlanOwnerKey(plan);
    const previousOwner = renderedRangeOwners.get(bounds.start);
    const ownershipChanged = previousOwner && (previousOwner.owner !== owner
        || previousOwner.end !== bounds.end || previousOwner.parent !== parent);
    const focus = ownershipChanged ? null : captureRenderRangeFocus(bounds);
    const finishSelectRefresh = beginSelectRefresh();
    const finishCheckedRefresh = beginNativeCheckedRefresh(options);
    try {
        const recovery: RenderScopeRecoveryReason | undefined = ownershipChanged
            ? { reason: 'recovery', message: 'render scope ownership changed; replaced the scope' }
            : renderScopeRecoveryReason(bounds, plan, options, previousOwner?.rootIds, rootReconciliation);
        const remember = () => renderedRangeOwners.set(bounds.start, { end: bounds.end, parent, owner, rootIds: planRootIds(plan, options) });
        if (recovery) {
            replaceRangeWithRenderPlan(bounds, plan, document, options);
            remember();
            return {
                mode: 'replaceScope',
                diagnostics: [
                    {
                        code: 'cem.render_plan_apply.replace_scope',
                        severity: recovery.reason === 'first-render' ? 'info' : 'warning',
                        reason: recovery.reason,
                        message: recovery.message,
                    },
                ],
            };
        }

        const context: RenderPlanApplyContext = { plan, document, options };
        mergeRenderPlanChildNodes(
            parent,
            bounds.start.nextSibling as ChildNode | null,
            bounds.end,
            plan.nodes,
            context,
        );
        remember();
        return { mode: 'patch', diagnostics: [] };
    } finally {
        finishCheckedRefresh();
        finishSelectRefresh();
        refreshControlledSelectsInRange(bounds, options);
        restoreRenderRangeFocus(focus);
    }
}

/**
 * Validate and atomically apply one complete worker patch transaction. Frames are
 * buffered by the caller/transport; no DOM mutation occurs until a matching commit
 * and all patch targets have been validated.
 */
export function applyPatchFramesToRange(
    bounds: RenderPlanDomRange,
    frames: readonly PatchFrame[],
    expectedRevision: RenderRevision,
    document: Document,
    options: RenderPlanApplyOptions = {},
): PatchFramesApplyResult {
    const validation = validatePatchFrames(bounds, frames, expectedRevision, document, options);
    if (!validation.ok) return validation.result;
    const { parsed, resolved } = validation;
    const roots = parsed.ops.find(operation => operation.op === 'reconcileRoots');
    if (roots?.op === 'reconcileRoots') {
        const plan: RenderPlan = { ...parsed.commit.nextRenderPlan, nodes: roots.children.map(child => deserializePatchNode(child.node)) };
        applyOwnedRenderPlanToRange(bounds, plan, document, options, true);
        return { status: 'applied', diagnostics: [] };
    }
    const replacements = parsed.ops.filter((operation): operation is Extract<DomPatchOp, { op: 'replaceScope' }> => operation.op === 'replaceScope');
    if (replacements.length) {
        const plan: RenderPlan = { ...parsed.commit.nextRenderPlan,
            nodes: replacements.map(operation => deserializePatchNode(operation.node.node)) };
        applyRenderPlanToRange(bounds, plan, document, options);
        return { status: 'applied', diagnostics: [] };
    }
    const focus = captureRenderRangeFocus(bounds);
    const finishSelectRefresh = beginSelectRefresh();
    const finishCheckedRefresh = beginNativeCheckedRefresh(options);
    const previousCheckboxBindings = new Map<Element, string>();
    try {
        for (const { operation, target } of resolved) {
            // Targeted patches may change authored inputs without a parent reconciliation.
            const visited = new Set<Node>();
            for (let parent = authoredInputParents.get(target) ?? target.parentNode;
                parent && !visited.has(parent); parent = authoredInputParents.get(parent) ?? parent.parentNode) {
                visited.add(parent);
                const inputs = parent.nodeType === 1 ? renderedChildren.get(parent as Element) : undefined;
                if (inputs) inputs.plan = undefined;
            }
            if (operation.op === 'setText') {
                setRenderedText(target, operation.value);
            } else if (operation.op === 'setAttribute') {
                const element = target as Element;
                const attributes = renderedAttributeValues.get(element) ?? authoredAttributes(element);
                if (operation.name === 'slice' && !previousCheckboxBindings.has(element)) {
                    const previous = attributes.get('slice');
                    if (previous !== undefined) previousCheckboxBindings.set(element, previous);
                }
                if (operation.value === null) {
                    attributes.delete(operation.name);
                    const currentAttribute = renderPlanAttributeNode(element, operation.name);
                    const desired = element.cloneNode(false) as Element;
                    removeRenderPlanAttribute(desired, operation.name);
                    if (!currentAttribute || !options.preserveElementAttribute?.(element, desired, currentAttribute)) {
                        removeRenderPlanAttribute(element, operation.name);
                    }
                } else {
                    attributes.set(operation.name, operation.value);
                    setRenderPlanAttribute(element, operation.name, operation.value);
                }
                const native = nativeAttributeValues.get(element) ?? new Map();
                if (operation.nativeValue && operation.value !== null) native.set(operation.name, nativeAttributeRecord(operation.nativeValue, operation.value));
                else native.delete(operation.name);
                nativeAttributeValues.set(element, native);
                renderedAttributeValues.set(element, attributes);
            } else if (operation.op === 'reconcileChildren') {
                const element = target as Element;
                const childContainer = options.authoredChildContainer?.(element) ?? renderPlanElementChildContainer(element);
                const children = authoredPlanChildren(childContainer, operation.children.map(({ node }) => deserializePatchNode(node)));
                const plan: RenderPlan = { ...parsed.commit.nextRenderPlan, nodes: [...children] };
                mergeRenderPlanChildNodes(childContainer, childContainer.firstChild as ChildNode | null, null, children, {
                    plan,
                    document,
                    options,
                });
                // Template/authored containers may be fragments, so the child merger
                // cannot associate their fresh native topology with the owning element.
                renderedChildren.set(element, { plan: children, nodes: [...childContainer.childNodes], owner: renderPlanOwnerKey(plan), origin: checkpointProjectionOrigin(plan) });
            } else {
                trackSelectChildren(target.parentNode);
                const parent = target.parentElement ?? (target.parentNode && authoredInputParents.get(target.parentNode));
                const inputs = parent?.nodeType === 1 ? renderedChildren.get(parent as Element) : undefined;
                const index = inputs?.nodes.indexOf(target as ChildNode) ?? -1;
                const desired = deserializePatchNode(operation.node.node);
                let replacement: Node;
                if (target.nodeType === 1 && desired.kind === 'element' && canRetagContainer(target as Element, desired)
                    && !options.preserveNode?.(target)) {
                    const match = { first: target as ChildNode, after: target.nextSibling as ChildNode | null };
                    mergeRenderPlanNode(match, desired, { plan: { ...parsed.commit.nextRenderPlan, nodes: [desired] }, document, options });
                    replacement = match.first;
                } else replacement = materializeSerializedNode(operation.node.node, parsed.commit.nextRenderPlan, document);
                if (inputs && index >= 0) inputs.nodes[index] = replacement as ChildNode;
                target.parentNode?.replaceChild(replacement, target);
            }
        }
        for (const [element, previousSlice] of previousCheckboxBindings) {
            syncReboundCheckedControl(element, previousSlice, renderedAttributeValues.get(element));
        }
        if (parsed.ops.length > 0) {
            reconcileRenderedAttributes(bounds, options);
            updateCommittedRenderMetadata(bounds, parsed.commit.nextRenderPlan, options);
        }
    } finally {
        finishCheckedRefresh();
        finishSelectRefresh();
        refreshControlledSelectsInRange(bounds, options);
        restoreRenderRangeFocus(focus);
    }
    return { status: 'applied', diagnostics: [] };
}

type ValidatedPatch = {
    ok: true;
    parsed: Extract<ReturnType<typeof parseCommittedPatchFrames>, { ok: true }>;
    resolved: Array<{ operation: Exclude<DomPatchOp, { op: 'replaceScope' | 'reconcileRoots' }>; target: Node }>;
} | { ok: false; result: { status: 'stale' | 'aborted'; diagnostics: PatchFramesApplyDiagnostic[] } };

function validatePatchFrames(bounds: RenderPlanDomRange, frames: readonly PatchFrame[], expectedRevision: RenderRevision,
    document: Document, options: RenderPlanApplyOptions): ValidatedPatch {
    const parsed = parseCommittedPatchFrames(frames);
    if (!parsed.ok) return { ok: false, result: { status: 'aborted', diagnostics: [parsed.diagnostic] } };
    if (renderRevisionKey(parsed.revision) !== renderRevisionKey(expectedRevision)) return { ok: false, result: {
        status: 'stale', diagnostics: [{ code: 'cem.patch_frame.stale_revision', severity: 'warning',
            message: 'the committed patch transaction did not match the latest requested render revision' }],
    } };
    const parent = bounds.start.parentNode;
    let end: Node | null = bounds.start.nextSibling;
    while (end && end !== bounds.end) end = end.nextSibling;
    if (!parent || bounds.end.parentNode !== parent || end !== bounds.end
        || bounds.start.ownerDocument !== document || bounds.end.ownerDocument !== document) {
        return { ok: false, result: abortedPatch('patch render bounds must be ordered siblings in the target document') };
    }
    const roots = parsed.ops.filter(operation => operation.op === 'reconcileRoots');
    if (roots.length && parsed.ops.length !== 1) return { ok: false,
        result: abortedPatch('a root reconciliation must be the only operation in its transaction') };
    if (roots[0]?.op === 'reconcileRoots') {
        const ids = roots[0].children.map(child => child.node.renderNodeId);
        if (new Set(ids).size !== ids.length) return { ok: false,
            result: abortedPatch('root reconciliation requires unique root identities') };
    }
    const replacements = parsed.ops.filter(operation => operation.op === 'replaceScope');
    if (replacements.length && replacements.length !== parsed.ops.length) return { ok: false,
        result: abortedPatch('a replaceScope transaction cannot mix scope replacement with targeted operations') };
    const resolved: Array<{ operation: Exclude<DomPatchOp, { op: 'replaceScope' | 'reconcileRoots' }>; target: Node }> = [];
    for (const operation of parsed.ops) {
        if (operation.op === 'replaceScope' || operation.op === 'reconcileRoots') continue;
        const target = findNodeByRenderIdentityInRange(bounds, operation.target.id, options);
        if (!target || ((operation.op === 'setAttribute' || operation.op === 'reconcileChildren') && target.nodeType !== 1)) {
            return { ok: false, result: abortedPatch(`patch target \`${operation.target.id}\` was not present in the rendered range`) };
        }
        try {
            if (operation.op === 'setAttribute') options.validatePatchAttribute?.(target as Element, operation.name, operation.value);
        } catch {
            return { ok: false, result: abortedPatch('application network policy denied a rendered attribute') };
        }
        resolved.push({ operation, target });
    }
    return { ok: true, parsed, resolved };
}

export interface PreparedPatchFrames {
    /** Pending range parent for host admission; null after consumption or cancellation. */
    readonly container: Node | null;
    /** A check does not reserve the range or mutate DOM. */
    check(currentRevision: RenderRevision): { status: 'ready' | 'stale' | 'aborted'; diagnostics: PatchFramesApplyDiagnostic[] };
    commit(currentRevision: RenderRevision): PatchFramesApplyResult;
    cancel(): void;
}

/** A consumed handle retains neither frames, callbacks, targets nor its former range. */
class PreparedDomPatch implements PreparedPatchFrames {
    private state: {
        range: RenderPlanDomRange; frames: readonly PatchFrame[]; document: Document;
        options: RenderPlanApplyOptions; initial: ValidatedPatch; parent: Node | null; children: Node[];
    } | undefined;

    constructor(bounds: RenderPlanDomRange, frames: readonly PatchFrame[], expectedRevision: RenderRevision,
        document: Document, options: RenderPlanApplyOptions) {
        const range = { start: bounds.start, end: bounds.end };
        const snapshot = structuredClone({ frames, expectedRevision });
        const applyOptions = { ...options };
        const initial = validatePatchFrames(range, snapshot.frames, snapshot.expectedRevision, document, applyOptions);
        const children: Node[] = [];
        if (initial.ok) for (let node = range.start.nextSibling; node && node !== range.end; node = node.nextSibling) children.push(node);
        this.state = { range, frames: snapshot.frames, document, options: applyOptions, initial,
            parent: range.start.parentNode, children };
    }

    get container(): Node | null { return this.state?.parent ?? null; }

    check(currentRevision: RenderRevision): ReturnType<PreparedPatchFrames['check']> {
        const state = this.state;
        if (!state) return abortedPatch('prepared patch transaction was already consumed or cancelled');
        const { range, frames, document, options, initial, parent, children } = state;
        if (!initial.ok) return initial.result;
        const current = validatePatchFrames(range, frames, currentRevision, document, options);
        if (!current.ok) return current.result;
        let node = range.start.nextSibling;
        const sameChildren = children.every(child => { const equal = child === node; node = node?.nextSibling ?? null; return equal; }) && node === range.end;
        if (range.start.parentNode !== parent || !sameChildren || current.resolved.some((item, index) => item.target !== initial.resolved[index].target)) {
            return abortedPatch('prepared patch render range or target identity changed before commit');
        }
        return { status: 'ready', diagnostics: [] };
    }

    cancel(): void { this.state = undefined; }

    commit(currentRevision: RenderRevision): PatchFramesApplyResult {
        const result = this.check(currentRevision);
        const state = this.state;
        this.state = undefined;
        if (result.status !== 'ready' || !state) return { status: result.status === 'ready' ? 'aborted' : result.status, diagnostics: result.diagnostics };
        return applyPatchFramesToRange(state.range, state.frames, currentRevision, state.document, state.options);
    }
}

/** Snapshot a complete transaction for admission alongside asynchronously prepared CSS. */
export function preparePatchFramesForRange(bounds: RenderPlanDomRange, frames: readonly PatchFrame[],
    expectedRevision: RenderRevision, document: Document, options: RenderPlanApplyOptions = {}): PreparedPatchFrames {
    return new PreparedDomPatch(bounds, frames, expectedRevision, document, options);
}

/** Bind a fresh, independently admitted plan to the existing SSR range. */
export function prepareRetainedSsrPatchBaseline(
    bounds: RenderPlanDomRange, frames: readonly PatchFrame[], revision: RenderRevision,
    nestedPayloads?: ReadonlyMap<Element, { container: Element; explicit: boolean }>,
): { commit(): void; sliceBindings: ReadonlyMap<Element, string> } {
    const parsed = parseCommittedPatchFrames(frames);
    const refuse = () => new Error('cem.ssr.resume_processing_range');
    if (!parsed.ok || renderRevisionKey(parsed.revision) !== renderRevisionKey(revision)) throw refuse();
    const plan: RenderPlan = { ...parsed.commit.nextRenderPlan, nodes: parsed.ops.map(op => {
        if (op.op !== 'replaceScope' || op.reason !== 'first-render') throw refuse();
        return deserializePatchNode(op.node.node);
    }) };
    const writes: (() => void)[] = [];
    const sliceBindings = new Map<Element, string>();
    const ids = new Set<string>();
    const unique = (id: string) => {
        if (!id || ids.has(id)) throw refuse();
        ids.add(id);
    };
    const authored = (name: string) => name !== DATA_CEM_RENDER_SCOPE_ATTR
        && name !== 'xmlns' && !name.startsWith('xmlns:');
    const recordText = (node: ChildNode, id: string, value: string) => {
        (node as ChildNode & { cemRenderNodeId?: string }).cemRenderNodeId = id;
        renderedTextValues.set(node, value);
    };
    const alignText = (parent: Node, current: ChildNode | null, end: Node | null,
        parts: ReadonlyArray<{ text: string; id: string }>): ChildNode | null => {
        let next = current;
        let matched = 0;
        while (matched < parts.length && next !== end && next?.nodeType === 3
            && next.nodeValue === parts[matched].text) {
            next = next.nextSibling;
            matched++;
        }
        if (matched === parts.length) {
            writes.push(() => {
                let text = current!;
                for (const { id, text: value } of parts) {
                    recordText(text, id, value);
                    text = text.nextSibling!;
                }
            });
            return next;
        }

        // Native SSR serializes adjacent text as one node and discards empty
        // text. Verify that representation before staging patch identities.
        const combined = parts.map(part => part.text).join('');
        const merged = combined ? current : null;
        if (combined && (!merged || merged === end || merged.nodeType !== 3 || merged.nodeValue !== combined)) throw refuse();
        const following = merged ? merged.nextSibling : current;
        writes.push(() => {
            let remainder = merged as Text | null;
            for (const { id, text } of parts) {
                if (!text) {
                    const empty = bounds.start.ownerDocument.createTextNode('');
                    parent.insertBefore(empty, remainder ?? following);
                    recordText(empty, id, text);
                } else if (remainder) {
                    const retained = remainder;
                    remainder = retained.length > text.length ? retained.splitText(text.length) : null;
                    recordText(retained, id, text);
                }
            }
        });
        return following;
    };
    const align = (parent: Node, current: ChildNode | null, end: Node | null, nodes: readonly RenderPlanNode[], live = true) => {
        for (let index = 0; index < nodes.length; index += 1) {
            const node = nodes[index];
            if (node.kind === 'text') {
                const parts = [];
                let text: RenderPlanNode | undefined = node;
                while (text?.kind === 'text') {
                    const id = textNodePatchId(text);
                    unique(id);
                    parts.push({ id, text: text.text });
                    text = nodes[++index];
                }
                index--;
                current = alignText(parent, current, end, parts);
                continue;
            }
            if (!current || current === end) throw refuse();
            if (node.kind === 'comment') {
                if (current.nodeType !== 8 || current.nodeValue !== node.text) throw refuse();
                const retained = current;
                const id = textNodePatchId(node);
                unique(id);
                writes.push(() => recordText(retained, id, node.text));
            } else {
                const element = current as Element;
                if (element.nodeType !== 1 || element.localName !== node.tag
                    || !renderPlanNamespaceMatches(element.namespaceURI, node.namespace)) throw refuse();
                const attributes = new Map(node.attributes.map(attribute => [attribute.name, attribute.value]));
                const nested = live ? nestedPayloads?.get(element) : undefined;
                if (node.attributes.some(attribute => authored(attribute.name)
                        && renderPlanAttributeValue(element, attribute.name) !== attribute.value)
                    || Array.from(element.attributes).some(attribute => authored(attribute.name)
                        && !(nested && !attributes.has(attribute.name)
                            && (attribute.name === 'scope' || attribute.name === 'data-cem-css-context'))
                        && attributes.get(attribute.name) !== attribute.value)) throw refuse();
                unique(node.renderNodeId);
                if (attributes.has('slice')) sliceBindings.set(element, node.renderNodeId);
                const children = nested?.container ?? renderPlanElementChildContainer(element);
                let inputs = node.children;
                if (nested?.explicit) {
                    const [desired] = inputs;
                    if (inputs.length !== 1 || desired?.kind !== 'element' || !isHtmlTemplate(desired)
                        || desired.attributes.some(({ name, value }) => name !== 'type' || value !== 'text/html')) throw refuse();
                    // SSR keeps the template contents in the island. Recreate its patch target off-DOM.
                    const envelope = element.ownerDocument.createElement('template');
                    if (desired.attributes.length) envelope.setAttribute('type', 'text/html');
                    unique(desired.renderNodeId);
                    writes.push(() => {
                        mirrorRenderIdentity(envelope, desired.renderNodeId, plan.instanceId);
                        retainCapturedPayloadEnvelope(nested.container, envelope);
                    });
                    inputs = desired.children;
                }
                align(children, children.firstChild as ChildNode | null, null, inputs, live && !nested);
                writes.push(() => {
                    mirrorRenderIdentity(element, node.renderNodeId, plan.instanceId);
                    renderedAttributeValues.set(element, attributes);
                    syncNativeAttributes(element, node.attributes);
                    if (nested) {
                        renderedChildren.set(element, { plan: node.children, nodes: [...children.childNodes],
                            owner: renderPlanOwnerKey(plan), origin: checkpointProjectionOrigin(plan) });
                    } else rememberRenderedChildren(element, node.children, plan);
                    for (const [name, value] of renderPlanElementAttributes(node, plan)) {
                        if ((isRenderMetadataAttribute(name) || name === DATA_CEM_RENDER_SCOPE_ATTR)
                            && element.getAttribute(name) !== value) element.setAttribute(name, value);
                    }
                });
            }
            current = current.nextSibling;
        }
        if (current !== end) throw refuse();
    };
    const parent = bounds.start.parentNode;
    if (!parent || parent !== bounds.end.parentNode) throw refuse();
    align(parent, bounds.start.nextSibling, bounds.end, plan.nodes);
    return { sliceBindings, commit: () => {
        for (const write of writes) write();
        renderedRangeOwners.set(bounds.start, { end: bounds.end, parent, owner: renderPlanOwnerKey(plan), rootIds: planRootIds(plan, {}) });
    } };
}

function parseCommittedPatchFrames(frames: readonly PatchFrame[]):
    | {
          ok: true;
          revision: RenderRevision;
          ops: DomPatchOp[];
          commit: Extract<PatchFrame, { type: 'commit' }>;
      }
    | { ok: false; diagnostic: PatchFramesApplyDiagnostic } {
    const begin = frames[0];
    const commit = frames.at(-1);
    if (!begin || begin.type !== 'begin' || !commit || commit.type !== 'commit') {
        return invalidPatch('a patch transaction requires begin and commit frames');
    }
    if (begin.renderEngineVersion !== undefined && begin.renderEngineVersion !== RENDER_ENGINE_VERSION) {
        return invalidPatch('patch render engine version is incompatible with this publisher');
    }
    if (begin.transactionId !== commit.transactionId) {
        return invalidPatch('patch begin and commit transaction IDs must match');
    }
    if (renderRevisionKey(begin.revision) !== renderRevisionKey(commit.nextRenderPlan)) {
        return invalidPatch('patch begin and commit revisions must match');
    }
    const ops: DomPatchOp[] = [];
    let nextBatchIndex = 0;
    for (const frame of frames.slice(1, -1)) {
        if (
            frame.type !== 'ops' ||
            frame.transactionId !== begin.transactionId ||
            frame.batchIndex !== nextBatchIndex
        ) {
            return invalidPatch('patch operation batches must be contiguous and ordered from zero');
        }
        nextBatchIndex += 1;
        ops.push(...frame.ops);
    }
    return { ok: true, revision: begin.revision, ops, commit };
}

function invalidPatch(message: string): { ok: false; diagnostic: PatchFramesApplyDiagnostic } {
    return {
        ok: false,
        diagnostic: { code: 'cem.patch_frame.invalid_transaction', severity: 'error', message },
    };
}

function abortedPatch(message: string): Extract<ValidatedPatch, { ok: false }>['result'] {
    return {
        status: 'aborted',
        diagnostics: [{ code: 'cem.patch_frame.target_mismatch', severity: 'error', message }],
    };
}

function deserializePatchNode(node: SerializedNode): RenderPlanNode {
    if (node.kind === 'text' || node.kind === 'comment') {
        return { kind: node.kind, text: node.text, renderNodeId: node.renderNodeId, sourceMapRef: node.sourceMapRef };
    }
    return {
        kind: 'element',
        namespace: node.namespace ?? null,
        tag: node.tagName,
        attributes: Object.entries(node.attributes).map(([name, value]) => ({ name, value, ...(node.nativeAttributes?.[name] ? { nativeValue: node.nativeAttributes[name] } : {}) })),
        renderNodeId: node.renderNodeId,
        children: node.children.map(deserializePatchNode),
        sourceMapRef: node.sourceMapRef,
    };
}

function materializeSerializedNode(node: SerializedNode, identity: RenderPlanIdentity, document: Document): Node {
    return materializeNode(deserializePatchNode(node), { ...identity, nodes: [] }, document);
}

/** A changed authored textarea body also controls its dirty live value. */
function setRenderedText(target: Node, value: string): void {
    target.textContent = value;
    if (target.nodeType === 3 || target.nodeType === 8) renderedTextValues.set(target, value);
    const parent = target.nodeType === 1 ? target as Element : target.parentElement;
    if (parent?.localName === 'textarea' && parent.namespaceURI === XHTML_NAMESPACE) {
        const textarea = parent as HTMLTextAreaElement;
        const desired = textarea.textContent ?? '';
        if (textarea.value !== desired) textarea.value = desired;
    }
}

function updateCommittedRenderMetadata(
    bounds: RenderPlanDomRange,
    identity: RenderPlanIdentity,
    options: RenderPlanApplyOptions,
): void {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        updateNodeRenderMetadata(current, identity, options);
        current = current.nextSibling;
    }
}

function reconcileRenderedAttributes(bounds: RenderPlanDomRange, options: RenderPlanApplyOptions): void {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        reconcileNodeRenderedAttributes(current, options);
        current = current.nextSibling;
    }
}

function reconcileNodeRenderedAttributes(node: Node, options: RenderPlanApplyOptions): void {
    if (options.preserveNode?.(node)) return;
    let preserveChildren = false;
    if (node.nodeType === 1) {
        const element = node as Element;
        const renderedAttributes = renderedAttributeValues.get(element);
        if (renderedAttributes) {
            const names = new Set(renderedAttributes.keys());
            const desired = element.cloneNode(false) as Element;
            for (const attribute of Array.from(desired.attributes)) {
                if (!names.has(attribute.name) && !isRenderMetadataAttribute(attribute.name)) {
                    removeRenderPlanAttribute(desired, attribute.name);
                }
            }
            for (const attribute of Array.from(element.attributes)) {
                if (
                    !names.has(attribute.name) &&
                    !isRenderMetadataAttribute(attribute.name) &&
                    !options.preserveElementAttribute?.(element, desired, attribute)
                    && !isRegisteredCustomElement(element)
                ) {
                    removeRenderPlanAttribute(element, attribute.name);
                }
            }
        }
        preserveChildren = isRegisteredCustomElement(element)
            || (options.preserveElementChildren?.(element, element.cloneNode(false) as Element) ?? false);
    }
    if (preserveChildren) {
        return;
    }
    for (let child = node.firstChild; child; child = child.nextSibling) {
        reconcileNodeRenderedAttributes(child, options);
    }
}

function authoredAttributes(element: Element): Map<string, string> {
    return new Map(
        Array.from(element.attributes)
            .filter((attribute) => !isRenderMetadataAttribute(attribute.name))
            .map((attribute) => [attribute.name, attribute.value]),
    );
}

export function isRenderMetadataAttribute(name: string): boolean {
    return (
        name === RENDER_NODE_ID_ATTR ||
        name === TEMPLATE_ARTIFACT_ID_ATTR ||
        name === DATA_REVISION_ATTR ||
        name === SOURCE_FIDELITY_ATTR ||
        name === SOURCE_FRAME_ATTR
    );
}

function updateNodeRenderMetadata(node: Node, identity: RenderPlanIdentity, options: RenderPlanApplyOptions): void {
    if (options.preserveNode?.(node)) return;
    let preserveChildren = false;
    if (node.nodeType === 1) {
        const element = node as Element;
        const record = renderedChildren.get(element);
        if (record?.owner === renderPlanOwnerKey(identity)) record.origin = checkpointProjectionOrigin(identity);
        element.setAttribute(TEMPLATE_ARTIFACT_ID_ATTR, identity.templateArtifactId);
        element.setAttribute(DATA_REVISION_ATTR, identity.dataRevision);
        preserveChildren = isRegisteredCustomElement(element)
            || (options.preserveElementChildren?.(element, element.cloneNode(false) as Element) ?? false);
    }
    if (preserveChildren) {
        return;
    }
    const childContainer = node.nodeType === 1 ? renderPlanElementChildContainer(node as Element) : node;
    for (let child = childContainer.firstChild; child; child = child.nextSibling) {
        updateNodeRenderMetadata(child, identity, options);
    }
}

function materializeNode(node: RenderPlanNode, plan: RenderPlan, document: Document): Node {
    if (node.kind === 'text') {
        const text = document.createTextNode(node.text) as Text & { cemRenderNodeId?: string };
        text.cemRenderNodeId = textNodePatchId(node);
        renderedTextValues.set(text, node.text);
        return text;
    }
    if (node.kind === 'comment') {
        const comment = document.createComment(node.text) as Comment & { cemRenderNodeId?: string };
        comment.cemRenderNodeId = textNodePatchId(node);
        renderedTextValues.set(comment, node.text);
        return comment;
    }

    const element = node.namespace
        ? document.createElementNS(node.namespace, node.tag)
        : document.createElement(node.tag);
    for (const attribute of node.attributes) {
        setRenderPlanAttribute(element, attribute.name, attribute.value);
    }
    renderedAttributeValues.set(
        element,
        new Map(node.attributes.map((attribute) => [attribute.name, attribute.value])),
    );
    syncNativeAttributes(element, node.attributes);
    mirrorRenderIdentity(element, node.renderNodeId, plan.instanceId);
    element.setAttribute(TEMPLATE_ARTIFACT_ID_ATTR, plan.templateArtifactId);
    element.setAttribute(DATA_REVISION_ATTR, plan.dataRevision);
    if (node.sourceMapRef) {
        element.setAttribute(SOURCE_FIDELITY_ATTR, node.sourceMapRef.fidelity);
        element.setAttribute(SOURCE_FRAME_ATTR, node.sourceMapRef.frame);
    }
    const childContainer = renderPlanElementChildContainer(element);
    for (const child of node.children) {
        childContainer.appendChild(materializeNode(child, plan, document));
    }
    rememberRenderedChildren(element, node.children, plan);
    syncControlledSelect(element);
    return element;
}

interface RenderPlanApplyContext {
    plan: RenderPlan;
    document: Document;
    options: RenderPlanApplyOptions;
}

interface RenderRangeFocusSnapshot {
    bounds: RenderPlanDomRange;
    element: Element;
    renderId: string | null;
    owner: Element | null;
    selection?: TextControlSelectionSnapshot;
    editableSelection?: { anchor: Node; anchorOffset: number; focus: Node; focusOffset: number };
}

interface TextControlSelectionSnapshot {
    start: number;
    end: number;
    direction: 'forward' | 'backward' | 'none';
}

interface RenderPlanNodeMatch {
    first: ChildNode;
    after: ChildNode | null;
    rangeEnd?: Comment;
}

interface RenderScopeRecoveryReason {
    reason: 'first-render' | 'recovery';
    message: string;
}

function replaceRangeWithRenderPlan(
    bounds: RenderPlanDomRange,
    plan: RenderPlan,
    document: Document,
    options: RenderPlanApplyOptions,
): void {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        const next = current.nextSibling;
        if (!options.preserveNode?.(current)) current.parentNode?.removeChild(current);
        current = next;
    }
    const nodes = plan.nodes.flatMap((node) => createRenderPlanDomNodes(node, { plan, document, options }));
    for (const node of nodes) {
        bounds.end.parentNode?.insertBefore(node, bounds.end);
    }
}

function planRootIds(plan: RenderPlan, options: RenderPlanApplyOptions): string[] {
    return plan.nodes.flatMap(node => node.kind === 'element' && !isTransientRenderPlanElement(node, options) ? [node.renderNodeId] : []);
}

function renderScopeRecoveryReason(bounds: RenderPlanDomRange, plan: RenderPlan, options: RenderPlanApplyOptions,
    previousRootIds?: readonly string[], rootReconciliation = false): RenderScopeRecoveryReason | undefined {
    // Compare live roots with the last committed roots, rather than treating an
    // intentional topology change in the next plan as corruption.
    if (!previousRootIds && rootReconciliation) return undefined;
    const currentIds = elementRenderIdentitiesBetween(bounds.start.nextSibling, bounds.end, options);
    const expectedIds = previousRootIds ?? planRootIds(plan, options);
    if (!previousRootIds && currentIds.length === 0) return undefined;
    if (currentIds.length !== expectedIds.length || currentIds.some((id, index) => id !== expectedIds[index])) {
        return { reason: 'recovery',
            message: 'retained render scope root identities did not match the committed render plan; replaced the scope' };
    }
    return undefined;
}

function isTransientRenderPlanElement(
    node: Extract<RenderPlanNode, { kind: 'element' }>,
    options: RenderPlanApplyOptions,
): boolean {
    return options.transientElementTags?.includes(node.tag) ?? false;
}

function elementRenderIdentitiesBetween(first: ChildNode | null, end: Node, options: RenderPlanApplyOptions): string[] {
    const ids: string[] = [];
    let current: ChildNode | null = first;
    while (current && current !== end) {
        if (current.nodeType === 1 && !options.preserveNode?.(current)
            && !options.transientElementTags?.includes((current as Element).localName)) {
            const id = renderIdentity(current);
            if (id) {
                ids.push(id);
            }
        }
        current = current.nextSibling as ChildNode | null;
    }
    return ids;
}

function mergeRenderPlanChildNodes(
    parent: Node,
    firstCurrent: ChildNode | null,
    end: Node | null,
    desiredNodes: readonly RenderPlanNode[],
    context: RenderPlanApplyContext,
): void {
    if (parent.nodeType === 1 && isRegisteredCustomElement(parent as Element) && end === null) {
        mergeCustomElementInputs(parent as Element, desiredNodes, context);
        return;
    }
    trackSelectChildren(parent);
    let current: ChildNode | null = firstCurrent;
    for (const desired of desiredNodes) {
        while (current && current !== end && context.options.preserveNode?.(current)) current = current.nextSibling;
        const match = matchRenderPlanNode(current, end, desired, context);
        if (match) {
            const moved = match.first !== current;
            if (moved) moveRenderPlanMatchBefore(parent, match, current ?? end);
            mergeRenderPlanNode(match, desired, context);
            current = moved ? ((match.rangeEnd ?? match.first).nextSibling as ChildNode | null) : match.after;
            continue;
        }

        const created = createRenderPlanDomNodes(desired, context);
        for (const node of created) {
            parent.insertBefore(node, current ?? end);
        }
    }

    while (current && current !== end) {
        const next = current.nextSibling as ChildNode | null;
        if (!context.options.preserveNode?.(current)) parent.removeChild(current);
        current = next;
    }
    if (parent.nodeType === 1 && end === null) rememberRenderedChildren(parent as Element, desiredNodes, context.plan);
}

/** Patch authored inputs without deleting nodes created by the custom element. */
function unchangedPlanChildren(previous: readonly RenderPlanNode[] | undefined, next: readonly RenderPlanNode[]): boolean {
    if (!previous || previous.length !== next.length) return false;
    // Compare complete freshly evaluated output, including native capsules and provenance.
    // This is a DOM publication check, never an expression/provider evaluation cache.
    return sameProjectionValue(previous, next);
}

/** Exact boundary-value equality; native buffers compare bytes, never a browser digest. */
function sameProjectionValue(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (a instanceof ArrayBuffer || b instanceof ArrayBuffer) {
        if (!(a instanceof ArrayBuffer) || !(b instanceof ArrayBuffer) || a.byteLength !== b.byteLength) return false;
        const right = new Uint8Array(b);
        return new Uint8Array(a).every((byte, index) => byte === right[index]);
    }
    if (Array.isArray(a) || Array.isArray(b)) {
        if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
        for (let index = 0; index < a.length; index++) if (!sameProjectionValue(a[index], b[index])) return false;
        return true;
    }
    // Optional undefined fields are absent on JSON transport and present after
    // structured-node reconstruction; both describe the same projected input.
    const keys = (value: object) => Object.keys(value).filter(key => (value as Record<string, unknown>)[key] !== undefined);
    const left = keys(a), right = keys(b);
    return left.length === right.length && left.every(key => Object.prototype.hasOwnProperty.call(b, key)
        && sameProjectionValue((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]));
}

function mergeCustomElementInputs(element: Element, desired: readonly RenderPlanNode[], context: RenderPlanApplyContext): void {
    const previous = renderedChildren.get(element);
    if (previous?.owner === renderPlanOwnerKey(context.plan)
        && unchangedPlanChildren(previous.plan, desired)) return;
    const remaining = new Set(previous?.nodes ?? []);
    const next: ChildNode[] = [];
    for (const node of desired) {
        const match = [...remaining].filter(child => child.parentNode === element)
            .map(child => matchRenderPlanNodeAt(child, node, context)).find(candidate => candidate !== null);
        if (match) {
            mergeRenderPlanNode(match, node, context);
            for (let child: ChildNode | null = match.first; child; child = child.nextSibling) {
                remaining.delete(child);
                next.push(child);
                if (child === (match.rangeEnd ?? match.first)) break;
            }
        } else {
            const created = createRenderPlanDomNodes(node, context);
            element.append(...created);
            next.push(...created as ChildNode[]);
        }
    }
    for (const child of remaining) if (child.parentNode === element) child.remove();
    // Reorder only authored children; leave component-owned output in place.
    for (let index = next.length - 2; index >= 0; index--) {
        if (next[index].compareDocumentPosition(next[index + 1]) & Node.DOCUMENT_POSITION_PRECEDING) {
            moveConnectedNodeBefore(element, next[index], next[index + 1]);
        }
    }
    renderedChildren.set(element, { plan: desired, nodes: next, owner: renderPlanOwnerKey(context.plan), origin: checkpointProjectionOrigin(context.plan) });
}

// Source and packaged runtimes share only this transient browser lifecycle flag.
// It carries no plan/state and is cleared synchronously after the DOM operation.
const RENDER_ORDER_MOVES = Symbol.for('cem.render-order-moves.v1');
const moveEnvironment = globalThis as typeof globalThis & { [RENDER_ORDER_MOVES]?: WeakSet<Node> };
const renderOrderMoves = moveEnvironment[RENDER_ORDER_MOVES] ??= new WeakSet<Node>();

export interface CemRenderOrderMoveObserver {
    before(): void;
    after(node: Node, parent: Node, previousParent: Node | null): void;
}
const ORDER_MOVE_OBSERVERS = Symbol.for('cem.render-order-move-observers.v1');
const observerEnvironment = globalThis as typeof globalThis & { [ORDER_MOVE_OBSERVERS]?: WeakMap<Document, Set<WeakRef<CemRenderOrderMoveObserver>>> };
const orderMoveObservers = observerEnvironment[ORDER_MOVE_OBSERVERS] ??= new WeakMap<Document, Set<WeakRef<CemRenderOrderMoveObserver>>>();

/** Ownership observers keep their listener; movement holds only weak subscriptions. */
export function observeRenderOrderMoves(document: Document, observer: CemRenderOrderMoveObserver): void {
    let observers = orderMoveObservers.get(document);
    if (!observers) orderMoveObservers.set(document, observers = new Set());
    observers.add(new WeakRef(observer));
}

function renderOrderMoveObservers(document: Document | null): CemRenderOrderMoveObserver[] {
    const observers = document && orderMoveObservers.get(document);
    if (!observers) return [];
    const live: CemRenderOrderMoveObserver[] = [];
    for (const reference of observers) {
        const observer = reference.deref();
        if (observer) live.push(observer); else observers.delete(reference);
    }
    return live;
}

export function isRenderOrderMove(node: Node): boolean {
    for (let current: Node | null = node; current; current = current.parentNode) {
        if (renderOrderMoves.has(current)) return true;
    }
    return false;
}

function moveConnectedNodeBefore(parent: Node, node: Node, reference: Node | null, retainedWrapperMove = false): void {
    const target = parent as Node & { moveBefore?: (node: Node, reference: Node | null) => void };
    const previousParent = node.parentNode;
    const reorder = (previousParent === parent || retainedWrapperMove) && parent.isConnected && node.isConnected && parent.ownerDocument === node.ownerDocument;
    const observers = reorder ? renderOrderMoveObservers(parent.ownerDocument) : [];
    // Drain genuine prior removals before recording this managed move.
    for (const observer of observers) observer.before();
    const marked = renderOrderMoves.has(node);
    if (reorder) renderOrderMoves.add(node);
    try {
        if (target.moveBefore && parent.isConnected && node.isConnected && parent.ownerDocument === node.ownerDocument) {
            target.moveBefore(node, reference);
        } else parent.insertBefore(node, reference);
    } finally {
        try { for (const observer of observers) observer.after(node, parent, previousParent); }
        finally { if (reorder && !marked) renderOrderMoves.delete(node); }
    }
}

function moveRenderPlanMatchBefore(parent: Node, match: RenderPlanNodeMatch, reference: Node | null): void {
    const after = (match.rangeEnd ?? match.first).nextSibling;
    let current: Node | null = match.first;
    while (current && current !== after) {
        const next: ChildNode | null = current.nextSibling as ChildNode | null;
        moveConnectedNodeBefore(parent, current, reference);
        current = next;
    }
}

function matchRenderPlanNode(
    current: ChildNode | null,
    end: Node | null,
    desired: RenderPlanNode,
    context: RenderPlanApplyContext,
): RenderPlanNodeMatch | null {
    if (!current || current === end) {
        return null;
    }
    const direct = matchRenderPlanNodeAt(current, desired, context, end !== null);
    if (direct) {
        return direct;
    }

    const desiredId = desired.kind === 'element' ? desired.renderNodeId : dynamicRangeId(desired);
    let sibling = current.nextSibling as ChildNode | null;
    while (sibling && sibling !== end) {
        const match = matchRenderPlanNodeAt(sibling, desired, context, end !== null);
        if (match && (desired.kind !== 'element' || renderIdentity(sibling) === desiredId)) {
            return match;
        }
        sibling = sibling.nextSibling as ChildNode | null;
    }
    return null;
}

function matchRenderPlanNodeAt(
    current: ChildNode,
    desired: RenderPlanNode,
    context: RenderPlanApplyContext,
    rootIdentity = false,
): RenderPlanNodeMatch | null {
    if (context.options.preserveNode?.(current)) return null;
    if (desired.kind === 'text' || desired.kind === 'comment') {
        if (context.options.dynamicTextRanges) {
            const rangeEnd = matchDynamicRange(current, dynamicRangeId(desired));
            return rangeEnd ? { first: current, after: rangeEnd.nextSibling as ChildNode | null, rangeEnd } : null;
        }
        const desiredType = desired.kind === 'text' ? 3 : 8;
        const currentId = (current as Node & { cemRenderNodeId?: string }).cemRenderNodeId;
        if (rootIdentity && currentId && currentId !== textNodePatchId(desired)) return null;
        return current.nodeType === desiredType
            ? { first: current, after: current.nextSibling as ChildNode | null }
            : null;
    }

    if (current.nodeType !== 1) {
        return null;
    }
    const element = current as Element;
    if (
        (element.localName !== desired.tag && !canRetagContainer(element, desired)) ||
        !renderPlanNamespaceMatches(element.namespaceURI, desired.namespace) ||
        renderIdentity(element) !== desired.renderNodeId
    ) {
        return null;
    }
    return { first: current, after: current.nextSibling as ChildNode | null };
}

function mergeRenderPlanNode(
    match: RenderPlanNodeMatch,
    desired: RenderPlanNode,
    context: RenderPlanApplyContext,
): void {
    if (desired.kind === 'text' || desired.kind === 'comment') {
        if (match.rangeEnd) {
            mergeDynamicRange(match.first as Comment, match.rangeEnd, desired, context);
            return;
        }
        const value = desired.kind === 'text' ? desired.text : desired.text;
        if (match.first.nodeValue !== value) {
            setRenderedText(match.first, value);
        }
        (match.first as Node & { cemRenderNodeId?: string }).cemRenderNodeId = textNodePatchId(desired);
        return;
    }

    let element = match.first as Element;
    if (element.localName !== desired.tag && canRetagContainer(element, desired)) {
        const replacement = materializeNode({ ...desired, children: [] }, context.plan, context.document) as Element;
        const parent = element.parentNode;
        if (!parent) throw new Error('cem.render_plan_apply.detached_container');
        parent.insertBefore(replacement, element);
        for (const child of Array.from(element.childNodes)) moveConnectedNodeBefore(replacement, child, null, true);
        element.remove();
        renderedChildren.delete(replacement);
        element = replacement;
        match.first = replacement;
    }
    const previousAttributes = renderedAttributeValues.get(element);
    const previousSlice = previousAttributes?.get('slice');
    renderedAttributeValues.set(
        element,
        new Map(desired.attributes.map((attribute) => [attribute.name, attribute.value])),
    );
    mirrorRenderIdentity(element, desired.renderNodeId, context.plan.instanceId);
    const preserveElementAttribute = context.options.preserveElementAttribute;
    const preserveElementChildren = context.options.preserveElementChildren;
    const desiredElement =
        preserveElementAttribute || preserveElementChildren ? renderPlanElementPreview(desired, context) : null;
    syncAttributes(
        element,
        renderPlanElementAttributes(desired, context.plan),
        (attribute) => (isRegisteredCustomElement(element) && !isRenderMetadataAttribute(attribute.name)
            && !previousAttributes?.has(attribute.name))
            || !!(preserveElementAttribute && desiredElement && preserveElementAttribute(element, desiredElement, attribute)),
        isRegisteredCustomElement(element) ? previousAttributes : undefined,
    );
    syncNativeAttributes(element, desired.attributes);
    syncReboundCheckedControl(element, previousSlice, renderedAttributeValues.get(element));
    const preserveChildren = desiredElement && preserveElementChildren?.(element, desiredElement);
    const childContainer = preserveChildren
        ? context.options.authoredChildContainer?.(element)
        : renderPlanElementChildContainer(element);
    if (!childContainer) return;
    const previousChildren = renderedChildren.get(element);
    if (previousChildren?.owner === renderPlanOwnerKey(context.plan)
        && unchangedPlanChildren(previousChildren.plan, desired.children)) return;
    mergeRenderPlanChildNodes(
        childContainer,
        childContainer.firstChild as ChildNode | null,
        null,
        authoredPlanChildren(childContainer, desired.children),
        context,
    );
    if (childContainer !== element) renderedChildren.set(element, {
        plan: desired.children, nodes: Array.from(childContainer.childNodes), owner: renderPlanOwnerKey(context.plan), origin: checkpointProjectionOrigin(context.plan),
    });
}

// Only structural HTML wrappers can change tag without replacing their child
// owners. Form, custom, template, editable and namespace boundaries still replace.
function canRetagContainer(element: Element, desired: Extract<RenderPlanNode, { kind: 'element' }>): boolean {
    return element.localName !== desired.tag && isStructuralContainer(element.localName, element.namespaceURI) && isStructuralContainer(desired.tag, desired.namespace)
        && element.namespaceURI === XHTML_NAMESPACE && renderPlanNamespaceMatches(element.namespaceURI, desired.namespace)
        && renderIdentity(element) === desired.renderNodeId && !element.shadowRoot
        && !element.hasAttribute('is') && !element.hasAttribute('contenteditable')
        && !desired.attributes.some(attribute => attribute.name === 'is' || attribute.name === 'contenteditable');
}

function mergeDynamicRange(
    start: Comment,
    end: Comment,
    desired: Extract<RenderPlanNode, { kind: 'text' | 'comment' }>,
    context: RenderPlanApplyContext,
): void {
    const desiredType = desired.kind === 'text' ? 3 : 8;
    let current = start.nextSibling as ChildNode | null;
    if (current && current !== end && current.nodeType === desiredType) {
        if (current.nodeValue !== desired.text) {
            setRenderedText(current, desired.text);
        }
        (current as Node & { cemRenderNodeId?: string }).cemRenderNodeId = textNodePatchId(desired);
        current = current.nextSibling as ChildNode | null;
    } else {
        start.parentNode?.insertBefore(createTextLikeNode(desired, context.document), end);
    }
    while (current && current !== end) {
        const next = current.nextSibling as ChildNode | null;
        current.parentNode?.removeChild(current);
        current = next;
    }
}

function createRenderPlanDomNodes(node: RenderPlanNode, context: RenderPlanApplyContext): Node[] {
    if (node.kind === 'text' || node.kind === 'comment') {
        if (!context.options.dynamicTextRanges) {
            return [createTextLikeNode(node, context.document)];
        }
        const id = dynamicRangeId(node);
        return [
            createDynamicBoundary(context.document, id, 'start'),
            createTextLikeNode(node, context.document),
            createDynamicBoundary(context.document, id, 'end'),
        ];
    }

    const element = createRenderPlanElement(node, context.plan, context.document);
    const childContainer = renderPlanElementChildContainer(element);
    for (const child of node.children) {
        for (const childNode of createRenderPlanDomNodes(child, context)) {
            childContainer.appendChild(childNode);
        }
    }
    rememberRenderedChildren(element, node.children, context.plan);
    return [element];
}

function createDynamicBoundary(document: Document, id: string, kind: 'start' | 'end'): Comment {
    const node = document.createComment(`cem-${kind}:${id}`);
    (node as Comment & { cemRenderNodeId?: string }).cemRenderNodeId = `${id}:${kind}`;
    renderedDynamicBoundaries.set(node, { id, kind }); return node;
}
function createTextLikeNode(node: Extract<RenderPlanNode, { kind: 'text' | 'comment' }>, document: Document): Node {
    const created = node.kind === 'text' ? document.createTextNode(node.text) : document.createComment(node.text);
    renderedTextValues.set(created, node.text);
    (created as Node & { cemRenderNodeId?: string }).cemRenderNodeId = textNodePatchId(node);
    return created;
}

function createRenderPlanElement(
    node: Extract<RenderPlanNode, { kind: 'element' }>,
    plan: RenderPlan,
    document: Document,
): Element {
    const element = node.namespace
        ? document.createElementNS(node.namespace, node.tag)
        : document.createElement(node.tag);
    syncAttributes(element, renderPlanElementAttributes(node, plan));
    renderedAttributeValues.set(
        element,
        new Map(node.attributes.map((attribute) => [attribute.name, attribute.value])),
    );
    syncNativeAttributes(element, node.attributes);
    mirrorRenderIdentity(element, node.renderNodeId, plan.instanceId);
    return element;
}

function renderPlanElementChildContainer(element: Element): Node {
    return capturedEnvelopeContents.get(element) ?? (element.localName === 'template' && 'content' in element
        ? (element as HTMLTemplateElement).content
        : element);
}

function renderPlanElementAttributes(
    node: Extract<RenderPlanNode, { kind: 'element' }>,
    plan: RenderPlan,
): Map<string, string> {
    const attributes = new Map(node.attributes.map((attribute) => [attribute.name, attribute.value]));
    attributes.set(RENDER_NODE_ID_ATTR, node.renderNodeId);
    attributes.set(TEMPLATE_ARTIFACT_ID_ATTR, plan.templateArtifactId);
    attributes.set(DATA_REVISION_ATTR, plan.dataRevision);
    if (node.sourceMapRef) {
        attributes.set(SOURCE_FIDELITY_ATTR, node.sourceMapRef.fidelity);
        attributes.set(SOURCE_FRAME_ATTR, node.sourceMapRef.frame);
    }
    return attributes;
}

function renderPlanElementPreview(
    node: Extract<RenderPlanNode, { kind: 'element' }>,
    context: RenderPlanApplyContext,
): Element {
    return createRenderPlanElement(node, context.plan, context.document);
}

function matchDynamicRange(current: ChildNode, id: string): Comment | null {
    if (!isDynamicRangeBoundary(current, 'start', id)) {
        return null;
    }
    let sibling = current.nextSibling as ChildNode | null;
    while (sibling) {
        if (isDynamicRangeBoundary(sibling, 'end', id)) {
            return sibling as Comment;
        }
        sibling = sibling.nextSibling as ChildNode | null;
    }
    return null;
}

function isDynamicRangeBoundary(node: Node, kind: 'start' | 'end', id: string): boolean {
    return node.nodeType === 8 && node.nodeValue === `cem-${kind}:${id}`;
}

function dynamicRangeId(node: Extract<RenderPlanNode, { kind: 'text' | 'comment' }>): string {
    return textNodePatchId(node);
}

function renderPlanNamespaceMatches(actual: string | null, expected: string | null): boolean {
    return actual === expected || (expected === null && actual === XHTML_NAMESPACE);
}

function mergeChildNodes(
    parent: Node,
    firstCurrent: ChildNode | null,
    end: Node | null,
    desiredNodes: readonly Node[],
    options: RenderedFragmentMergeOptions,
): void {
    trackSelectChildren(parent);
    let current: ChildNode | null = firstCurrent;
    for (const desired of desiredNodes) {
        while (current && current !== end && options.preserveNode?.(current)) current = current.nextSibling;
        const matched = matchMergeNode(current, end, desired, options);
        if (matched) {
            if (matched !== current) {
                parent.insertBefore(matched, current ?? end);
            }
            mergeNode(matched, desired, options);
            current = matched.nextSibling as ChildNode | null;
            continue;
        }

        parent.insertBefore(desired, current ?? end);
    }

    while (current && current !== end) {
        const next = current.nextSibling as ChildNode | null;
        if (!options.preserveNode?.(current)) parent.removeChild(current);
        current = next;
    }
}

function matchMergeNode(current: ChildNode | null, end: Node | null, desired: Node, options: RenderedFragmentMergeOptions): ChildNode | null {
    if (!current || current === end) {
        return null;
    }
    if (canMergeNode(current, desired)) {
        return current;
    }

    const desiredId = renderIdentity(desired);
    if (!desiredId) {
        return null;
    }

    let sibling = current.nextSibling as ChildNode | null;
    while (sibling && sibling !== end) {
        if (!options.preserveNode?.(sibling) && renderIdentity(sibling) === desiredId && canMergeNode(sibling, desired)) {
            return sibling;
        }
        sibling = sibling.nextSibling as ChildNode | null;
    }
    return null;
}

function canMergeNode(current: Node, desired: Node): boolean {
    if (current.nodeType !== desired.nodeType) {
        return false;
    }
    if (current.nodeType !== 1) {
        return true;
    }

    const currentElement = current as Element;
    const desiredElement = desired as Element;
    if (
        currentElement.localName !== desiredElement.localName ||
        currentElement.namespaceURI !== desiredElement.namespaceURI
    ) {
        return false;
    }

    const desiredId = renderIdentity(desiredElement);
    return !desiredId || renderIdentity(currentElement) === desiredId;
}

function mergeNode(current: Node, desired: Node, options: RenderedFragmentMergeOptions): void {
    if (current.nodeType === 3 || current.nodeType === 8) {
        if (current.nodeValue !== desired.nodeValue) {
            current.nodeValue = desired.nodeValue;
        }
        return;
    }
    if (current.nodeType !== 1 || desired.nodeType !== 1) {
        current.parentNode?.replaceChild(desired, current);
        return;
    }

    const currentElement = current as Element;
    const desiredElement = desired as Element;
    const desiredId = renderIdentity(desiredElement);
    if (desiredId) {
        mirrorRenderIdentity(currentElement, desiredId, checkpointNodeIdentities.get(desiredElement)?.instanceId);
    }
    syncAttributes(
        currentElement,
        desiredElement,
        (attribute) => options.preserveElementAttribute?.(currentElement, desiredElement, attribute) ?? false,
    );
    const childContainer = options.preserveElementChildren?.(currentElement, desiredElement)
        ? options.authoredChildContainer?.(currentElement)
        : currentElement;
    if (!childContainer) return;
    mergeChildNodes(
        childContainer,
        childContainer.firstChild as ChildNode | null,
        null,
        capturedPayloadEnvelopes.has(childContainer) && desiredElement.children.length === 1
            && desiredElement.firstElementChild instanceof HTMLTemplateElement
            ? Array.from(desiredElement.firstElementChild.content.childNodes)
            : Array.from(desiredElement.childNodes),
        options,
    );
}

function syncAttributes(
    current: Element,
    desired: Element | ReadonlyMap<string, string>,
    preserveCurrentAttribute?: (attribute: Attr) => boolean,
    previousAuthoredAttributes?: ReadonlyMap<string, string>,
): void {
    const desiredAttributes = isAttributeElement(desired)
        ? new Map(Array.from(desired.attributes).map((attribute) => [attribute.name, attribute.value]))
        : desired;
    for (const attribute of Array.from(current.attributes)) {
        if (!desiredAttributes.has(attribute.name) && !preserveCurrentAttribute?.(attribute)) {
            removeRenderPlanAttribute(current, attribute.name);
        }
    }
    for (const [name, value] of desiredAttributes) {
        // Unchanged parent inputs do not reset a child controller's live state.
        // A changed or removed authored input still belongs to the parent.
        if (previousAuthoredAttributes?.get(name) === value) continue;
        if (renderPlanAttributeValue(current, name) !== value) {
            setRenderPlanAttribute(current, name, value);
        }
    }
}

export function setRenderPlanAttribute(element: Element, name: string, value: string): void {
    const expanded = renderAttributeExpandedName(name);
    if (expanded) {
        const existing = element.getAttributeNode(name);
        if (existing && existing.namespaceURI !== expanded.namespace) {
            element.removeAttribute(name);
        }
        element.setAttributeNS(expanded.namespace, name, value);
        return;
    }
    const addedSelected = name === 'selected' && !element.hasAttribute(name);
    const preserveChecked = protectNativeCheckedEdit(element, name);
    const addedChecked = name === 'checked' && !element.hasAttribute(name);
    const changedValue = name === 'value' && element.getAttribute(name) !== value;
    element.setAttribute(name, value);
    if (addedSelected) queueSelectRefresh(element);
    if (addedChecked && !preserveChecked) syncRenderedCheckedPresence(element, true);
    if (changedValue) syncRenderedInputValue(element, value);
}

// Selected attributes set defaults; dirty options stop following those defaults.
// Reconcile once after the whole transaction so option order and patch order do
// not affect the result. Unchanged authored selections preserve user edits.
// null means an explicit selected-presence change; a snapshot detects changed
// defaults when conditional branches insert, remove or replace option nodes.
let pendingSelectRefresh: Map<HTMLSelectElement, HTMLOptionElement[] | null> | undefined;

function beginSelectRefresh(): () => void {
    const parent = pendingSelectRefresh;
    const current = new Map<HTMLSelectElement, HTMLOptionElement[] | null>();
    pendingSelectRefresh = current;
    return () => {
        pendingSelectRefresh = parent;
        for (const [select, before] of current) {
            if (parent) {
                if (before === null || !parent.has(select)) parent.set(select, before);
            } else {
                const after = Array.from(select.options).filter(option => option.defaultSelected);
                if (before === null || before.length !== after.length
                    || before.some((option, index) => option !== after[index])) syncRenderedSelect(select);
            }
        }
    };
}

function queueSelectRefresh(element: Element): void {
    if (element.namespaceURI !== XHTML_NAMESPACE || !['option', 'select'].includes(element.localName)) return;
    const select = element.closest('select') as HTMLSelectElement | null;
    if (!select || select.namespaceURI !== XHTML_NAMESPACE) return;
    if (pendingSelectRefresh) pendingSelectRefresh.set(select, null);
    else syncRenderedSelect(select);
}

function trackSelectChildren(parent: Node | null): void {
    if (!pendingSelectRefresh || parent?.nodeType !== 1) return;
    const select = (parent as Element).closest('select') as HTMLSelectElement | null;
    if (!select || select.namespaceURI !== XHTML_NAMESPACE || pendingSelectRefresh.has(select)) return;
    pendingSelectRefresh.set(select, Array.from(select.options).filter(option => option.defaultSelected));
}

function syncRenderedSelect(select: HTMLSelectElement): void {
    const options = Array.from(select.options);
    if (select.multiple) {
        for (const option of options) option.selected = option.defaultSelected;
        return;
    }
    // Native single selects use the last explicit default, or the first enabled
    // option for a one-row control. A listbox without a default stays unselected.
    let index = options.length - 1;
    while (index >= 0 && !options[index].defaultSelected) index--;
    if (index < 0 && select.size <= 1) {
        index = options.findIndex(option => !option.disabled
            && !(option.parentElement?.localName === 'optgroup'
                && (option.parentElement as HTMLOptGroupElement).disabled));
    }
    select.selectedIndex = index;
}

// Explicit select[value] owns the live selection on every owning commit,
// including an empty patch after an intermediate render was superseded. Apply
// after options and default-selection refresh, without crossing child ownership.
function refreshControlledSelectsInRange(
    bounds: RenderPlanDomRange,
    options: RenderedFragmentMergeOptions = {},
): void {
    const visit = (node: Node): void => {
        if (options.preserveNode?.(node)) return;
        if (node.nodeType === 1) {
            const element = node as Element;
            if (options.preserveElementChildren?.(element, element.cloneNode(false) as Element)) return;
            syncControlledSelect(element);
        }
        for (let child = node.firstChild; child; child = child.nextSibling) visit(child);
    };
    for (let node = bounds.start.nextSibling; node && node !== bounds.end; node = node.nextSibling) visit(node);
}

function syncControlledSelect(element: Element): void {
    if (element.namespaceURI !== XHTML_NAMESPACE || element.localName !== 'select') return;
    const value = element.getAttribute('value');
    if (value !== null) (element as HTMLSelectElement).value = value;
}

// The value attribute sets the default; a dirty input needs its live property
// refreshed too. Only changed bindings own that update, so unrelated renders
// preserve pending edits. Reflected-value controls and file inputs stay native.
function syncRenderedInputValue(element: Element, value: string): void {
    if (element.namespaceURI !== XHTML_NAMESPACE || element.localName !== 'input') return;
    const input = element as HTMLInputElement;
    if (['hidden', 'button', 'submit', 'reset', 'image', 'checkbox', 'radio', 'file'].includes(input.type)) return;
    if (input.value !== value) input.value = value;
}

// A changed authored checked presence also controls the dirty live state.
// Unchanged attributes leave user edits alone, just like textarea text patches.
function syncRenderedCheckedPresence(element: Element, checked: boolean): void {
    if (element.namespaceURI === XHTML_NAMESPACE && element.localName === 'input') {
        (element as HTMLInputElement).checked = checked;
    }
}

// Dirty input state belongs to its logical binding. A reused DOM slot may now
// represent another row even when neither plan authors a checked attribute.
function syncReboundCheckedControl(
    element: Element,
    previousSlice: string | undefined,
    attributes: ReadonlyMap<string, string> | undefined,
): void {
    const nextSlice = attributes?.get('slice');
    if (previousSlice === undefined || nextSlice === undefined || previousSlice === nextSlice) return;
    if (element.namespaceURI !== XHTML_NAMESPACE || element.localName !== 'input') return;
    const input = element as HTMLInputElement;
    if (input.type === 'checkbox' || input.type === 'radio') input.checked = attributes?.has('checked') ?? false;
}

function renderPlanAttributeValue(element: Element, name: string): string | null {
    const expanded = renderAttributeExpandedName(name);
    return expanded
        ? element.getAttributeNS(expanded.namespace, expanded.localName)
        : element.getAttribute(name);
}

function renderPlanAttributeNode(element: Element, name: string): Attr | null {
    const expanded = renderAttributeExpandedName(name);
    return expanded
        ? element.getAttributeNodeNS(expanded.namespace, expanded.localName)
        : element.getAttributeNode(name);
}

function removeRenderPlanAttribute(element: Element, name: string): void {
    const expanded = renderAttributeExpandedName(name);
    if (expanded) {
        element.removeAttributeNS(expanded.namespace, expanded.localName);
    }
    const removedSelected = name === 'selected' && element.hasAttribute(name);
    const preserveChecked = protectNativeCheckedEdit(element, name);
    const removedChecked = name === 'checked' && element.hasAttribute(name);
    const removedValue = name === 'value' && element.hasAttribute(name);
    element.removeAttribute(name);
    if (removedSelected) queueSelectRefresh(element);
    if (removedChecked && !preserveChecked) syncRenderedCheckedPresence(element, false);
    if (removedValue) {
        syncRenderedInputValue(element, '');
        if (element.localName === 'select') queueSelectRefresh(element);
    }
}

function renderAttributeExpandedName(name: string): { namespace: string; localName: string } | undefined {
    if (name.startsWith('xlink:') && name.length > 'xlink:'.length) {
        return { namespace: XLINK_NAMESPACE, localName: name.slice('xlink:'.length) };
    }
    if (name.startsWith('xml:') && name.length > 'xml:'.length) {
        return { namespace: XML_NAMESPACE, localName: name.slice('xml:'.length) };
    }
    return undefined;
}

function isAttributeElement(value: Element | ReadonlyMap<string, string>): value is Element {
    return 'attributes' in value && typeof value.getAttribute === 'function';
}

function captureRenderRangeFocus(bounds: RenderPlanDomRange): RenderRangeFocusSnapshot | null {
    const parent = bounds.start.parentNode;
    const document = parent?.ownerDocument;
    const active = document?.activeElement;
    if (!active || !isNodeInsideRenderRange(active, bounds)) {
        return null;
    }
    return {
        bounds,
        element: active,
        renderId: renderIdentity(active),
        owner: producedFocusOwner(active),
        selection: captureTextControlSelection(active),
        editableSelection: captureEditableSelection(active),
    };
}

function captureEditableSelection(element: Element): RenderRangeFocusSnapshot['editableSelection'] {
    if (!(element as HTMLElement).isContentEditable) return undefined;
    const selection = element.ownerDocument.getSelection();
    if (!selection?.anchorNode || !selection.focusNode || !element.contains(selection.anchorNode) || !element.contains(selection.focusNode)) return undefined;
    return { anchor: selection.anchorNode, anchorOffset: selection.anchorOffset, focus: selection.focusNode, focusOffset: selection.focusOffset };
}

function restoreRenderRangeFocus(snapshot: RenderRangeFocusSnapshot | null): void {
    if (!snapshot) {
        return;
    }
    const active = snapshot.element.ownerDocument.activeElement;
    // A capability may deliberately transfer focus while its owner is removed.
    // Reconciliation must not undo that newer decision.
    if (active && active !== snapshot.element && active !== snapshot.element.ownerDocument.body) return;
    const element = focusRestorationElement(snapshot);
    if (!element) {
        return;
    }
    const document = element.ownerDocument;
    if (document.activeElement !== element) {
        focusElement(element);
    }
    restoreTextControlSelection(element, snapshot.selection);
    const point = snapshot.editableSelection;
    if (point && element === snapshot.element && element.contains(point.anchor) && element.contains(point.focus)) {
        const length = (node: Node) => node.nodeType === 3 ? (node.nodeValue?.length ?? 0) : node.childNodes.length;
        const anchorOffset = Math.min(point.anchorOffset, length(point.anchor)), focusOffset = Math.min(point.focusOffset, length(point.focus));
        const selection = document.getSelection();
        if (selection && (selection.anchorNode !== point.anchor || selection.focusNode !== point.focus
            || selection.anchorOffset !== anchorOffset || selection.focusOffset !== focusOffset)) {
            selection.setBaseAndExtent(point.anchor, anchorOffset, point.focus, focusOffset);
        }
    }
}

function focusRestorationElement(snapshot: RenderRangeFocusSnapshot): Element | null {
    if (snapshot.element.isConnected) {
        return snapshot.element;
    }
    return snapshot.renderId ? findElementByRenderIdentityInRange(snapshot.bounds, snapshot.renderId, snapshot.owner) : null;
}

function producedFocusOwner(element: Element): Element | null {
    for (let owner: Element | null = element; owner; owner = owner.parentElement) {
        if ([...owner.children].some(child => child.localName === 'template' && child.getAttribute('data-cem-island') === 'instance')) return owner;
    }
    return null;
}

function focusElement(element: Element): void {
    const focusable = element as Element & { focus?: (options?: FocusOptions) => void };
    if (typeof focusable.focus !== 'function') {
        return;
    }
    try {
        focusable.focus({ preventScroll: true });
    } catch {
        focusable.focus();
    }
}

function captureTextControlSelection(element: Element): TextControlSelectionSnapshot | undefined {
    const control = element as Element & {
        selectionStart?: number | null;
        selectionEnd?: number | null;
        selectionDirection?: 'forward' | 'backward' | 'none' | null;
    };
    try {
        const start = control.selectionStart;
        const end = control.selectionEnd;
        if (typeof start !== 'number' || typeof end !== 'number') {
            return undefined;
        }
        return { start, end, direction: control.selectionDirection ?? 'none' };
    } catch {
        return undefined;
    }
}

function restoreTextControlSelection(element: Element, selection: TextControlSelectionSnapshot | undefined): void {
    if (!selection) {
        return;
    }
    const control = element as Element & {
        value?: string;
        setSelectionRange?: (start: number, end: number, direction?: 'forward' | 'backward' | 'none') => void;
    };
    if (typeof control.setSelectionRange !== 'function') {
        return;
    }
    const valueLength = typeof control.value === 'string' ? control.value.length : Number.POSITIVE_INFINITY;
    const start = Math.min(selection.start, valueLength);
    const end = Math.min(selection.end, valueLength);
    try {
        control.setSelectionRange(start, end, selection.direction);
    } catch {
        // Some input types do not support text selection. Focus preservation still applies.
    }
}

function isNodeInsideRenderRange(node: Node, bounds: RenderPlanDomRange): boolean {
    const parent = bounds.start.parentNode;
    if (!parent || bounds.end.parentNode !== parent) {
        return false;
    }
    let top: Node | null = node;
    while (top && top.parentNode !== parent) {
        top = top.parentNode;
    }
    if (!top) {
        return false;
    }
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        if (current === top) {
            return true;
        }
        current = current.nextSibling;
    }
    return false;
}

function findElementByRenderIdentityInRange(bounds: RenderPlanDomRange, id: string, owner: Element | null): Element | null {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        const found = findElementByRenderIdentity(current, id, owner);
        if (found) {
            return found;
        }
        current = current.nextSibling;
    }
    return null;
}

export function findNodeByRenderIdentityInRange(bounds: RenderPlanDomRange, id: string, options: RenderPlanApplyOptions = {}): Node | null {
    let current = bounds.start.nextSibling;
    while (current && current !== bounds.end) {
        const found = findNodeByRenderIdentity(current, id, options);
        if (found) {
            return found;
        }
        current = current.nextSibling;
    }
    return null;
}

function findNodeByRenderIdentity(node: Node, id: string, options: RenderPlanApplyOptions): Node | null {
    if (options.preserveNode?.(node)) return null;
    const identity =
        (node as Node & { cemRenderNodeId?: string }).cemRenderNodeId ??
        (node.nodeType === 1 ? renderIdentity(node) : null);
    if (identity === id) {
        return node;
    }
    const authored = node.nodeType === 1 ? options.authoredChildContainer?.(node as Element) : undefined;
    const container = authored ?? (node.nodeType === 1 ? renderPlanElementChildContainer(node as Element) : node);
    const envelope = authored && capturedPayloadEnvelopes.get(authored);
    if (container !== node) authoredInputParents.set(container, node);
    if (envelope) authoredInputParents.set(envelope, node);
    if (envelope && renderIdentity(envelope) === id) return envelope;
    for (let child = container.firstChild; child; child = child.nextSibling) {
        const found = findNodeByRenderIdentity(child, id, options);
        if (found) {
            return found;
        }
    }
    return null;
}

function findElementByRenderIdentity(node: Node, id: string, owner: Element | null): Element | null {
    if (node.nodeType === 1 && renderIdentity(node) === id && producedFocusOwner(node as Element) === owner) {
        return node as Element;
    }
    for (let child = node.firstChild; child; child = child.nextSibling) {
        const found = findElementByRenderIdentity(child, id, owner);
        if (found) {
            return found;
        }
    }
    return null;
}

const checkpointNodeIdentities = new WeakMap<Element, { id: string; instanceId: string }>();
/** Renderer-issued identity witness, including retained materialized projections. */
export function checkpointRenderedNodeIdentity(element: Element, instanceId?: string): string | undefined {
    const witness = checkpointNodeIdentities.get(element);
    const id = witness && (instanceId === undefined || witness.instanceId === instanceId) ? witness.id : undefined;
    return id && element.getAttribute(RENDER_NODE_ID_ATTR) === id
        && (element as Element & { cemRenderNodeId?: string }).cemRenderNodeId === id ? id : undefined;
}

function renderIdentity(node: Node): string | null {
    if (node.nodeType !== 1) {
        return null;
    }
    const element = node as Element & { cemRenderNodeId?: string };
    if (element.cemRenderNodeId) {
        return element.cemRenderNodeId;
    }
    const serialized = element.getAttribute(RENDER_NODE_ID_ATTR);
    if (serialized) {
        element.cemRenderNodeId = serialized;
        return serialized;
    }
    return null;
}

function mirrorRenderIdentity(element: Element, id: string, instanceId?: string): void {
    if (instanceId) checkpointNodeIdentities.set(element, { id, instanceId });
    else if (checkpointNodeIdentities.get(element)?.id !== id) checkpointNodeIdentities.delete(element);
    (element as Element & { cemRenderNodeId?: string }).cemRenderNodeId = id;
    if (element.getAttribute(RENDER_NODE_ID_ATTR) !== id) {
        element.setAttribute(RENDER_NODE_ID_ATTR, id);
    }
}

function resolveAttribute(
    name: string,
    value: string,
    values: Record<string, TemplateValue>,
): RenderPlanAttribute | undefined {
    const wholeExpression = value.match(/^\{\s*\$([A-Za-z_][\w.-]*)\s*\}$/);
    if (wholeExpression) {
        const resolved = values[wholeExpression[1]] ?? null;
        if (resolved === null || resolved === false) {
            return undefined;
        }
        return { name, value: resolved === true ? '' : resolved };
    }
    return { name, value: interpolateAttribute(value, values) };
}

function interpolateText(text: string, values: Record<string, TemplateValue>): string {
    return text.replace(/\$\{\s*\$([A-Za-z_][\w.-]*)\s*\}/g, (_, name: string) => valueToText(values[name] ?? null));
}

function interpolateAttribute(value: string, values: Record<string, TemplateValue>): string {
    return value.replace(/\{\s*\$([A-Za-z_][\w.-]*)\s*\}/g, (_, name: string) => valueToText(values[name] ?? null));
}

function valueToText(value: TemplateValue): string {
    return value === null ? '' : String(value);
}

function diffRenderPlans(previous: RenderPlan | null, next: RenderPlan, textNodeIdsAvailable = true): DomPatchOp[] {
    const ambiguous = (nodes: readonly RenderPlanNode[]) => new Set(nodes.map(renderNodeId)).size !== nodes.length;
    if (!previous || renderPlanOwnerKey(previous) !== renderPlanOwnerKey(next)
        || ambiguous(previous.nodes) || ambiguous(next.nodes)) {
        return next.nodes.length ? next.nodes.map(node => ({
            op: 'replaceScope', scopeId: next.producedTag, node: structuredPatchNode(node),
            reason: previous ? 'fallback' : 'first-render',
        })) : [{ op: 'reconcileRoots', children: [] }];
    }
    if (previous.nodes.length !== next.nodes.length
        || previous.nodes.some((node, index) => node.kind !== next.nodes[index].kind || renderNodeId(node) !== renderNodeId(next.nodes[index]))
        || (!textNodeIdsAvailable && previous.nodes.some((node, index) => changedTextTarget(node, next.nodes[index])))) {
        return [{ op: 'reconcileRoots', children: next.nodes.map(structuredPatchNode) }];
    }
    const ops: DomPatchOp[] = [];
    for (let index = 0; index < next.nodes.length; index += 1) {
        diffRenderNode(previous.nodes[index], next.nodes[index], ops, textNodeIdsAvailable);
    }
    return ops;
}

function changedTextTarget(previous: RenderPlanNode, next: RenderPlanNode): boolean {
    return previous.kind !== 'element' && (next.kind === 'element' || previous.kind !== next.kind
        || previous.text !== next.text || renderNodeId(previous) !== renderNodeId(next));
}

function diffRenderNode(previous: RenderPlanNode, next: RenderPlanNode, ops: DomPatchOp[], textNodeIdsAvailable: boolean): void {
    if (previous.kind !== next.kind || renderNodeId(previous) !== renderNodeId(next)) {
        ops.push({ op: 'replace', target: renderNodeTarget(previous), node: structuredPatchNode(next) });
        return;
    }

    if (previous.kind === 'text' && next.kind === 'text') {
        if (previous.text !== next.text) {
            ops.push({ op: 'setText', target: renderNodeTarget(previous), value: next.text });
        }
        return;
    }

    if (previous.kind === 'comment' && next.kind === 'comment') {
        if (previous.text !== next.text) {
            ops.push({ op: 'setText', target: renderNodeTarget(previous), value: next.text });
        }
        return;
    }

    if (previous.kind === 'element' && next.kind === 'element') {
        if (previous.tag !== next.tag || previous.namespace !== next.namespace) {
            ops.push({ op: 'replace', target: renderNodeTarget(previous), node: structuredPatchNode(next) });
            return;
        }

        diffAttributes(previous, next, ops);
        if (previous.children.length !== next.children.length
            || renderChildrenMoved(previous.children, next.children)
            || (!textNodeIdsAvailable && previous.children.some((node, index) => changedTextTarget(node, next.children[index])))) {
            ops.push({
                op: 'reconcileChildren',
                target: renderNodeTarget(previous),
                children: next.children.map(structuredPatchNode),
            });
            return;
        }
        for (let index = 0; index < next.children.length; index += 1) {
            diffRenderNode(previous.children[index], next.children[index], ops, textNodeIdsAvailable);
        }
        return;
    }

    ops.push({ op: 'replace', target: renderNodeTarget(previous), node: structuredPatchNode(next) });
}

function renderChildrenMoved(previous: readonly RenderPlanNode[], next: readonly RenderPlanNode[]): boolean {
    let previousIds: Set<string> | undefined;
    return next.some((node, index) => {
        const id = renderNodeId(node);
        if (id === renderNodeId(previous[index])) return false;
        previousIds ??= new Set(previous.map(renderNodeId));
        return previousIds.has(id);
    });
}

function diffAttributes(
    previous: Extract<RenderPlanNode, { kind: 'element' }>,
    next: Extract<RenderPlanNode, { kind: 'element' }>,
    ops: DomPatchOp[],
): void {
    const previousAttributes = attributeRecord(previous.attributes);
    const nextAttributes = attributeRecord(next.attributes);
    const previousNative = new Map(previous.attributes.map(a => [a.name, a.nativeValue]));
    const nextNative = new Map(next.attributes.map(a => [a.name, a.nativeValue]));
    const target = renderNodeTarget(previous);
    for (const name of Object.keys(previousAttributes).sort()) {
        if (!(name in nextAttributes)) {
            ops.push({ op: 'setAttribute', target, name, value: null });
        }
    }
    for (const name of Object.keys(nextAttributes).sort()) {
        if (previousAttributes[name] !== nextAttributes[name] || !sameNativeCemValue(previousNative.get(name), nextNative.get(name))) {
            ops.push({ op: 'setAttribute', target, name, value: nextAttributes[name], ...(nextNative.get(name) ? { nativeValue: nextNative.get(name) } : {}) });
        }
    }
}

function attributeRecord(attributes: readonly RenderPlanAttribute[]): Record<string, string> {
    return Object.fromEntries(attributes.map((attribute) => [attribute.name, attribute.value]));
}

function renderNodeId(node: RenderPlanNode): string {
    return node.kind === 'element' ? node.renderNodeId : textNodePatchId(node);
}

function renderNodeTarget(node: RenderPlanNode): DomPatchTarget {
    return { kind: 'render-node', id: renderNodeId(node) };
}

function structuredPatchNode(node: RenderPlanNode): PatchNodePayload {
    return { encoding: 'structured-node-v1', node: serializeRenderNode(node) };
}

function serializeRenderNode(node: RenderPlanNode): SerializedNode {
    if (node.kind === 'text' || node.kind === 'comment') {
        return {
            kind: node.kind,
            renderNodeId: textNodePatchId(node),
            text: node.text,
            sourceMapRef: node.sourceMapRef,
        };
    }

    return {
        kind: 'element',
        renderNodeId: node.renderNodeId,
        tagName: node.tag,
        namespace: node.namespace,
        attributes: attributeRecord(node.attributes),
        ...(node.attributes.some(a => a.nativeValue) ? { nativeAttributes: Object.fromEntries(node.attributes.filter(a => a.nativeValue).map(a => [a.name, a.nativeValue!])) } : {}),
        children: node.children.map(serializeRenderNode),
        sourceMapRef: node.sourceMapRef,
    };
}

function textNodePatchId(node: Extract<RenderPlanNode, { kind: 'text' | 'comment' }>): string {
    if (node.renderNodeId) return node.renderNodeId;
    return node.sourceMapRef?.frame ? `text:${node.sourceMapRef.frame}` : `text:${stableTextHash(node.text)}`;
}

function stableTextHash(text: string): string {
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
        hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
    }
    return hash.toString(16);
}

function stableJsonDigest(value: unknown, binaries = new Map<ArrayBuffer, string>()): string {
    const canonical = stableJsonStringify(value, binaries);
    let hash = 0xcbf29ce484222325n;
    const prime = 0x100000001b3n;
    const mask = 0xffffffffffffffffn;
    for (let index = 0; index < canonical.length; index += 1) {
        hash ^= BigInt(canonical.charCodeAt(index));
        hash = (hash * prime) & mask;
    }
    return hash.toString(16).padStart(16, '0');
}

function cloneStableJsonValue(value: unknown): unknown {
    assertProcessingBoundaryValue(value);
    return structuredClone(value);
}

function stableJsonStringify(value: unknown, binaries: Map<ArrayBuffer, string>): string {
    if (value instanceof ArrayBuffer) {
        let digest = binaries.get(value);
        if (digest === undefined) {
            // Native attributes share an immutable artifact. Hash actual bytes once
            // per call; never trust supplied contentHash metadata or cache across mutations.
            let hash = 0xcbf29ce484222325n;
            for (const byte of new Uint8Array(value)) hash = ((hash ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
            digest = hash.toString(16).padStart(16, '0');
            binaries.set(value, digest);
        }
        return `{"$cemBinaryDigest":{"bytes":${value.byteLength},"fnv1a64":"${digest}"}}`;
    }
    if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return JSON.stringify(value);
    }
    if (Array.isArray(value)) {
        return `[${value.map((item) => stableJsonStringify(item === undefined ? null : item, binaries)).join(',')}]`;
    }
    if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        const entries = Object.keys(record)
            .filter((key) => record[key] !== undefined)
            .sort()
            .map((key) => `${JSON.stringify(key)}:${stableJsonStringify(record[key], binaries)}`);
        return `{${entries.join(',')}}`;
    }
    throw new TypeError(`Edge render-state content is not JSON-serializable: ${String(value)}`);
}

function edgeRenderStateKey(revision: RenderRevision): string {
    return ['edge-state', revision.scopePolicyStamp, revision.instanceId, ...ariaReferenceProfileKey(revision.ariaReferenceProfile)].join(':');
}

/** DOM belongs to one instance/template/policy/profile, independently of data revisions. */
export function renderPlanOwnerKey(plan: RenderPlanIdentity): string {
    return JSON.stringify([RENDER_ENGINE_VERSION, plan.producedTag, plan.instanceId,
        plan.templateArtifactId, plan.scopePolicyStamp, plan.outputTarget,
        ...ariaReferenceProfileKey(plan.ariaReferenceProfile)]);
}

export function renderRevisionKey(revision: RenderRevision): string {
    return JSON.stringify([
        revision.instanceId,
        revision.dataRevision,
        revision.templateArtifactId,
        revision.scopePolicyStamp,
        revision.outputTarget,
        revision.renderAttempt ?? 0,
        ...ariaReferenceProfileKey(revision.ariaReferenceProfile),
    ]);
}

function patchTransactionId(plan: RenderPlan): string {
    return [
        'patch',
        plan.instanceId,
        plan.templateArtifactId,
        plan.dataRevision,
        plan.scopePolicyStamp,
        plan.renderAttempt ?? 0,
        ...ariaReferenceProfileKey(plan.ariaReferenceProfile),
    ].join(':');
}

function isTopLevelNonOutputNode(node: TemplateSourceNode): boolean {
    if (node.kind === 'element') {
        return node.tag === ATTRIBUTE_DECLARATION_TAG || node.tag === SLICE_DECLARATION_TAG;
    }
    return node.kind === 'text' && node.text.trim().length === 0;
}
