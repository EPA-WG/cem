import { applicationResources } from './application-resources.js';
import { isCemParameterEvent } from './command-parameters.js';
import type { CemElementRuntime } from './cem-elements.js';
import type { CemCheckpointOperation } from './checkpoint-publication.js';
import { cemPlaintextEditorEventValue } from './plaintext-editor-capability.js';
import { isDomInstance } from './dom-realm.js';

export interface CemHostCommandRequest {
    readonly command: string;
    readonly eventType: string;
    /** Native/plaintext value, routed link scalar or validated composite identity; never arbitrary event detail. */
    readonly value: string | null;
    readonly isTrusted: boolean;
    /** An authored scalar identifying the command's item. */
    readonly commandKey?: string;
    /** Opaque host journal ID, present only for opted-in checkpoint domains. */
    readonly checkpointOperationId?: string;
    /** Native successful string controls, captured only for a form submit command. */
    readonly fields?: Readonly<Record<string, readonly string[]>>;
}

export interface CemHostViewOptions {
    readonly root: Element;
    readonly tag: string;
    /** Bind an authored direct child instead of replacing the root contents. */
    readonly element?: HTMLElement;
    readonly state?: Readonly<Record<string, unknown>>;
    readonly commands?: Readonly<Record<string, (request: CemHostCommandRequest) => unknown>>;
}

export interface CemHostView {
    readonly element: HTMLElement;
    readonly errors: readonly Error[];
    update(values: Readonly<Record<string, unknown>>): boolean;
    whenSettled(): Promise<void>;
    dispose(): void;
}

const boundaries = new WeakSet<Element>();
const commandBindings = new WeakSet<Element>();
const mounts = new WeakMap<Element, CemHostView>();
const events = ['click', 'input', 'change', 'submit', 'cem-close', 'cem-tree-activate', 'cem-tree-toggle', 'cem-disclosure-toggle', 'cem-tab', 'cem-preview-navigate'] as const;

// Per-event bindings let a composite owner expose independent actions without
// widening the command or payload boundary. The original binding remains valid.
function binding(control: Element, eventType: string): string | null {
    const specific = control.getAttribute(`host-command-${eventType}`);
    return specific ?? ((control.getAttribute('host-command-event') ?? 'click') === eventType
        ? control.getAttribute('host-command') : null);
}
function ownsBinding(control: Element): boolean {
    return control.hasAttribute('host-command') || events.some(name => control.hasAttribute(`host-command-${name}`));
}

/** Attach explicit command services to an already authorized view boundary. */
export function bindCemHostCommands(element: Element, options: {
    commands?: CemHostViewOptions['commands'];
    current: () => boolean;
    ownsControl?: (control: Element) => boolean;
    report: (error: unknown) => void;
    beginOperation?: () => CemCheckpointOperation | undefined;
}): () => void {
    if (commandBindings.has(element)) throw new TypeError('The view already owns command bindings');
    const commands = new Map(Object.entries(options.commands ?? {}));
    let active = true;
    const current = () => active && element.isConnected && options.current();
    const report = (error: unknown) => { if (active) options.report(error); };

    const invoke = (event: Event) => {
        if (!active || !element.isConnected || event.defaultPrevented || isCemParameterEvent(event)) return;
        let control: Element | undefined;
        for (const target of event.composedPath()) {
            if (target === element) break;
            if (!isDomInstance(target, 'Element')) continue;
            // Never route a nested view's command through its parent, even when
            // the nested command name is not available to that child.
            if (boundaries.has(target)) return;
            control ??= ownsBinding(target) ? target : undefined;
        }
        if (!control || !element.contains(control) || options.ownsControl?.(control) === false) return;
        // Component events report their bound owner's state. A nested owner
        // must never invoke an ancestor's command through a bubbling event.
        if (event.type.startsWith('cem-') && event.target !== control) return;
        const command = binding(control, event.type);
        if (!command) return;
        const handler = commands.get(command);
        if (!handler || control.hasAttribute('disabled')) return;
        let execution;
        try { execution = applicationResources(control)?.executionEpoch(); }
        catch { event.preventDefault(); return; }
        if (execution?.current() === false) { event.preventDefault(); return; }
        if (!current()) return;
        const commandControl = control;
        const anchor = event.type === 'click' ? event.composedPath().find((target): target is Element =>
            isDomInstance(target, 'Element') && commandControl.contains(target) && target.matches('a[href], area[href]')) : undefined;
        if (anchor) {
            // A handled link delegates primary activation to the host service.
            // Modified activation keeps native browsing and never invokes it twice.
            const mouse = event as MouseEvent;
            if (mouse.button !== undefined && (mouse.button !== 0 || mouse.ctrlKey || mouse.metaKey || mouse.shiftKey || mouse.altKey)) return;
        }
        if (event.type === 'submit') event.preventDefault();
        try {
            const fields = event.type === 'submit' ? formFields(event, control, element, options.ownsControl) : undefined;
            const value = event.type === 'cem-tree-activate' || event.type === 'cem-tree-toggle' || event.type === 'cem-disclosure-toggle' || event.type === 'cem-tab' || event.type === 'cem-preview-navigate' ? activationValue(event) : controlValue(event.target, control) ?? (anchor ? control.getAttribute('value') ?? anchor.getAttribute('href') : null);
            // Input capture (FormData listeners, custom control getters or
            // payload proxy traps) can revoke authority before delivery.
            if (!current() || execution?.current() === false || !element.contains(control) || options.ownsControl?.(control) === false
                || event.defaultPrevented && event.type !== 'submit'
                || control.hasAttribute('disabled') || commands.get(command) !== handler
                || binding(control, event.type) !== command) return;
            if (anchor) event.preventDefault();
            const commandKey = control.getAttribute('host-command-key');
            const operation = options.beginOperation?.();
            const request = Object.freeze({ command, eventType: event.type, value, isTrusted: event.isTrusted,
                ...(commandKey === null ? {} : { commandKey }),
                ...(fields ? { fields } : {}), ...(operation ? { checkpointOperationId: operation.operationId } : {}) });
            // Do not queue this call: file pickers/install prompts need the
            // same trusted event stack as the native control activation.
            const result = handler(request);
            if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
                void Promise.resolve(result).then(() => { if (active) operation?.acknowledge(); }, error => { if (execution?.current() !== false) report(error); });
            } else if (active) operation?.acknowledge();
        } catch (error) {
            report(error);
        }
    };
    // Retained nested views must not fall through to an outer host.
    boundaries.add(element);
    commandBindings.add(element);
    events.forEach(name => element.addEventListener(name, invoke));
    return () => {
        if (!active) return;
        active = false;
        commandBindings.delete(element);
        events.forEach(name => element.removeEventListener(name, invoke));
        commands.clear();
    };
}

/** Mount declarative UI with an explicit, revocable set of non-UI host services. */
export function mountCemView(runtime: CemElementRuntime, options: CemHostViewOptions): CemHostView {
    const { root, tag } = options;
    const document = root.ownerDocument;
    if (!tag.includes('-') || !document.defaultView?.customElements.get(tag)) {
        throw new TypeError(`Register the declarative view before mounting ${tag}`);
    }
    const element = options.element ?? document.createElement(tag);
    if (options.element && (element.ownerDocument !== document || element.parentElement !== root || element.localName !== tag || boundaries.has(element))) {
        throw new TypeError('An authored view must be an unowned direct child with the requested tag');
    }
    if (!runtime.hasDeclarationFor(element)) throw new TypeError(`No declaration in this runtime for ${tag}`);
    const errors: Error[] = [];
    let active = true;
    const report = (error: unknown) => {
        if (active) errors.push(error instanceof Error ? error : new Error(String(error)));
    };
    const releaseCheckpointCommands = runtime.registerCheckpointCommands(element);
    runtime.setInstanceSlices(element, options.state ?? {}, { render: Boolean(options.element) });
    mounts.get(root)?.dispose();
    const unbind = bindCemHostCommands(element, {
        commands: options.commands,
        current: () => runtime.hasDeclarationFor(element),
        beginOperation: () => runtime.beginCheckpointOperation(element),
        report,
    });
    const view: CemHostView = Object.freeze({
        element,
        get errors() { return Object.freeze([...errors]); },
        update(values: Readonly<Record<string, unknown>>) {
            return active && runtime.setInstanceSlices(element, values);
        },
        async whenSettled() {
            if (!active) return;
            await runtime.whenRenderSettled(element);
            const visited = new Set<HTMLElement>();
            let changed: boolean;
            const observer = new MutationObserver(() => { changed = true; });
            observer.observe(element, { subtree: true, childList: true, attributes: true });
            try {
                for (;;) {
                    let discovered = false;
                    let walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT);
                    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                        if (!active) return;
                        const child = node as HTMLElement;
                        if (visited.has(child) || !element.contains(child) || !runtime.hasDeclarationFor(child)) continue;
                        visited.add(child); discovered = true;
                        // An ancestor can publish a child's payload while settling.
                        // Follow the live subtree without rescanning it per owner.
                        changed = false; observer.takeRecords();
                        await runtime.whenRenderSettled(child);
                        // Publication may replace this branch or insert an owner
                        // before the cursor. Only actual mutations restart the
                        // walk, retaining the original DOM-order settlement.
                        if (changed || observer.takeRecords().length) walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT);
                    }
                    // Also discover declarations activated on existing nodes.
                    if (!discovered || !active) return;
                }
            } finally { observer.disconnect(); }
        },
        dispose() {
            if (!active) return;
            active = false;
            releaseCheckpointCommands();
            unbind();
            if (!options.element) element.remove();
            if (mounts.get(root) === view) mounts.delete(root);
        },
    });
    mounts.set(root, view);
    if (!options.element) root.replaceChildren(element);
    return view;
}

function activationValue(event: Event): string {
    const detail: unknown = (event as CustomEvent).detail;
    // Read only an own data property: never evaluate accessors, stringify live
    // objects or forward arbitrary event detail across the host-service boundary.
    const value: unknown = detail && typeof detail === 'object' && !Array.isArray(detail)
        ? Object.getOwnPropertyDescriptor(detail, 'value')?.value : undefined;
    if (typeof value !== 'string' || !value || ((event.type === 'cem-tree-activate' || event.type === 'cem-tree-toggle') && /\s/u.test(value))) {
        throw new TypeError('Activation commands require an own non-empty string value; tree values cannot contain whitespace');
    }
    return value;
}

function formFields(event: Event, control: Element, view: Element, ownsControl?: (control: Element) => boolean): Readonly<Record<string, readonly string[]>> {
    if (!isDomInstance(control, 'HTMLFormElement') || event.target !== control) {
        throw new TypeError('A host submit command must be declared on its native form');
    }
    // A form can acquire external controls through `form=id`. Do not silently
    // widen this view's scalar input boundary to a sibling or nested host view.
    for (const field of control.elements) {
        let owner: Element | null = field;
        while (owner && !boundaries.has(owner)) owner = owner.parentElement;
        if (owner !== view || ownsControl?.(field) === false) throw new TypeError('Host form controls must belong to the same view');
    }
    const submitter = (event as SubmitEvent).submitter ?? null;
    const fields: Record<string, string[]> = Object.create(null);
    const FormData = control.ownerDocument.defaultView!.FormData;
    for (const [name, value] of new FormData(control, submitter)) {
        if (typeof value !== 'string') throw new TypeError('Host form commands accept only string values');
        (fields[name] ??= []).push(value);
    }
    Object.values(fields).forEach(Object.freeze);
    return Object.freeze(fields);
}

function controlValue(target: EventTarget | null, boundary: Element): string | null {
    const plaintext = cemPlaintextEditorEventValue(target);
    if (plaintext !== undefined) return plaintext;
    // Icons and labels are native activation descendants, not value owners.
    // Stop at the bound command so unrelated ancestor controls cannot supply data.
    for (let owner = isDomInstance(target, 'Element') ? target : null; owner; owner = owner === boundary ? null : owner.parentElement) {
        if (isDomInstance(owner, 'HTMLButtonElement') || isDomInstance(owner, 'HTMLInputElement') || isDomInstance(owner, 'HTMLTextAreaElement') || isDomInstance(owner, 'HTMLSelectElement')) return owner.value;
        if (isDomInstance(owner, 'HTMLElement') && (owner.constructor as typeof HTMLElement & { formAssociated?: boolean }).formAssociated) {
            const value = (owner as HTMLElement & { value?: unknown }).value;
            if (typeof value === 'string') return value;
        }
    }
    return null;
}
