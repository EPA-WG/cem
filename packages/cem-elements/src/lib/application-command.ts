import { applicationResources } from './application-resources.js';
import { commandLocaleAvailable, commandLocalePublication, type CommandLocalePublication } from './command-locale-publication.js';
import type { CemApplicationCommandManager, CemCommandAdmission } from './application-command-manager.js';
import { resourceBinding, registerCommandScope } from './resource-command-binding.js';
import { type CemCheckpointJournalAuthority, type CemCheckpointPublicationCoordinator } from './checkpoint-publication.js';
import { isCemParameterEvent, manifestCommandPresentation, openCommandParameters, ParameterFormError, readCommandResource, resolveParameterForm, type CommandPresentation } from './command-parameters.js';

export interface CemCommandDocument { readonly id: string; readonly revision: string; readonly content: string }
export interface CemDocumentWrite {
    readonly operationId: string;
    readonly document: CemCommandDocument;
    readonly parameters: Readonly<Record<string, string>>;
}
export interface CemWriteReceipt {
    readonly operationId: string;
    readonly outcome: 'acknowledged' | 'not-applied' | 'download-requested';
    /** Terminal reason for a confirmed not-applied operation. Defaults to failed. */
    readonly status?: 'failed' | 'unavailable' | 'cancelled';
}
export interface CemApplicationCommandResult {
    readonly invocationId: string;
    readonly status: 'succeeded' | 'failed' | 'cancelled' | 'unavailable';
    readonly code?: 'duplicate-handler' | 'activation-unavailable' | 'download-requested' | 'outcome-unknown' | ParameterFormError['code'];
}
type CommandIdentity = Readonly<{ commandId: string; invocationId: string }>;
export type CemCommandObservation = CommandIdentity & (
    { readonly phase: 'request' | 'start' } |
    { readonly phase: 'result'; readonly status: CemApplicationCommandResult['status'] }
);
export interface CemDocumentCommandOwner {
    /** The trusted host registers this root and the corresponding checkpoint owner. */
    root: HTMLElement;
    instanceId: string;
    pinDocument(): CemCommandDocument;
    /** Owner-local declaration bound to this endpoint for explicit menu commandfor. */
    handler?: HTMLElement;
    /** Opt-in document placements. Each reader snapshots that placement's current revision. */
    contextDocuments?: ReadonlyMap<HTMLElement, () => CemCommandDocument>;
    /** The endpoint consumes a transient activation in the owning browsing context. */
    requiresUserActivation?: boolean;
    write(request: CemDocumentWrite): Promise<CemWriteReceipt>;
    /** Owner-local subscriptions receive only immutable lifecycle metadata. */
    observe?(event: CemCommandObservation): void;
    guard?(request: CommandIdentity): boolean;
    result?(result: CemApplicationCommandResult): void;
    /** Explicit store grants. Only a declared, nonsensitive format enum can cross this boundary. */
    preference?: { parameter: string; read?(): string | null; write?(value: string): void };
    menuLabels?: Readonly<Record<string, string>>;
    /** Use this app's localized view and named, host-admitted shortcut profiles. */
    localization?: CemCommandLocalization;
}
export interface CemCommandLocalization {
    readonly shortcuts?: Readonly<Record<string, string | null>>;
    /** Resolve only after any external accelerator has adopted this projection. */
    acknowledge?(shortcut: CemLocalizedCommandShortcut): void | Promise<void>;
}
export interface CemLocalizedCommandShortcut {
    readonly generation: number;
    readonly shortcut: string | null;
    readonly signal: AbortSignal;
    readonly restoring: boolean;
    invoke(): boolean;
}
export interface CemApplicationCommandOptions {
    manager?: CemApplicationCommandManager;
    manifest: Element;
    commandId: string;
    shortcutProfile: string;
    menuButton: HTMLButtonElement;
    menuItem: HTMLButtonElement;
    journal: CemCheckpointPublicationCoordinator;
    /** Terminal status for the host menu that originated this invocation. */
    menuResult?(result: CemApplicationCommandResult): void;
    journalAuthority(): CemCheckpointJournalAuthority;
}

// A retired projection is still a routing boundary while its DOM remains on screen.
const projectedRoots = new WeakSet<HTMLElement>();
const appRoots = new WeakMap<HTMLElement, number>();
type FormSession = ReturnType<typeof openCommandParameters>;
type WriteHandler = CemDocumentCommandOwner['write'];
type OwnerRegistration = Omit<CemDocumentCommandOwner, 'write'> &
    ({ write: WriteHandler; handlers?: never } | { handlers: readonly WriteHandler[]; write?: never });

type Shortcut = Pick<ReturnType<typeof readCommandResource>, 'shortcut' | 'matches'>;
interface LocalizedCommand {
    text: CommandPresentation;
    binding?: Shortcut;
    epoch?: number;
}
interface Mount {
    owner: OwnerRegistration;
    write?: WriteHandler;
    diagnostic?: 'duplicate-handler';
    live(): boolean;
    managed?: CemCommandAdmission;
    menuExport?: object;
    requestCurrent?: () => boolean;
    allowed: boolean;
    epoch: number;
    invocation?: string;
    writing?: boolean;
    form?: FormSession;
    application?: ReturnType<typeof applicationResources>;
    locale?: CommandLocalePublication;
    localized?: LocalizedCommand;
    renderRoots: Set<HTMLElement>;
    withdraw?: () => void;
}

interface CommandOrigin {
    mount: Mount;
    current(): boolean;
}

interface CommandTarget extends CommandOrigin {
    document?: CemCommandDocument;
    receiver: string | null;
    dialog: string | null;
}

function snapshot(read: () => CemCommandDocument): CemCommandDocument {
    const { id, revision, content } = read();
    if (!id || !revision || typeof content !== 'string') throw Error('cem.command.invalid-document');
    return Object.freeze({ id, revision, content });
}

function frameRoute(doc: Document, host: Document) {
    const edges: { frame: HTMLIFrameElement; document: Document }[] = [];
    for (let current = doc; current !== host;) {
        const frame = current.defaultView?.frameElement;
        if (!frame) throw Error('cem.command.unreachable-owner');
        if (frame.localName !== 'iframe') throw Error('cem.command.unsupported-frame');
        edges.push({ frame: frame as HTMLIFrameElement, document: current });
        current = frame.ownerDocument;
    }
    return () => edges.every(edge => edge.frame.isConnected && edge.frame.contentDocument === edge.document);
}

/** One desktop document command, its granted editor endpoints and host menu projection. */
export function connectCemApplicationCommand(options: CemApplicationCommandOptions) {
    const { menuButton, menuItem, journal } = options, hostDocument = menuButton.ownerDocument;
    const resource = readCommandResource(options.manifest, options.commandId, options.shortcutProfile);
    if (options.manager && (!options.manager.ownsChrome(menuButton) || !options.manager.ownsChrome(menuItem)))
        throw Error('cem.command.menu-owner');
    if (!resourceBinding(menuItem, resource.id) || menuItem.ownerDocument !== hostDocument)
        throw Error('cem.command.menu-binding');
    function conflict(host: Element) {
        host.dispatchEvent(new CustomEvent('cem-command-error', { detail: { code: 'cem.command.conflicting-binding' } }));
    }
    if (resourceBinding(menuItem, resource.id) === 'conflict') conflict(menuItem);
    let locale = resource.defaultLocale, generation = 0, publishing = false, disposed = false;
    const mounts = new Map<HTMLElement, () => void>();
    const owners = new Set<Mount>();
    const projections = new WeakMap<HTMLElement, CommandOrigin>();
    let focused: CommandOrigin | undefined, menuTarget: CommandTarget | undefined;
    // Only the host keeps the pending delivery. The journal stores evidence without callbacks.
    const pendingWrites = new Map<string, (receipt: CemWriteReceipt) => void>();
    function reconcileWrite({ operationId, outcome, status }: CemWriteReceipt) {
        const evidence = outcome === 'download-requested' ? 'acknowledged' : outcome;
        journal.reconcileOperation(operationId, evidence, options.journalAuthority());
        const settle = pendingWrites.get(operationId);
        if (!settle) return;
        pendingWrites.delete(operationId);
        // A synchronous service can confirm inside write(). Publish start before its result.
        queueMicrotask(() => settle({ operationId, outcome, status }));
    }
    function chromeCurrent() {
        return !options.manager || (options.manager.ownsChrome(menuButton) && options.manager.ownsChrome(menuItem));
    }
    function dispatchAvailable(mount: Mount) {
        return !publishing && (!mount.application || (mount.application.executionEpoch().current() && commandLocaleAvailable(mount.application))) &&
            (!mount.locale || (mount.localized !== undefined && mount.localized.epoch === mount.managed?.epoch));
    }
    function eligible(mount?: Mount): mount is Mount {
        return !!mount && !disposed && dispatchAvailable(mount) && mount.allowed && mount.live() && (mount.managed?.running() ?? true);
    }
    function shortcut(mount: Mount) {
        return mount.locale ? mount.localized?.binding : resource;
    }
    function presentation(mount?: Mount) {
        return mount?.localized?.text ?? manifestCommandPresentation(resource, locale);
    }
    function menuReady(target: CommandTarget) {
        return !!target.document && target.receiver === menuItem.getAttribute('commandfor') && target.current();
    }
    function menuOrigin(): CommandOrigin | undefined {
        if (!options.manager) return focused;
        const receiver = menuItem.getAttribute('commandfor');
        const explicit = [...owners].find(m => !!receiver && m.managed?.applicationId === receiver);
        const mount = explicit ?? [...owners].find(m => m.owner.instanceId === options.manager!.activeInstanceId);
        return mount && { mount, current: mount.live };
    }
    const authoredNames = new Map<HTMLButtonElement, string | null>();
    function restoreAccessibleName(control: HTMLButtonElement) {
        if (!authoredNames.has(control)) return;
        const name = authoredNames.get(control);
        if (name == null) control.removeAttribute('aria-label');
        else control.setAttribute('aria-label', name);
        authoredNames.delete(control);
    }
    function labelControl(control: HTMLButtonElement, message: ReturnType<CommandPresentation['message']>) {
        const label = control.childElementCount ? control.querySelector<HTMLElement>(':scope > [part~="label"]') : control;
        if (label && label.textContent !== message.text) label.textContent = message.text;
        control.lang = message.lang;
        control.dir = message.dir;
        const accessible = message.accessibleText ?? (!label ? message.text : undefined);
        if (disposed || !accessible) restoreAccessibleName(control);
        else {
            if (!authoredNames.has(control)) authoredNames.set(control, control.getAttribute('aria-label'));
            if (control.getAttribute('aria-label') !== accessible) control.setAttribute('aria-label', accessible);
        }
    }
    function projectMenu() {
        const origin = menuTarget ?? menuOrigin(), mount = origin?.mount;
        if (!mount?.locale || mount.localized) {
            const view = presentation(mount);
            const override = mount?.owner.menuLabels?.[view.lang];
            const label = override === undefined ? view.message(resource.menu)
                : { text: override, lang: view.lang, dir: view.dir };
            labelControl(menuItem, label);
            menuItem.title = view.message(resource.description).text;
            const buttonKey = menuButton.getAttribute('text-key');
            if (buttonKey) labelControl(menuButton, view.message(buttonKey));
            else restoreAccessibleName(menuButton);
        }
        if (mount?.writing) menuItem.setAttribute('aria-busy', 'true');
        else menuItem.removeAttribute('aria-busy');
        menuItem.disabled = resourceBinding(menuItem, resource.id) !== 'bound' || !eligible(mount) || !mount.write || !!mount.invocation ||
            (!!mount.managed && !mount.menuExport) || (menuTarget ? !menuReady(menuTarget) : !origin?.current());
        const hint = mount && shortcut(mount)?.shortcut;
        if (!menuItem.disabled && hint) menuItem.setAttribute('aria-keyshortcuts', hint);
        else menuItem.removeAttribute('aria-keyshortcuts');
    }
    function projectControls(mount: Mount) {
        if (!mount.locale || !mount.localized) return;
        for (const root of mount.renderRoots) for (const button of root.querySelectorAll<HTMLButtonElement>('button[part~="control"]')) {
            const host = button.parentElement;
            if (!host || resourceBinding(host, resource.id) !== 'bound' || resourceBinding(button, resource.id) !== 'bound') continue;
            let boundary: HTMLElement | null = host;
            while (boundary && !commandBoundary(boundary)) boundary = boundary.parentElement;
            if (boundary !== root) continue;
            const view = mount.localized?.text;
            if (view) {
                labelControl(button, view.message(resource.title));
                button.title = view.message(resource.description).text;
            }
            const hint = eligible(mount) && shortcut(mount)?.shortcut;
            if (hint && !button.disabled && !host.matches('[disabled],[aria-disabled="true"]')) button.setAttribute('aria-keyshortcuts', hint);
            else button.removeAttribute('aria-keyshortcuts');
        }
    }
    function reproject(mount: Mount) {
        mount.form?.fence(!dispatchAvailable(mount));
        projectControls(mount);
        projectMenu();
    }
    function invoke(origin: CommandOrigin, entry: HTMLElement, target?: CommandTarget): boolean {
        const { mount } = origin;
        if (!origin.current() || !eligible(mount) || mount.invocation) return false;
        const { owner, epoch, write } = mount;
        const invocationId = crypto.randomUUID();
        const caller = entry === menuButton ? options.menuResult : undefined;
        const callerId = caller && mount.managed ? crypto.randomUUID() : invocationId;
        if (!write) {
            owner.result?.(Object.freeze({ invocationId, status: 'unavailable', code: mount.diagnostic }));
            return false;
        }
        const appEpoch = mount.managed?.epoch;
        const execution = mount.application?.executionEpoch();
        const admitted = () => (!execution || execution.current()) && (!mount.managed || (mount.managed.running() && mount.managed.epoch === appEpoch)) && mount.live() && mount.allowed && mount.epoch === epoch && !disposed;
        const guard = owner.guard;
        const canExecute = () => admitted() && dispatchAvailable(mount) && origin.current() && owner.guard === guard;
        const identity = Object.freeze({ invocationId, commandId: resource.id });
        function observe(event: CemCommandObservation) {
            try { owner.observe?.(Object.freeze(event)); } catch { /* Observing grants no veto. */ }
        }
        const finish = (status: CemApplicationCommandResult['status'], code?: CemApplicationCommandResult['code']) => {
            if (mount.invocation !== invocationId) return;
            const form = mount.form;
            mount.invocation = undefined;
            mount.writing = false;
            mount.withdraw = undefined;
            mount.requestCurrent = undefined;
            mount.form = undefined;
            form?.close();
            projectMenu();
            const result = Object.freeze(code ? { invocationId, status, code } : { invocationId, status });
            if (admitted() && origin.current()) observe({ ...identity, phase: 'result', status });
            if (caller && chromeCurrent() && resource.callerReceivesStatus && options.menuResult === caller && !disposed && menuButton.isConnected && menuItem.isConnected &&
                menuButton.ownerDocument === hostDocument && menuItem.ownerDocument === hostDocument &&
                resourceBinding(menuItem, resource.id) === 'bound') {
                const projection = Object.freeze(code && resource.callerReceivesCode
                    ? { invocationId: callerId, status, code } : { invocationId: callerId, status });
                try { caller.call(options, projection); } catch { /* A caller cannot alter settlement. */ }
            }
            if (admitted()) {
                try { owner.result?.(result); } catch { /* A receiver cannot alter settlement. */ }
            }
        };
        mount.invocation = invocationId;
        mount.requestCurrent = () => admitted() && origin.current();
        mount.withdraw = () => finish('unavailable');
        projectMenu();
        try {
            const document = target?.document ?? snapshot(() => owner.pinDocument());
            if (!canExecute()) { finish('unavailable'); return false; }
            const pref = owner.preference, field = pref && resource.parameters.get(pref.parameter);
            const safePref = field?.type === 'enum' && !field.sensitive ? pref : undefined;
            let seed: string | null | undefined;
            try { seed = safePref?.read?.(); } catch { /* Optional store access. */ }
            const accept = (parameters: Readonly<Record<string, string>>) => {
                if (!dispatchAvailable(mount) || mount.invocation !== invocationId || !mount.form) return;
                if (!canExecute()) { finish('unavailable'); return; }
                // Release the private form before crossing the endpoint. No duplicate submit can dispatch.
                const form = mount.form;
                mount.form = undefined;
                mount.withdraw = undefined;
                form.close();
                // Guard and observers are host callbacks. Either can retire the pinned route.
                if (!canExecute()) { finish('unavailable'); return; }
                let allowed: boolean;
                try { allowed = guard ? guard.call(owner, identity) === true : true; }
                catch { allowed = false; }
                if (!canExecute()) { finish('unavailable'); return; }
                if (!allowed) { finish('cancelled'); return; }
                observe({ ...identity, phase: 'request' });
                if (!canExecute()) { finish('unavailable'); return; }
                const activated = () => !owner.requiresUserActivation || !!owner.root.ownerDocument.defaultView?.navigator.userActivation?.isActive;
                if (!activated()) { finish('unavailable', 'activation-unavailable'); return; }
                let operationId: string;
                try { operationId = journal.operation(owner.instanceId).operationId; }
                catch { finish('unavailable'); return; }
                const preference = safePref && parameters[safePref.parameter];
                function settle(receipt: CemWriteReceipt) {
                    if (receipt.outcome === 'not-applied') {
                        finish(receipt.status === 'cancelled' || receipt.status === 'unavailable' ? receipt.status : 'failed');
                        return;
                    }
                    if (receipt.outcome === 'download-requested') { finish('succeeded', 'download-requested'); return; }
                    if (admitted() && preference) {
                        try { safePref?.write?.(preference); } catch { /* A committed write survives store denial. */ }
                    }
                    finish('succeeded');
                }
                function endWithoutReceipt() {
                    if (!pendingWrites.delete(operationId)) return;
                    let established;
                    try { established = journal.operationOutcome(owner.instanceId, operationId, options.journalAuthority()); }
                    catch { /* The original host or its authority can be lost. */ }
                    if (established === 'acknowledged' || established === 'not-applied') settle({ operationId, outcome: established });
                    else finish('failed', 'outcome-unknown');
                }
                try {
                    if (!canExecute()) { journal.reconcileOperation(operationId, 'not-applied', options.journalAuthority()); finish('unavailable'); return; }
                    if (!activated()) {
                        journal.reconcileOperation(operationId, 'not-applied', options.journalAuthority());
                        finish('unavailable', 'activation-unavailable'); return;
                    }
                } catch { finish('failed', 'outcome-unknown'); return; }
                pendingWrites.set(operationId, settle);
                mount.writing = true;
                projectMenu();
                try {
                    let pending: Promise<CemWriteReceipt>;
                    try { pending = write.call(owner, { operationId, document, parameters }); }
                    finally { if (admitted() && origin.current()) observe({ ...identity, phase: 'start' }); }
                    void Promise.resolve(pending).then(receipt => {
                        if (receipt?.operationId !== operationId) { endWithoutReceipt(); return; }
                        try { reconcileWrite(receipt); } catch { endWithoutReceipt(); }
                    }, endWithoutReceipt);
                } catch { endWithoutReceipt(); }
            };
            if (!canExecute() || publishing) { finish('unavailable'); return false; }
            let form: FormSession;
            try {
                const source = resolveParameterForm(owner.root, resource, target?.dialog ?? null, commandBoundary);
                form = openCommandParameters(owner.root, resource, presentation(mount), accept, () => finish('cancelled'), {
                    source, entry, seed: safePref && seed && field?.choices.has(seed) ? [safePref.parameter, seed] : undefined,
                });
            } catch (error) {
                finish('unavailable', error instanceof ParameterFormError ? error.code : 'invalid-parameter-form');
                return false;
            }
            // Native entry can synchronously move focus and withdraw this mount.
            if (!canExecute() || mount.invocation !== invocationId) { form.close(); finish('unavailable'); return false; }
            mount.form = form;
            return true;
        } catch { finish('unavailable'); return false; }
    }
    function pinTarget(origin: CommandOrigin, invoker: HTMLElement, placement?: HTMLElement): CommandTarget {
        const { mount } = origin;
        const { owner, epoch } = mount;
        const appEpoch = mount.managed?.epoch;
        const menuExport = mount.menuExport;
        const receiver = invoker.getAttribute('commandfor');
        const handler = owner.handler;
        const read = placement ? owner.contextDocuments?.get(placement) : () => owner.pinDocument();
        const target: CommandTarget = { mount, receiver, dialog: invoker.getAttribute('command-dialog'), current: bindingCurrent };
        function bindingCurrent() {
            if (!origin.current() || !mount.live() || mount.epoch !== epoch) return false;
            if (mount.managed && (!mount.managed.running() || mount.managed.epoch !== appEpoch ||
                (invoker === menuItem && (!menuExport || mount.menuExport !== menuExport || !chromeCurrent())))) return false;
            if (placement) {
                let nearest: HTMLElement | null = placement;
                while (nearest && !appRoots.has(nearest) && !projectedRoots.has(nearest) && nearest.localName !== 'cem-application') nearest = nearest.parentElement;
                if (nearest !== owner.root || owner.contextDocuments?.get(placement) !== read) return false;
            }
            if (receiver === null || (!!receiver && mount.managed?.applicationId === receiver) || (owner.root.localName === 'cem-application' && owner.root.id === receiver && !!receiver)) return true;
            return !!receiver && !!handler && handler === owner.handler && handler.parentElement === owner.root &&
                handler.id === receiver && handler.localName === 'cem-command-handler' &&
                handler.getAttribute('name') === resource.id;
        }
        if (eligible(mount) && mount.write && read && bindingCurrent()) {
            try { target.document = snapshot(read); } catch { /* A missing document keeps this menu unavailable. */ }
        }
        return target;
    }
    function openMenu() { const origin = menuOrigin(); menuTarget = origin && pinTarget(origin, menuItem); projectMenu(); }
    function select(event: MouseEvent) {
        if (event.defaultPrevented) return;
        const binding = resourceBinding(menuItem, resource.id);
        if (!binding) return;
        event.preventDefault();
        if (binding === 'conflict') { conflict(menuItem); return; }
        const target = menuTarget;
        menuTarget = undefined;
        if (popup?.matches(':popover-open')) (popup as HTMLElement).hidePopover();
        if (target && menuReady(target)) invoke(target, menuButton, target);
        projectMenu();
    }
    const popup = menuButton.popoverTargetElement;
    function closed() { if (!popup?.matches(':popover-open')) { menuTarget = undefined; projectMenu(); } }
    function commandBoundary(node: HTMLElement) {
        return projectedRoots.has(node) || appRoots.has(node) || node.localName === 'cem-application';
    }
    function ownsKeyboardFocus(mount: Mount) {
        for (const placement of mount.renderRoots) {
            const doc = placement.ownerDocument;
            if (!doc.hasFocus()) continue;
            let active = doc.activeElement as HTMLElement | null;
            while (active && !commandBoundary(active)) active = active.parentElement;
            if (active === placement) return true;
        }
        return false;
    }
    function boundaryFor(event: Event) {
        return (event.composedPath() as HTMLElement[]).find(commandBoundary);
    }
    function listen(element: HTMLElement, origin: CommandOrigin) {
        const releaseScope = registerCommandScope(element, resource.id);
        function click(event: MouseEvent) {
            if (event.defaultPrevented || boundaryFor(event) !== element || isCemParameterEvent(event)) return;
            const button = (event.composedPath() as HTMLElement[]).find(node => node.localName === 'button') as HTMLButtonElement | undefined;
            const host = button?.parentElement;
            if (!button || button === menuItem || !host || !button.part.contains('control')) return;
            const binding = resourceBinding(host, resource.id);
            if (!binding) return;
            event.preventDefault(); // One resource path, including when its receiver is unavailable.
            if (binding === 'conflict') { conflict(host); return; }
            if (button.type !== 'button' || button.matches(':disabled,[aria-disabled="true"]') ||
                host.matches('[disabled],[aria-disabled="true"]') || resourceBinding(button, resource.id) !== 'bound' ||
                host.getAttribute('commandfor') !== button.getAttribute('commandfor')) return;
            const target = pinTarget(origin, host);
            if (target.document) invoke(target, button, target);
        }
        function focus(event: Event) {
            const boundary = boundaryFor(event);
            if (boundary === element) focused = origin;
            else if (boundary && (projections.has(boundary) || mounts.has(boundary))) return;
            else focused = undefined;
            projectMenu();
        }
        function key(event: KeyboardEvent) {
            if (boundaryFor(event) === element && !isCemParameterEvent(event) && shortcut(origin.mount)?.matches(event) &&
                invoke(origin, event.composedPath()[0] as HTMLElement)) event.preventDefault();
        }
        element.addEventListener('click', click);
        element.addEventListener('focusin', focus);
        element.addEventListener('keydown', key);
        return () => {
            releaseScope();
            element.removeEventListener('click', click);
            element.removeEventListener('focusin', focus);
            element.removeEventListener('keydown', key);
        };
    }
    function refreshAdmission() {
        for (const mount of owners) {
            if (mount.withdraw && !mount.requestCurrent?.()) mount.withdraw();
            reproject(mount);
        }
        projectMenu();
    }
    const unsubscribe = options.manager?.subscribe(refreshAdmission);
    menuButton.addEventListener('click', openMenu);
    menuItem.addEventListener('click', select);
    popup?.addEventListener('toggle', closed);
    projectMenu();
    return {
        /** Trusted service evidence may arrive independently of the original write promise. */
        reconcileWrite,
        register(owner: OwnerRegistration) {
            const { root } = owner, doc = root.ownerDocument;
            if (disposed || projections.has(root) || mounts.has(root) || [...owners].some(m => m.owner.instanceId === owner.instanceId))
                throw Error('cem.command.duplicate-owner');
            const framesCurrent = frameRoute(doc, hostDocument);
            const releaseProjections = new Set<() => void>();
            let active = true;
            // Count this owner's registrations before selecting or calling any endpoint.
            const handlers = [...(owner.handlers ?? [])];
            if (owner.write) handlers.push(owner.write);
            const localization = owner.localization;
            const resources = root.localName === 'cem-application' ? applicationResources(root) : undefined;
            if (localization && !resources) throw Error('cem.command.locale-owner');
            const profiles = { ...localization?.shortcuts };
            const mount: Mount = { owner, renderRoots: new Set([root]), application: resources,
                locale: resources && localization ? commandLocalePublication(resources) : undefined,
                managed: options.manager?.admission(owner.instanceId, root), epoch: 0, allowed: false,
                write: handlers.length === 1 ? handlers[0] : undefined,
                diagnostic: handlers.length > 1 ? 'duplicate-handler' : undefined,
                live: () => active && root.isConnected && root.ownerDocument === doc && framesCurrent() };
            function placementFor(event: MouseEvent) {
                if (!popup || event.defaultPrevented || boundaryFor(event) !== root || isCemParameterEvent(event)) return;
                return event.composedPath().find((node): node is HTMLElement =>
                    owner.contextDocuments?.has(node as HTMLElement) === true && root.contains(node as HTMLElement));
            }
            let pointer: number | undefined;
            let pendingMenu: CommandTarget | undefined;
            const showContextMenu = (target: CommandTarget) => {
                if (!popup || !mount.live()) return;
                menuTarget = target;
                projectMenu();
                if (!popup.matches(':popover-open')) (popup as HTMLElement).showPopover();
            };
            const secondaryPress = (event: PointerEvent) => {
                if (event.button === 2 && placementFor(event)) {
                    pointer = event.pointerId;
                    pendingMenu = undefined;
                    event.preventDefault();
                }
            };
            const release = (event: PointerEvent) => {
                if (event.pointerId !== pointer) return;
                pointer = undefined;
                const target = pendingMenu;
                pendingMenu = undefined;
                if (event.type === 'pointerup' && target) showContextMenu(target);
            };
            const contextMenu = (event: MouseEvent) => {
                const placement = placementFor(event);
                if (!placement || !popup || !mount.live()) return;
                event.preventDefault();
                const target = pinTarget({ mount, current: mount.live }, menuItem, placement);
                // Some browsers dispatch contextmenu on press. The release would
                // light-dismiss a popover opened during that same gesture.
                if (event.button !== 2 || pointer === undefined) showContextMenu(target);
                else pendingMenu = target;
            };
            owners.add(mount);
            appRoots.set(root, (appRoots.get(root) ?? 0) + 1);
            const unlisten = listen(root, { mount, current: mount.live });
            const releaseLocale = mount.locale?.register({
                changed: () => reproject(mount),
                prepare({ view, generation, signal, restoring }) {
                    const messages = new Map<string, ReturnType<CommandPresentation['message']>>();
                    function messageFor(key: string) {
                        const retained = messages.get(key);
                        if (retained) return retained;
                        const message = view.resource(key);
                        if (!message) throw Error('cem.locale.resource-missing');
                        messages.set(key, message);
                        return message;
                    }
                    const text: CommandPresentation = { lang: view.lang, dir: view.dir, message: messageFor };
                    for (const key of [resource.title, resource.menu, resource.description, menuButton.getAttribute('text-key')]) {
                        if (key) text.message(key);
                    }
                    if (!text.message(resource.title).text.trim() || !text.message(resource.menu).text.trim())
                        throw Error('cem.locale.resource-missing');
                    const profile = Object.hasOwn(profiles, view.lang) ? profiles[view.lang] : options.shortcutProfile;
                    const localized: LocalizedCommand = { text, epoch: mount.managed?.epoch,
                        binding: profile === null ? undefined : resource.shortcutFor(profile) };
                    const form = mount.form, applyForm = form?.prepareLocalization(text);
                    return () => {
                        if (!mount.live() || signal.aborted) return;
                        mount.localized = localized;
                        if (form === mount.form) applyForm?.();
                        reproject(mount);
                        return localization?.acknowledge?.(Object.freeze({
                            generation, signal, restoring, shortcut: localized.binding?.shortcut ?? null,
                            invoke() {
                                if (signal.aborted || mount.localized !== localized || !localized.binding ||
                                    focused?.mount !== mount || !ownsKeyboardFocus(mount)) return false;
                                return invoke(focused, root);
                            },
                        }));
                    };
                },
            });
            // A hydrated or later rendered control receives the current projection.
            const renditions = new MutationObserver(() => {
                if (mount.live()) projectControls(mount);
            });
            const observeControls = () => {
                renditions.disconnect();
                if (mount.locale) for (const placement of mount.renderRoots) renditions.observe(placement, {
                    subtree: true, childList: true, attributes: true, attributeFilter: ['command', 'command-id', 'disabled', 'part'],
                });
            };
            observeControls();
            const contextListeners = new AbortController();
            if (owner.contextDocuments && popup) {
                const options = { signal: contextListeners.signal };
                root.addEventListener('pointerdown', secondaryPress, options);
                root.addEventListener('contextmenu', contextMenu, options);
                doc.addEventListener('pointerup', release, options);
                doc.addEventListener('pointercancel', release, options);
            }
            function close() {
                if (!active) return;
                contextListeners.abort();
                renditions.disconnect();
                releaseLocale?.();
                pendingMenu = undefined;
                active = false; mount.epoch++; mount.allowed = false;
                mount.withdraw?.();
                owners.delete(mount); mounts.delete(root);
                for (const release of releaseProjections) release();
                const count = (appRoots.get(root) ?? 1) - 1;
                if (count) appRoots.set(root, count); else appRoots.delete(root);
                unlisten();
                if (focused?.mount === mount) focused = undefined;
                // Keep a retired menu target pinned until the menu closes. It cannot fall through to another editor.
                projectMenu();
            }
            mounts.set(root, close);
            /** The host binds a rendered placement to its producer, independently of layout grants. */
            function bindPlacement(element: HTMLElement) {
                if (!mount.live() || !element.isConnected || projections.has(element) || mounts.has(element))
                    throw Error('cem.command.invalid-placement');
                const placementDoc = element.ownerDocument;
                const connected = frameRoute(placementDoc, hostDocument);
                const origin: CommandOrigin = { mount, current: () => projections.get(element) === origin &&
                    mount.live() && element.ownerDocument === placementDoc && element.isConnected && connected() };
                projectedRoots.add(element);
                projections.set(element, origin);
                const unlistenPlacement = listen(element, origin);
                mount.renderRoots.add(element);
                observeControls();
                projectControls(mount);
                function release() {
                    if (!releaseProjections.delete(release)) return;
                    projections.delete(element);
                    mount.renderRoots.delete(element);
                    if (active) observeControls();
                    unlistenPlacement();
                    if (focused === origin) focused = undefined;
                    projectMenu();
                }
                releaseProjections.add(release);
                return release;
            }
            /** The host grants one correlation to this registration. Give the reader only read(). */
            function grantStatusRead(operationId: string) {
                const authority = { ...options.journalAuthority() };
                const appEpoch = mount.managed?.epoch;
                let revoked = false;
                function read() {
                    if (revoked || !mount.live() || disposed || (mount.managed &&
                        (!mount.managed.running() || mount.managed.epoch !== appEpoch))) return undefined;
                    try { return journal.operationOutcome(owner.instanceId, operationId, authority); }
                    catch { return undefined; }
                }
                // An unknown correlation cannot turn into permission for a future operation.
                revoked = read() === undefined;
                return Object.freeze({ read, revoke() { revoked = true; } });
            }
            function exportToMenu() {
                if (!mount.managed?.running() || !active || mount.menuExport) throw Error('cem.command.invalid-export');
                const binding = mount.menuExport = {};
                projectMenu();
                return { revoke() {
                    if (mount.menuExport === binding) { mount.menuExport = undefined; refreshAdmission(); }
                } };
            }
            return { close, bindPlacement, grantStatusRead, exportToMenu, diagnostic: mount.diagnostic, grant(allowed: boolean) {
                if (!active || mount.allowed === allowed) return;
                mount.allowed = allowed; mount.epoch++;
                if (!allowed) mount.withdraw?.();
                reproject(mount);
            } };
        },
        /** Fence old callbacks now. Only the latest complete controls + shortcut publication can lift the fence. */
        async setLocale(next: string, publication: { ready?: Promise<void>; acknowledge?(): Promise<void> } = {}) {
            const token = ++generation;
            publishing = true;
            for (const owner of owners) owner.form?.fence(true);
            projectMenu();
            await publication.ready;
            if (disposed || token !== generation) return false;
            locale = next; projectMenu();
            for (const owner of owners) if (!owner.locale) owner.form?.prepareLocalization(presentation(owner))();
            await publication.acknowledge?.();
            if (disposed || token !== generation) return false;
            publishing = false;
            for (const owner of owners) reproject(owner);
            projectMenu();
            return true;
        },
        dispose() {
            disposed = true; generation++; pendingWrites.clear(); unsubscribe?.();
            for (const close of mounts.values()) close();
            menuButton.removeEventListener('click', openMenu); menuItem.removeEventListener('click', select);
            popup?.removeEventListener('toggle', closed); menuTarget = undefined; focused = undefined; projectMenu();
        },
    };
}
