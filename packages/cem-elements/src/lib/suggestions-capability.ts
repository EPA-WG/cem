import { registerCemProviderHandoff, validateCemProviderSource } from './checkpoint-provider-handoff.js';
import { equalCheckpointState } from './checkpoint-form-resume.js';
import { checkpointXmlSource } from './checkpoint-interactions.js';
import { checkpointInactiveDatalist, createLocalDatalist, nativeDatalistConfiguration, type CemNativeDatalistAttachment } from './native-datalist-attachment.js';
import { captureLocalSuggestions, localSuggestionsNamespaceStamp } from './local-suggestions-capture.js';
import type { DataIslandSnapshot, CemProducedElementBehavior, CemProducedElementBehaviorContext } from './cem-elements.js';
import { connectCemSuggestionsController, cemSuggestionsControllerHandoff, type CemSuggestionsController, type CemSuggestionsControllerOptions, type CemSuggestionsFeedback } from './suggestions-controller.js';
import { resolveCemSuggestionsEditor } from './suggestions-editor.js';
import { CemNativeCapabilitySession } from './native-capability-session.js';
import { CemSuggestionsPlacementCoordinator, type CemSuggestionsPlacementLease } from './suggestions-placements.js';
import type { CemNativeSuggestionsBinding, CemNativeSuggestionsPublication } from './native-suggestions-publication.js';
import type { CemProcessingHost } from './internal/runtime-support/processing-host.js';
import type { CemValueArtifactLimits } from './native-values.js';
import { observeInteractionReferences, reportInteractionReference } from './interaction-reference.js';

interface State {
    context: CemProducedElementBehaviorContext;
    options?: CemSuggestionsControllerOptions;
    controller?: CemSuggestionsController;
    observer?: MutationObserver;
    stopReferences?: () => void;
    focusListener?: () => void;
    queued: boolean;
    parked?: boolean;
    stopHandoff?: () => void;
    configuration?: string;
    local?: LocalState;
    native?: CemNativeDatalistAttachment;
    nativeConfiguration?: string;
    localBlocked?: boolean;
    feedback?: CemSuggestionsFeedback;
    status?: HTMLElement;
    statusText?: string;
    busyListbox?: HTMLElement;
}
export interface CemLocalSuggestionsEnvironment {
    snapshot: DataIslandSnapshot;
    owner: CemProcessingHost;
    limits: CemValueArtifactLimits;
    optionsSources: readonly Element[];
    labelSources: readonly Element[];
    sourceRoot?: Element;
    ownsEditor(editor: HTMLElement): boolean;
    current(): boolean;
}
interface LocalState {
    options: CemSuggestionsControllerOptions;
    template?: HTMLTemplateElement;
    sourceTemplate?: HTMLTemplateElement;
    sourceLabels: readonly HTMLTemplateElement[];
    provider: object;
    abort: AbortController;
    binding?: CemNativeSuggestionsBinding;
    publication?: CemNativeSuggestionsPublication;
    release(): void;
}
const states = new WeakMap<HTMLElement, State>();
/** Package-private read-only view of the active shared controller. */
export function cemSuggestionsControllerFor(instance: HTMLElement): CemSuggestionsController | undefined { return states.get(instance)?.controller; }
function stop(state: State): void {
    state.controller?.disconnect(); state.controller = undefined; state.options = undefined;
    clearFeedback(state); state.feedback = undefined;
}
function clearFeedback(state: State): void {
    if (state.status && !state.status.childElementCount && state.status.textContent === state.statusText) state.status.textContent = '';
    state.status = undefined; state.statusText = undefined;
    if (state.busyListbox?.getAttribute('aria-busy') === 'true') state.busyListbox.removeAttribute('aria-busy');
    state.busyListbox = undefined;
}
/** Plain-text feedback targets are declaration-owned; this adapter never touches the field. */
function presentFeedback(instance: HTMLElement, state: State, listbox: HTMLElement): void {
    const feedback = state.feedback;
    if (state.busyListbox && state.busyListbox !== listbox) clearFeedback(state);
    if (feedback?.state === 'pending') { if (listbox.getAttribute('aria-busy') !== 'true') listbox.setAttribute('aria-busy', 'true'); state.busyListbox = listbox; }
    else if (state.busyListbox) { if (state.busyListbox.getAttribute('aria-busy') === 'true') state.busyListbox.removeAttribute('aria-busy'); state.busyListbox = undefined; }
    const targets = [...instance.children].filter(child => child.getAttribute('part')?.split(/\s+/).includes('status'));
    const status = targets.length === 1 && targets[0] instanceof HTMLElement ? targets[0] : undefined;
    if (!status || status.getAttribute('role') !== 'status' || status.getAttribute('aria-live') !== 'polite' || status.getAttribute('aria-atomic') !== 'true'
        || status.childElementCount || status.matches('[slot],[tabindex],[autofocus],[contenteditable]:not([contenteditable="false"])')) {
        if (state.status && !state.status.childElementCount && state.status.textContent === state.statusText) state.status.textContent = '';
        state.status = undefined; state.statusText = undefined;
        reportInteractionReference(instance, targets.length ? 'suggestions-status-conflict' : undefined, 'suggestions-feedback'); return;
    }
    reportInteractionReference(instance, undefined, 'suggestions-feedback');
    if (state.status && state.status !== status && !state.status.childElementCount && state.status.textContent === state.statusText) state.status.textContent = '';
    let text = '';
    if (feedback?.qualifying) {
        const message = feedback.state === 'pending' ? 'pending-message' : feedback.state === 'failed' ? 'failure-message'
            : feedback.state === 'ready' ? feedback.eligibleCount === 0 ? 'empty-message' : feedback.eligibleCount === 1 ? 'single-message' : 'multiple-message' : undefined;
        text = message ? status.getAttribute(message)?.replaceAll('%count', String(feedback.eligibleCount)) ?? '' : '';
        if (feedback.state === 'failed') text = instance.getAttribute('options-error')?.trim() || text;
    }
    // Preserve the live-region node and avoid repeating unchanged announcements on previews/renders.
    if (status.textContent !== text) status.textContent = text;
    state.status = status; state.statusText = text;
}
/** Host revocation is synchronous; authorization and leases never enter a snapshot. */
export function refreshCemSuggestionsAuthorization(instance: HTMLElement): void {
    const state = states.get(instance); if (!state) return;
    const hadNative = !!state.native;
    state.native?.release(); state.native = undefined; state.nativeConfiguration = undefined;
    if (hadNative) state.context.requestRender();
    if (state.local) { stop(state); state.local.release(); state.local = undefined; }
    state.localBlocked = false;
    synchronize(instance, state);
}
export function localCemSuggestionsBinding(instance: HTMLElement, snapshot: DataIslandSnapshot): CemNativeSuggestionsBinding | undefined {
    const state = states.get(instance);
    if (state?.native) return state.native.bind(snapshot);
    const local = state?.local;
    if (!local?.binding?.valid || !local.options.current?.()) return undefined;
    // Each render acquires its own lease; the source/publication stay native.
    return local.publication?.bind({ instanceId: snapshot.instanceId, scopePolicyStamp: snapshot.scopePolicyStamp,
        revision: snapshot.dataRevision, current: local.options.current });
}
function releaseLocal(state: State): void { state.local?.release(); state.local = undefined; }

function localInputs(instance: HTMLElement, state: State, resumeRevision?: string): CemSuggestionsControllerOptions | undefined {
    const runtime = state.context.runtime, environment = runtime.localSuggestionsEnvironmentFor(instance);
    if (!environment || state.localBlocked) { releaseLocal(state); return undefined; }
    const endpoint = resolveCemSuggestionsEditor(instance);
    if (!endpoint.host || !endpoint.provider) throw new Error('Local suggestions requires an exact editor provider');
    const { host: editorHost, provider } = endpoint;
    const templates = [...instance.children].filter(child => child.getAttribute('slot') === 'options');
    const labels = [...instance.children].filter(child => ['option', 'group-label'].includes(child.getAttribute('slot') ?? ''));
    const surfaces = [...instance.children].filter(child => child.getAttribute('part')?.split(/\s+/).includes('surface'));
    if (endpoint.code || instance.hasAttribute('editor-for') || instance.hasAttribute('options')
        || environment.snapshot.nativeAttributes?.some(attribute => ['options', 'editor-for'].includes(attribute.name))
        || environment.labelSources.length !== labels.length
        || labels.some(label => !(label instanceof HTMLTemplateElement) || label.getAttribute('type') !== 'text/cem-ml')
        || environment.labelSources.some(label => !(label instanceof HTMLTemplateElement) || label.getAttribute('type') !== 'text/cem-ml')
        || ['option', 'group-label'].some(slot => labels.filter(label => label.getAttribute('slot') === slot).length > 1)
        || environment.optionsSources.length !== templates.length
        || environment.optionsSources.some(source => !(source instanceof HTMLTemplateElement))
        || templates.length > 1 || templates.length === 1 && !(templates[0] instanceof HTMLTemplateElement)
        || surfaces.length !== 1 || !(surfaces[0] instanceof HTMLElement) || surfaces[0].getAttribute('role') !== 'listbox'
        || surfaces[0].getAttribute('popover') !== 'manual' || surfaces[0].hasAttribute('slot') || !environment.ownsEditor(editorHost)) {
        throw new Error('Local suggestions requires exact local slots without explicit input conflicts');
    }
    const template = templates[0] as HTMLTemplateElement | undefined, listbox = surfaces[0] as HTMLElement;
    const sourceTemplate = environment.optionsSources[0] as HTMLTemplateElement | undefined;
    const sourceLabels = environment.labelSources as readonly HTMLTemplateElement[];
    const previous = state.local;
    if (previous && previous.template === template && previous.sourceTemplate === sourceTemplate && previous.sourceLabels.length === sourceLabels.length && previous.sourceLabels.every((label, i) => label === sourceLabels[i]) && previous.provider === provider
        && previous.options.editorHost === editorHost && previous.options.listbox === listbox && previous.options.current?.()) return previous.options;
    if (resumeRevision === undefined) stop(state);
    releaseLocal(state);
    const capturedSources = [...(sourceTemplate ? [sourceTemplate] : []), ...sourceLabels];
    const namespaces = localSuggestionsNamespaceStamp(capturedSources, environment.limits);
    const sourceText = captureLocalSuggestions(instance.ownerDocument, sourceTemplate, sourceLabels, environment.limits);
    const sourceRevision = resumeRevision ?? crypto.randomUUID();
    const checkpointSource = runtime.checkpointCaptureEnabledFor(instance) ? checkpointXmlSource(sourceText, instance.baseURI, sourceRevision,
        'seq:where(input.children.children, fn(n) => n.name == "options").children', {
            option: sourceLabels.some(label => label.slot === 'option') ? 'seq:where(input.children.children, fn(n) => n.name == "option-label")' : null,
            group: sourceLabels.some(label => label.slot === 'group-label') ? 'seq:where(input.children.children, fn(n) => n.name == "group-label")' : null,
        }) : undefined;

    const abort = new AbortController(), coordinator = new CemSuggestionsPlacementCoordinator(instance.getRootNode() as Document | ShadowRoot, environment.limits);
    let session: Promise<CemNativeCapabilitySession> | undefined, settledSession: CemNativeCapabilitySession | undefined, publication: CemNativeSuggestionsPublication | undefined;
    let released = false;
    let latest = 0, leases: CemSuggestionsPlacementLease[] = [], stopOwner: (() => void) | undefined;
    const queue = () => { queueMicrotask(() => synchronize(instance, state)); };
    const sourceObserver = new MutationObserver(() => { if (state.local === local) { stop(state); releaseLocal(state); queue(); } });
    if (environment.sourceRoot) sourceObserver.observe(environment.sourceRoot, { childList: true });
    if (sourceTemplate) sourceObserver.observe(sourceTemplate, { attributes: true });
    if (sourceTemplate) sourceObserver.observe(sourceTemplate.content, { childList: true, subtree: true, attributes: true, characterData: true });
    for (const label of sourceLabels) { sourceObserver.observe(label, { attributes: true }); sourceObserver.observe(label.content, { childList: true, subtree: true, attributes: true, characterData: true }); }
    const local: LocalState = { template, sourceTemplate, sourceLabels, provider, abort,
        options: { editorHost, listbox,
            checkpointSource: () => {
                if (!checkpointSource || !local.options.current?.()) return undefined;
                // Once preparation exists, the retained native session must be
                // covered by its exact capsule, including inactive source intent.
                return settledSession ? settledSession.checkpointSourceIntent() : session ? undefined : structuredClone(checkpointSource);
            },
            current: () => {
                let sameNamespaces = false;
                try { sameNamespaces = namespaces === localSuggestionsNamespaceStamp(capturedSources, environment.limits); } catch { /* invalid capture revokes this source revision */ }
                if (sourceObserver.takeRecords().length || !sameNamespaces) { abort.abort(); queue(); }
                return !abort.signal.aborted && state.local === local && environment.current()
                    && resolveCemSuggestionsEditor(instance).provider === provider
                    && editorHost.parentElement === instance && listbox.parentElement === instance
                    && !instance.hasAttribute('editor-for') && !instance.hasAttribute('options')
                    && [...instance.children].filter(child => child.getAttribute('slot') === 'options').length === (template ? 1 : 0)
                    && (!template || template.parentElement === instance)
                    && runtime.localSuggestionsSourceCurrent(instance, sourceTemplate, sourceLabels);
            },
            async prepare(query, queryRevision) {
                if (!local.options.current?.()) throw new Error('Local suggestions authority is unavailable');
                const operation = ++latest;
                for (const lease of leases) lease.dispose(); leases = [];
                local.binding?.release(); local.binding = undefined; local.publication = undefined;
                void publication?.release().catch(() => undefined); publication = undefined;
                const ready = () => (instance.getAttribute('options-state') ?? 'ready') === 'ready';
                const controls = () => ['filter', 'filter-by', 'options-revision', 'options-query-revision', 'options-policy'].map(name => instance.getAttribute(name)).join('\u0000');
                const capturedControls = controls();
                const queryCurrent = () => local.options.current?.() === true && latest === operation && ready() && controls() === capturedControls;
                if (!ready()) throw new Error('Local suggestions source is pending, failed or has invalid readiness');
                if (!session) {
                    // Serialize the authored inert DOM only at the explicit XML import boundary.
                    const bytes = new TextEncoder().encode(sourceText);
                    session = CemNativeCapabilitySession.prepare(environment.owner, { action: 'prepare', adapter: 'suggestions-v1',
                        handle: { sessionKey: crypto.randomUUID(), instanceId: environment.snapshot.instanceId,
                            scopePolicyStamp: environment.snapshot.scopePolicyStamp, sourceRevision },
                        sources: { kind: 'cem-native-session-import-v1', bytes: bytes.buffer as ArrayBuffer, contentType: 'application/xml', sourceUri: instance.baseURI },
                        data: {}, select: 'seq:where(input.children.children, fn(n) => n.name == "options").children', limits: environment.limits,
                        labelTemplates: {
                            ...(sourceLabels.some(label => label.slot === 'option') ? { option: 'seq:where(input.children.children, fn(n) => n.name == "option-label")' } : {}),
                            ...(sourceLabels.some(label => label.slot === 'group-label') ? { group: 'seq:where(input.children.children, fn(n) => n.name == "group-label")' } : {}),
                        },
                    }, () => local.options.current?.() === true, abort.signal, runtime.checkpointCaptureEnabledFor(instance));
                }
                const source = await session; settledSession = source;
                if (!queryCurrent()) throw new Error('Local suggestions preparation was superseded');
                const filter = instance.getAttribute('filter') ?? 'contains';
                if (!['contains', 'prefix', 'none'].includes(filter)) throw new Error('Local sources require a local filter mode');
                const next = await source.publishSuggestions({ query, queryRevision, filter: filter as 'contains' | 'prefix' | 'none',
                    ...(instance.hasAttribute('filter-by') ? { filterBy: instance.getAttribute('filter-by') ?? '' } : {}) }, queryCurrent);
                try {
                    if (!queryCurrent()) throw new Error('Local suggestions publication was superseded');
                    publication = next; local.publication = next;
                    local.binding = next.bind({ instanceId: environment.snapshot.instanceId, scopePolicyStamp: environment.snapshot.scopePolicyStamp,
                        revision: String(queryRevision), current: queryCurrent });
                    runtime.refreshElementReferences(instance); await runtime.whenRenderSettled(instance);
                    const mapped = runtime.renderedSuggestionsFor(instance);
                    if (!queryCurrent() || !mapped?.current()) throw new Error('Local suggestions has no current committed row placements');
                    const fieldProducer = (runtime.checkpointCaptureEnabledFor(editorHost) ? runtime.readInstanceSnapshot(editorHost) : runtime.snapshotInstance(editorHost)).instanceId, producer = environment.snapshot.instanceId;
                    const current = () => queryCurrent() && mapped.current();
                    const editorLease = coordinator.register({ producer: fieldProducer, revision: String(provider.revision), current,
                        kind: 'editor', element: editorHost }); leases.push(editorLease);
                    const listboxLease = coordinator.register({ producer, revision: String(queryRevision), current, kind: 'listbox', element: listbox }); leases.push(listboxLease);
                    coordinator.grant(producer, editorLease, ['editor-for']); coordinator.grant(fieldProducer, listboxLease, ['aria-controls']);
                    const rows = mapped.rows.map(row => {
                        const lease = coordinator.register({ producer, revision: String(queryRevision), current, kind: 'row', element: row.element, row: row.native });
                        leases.push(lease); coordinator.grant(fieldProducer, lease, ['aria-activedescendant']); return lease;
                    });
                    return coordinator.prepare(mapped.binding, editorLease, listboxLease, rows);
                } catch (error) { await next.release().catch(() => undefined); throw error; }
            },
        },
        release() {
            if (released) return; released = true;
            abort.abort(); sourceObserver.disconnect(); stopOwner?.(); stopOwner = undefined;
            for (const lease of leases) lease.dispose(); leases = []; coordinator.dispose();
            local.binding?.release(); local.binding = undefined; local.publication = undefined; void publication?.release().catch(() => undefined);
            void session?.then(source => source.release(), () => undefined).catch(() => undefined);
        },
    };
    state.local = local;
    stopOwner = environment.owner.onNativeAuthorityLost?.(() => { if (state.parked) return; state.localBlocked = true; stop(state); releaseLocal(state); queue(); });
    return local.options;
}
function sourceConfiguration(instance: HTMLElement): string {
    return ['filter', 'filter-by', 'options-state', 'options-revision', 'options-query-revision', 'options-policy']
        .map(name => instance.getAttribute(name)).join('\u0000');
}
function synchronize(instance: HTMLElement, state: State): void {
    if (!instance.isConnected || !state.observer || state.parked) return;
    const profile = instance.getAttribute('profile') ?? 'listbox';
    if (profile !== 'listbox') {
        if (state.controller || state.local) { stop(state); releaseLocal(state); }
        const configuration = nativeDatalistConfiguration(instance);
        const ready = (instance.getAttribute('options-state') ?? 'ready') === 'ready';
        if (state.nativeConfiguration !== configuration || !ready || profile !== 'native-datalist') {
            state.native?.release(); state.native = undefined;
            state.nativeConfiguration = configuration;
        }
        const nativeEndpoint = resolveCemSuggestionsEditor(instance, 'native-datalist');
        const nativeSurface = instance.querySelector<HTMLElement>(':scope > datalist[part~="datalist"]');
        if (!ready && nativeSurface && profile === 'native-datalist') {
            state.feedback = { state: instance.getAttribute('options-state') === 'pending' ? 'pending' : 'failed',
                queryRevision: 0, eligibleCount: 0, qualifying: !!nativeEndpoint.editor && instance.ownerDocument.activeElement === nativeEndpoint.editor };
            presentFeedback(instance, state, nativeSurface);
        } else { clearFeedback(state); state.feedback = undefined; }
        if (profile !== 'native-datalist' || !ready) {
            reportInteractionReference(instance, profile !== 'native-datalist' ? 'suggestions-profile-invalid' : 'suggestions-native-source-unavailable', 'suggestions-binding');
            return;
        }
        if (!state.native) {
            try {
                const environment = state.context.runtime.localSuggestionsEnvironmentFor(instance);
                if (!environment || state.localBlocked || state.context.runtime.suggestionsControllerInputsFor(instance)) throw new Error('Native datalist requires host admission');
                state.native = createLocalDatalist(instance, state.context, environment, () => {
                    state.native = undefined; state.context.requestRender();
                }, () => { state.localBlocked = true; state.context.requestRender(); });
            } catch { reportInteractionReference(instance, 'suggestions-native-profile-conflict', 'suggestions-binding'); return; }
        }
        state.native.reconcile(); return;
    }
    state.native?.release(); state.native = undefined; state.nativeConfiguration = undefined;
    const endpoint = resolveCemSuggestionsEditor(instance);
    let options: CemSuggestionsControllerOptions | undefined;
    try {
        options = state.context.runtime.suggestionsControllerInputsFor(instance);
        if (options) releaseLocal(state); else options = localInputs(instance, state);
    } catch { stop(state); releaseLocal(state); reportInteractionReference(instance, 'suggestions-local-input-conflict', 'suggestions-binding'); return; }
    if (endpoint.code || !options || endpoint.host !== options.editorHost || options.listbox.parentElement !== instance
        || !options.listbox.getAttribute('part')?.split(/\s+/).includes('surface') || options.listbox.hasAttribute('slot')) {
        stop(state); reportInteractionReference(instance, endpoint.code ?? 'suggestions-admission-required', 'suggestions-binding'); return;
    }
    if (!state.controller?.retained || state.options?.prepare !== options.prepare || state.options?.editorHost !== options.editorHost || state.options?.listbox !== options.listbox
        || state.options?.current !== options.current || state.options?.ancestors !== options.ancestors
        || state.options?.platformClose !== options.platformClose) {
        stop(state);
        const current = () => resolveCemSuggestionsEditor(instance).host === options.editorHost && (options.current?.() ?? true);
        try { state.controller = connectCemSuggestionsController(instance, { ...options, current,
            onFeedback(feedback) { if (state.context.runtime.checkpointCaptureEnabledFor(instance)) queueMicrotask(() => {
                state.context.runtime.checkpointInteractionSettled(instance);
                state.context.runtime.checkpointInteractionSettled(options.editorHost);
            }); state.feedback = feedback; presentFeedback(instance, state, options.listbox); options.onFeedback?.(feedback); },
        }); state.options = options; }
        catch { reportInteractionReference(instance, 'suggestions-binding-unavailable', 'suggestions-binding'); return; }
    }
    reportInteractionReference(instance, undefined, 'suggestions-binding');
    const configuration = sourceConfiguration(instance);
    if (state.configuration !== undefined && state.configuration !== configuration) void state.controller?.refresh();
    state.configuration = configuration;
    state.controller?.reconcile();
    presentFeedback(instance, state, options.listbox);
}

/** Declarative wiring uses trusted lifecycle preparation; attributes and slots alone issue no grants. */
export const CEM_SUGGESTIONS_CAPABILITY: CemProducedElementBehavior = {
    constructed(instance, context) { states.set(instance, { context, queued: false }); },
    connected(instance, context) {
        const state = states.get(instance); if (!state || state.observer) return;
        state.context = context;
        state.stopHandoff = registerCemProviderHandoff(instance, () => {
            const captured = cemSuggestionsCheckpoint(instance), editor = cemSuggestionsCheckpointEditor(instance);
            if (captured && 'phase' in captured && captured.phase === 'inactive' && (!captured.proof || captured.feedbackState !== 'unavailable')) return undefined;
            const external = state.context.runtime.suggestionsControllerInputsFor(instance);
            const renew = external?.resume?.bind(external);
            if (!captured || !editor || !state.local && !state.native && !renew || external && !renew) return undefined;
            const controller = state.controller, native = state.native, local = state.local;
            const current = () => states.get(instance) === state && state.controller === controller && state.native === native
                && state.local === local && instance.isConnected && editor.isConnected
                && (state.parked || equalCheckpointState(captured, cemSuggestionsCheckpoint(instance)));
            return { editor, presentation: state.options?.listbox, current, park() {
                if (!current() || state.parked) throw Error('cem.checkpoint.resume.provider');
                const release = controller ? cemSuggestionsControllerHandoff(controller).park() : native!.park();
                state.parked = true;
                return () => { if (!state.parked) return; state.parked = false; release(); };
            }, async renew(host, saved) {
                if (!state.parked || saved.capability?.kind !== 'suggestions') throw Error('cem.checkpoint.resume.provider');
                const expected = saved.capability.state;
                // Native validation has already approved the sealed capsule. The
                // original local source/policy is checked again before releasing it.
                const intent = { ...captured, source: expected.source };
                if ('phase' in captured && captured.phase === 'inactive' && captured.proof
                    && 'phase' in expected && expected.phase === 'inactive' && expected.proof)
                    Object.assign(intent, { proof: { ...captured.proof, source: expected.proof.source } });
                if (!equalCheckpointState(intent, expected)) throw Error('cem.checkpoint.resume.source');
                if (controller) {
                    releaseLocal(state); state.localBlocked = false;
                    const options = renew ? await renew(host) : localInputs(instance, state, expected.source.revision);
                    if (!options) throw Error('cem.checkpoint.resume.source-authority');
                    state.options = options;
                    await cemSuggestionsControllerHandoff(controller).resume({ ...options,
                        current: () => resolveCemSuggestionsEditor(instance).host === options.editorHost && (options.current?.() ?? true) }, expected);
                    await validateCemProviderSource(host, controller.checkpoint()?.source, expected.source);
                    if ('phase' in expected && expected.phase === 'inactive' && expected.proof) {
                        const fresh = controller.checkpoint();
                        await validateCemProviderSource(host, fresh && 'phase' in fresh && fresh.phase === 'inactive' ? fresh.proof?.source : undefined, expected.proof.source);
                    }
                    state.parked = false;
                } else {
                    native!.release(); state.native = undefined; state.localBlocked = false;
                    const environment = state.context.runtime.localSuggestionsEnvironmentFor(instance);
                    if (!environment) throw Error('cem.checkpoint.resume.source-authority');
                    state.native = createLocalDatalist(instance, state.context, environment,
                        () => { state.native = undefined; state.context.requestRender(); },
                        () => { state.localBlocked = true; state.context.requestRender(); }, expected.source.revision);
                    await state.native.ready();
                    await validateCemProviderSource(host, state.native.checkpoint()?.source, expected.source); state.parked = false;
                }
            } };
        });
        const queue = () => {
            if (state.queued) return;
            state.queued = true;
            const observer = state.observer;
            // DOM mutation delivery can precede the parent's atomic CSS/DOM
            // publication. Consume the committed frame, never its intermediate tree.
            void state.context.runtime.whenRenderSettled(instance).then(() => {
                if (state.observer !== observer) return;
                state.queued = false; synchronize(instance, state);
            }, () => {
                if (state.observer !== observer) return;
                state.queued = false; stop(state); releaseLocal(state);
                reportInteractionReference(instance, 'suggestions-binding-unavailable', 'suggestions-binding');
            });
        };
        state.observer = new MutationObserver(records => {
            // Scalar readiness withdraws the old presentation before a DOM
            // publication can close it natively. It evaluates no new row frame.
            if (records.some(record => record.target === instance && ['options-state', 'options-error'].includes(record.attributeName ?? ''))
                && ['pending', 'failed'].includes(instance.getAttribute('options-state') ?? '') && state.controller?.retained && state.options) {
                const configuration = sourceConfiguration(instance);
                if (state.configuration !== configuration) {
                    state.configuration = configuration; void state.controller.refresh();
                } else presentFeedback(instance, state, state.options.listbox);
            }
            queue();
        });
        state.observer.observe(instance, { childList: true, subtree: true, attributes: true,
            attributeFilter: ['profile', 'multiple', 'require-selection', 'selection-message', 'filter', 'filter-by', 'options-state', 'options-revision', 'options-query-revision', 'options-policy', 'options-error', 'options', 'editor-for', 'type', 'list', 'disabled', 'readonly', 'slot', 'part', 'role', 'popover', 'aria-live', 'aria-atomic', 'pending-message', 'failure-message', 'empty-message', 'single-message', 'multiple-message'] });
        state.stopReferences = observeInteractionReferences(instance, queue);
        state.focusListener = queue; instance.addEventListener('focusin', queue); instance.addEventListener('focusout', queue);
    },
    rendered(instance, context) { const state = states.get(instance); if (state) { state.context = context; synchronize(instance, state); } },
    disconnected(instance) {
        const state = states.get(instance); if (!state) return;
        if (state.focusListener) { instance.removeEventListener('focusin', state.focusListener); instance.removeEventListener('focusout', state.focusListener); state.focusListener = undefined; }
        state.stopHandoff?.(); state.stopHandoff = undefined; state.parked = false;
        state.observer?.disconnect(); state.observer = undefined; state.queued = false; state.stopReferences?.(); state.stopReferences = undefined;
        state.native?.release(); state.native = undefined; state.nativeConfiguration = undefined;
        stop(state); releaseLocal(state); state.localBlocked = false; state.configuration = undefined;
    },
};

/** Only a settled shared controller can admit its exact editor provider. */
export function cemSuggestionsCheckpoint(instance: HTMLElement) {
    const state = states.get(instance);
    if (!state?.observer || state.queued || state.localBlocked || instance.getAttribute('options-state') === 'pending') return undefined;
    if ((instance.getAttribute('profile') ?? 'listbox') === 'native-datalist') {
        if (state.native && !state.native.failed) return state.native.checkpoint();
        if (instance.getAttribute('options-state') !== 'failed' && !state.native?.failed) return undefined;
        if (state.context.runtime.suggestionsControllerInputsFor(instance)) return undefined;
        const environment = state.context.runtime.localSuggestionsEnvironmentFor(instance);
        return environment && checkpointInactiveDatalist(instance, state.context, environment);
    }
    return state.controller?.checkpoint();
}
export function cemSuggestionsCheckpointEditor(instance: HTMLElement): HTMLElement | undefined { const state = states.get(instance);
    return state?.native?.editorHost ?? state?.options?.editorHost ?? ((instance.getAttribute('profile') ?? 'listbox') === 'native-datalist' ? resolveCemSuggestionsEditor(instance, 'native-datalist').host : undefined); }
