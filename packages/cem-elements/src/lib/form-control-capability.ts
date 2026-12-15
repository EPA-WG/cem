import { isDomInstance } from './dom-realm.js';
import type { CemProducedElementBehavior, CemProducedElementBehaviorContext } from './cem-elements.js';
import { createCemEditorAttributeClaim, type CemEditorAttributeClaim } from './editor-attributes.js';
import { createCemEditorDatalistClaim, type CemEditorDatalistClaim } from './editor-datalist.js';

type Control = HTMLInputElement | HTMLTextAreaElement;
export type CemEditorChangeCause = 'input' | 'programmatic' | 'reset' | 'restore' | 'authored' | 'commit' | 'rebind' | 'availability' | 'composition-start' | 'composition-end' | 'claims' | 'attribute-claims';
export interface CemEditorUpdate { cause: CemEditorChangeCause; revision: number; control: Control | null }
export interface CemEditorCommit {
    revision: number;
    /** Lifecycle-prepared candidate/placement checks; synchronous and side-effect free. */
    current?(): boolean;
    /** Internal consumer provenance update, before validity and public notifications. */
    applied?(revision: number): void;
}
export interface CemEditorLease {
    /** Captured provider connection is still alive, even when exclusivity is contested. */
    readonly current: boolean;
    readonly valid: boolean;
    readonly attributes: CemEditorAttributeClaim;
    readonly datalist: CemEditorDatalistClaim;
    handlePress(event: KeyboardEvent): boolean;
    commit(value: string, request: CemEditorCommit): boolean;
    release(): void;
}
export interface CemEditorProvider {
    readonly control: Control | null;
    readonly revision: number;
    /** IME transaction, including its deferred final-input publication. */
    readonly composing: boolean;
    readonly editable: boolean;
    compositionOwned(event: KeyboardEvent): boolean;
    subscribe(listener: (update: CemEditorUpdate) => void): () => void;
    lease(owner: object): CemEditorLease;
    validity(owner: object): { set(message: string): boolean; release(): void };
}
type FormControlContext = Pick<CemProducedElementBehaviorContext, 'internals'>
    & Partial<Pick<CemProducedElementBehaviorContext, 'setSlices' | 'requestRender'>>
    & { current?(): boolean };
interface FormControlState {
    context: FormControlContext;
    authoredValue: string | null | undefined;
    controlId?: string;
    valueRequest: string | null;
    formDisabled: boolean;
    customValidity: string;
    onInput?: EventListener;
    onKeyDown?: EventListener;
    abort?: AbortController;
    provider: CemEditorProvider;
    control: Control | null;
    revision: number;
    composing: boolean;
    compositionEnd?: object;
    imePresses: Set<string>;
    handledPresses: Map<string, object>;
    listeners: Set<(update: CemEditorUpdate) => void>;
    leases: Set<object>;
    attributeClaims: Map<object, CemEditorAttributeClaim | CemEditorDatalistClaim>;
    validityClaims: Map<object, string>;
    validityOwners: Set<object>;
    generation: number;
    checkpoint?: { control: Control; revision: number; value: string };
    selectionRequest?: string;
}
const states = new WeakMap<HTMLElement, FormControlState>();
const providerEvents = new WeakSet<Event>();
// Source and packaged runtimes can coexist. Share only transient provider/event
// identities in this realm; never serialize them into an island or native input.
const EDITOR_PROVIDERS = Symbol.for('cem.editor-providers.v2');
const COMPOSITION_KEYS = Symbol.for('cem.editor-composition-keys.v1');
const EDITOR_LEASES = Symbol.for('cem.editor-leases.v1');
const environment = globalThis as typeof globalThis & {
    [EDITOR_PROVIDERS]?: WeakMap<HTMLElement, CemEditorProvider>;
    [COMPOSITION_KEYS]?: WeakSet<KeyboardEvent>;
    [EDITOR_LEASES]?: WeakMap<CemEditorLease, CemEditorProvider>;
};
const providers = environment[EDITOR_PROVIDERS] ??= new WeakMap();
const compositionKeys = environment[COMPOSITION_KEYS] ??= new WeakSet();
const editorLeases = environment[EDITOR_LEASES] ??= new WeakMap();
/** Exact transient provider ownership; a copied record cannot stand in for a lease. */
export function isCemEditorLeaseFor(lease: CemEditorLease, provider: CemEditorProvider): boolean { return editorLeases.get(lease) === provider; }
/** Captured before compositionend; native surface routes must keep this ownership. */
export function isCemEditorCompositionKey(event: KeyboardEvent): boolean { return event.isComposing || compositionKeys.has(event); }
/** Provider identity is established by the shared form capability, never a DOM selector. */
export function getCemEditorProvider(host: HTMLElement): CemEditorProvider | undefined { return providers.get(host); }
interface CheckpointConsumer { host: HTMLElement; owner: object; lease: CemEditorLease; current(): boolean; claim?(): 'attributes' | 'datalist' | 'none' | undefined }
const checkpointConsumers = new WeakMap<CemEditorProvider, Set<CheckpointConsumer>>();
const checkpointListeners = new WeakMap<(update: CemEditorUpdate) => void, CemEditorLease>();
/** Shared-controller registration, never exposed as an authored capability. */
export function registerCemEditorCheckpoint(provider: CemEditorProvider, consumer: CheckpointConsumer): () => void {
    const consumers = checkpointConsumers.get(provider) ?? new Set<CheckpointConsumer>();
    consumers.add(consumer); checkpointConsumers.set(provider, consumers);
    let active = true;
    return () => { if (!active) return; active = false; consumers.delete(consumer);
        if (!consumers.size && checkpointConsumers.get(provider) === consumers) checkpointConsumers.delete(provider); };
}
export function subscribeCemEditorCheckpoint(provider: CemEditorProvider, lease: CemEditorLease, listener: (update: CemEditorUpdate) => void): () => void {
    checkpointListeners.set(listener, lease);
    const release = provider.subscribe(listener);
    return () => { checkpointListeners.delete(listener); release(); };
}
/** Exact browser claim graph witness; does not inspect expired native authority. */
export function prepareCemEditorProviderHandoff(host: HTMLElement) {
    const state = states.get(host), consumers = state && checkpointConsumers.get(state.provider);
    if (!state || !authoredInputsCurrent(host, state) || consumers?.size !== 1 || state.composing || state.compositionEnd || state.imePresses.size || state.handledPresses.size) return undefined;
    const consumer = [...consumers][0], control = state.control, revision = state.revision;
    const entries = [state.listeners, state.leases, state.attributeClaims, state.validityClaims, state.validityOwners] as const;
    const copies = entries.map(value => [...value]);
    const scalar = () => JSON.stringify([state.generation, state.authoredValue, state.valueRequest, state.formDisabled, state.customValidity,
        state.selectionRequest, state.checkpoint && [state.checkpoint.revision, state.checkpoint.value]]);
    const captured = scalar();
    const current = () => states.get(host) === state && authoredInputsCurrent(host, state) && state.control === control && controlFor(host) === control
        && state.revision === revision && !state.composing && !state.compositionEnd && !state.imePresses.size && !state.handledPresses.size
        && checkpointConsumers.get(state.provider)?.size === 1 && checkpointConsumers.get(state.provider)?.has(consumer) === true
        && scalar() === captured && entries.every((entry, index) => {
            const now = [...entry] as unknown[]; return now.length === copies[index].length && now.every((value, n) => {
                const previous = copies[index][n]; return Array.isArray(value) && Array.isArray(previous)
                    ? value[0] === previous[0] && value[1] === previous[1] : value === previous;
            });
        });
    return { consumer: consumer.host, current, park() {
        if (!current()) throw Error('cem.checkpoint.resume.provider');
        const attributes = consumer.lease.attributes.park(), datalist = consumer.lease.datalist.park();
        let active = true;
        return () => { if (!active) return; active = false; datalist(); attributes(); };
    } };
}
/** Credential metadata is shared by native-control and private-provider capture. */
export function isCemCredentialControl(control: Element): boolean {
    return (control as HTMLInputElement).type === 'password' || (control.getAttribute('autocomplete') ?? '').toLowerCase().split(/\s+/)
        .some(token => ['current-password', 'new-password', 'one-time-code'].includes(token));
}

function formControlId(instanceId: string): string { return `${instanceId}-control`; }

/** Only the provider's empty state and deterministic label association are portable. */
export function credentialProviderSlicesAllowed(slices: Readonly<Record<string, unknown>>, instanceId: string): boolean {
    return Object.entries(slices).every(([name, value]) => {
        switch (name) {
            case 'value': return value === undefined || value === '';
            case 'formDisabled': return value === undefined || typeof value === 'boolean';
            case 'formControlId': return value === formControlId(instanceId);
            default: return false;
        }
    });
}

/** Admit only standalone providers or one exactly accounted shared consumer. */
export function cemFormControlCheckpoint(instance: HTMLElement, consumerId?: (host: HTMLElement) => string | undefined) {
    const state = states.get(instance);
    if (!state?.control || !authoredInputsCurrent(instance, state) || !state.abort || state.composing || state.compositionEnd || state.imePresses.size || state.handledPresses.size) return undefined;
    if (isCemCredentialControl(state.control) && (state.authoredValue || state.customValidity)) return undefined;
    if (state.checkpoint && (state.checkpoint.control !== state.control || state.checkpoint.revision !== state.revision || state.checkpoint.value !== state.control.value)) return undefined;
    const changeSuppression = state.checkpoint ? { revision: state.checkpoint.revision, value: state.checkpoint.value, disposition: 'suppress-once' as const } : undefined;
    let provider: { revision: number; consumer: string; validity: string } | undefined;
    if (state.listeners.size || state.leases.size || state.attributeClaims.size || state.validityClaims.size || state.validityOwners.size) {
        const consumers = checkpointConsumers.get(state.provider);
        const known = consumers?.size === 1 ? [...consumers][0] : undefined, consumer = known && consumerId?.(known.host);
        const claim = known?.claim ? known.claim() : 'attributes';
        const claimsCurrent = known && (claim === 'attributes' ? known.lease.attributes.valid && !known.lease.datalist.valid
            : claim === 'datalist' ? known.lease.datalist.valid && !known.lease.attributes.valid
                : claim === 'none' && !known.lease.attributes.valid && !known.lease.datalist.valid);
        if (!known || !consumer || !known.lease.valid || !claimsCurrent || !known.current() || state.leases.size !== 1
            || [...state.leases].some(token => (token as { owner: object }).owner !== known.owner)
            || [...state.listeners].some(listener => checkpointListeners.get(listener) !== known.lease)
            || [...state.attributeClaims.values()].some(claim => claim !== known.lease.attributes && claim !== known.lease.datalist)
            || [...state.validityOwners].some(token => (token as { owner: object }).owner !== known.owner)
            || [...state.validityClaims.keys()].some(token => (token as { owner: object }).owner !== known.owner)) return undefined;
        provider = { revision: state.revision, consumer, validity: [...state.validityClaims.values()][0] ?? '' };
    }
    return { kind: 'form-control' as const, authoredValue: state.authoredValue ?? null, formDisabled: state.formDisabled,
        customValidity: state.customValidity, selectionRequest: state.selectionRequest ?? null,
        ...(state.valueRequest ? { valueRequest: state.valueRequest } : {}), ...(provider ? { provider } : {}), ...(changeSuppression ? { changeSuppression } : {}) };
}
const validityKeys = [
    'badInput', 'customError', 'patternMismatch', 'rangeOverflow', 'rangeUnderflow',
    'stepMismatch', 'tooLong', 'tooShort', 'typeMismatch', 'valueMissing',
] as const;

/** A single string-valued native control; the produced host owns submission. */
export const CEM_FORM_CONTROL_CAPABILITY = {
    formAssociated: true,
    constructed(instance, context) {
        const state = initializeFormControl(instance, context);
        Object.defineProperties(instance, {
            value: { configurable: true, get: () => controlFor(instance)?.value ?? String(context.snapshot().slices.value ?? ''),
                set: (value: unknown) => replaceValue(instance, state, String(value), 'programmatic') },
            defaultValue: { configurable: true, get: () => instance.getAttribute('value') ?? '',
                set: (value: unknown) => instance.setAttribute('value', String(value)) },
            form: { configurable: true, get: () => context.internals?.form ?? null },
            validity: { configurable: true, get: () => context.internals?.validity },
            validationMessage: { configurable: true, get: () => context.internals?.validationMessage ?? '' },
            willValidate: { configurable: true, get: () => context.internals?.willValidate ?? false },
            labels: { configurable: true, get: () => context.internals?.labels },
            checkValidity: { configurable: true, value: () => { synchronize(instance, state); return context.internals?.checkValidity() ?? true; } },
            reportValidity: { configurable: true, value: () => { synchronize(instance, state); return context.internals?.reportValidity() ?? true; } },
            setCustomValidity: { configurable: true, value: (message: string) => {
                state.customValidity = String(message);
                synchronize(instance, state);
            } },
        });
    },
    connected(instance: HTMLElement, context: FormControlContext) {
        const state = stateFor(instance);
        state.context = context;
        if (state.onInput) return;
        const abort = new AbortController(); state.abort = abort;
        const options = { signal: abort.signal, capture: true };
        state.onInput = event => {
            if (event.target !== controlFor(instance) || providerEvents.has(event) || state.context.current?.() === false) return;
            if (event.type === 'change') {
                const saved = state.checkpoint, control = controlFor(instance);
                if (event.isTrusted && saved && saved.control === control && saved.revision === state.revision && saved.value === control?.value) {
                    event.stopImmediatePropagation(); state.checkpoint = undefined; return;
                }
            } else {
                state.checkpoint = undefined;
                state.context.setSlices?.({ value: controlFor(instance)?.value ?? '' }, { render: false });
                publish(instance, state, 'input', true);
            }
            synchronize(instance, state);
        };
        instance.addEventListener('input', state.onInput, options);
        instance.addEventListener('change', state.onInput, options);
        instance.addEventListener('compositionstart', event => {
            if (event.target !== controlFor(instance)) return;
            state.compositionEnd = undefined; state.composing = true; publish(instance, state, 'composition-start');
        }, options);
        instance.addEventListener('compositionend', event => {
            if (event.target !== controlFor(instance)) return;
            state.composing = false;
            // Native final input may follow compositionend. Keep providers and
            // checkpoint handoffs busy through this original completion task.
            const completion = {}; state.compositionEnd = completion;
            const control = controlFor(instance), revision = state.revision;
            setTimeout(() => {
                if (state.compositionEnd !== completion) return;
                state.compositionEnd = undefined;
                if (state.abort !== abort || abort.signal.aborted || state.composing || control !== controlFor(instance)) return;
                // Final input may follow compositionend. Its own edit revision wins.
                if (revision === state.revision) synchronize(instance, state);
                publish(instance, state, 'composition-end');
            });
        }, options);
        instance.addEventListener('keydown', event => {
            if (event.target !== controlFor(instance)) return;
            const key = event as KeyboardEvent;
            const press = key.code || key.key;
            if (state.composing || state.compositionEnd || key.isComposing || key.key === 'Process' || key.keyCode === 229 || state.imePresses.has(press)) {
                state.imePresses.add(press); compositionKeys.add(key);
            } else if (state.handledPresses.has(press)) {
                key.preventDefault(); key.stopPropagation();
            }
        }, options);
        instance.addEventListener('keyup', event => {
            const key = event as KeyboardEvent, press = key.code || key.key;
            state.imePresses.delete(press); state.handledPresses.delete(press);
        }, options);
        instance.addEventListener('focusout', event => {
            if (event.target !== controlFor(instance)) return;
            state.composing = false; state.imePresses.clear(); state.handledPresses.clear();
        }, options);
        state.onKeyDown = event => implicitSubmit(instance, state, event as KeyboardEvent);
        instance.addEventListener('keydown', state.onKeyDown);
    },
    disconnected(instance: HTMLElement) {
        const state = stateFor(instance);
        state.abort?.abort(); state.abort = undefined;
        state.composing = false; state.compositionEnd = undefined; state.imePresses.clear(); state.handledPresses.clear(); state.checkpoint = undefined;
        state.generation++; state.leases.clear(); state.validityClaims.clear(); state.validityOwners.clear();
        for (const claim of state.attributeClaims.values()) claim.dispose(); state.attributeClaims.clear();
        publish(instance, state, 'availability');
        if (state.onInput) {
            instance.removeEventListener('input', state.onInput, true);
            instance.removeEventListener('change', state.onInput, true);
            state.onInput = undefined;
        }
        if (state.onKeyDown) {
            instance.removeEventListener('keydown', state.onKeyDown);
            state.onKeyDown = undefined;
        }
    },
    beforeRender(instance, context) {
        const state = stateFor(instance);
        state.context = context;
        const authored = instance.getAttribute('value');
        const valueRequest = instance.getAttribute('value-request');
        const valueRequested = Boolean(valueRequest && valueRequest !== state.valueRequest);
        state.valueRequest = valueRequest;
        // Use the committed instance identity so the label still targets the
        // same control across live updates and retained runtime handoffs.
        const initial = state.controlId === undefined ? context.snapshot() : undefined;
        if (initial) state.controlId = formControlId(initial.instanceId);
        const slices: Record<string, unknown> = {
            formDisabled: state.formDisabled || instance.hasAttribute('disabled'),
            formControlId: state.controlId,
        };
        if (state.authoredValue !== authored || valueRequested) {
            // On resume, a retained live slice wins over initial host attributes.
            if (state.authoredValue !== undefined || (initial ?? context.snapshot()).slices.value === undefined) {
                const control = valueRequested ? controlFor(instance) : null;
                // A value request is explicit even if the template's last
                // committed value matches; unchanged DOM must not retain an
                // edit from the previous authored context.
                if (control) control.value = authored ?? '';
                slices.value = control?.value ?? authored ?? '';
            }
            state.authoredValue = authored;
            publish(instance, state, 'authored', true);
        }
        context.setSlices(slices, { render: false });
    },
    rendered(instance: HTMLElement) {
        const state = stateFor(instance), control = controlFor(instance);
        if (state.control !== control) {
            state.control = control; state.compositionEnd = undefined; state.generation++; state.leases.clear(); state.validityClaims.clear(); state.validityOwners.clear();
            for (const claim of state.attributeClaims.values()) claim.dispose(); state.attributeClaims.clear();
            publish(instance, state, 'rebind', true);
        }
        synchronize(instance, state);
        applySelectionRequest(instance, state, control);
        publish(instance, state, 'availability');
    },
    preserveRenderedAttribute(instance, current, desired, attribute) {
        const state = stateFor(instance);
        if (current !== controlFor(instance) || desired.hasAttribute(attribute.name)
            && desired.getAttribute(attribute.name) !== current.getAttribute(attribute.name)) return false;
        return [...state.attributeClaims.values()].some(claim => claim.preserves(attribute.name));
    },
    formDisabled(instance, disabled, context) {
        const state = stateFor(instance);
        state.formDisabled = disabled;
        publish(instance, state, 'availability');
        context.requestRender();
    },
    formReset(instance) {
        replaceValue(instance, stateFor(instance), instance.getAttribute('value') ?? '', 'reset');
    },
    formStateRestore(instance, restored) {
        // This capability owns one string value, unlike file and multi-choice controls.
        if (typeof restored === 'string' || restored === null) {
            replaceValue(instance, stateFor(instance), restored ?? '', 'restore');
        }
    },
} satisfies CemProducedElementBehavior;

function initializeFormControl(instance: HTMLElement, context: FormControlContext): FormControlState {
    const state: FormControlState = { context, authoredValue: undefined, valueRequest: null, formDisabled: false, customValidity: '',
        provider: undefined as unknown as CemEditorProvider, control: null, revision: 0, composing: false,
        imePresses: new Set(), handledPresses: new Map(), listeners: new Set(), leases: new Set(), attributeClaims: new Map(), validityClaims: new Map(), validityOwners: new Set(), generation: 0 };
    states.set(instance, state);
    state.provider = editorProvider(instance, state);
    providers.set(instance, state.provider);
    return state;
}

/** A reduced standalone control owns its live input directly. The surrounding
 * renderer supplies the original frame lifetime and no form submission route. */
export function bindCemRetainedTextProvider(instance: HTMLElement, control: HTMLInputElement, current: () => boolean) {
    if (getCemEditorProvider(instance) || controlFor(instance) !== control || !current()) return undefined;
    const context: FormControlContext = { internals: null, current };
    const state = initializeFormControl(instance, context);
    state.authoredValue = instance.getAttribute('value');
    state.valueRequest = instance.getAttribute('value-request');
    state.control = control;
    CEM_FORM_CONTROL_CAPABILITY.connected(instance, context);
    return { provider: state.provider, release() {
        if (states.get(instance) !== state) return;
        try { CEM_FORM_CONTROL_CAPABILITY.disconnected(instance); }
        finally {
            state.listeners.clear();
            state.control = null;
            state.context = { internals: null, current: () => false };
            states.delete(instance);
            if (providers.get(instance) === state.provider) providers.delete(instance);
        }
    } };
}

function applySelectionRequest(instance: HTMLElement, state: FormControlState, control: Control | null): void {
    const request = instance.getAttribute('selection-request');
    if (!request || request === state.selectionRequest) return;
    // Consume once, including unavailable/invalid requests. A later unrelated
    // render or reconnection must never steal focus or replay old navigation.
    state.selectionRequest = request;
    const start = instance.getAttribute('selection-start'), end = instance.getAttribute('selection-end');
    const direction = instance.getAttribute('selection-direction') ?? 'none';
    if (!control || !instance.isConnected || state.composing || state.compositionEnd || state.formDisabled || instance.hasAttribute('disabled')
        || control.matches(':disabled') || control.selectionStart === null
        || start === null || end === null || !/^\d+$/.test(start) || !/^\d+$/.test(end)
        || !Number.isSafeInteger(Number(start)) || !Number.isSafeInteger(Number(end))
        || !['none', 'forward', 'backward'].includes(direction)) return;
    control.setSelectionRange(Math.min(Number(start), control.value.length), Math.min(Number(end), control.value.length), direction as 'none' | 'forward' | 'backward');
    if (instance.hasAttribute('selection-focus')) control.focus();
}

function stateFor(instance: HTMLElement): FormControlState {
    const state = states.get(instance);
    if (!state) throw new Error('Form control capability was not constructed');
    return state;
}

function authoredInputsCurrent(instance: HTMLElement, state: FormControlState): boolean {
    return state.authoredValue === instance.getAttribute('value') && state.valueRequest === instance.getAttribute('value-request');
}

function controlFor(instance: HTMLElement): Control | null {
    const candidates = [...instance.querySelectorAll<Control>('input[part~="control"], textarea[part~="control"]')].filter(control => {
        for (let parent = control.parentElement; parent && parent !== instance; parent = parent.parentElement) {
            if (states.has(parent) || parent.localName.includes('-')) return false;
        }
        return true;
    });
    return candidates.length === 1 ? candidates[0] : null;
}

function publish(instance: HTMLElement, state: FormControlState, cause: CemEditorChangeCause, edit = false): void {
    if (edit) { state.revision++; state.checkpoint = undefined; }
    for (const claim of state.attributeClaims.values()) { if (edit) claim.clear(); else claim.refresh(); }
    const update = { cause, revision: state.revision, control: controlFor(instance) };
    for (const listener of [...state.listeners]) listener(update);
}

function replaceValue(instance: HTMLElement, state: FormControlState, value: string, cause: CemEditorChangeCause): void {
    const control = controlFor(instance);
    if (control) control.value = value;
    state.context.setSlices?.({ value: control?.value ?? value }, { render: false });
    publish(instance, state, cause, true);
    synchronize(instance, state);
    state.context.requestRender?.();
}

function editable(instance: HTMLElement, state: FormControlState): boolean {
    const control = controlFor(instance);
    return !!control && instance.isConnected && control.isConnected && !state.formDisabled
        && !instance.hasAttribute('disabled') && !instance.hasAttribute('readonly')
        && !control.matches(':disabled') && !control.readOnly && state.context.current?.() !== false;
}

function editorProvider(instance: HTMLElement, state: FormControlState): CemEditorProvider {
    return {
        get control() { return controlFor(instance); },
        get revision() { return state.revision; },
        get composing() { return state.composing || !!state.compositionEnd; },
        get editable() { return editable(instance, state); },
        compositionOwned(event) { return state.composing || !!state.compositionEnd || isCemEditorCompositionKey(event) || state.imePresses.has(event.code || event.key); },
        subscribe(listener) { state.listeners.add(listener); return () => state.listeners.delete(listener); },
        validity(owner) {
            const token = { owner }, generation = state.generation; let released = false;
            state.validityOwners.add(token);
            return {
                set(message) {
                    if (released || generation !== state.generation || !instance.isConnected || !state.abort
                        || state.context.current?.() === false) return false;
                    if (message) state.validityClaims.set(token, message); else state.validityClaims.delete(token);
                    synchronize(instance, state); return true;
                },
                release() {
                    if (released) return;
                    released = true; state.validityOwners.delete(token); state.validityClaims.delete(token); synchronize(instance, state);
                },
            };
        },
        lease(owner) {
            // A token is per claim, so repeated claims by one owner still conflict.
            const token = { owner }, admitted = controlFor(instance);
            state.leases.add(token); publish(instance, state, 'claims');
            let released = false;
            const current = () => !released && state.leases.has(token) && instance.isConnected && !!state.abort
                && !!admitted && controlFor(instance) === admitted && state.context.current?.() !== false;
            const valid = () => current() && state.leases.size === 1;
            const attributes = admitted ? createCemEditorAttributeClaim(admitted, () => valid() && editable(instance, state),
                () => state.revision, () => publish(instance, state, 'attribute-claims')) : {
                    valid: false, set: () => false, refresh: () => undefined, clear: () => undefined, dispose: () => undefined, preserves: () => false, park: () => () => undefined,
                };
            const datalist = admitted ? createCemEditorDatalistClaim(admitted, () => valid() && editable(instance, state) && !instance.hasAttribute('list'),
                () => state.revision, () => publish(instance, state, 'attribute-claims')) : {
                    valid: false, set: () => false, refresh: () => undefined, clear: () => undefined, dispose: () => undefined, preserves: () => false, park: () => () => undefined,
                };
            state.attributeClaims.set(token, attributes);
            state.attributeClaims.set(datalist, datalist);
            const lease: CemEditorLease = {
                get current() { return current(); },
                get valid() { return valid(); },
                attributes, datalist,
                handlePress(event) {
                    if (!valid() || datalist.valid || event.defaultPrevented || event.target !== controlFor(instance)
                        || !['Enter', 'Escape'].includes(event.key) || state.provider.compositionOwned(event)) return false;
                    state.handledPresses.set(event.code || event.key, token);
                    event.preventDefault();
                    if (event.key === 'Escape') event.stopPropagation();
                    return true;
                },
                commit(value, request) {
                    const control = controlFor(instance);
                    const current = () => valid() && !datalist.valid && editable(instance, state) && !state.composing && !state.compositionEnd
                        && control === controlFor(instance) && state.revision === request.revision
                        && authoredInputsCurrent(instance, state) && (request.current?.() ?? true);
                    if (!control || !current() || isDomInstance(control, 'HTMLInputElement') && control.type === 'file') return false;
                    const probe = control.cloneNode(false) as Control; probe.value = value;
                    if (probe.value !== value) return false;
                    const before = new InputEvent('beforeinput', { bubbles: true, composed: true, cancelable: true,
                        inputType: 'insertReplacementText', data: value, isComposing: false });
                    if (!control.dispatchEvent(before) || !current()) return false;
                    control.value = value;
                    state.context.setSlices?.({ value }, { render: false });
                    const revision = ++state.revision; state.checkpoint = undefined;
                    request.applied?.(revision);
                    synchronize(instance, state);
                    publish(instance, state, 'commit');
                    state.context.requestRender?.();
                    if (state.revision !== revision || control !== controlFor(instance) || !valid()) return true;
                    const input = new InputEvent('input', { bubbles: true, composed: true,
                        inputType: 'insertReplacementText', data: value, isComposing: false });
                    providerEvents.add(input); control.dispatchEvent(input);
                    if (state.revision !== revision || control !== controlFor(instance) || !valid()) return true;
                    const change = new Event('change', { bubbles: true }); providerEvents.add(change);
                    state.checkpoint = { control, revision, value };
                    control.dispatchEvent(change);
                    return true;
                },
                release() {
                    if (released) return;
                    released = true; state.leases.delete(token);
                    attributes.dispose(); datalist.dispose(); state.attributeClaims.delete(token); state.attributeClaims.delete(datalist); editorLeases.delete(lease);
                    for (const [press, claim] of state.handledPresses) if (claim === token) state.handledPresses.delete(press);
                    synchronize(instance, state); publish(instance, state, 'claims');
                },
            };
            editorLeases.set(lease, state.provider); return lease;
        },
    };
}

function synchronize(instance: HTMLElement, state: FormControlState): void {
    const control = controlFor(instance);
    const internals = state.context.internals;
    if (!control || !internals) return;
    control.setCustomValidity('');
    const nativeMessage = control.validationMessage, nativeInvalid = !control.validity.valid;
    const selection = state.validityClaims.values().next().value ?? '';
    control.setCustomValidity(state.customValidity || (selection && nativeInvalid ? nativeMessage : selection));
    const disabled = state.formDisabled || instance.hasAttribute('disabled');
    internals.setFormValue(disabled || !instance.getAttribute('name') ? null : control.value, control.value);
    if (disabled || control.readOnly || !control.willValidate) {
        internals.setValidity({});
        return;
    }
    const flags: ValidityStateFlags = {};
    for (const key of validityKeys) if (control.validity[key]) flags[key] = true;
    internals.setValidity(flags, control.validationMessage, control);
}

const implicitSubmissionTypes = new Set([
    'text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month', 'week',
    'time', 'datetime-local', 'number',
]);

function implicitSubmit(instance: HTMLElement, state: FormControlState, event: KeyboardEvent): void {
    const control = controlFor(instance);
    const imeOwned = state.composing || !!state.compositionEnd || event.isComposing || state.imePresses.has(event.code || event.key);
    if (!event.isTrusted || event.key !== 'Enter' || imeOwned || event.defaultPrevented
        || event.target !== control || !isDomInstance(control, 'HTMLInputElement')
        || !implicitSubmissionTypes.has(control.type) || control.form) return;
    // A task (not a microtask checkpoint between native listeners) lets outer
    // key handlers cancel first. The detached native input has no
    // default form action, so only this capability submits its host's form.
    setTimeout(() => {
        const form = state.context.internals?.form;
        if (event.defaultPrevented || !instance.isConnected || !form || state.formDisabled
            || instance.hasAttribute('disabled') || control.matches(':disabled')) return;
        synchronize(instance, state);
        const root = form.getRootNode() as Document | ShadowRoot;
        const submitter = [...root.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')]
            .find(node => node.form === form && (node.type === 'submit' || node.type === 'image'));
        if (submitter) {
            if (!submitter.matches(':disabled')) submitter.click();
            return;
        }
        // Count native text controls and the equivalent form-control hosts.
        const blockers = [...form.elements].filter(node => {
            const input = isDomInstance(node, 'HTMLElement') && states.has(node) ? controlFor(node) : node;
            return input instanceof HTMLInputElement && implicitSubmissionTypes.has(input.type);
        });
        if (blockers.length <= 1) form.requestSubmit();
    });
}
