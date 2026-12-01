import { decodePortableState, encodePortableState, portableDenied, portableName, portableProfile, PortableRollbackFailure,
    type CemApplicationInstanceIdentity, type CemPortableApplicationProfile, type PortableProfile, type PortableState } from './application-portable-state.js';
import type { CemCheckpointPublicationCoordinator } from './checkpoint-publication.js';
import { MAX_WORKSPACE_CHECKPOINT_BYTES, type CemCommitReceipt, type CemCheckpointOwnerReceipt } from './committed-checkpoint.js';
import initializeNativeRuntime, { sealCommittedCheckpoint } from './internal/runtime-support/native-runtime.js';
import { commandLocaleAvailable, commandLocaleLifecycleChanged } from './command-locale-publication.js';
import { applicationExecutableOwners, applicationResources, hasApplicationChildren } from './application-resources.js';

type Scalar = string | number | boolean;
type Parameters = Readonly<Record<string, Scalar>>;
type Schema = Readonly<Record<string, 'string' | 'number' | 'boolean'>>;
type Status = 'succeeded' | 'unavailable' | 'failed';
interface Result { readonly invocationId: string; readonly status: Status }
export interface CemApplicationCommandRoute {
    invoke(parameters?: Parameters): Promise<Result>;
}
interface ServiceCall {
    readonly invocationId: string;
    readonly parameters: Parameters;
    readonly signal: AbortSignal;
    current(): boolean;
    forward(route: CemApplicationCommandRoute, parameters?: Parameters): Promise<Result>;
}
type Endpoint = { schema: Schema; run(call: ServiceCall): Status | Promise<Status> };
type Resources = NonNullable<ReturnType<typeof applicationResources>>;

function parametersFor(values: Parameters, schema: Schema): Parameters | undefined {
    if (!values || typeof values !== 'object' || Array.isArray(values)) return;
    const keys = Reflect.ownKeys(values);
    if (keys.length !== Object.keys(schema).length) return;
    const copy: Record<string, Scalar> = Object.create(null);
    for (const key of keys) {
        if (typeof key !== 'string' || !Object.hasOwn(schema, key)) return;
        const field = Object.getOwnPropertyDescriptor(values, key);
        if (!field || !('value' in field) || typeof field.value !== schema[key] ||
            (typeof field.value === 'number' && !Number.isFinite(field.value))) return;
        copy[key] = field.value;
    }
    return Object.freeze(copy);
}

export interface CemCommandAdmission {
    readonly applicationId: string;
    readonly epoch: number;
    running(): boolean;
}

/** Private bytes retained by a trusted host outside the released application. */
export interface CemOffloadedApplication {
    readonly version: 'cem-application-offload/1';
    readonly application: Uint8Array;
    readonly checkpoint: Uint8Array;
    readonly digest: string;
}

export interface CemOffloadedOwnerSnapshot {
    readonly receipt: Readonly<CemCheckpointOwnerReceipt>;
    readonly island: string;
}

async function offloadDigest(application: Uint8Array, checkpoint: Uint8Array) {
    const bytes = new Uint8Array(4 + application.length + checkpoint.length);
    new DataView(bytes.buffer).setUint32(0, application.length);
    bytes.set(application, 4);
    bytes.set(checkpoint, 4 + application.length);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

interface Child extends CemCommandAdmission {
    root: Element;
    authoredId: string;
    registrationId: string;
    identity: CemApplicationInstanceIdentity;
    profile?: PortableProfile;
    restoring: boolean;
    resources: Resources;
    exports: Map<string, Endpoint>;
    services: Map<string, Endpoint>;
    ancestorsRunning(): boolean;
    closed: boolean;
    advance(): void;
    unlink(): void;
    paused: boolean;
    epoch: number;
}
interface Edge {
    source: Resources;
    destination: Resources;
    endpoint?: Endpoint;
    current(): boolean;
}

const denied = () => new DOMException('Application command unavailable', 'NotAllowedError');
interface Crossing { path: Resources[]; current(): boolean; signal?: AbortSignal }
interface CommandHost {
    edges: WeakMap<CemApplicationCommandRoute, Edge>;
    registrations: WeakMap<Resources, Registration>;
    instances: Map<string, WeakRef<Child>>;
    pendingInstances: Map<string, number>;
    pending: WeakMap<Resources, number>;
    managers: WeakMap<Resources, ReturnType<typeof commandManager>>;
    crossing?: Crossing;
}

function pin(host: CommandHost, edge: Edge): CemApplicationCommandRoute {
    const route = Object.freeze({ invoke(parameters: Parameters = {}) {
        const from = host.crossing ?? { path: [edge.source], current: () => true };
        return deliver(host, edge, parameters, from);
    } });
    host.edges.set(route, edge);
    return route;
}

async function deliver(host: CommandHost, edge: Edge | undefined, values: Parameters, from: Crossing): Promise<Result> {
    const { path } = from;
    const invocationId = crypto.randomUUID();
    const result = (status: Status) => Object.freeze({ invocationId, status });
    if (!edge?.endpoint || edge.source !== path.at(-1) || path.includes(edge.destination) || path.length > 8) return result('unavailable');
    let pending = true;
    const signals = [edge.source.executionEpoch().signal, edge.destination.executionEpoch().signal];
    if (from.signal) signals.push(from.signal);
    const signal = AbortSignal.any(signals);
    const current = () => pending && !signal.aborted && from.current() && edge.current();
    if (!current()) return result('unavailable');
    try {
        const parameters = parametersFor(values, edge.endpoint.schema);
        if (!parameters || !current()) return result('unavailable');
        const next = { path: [...path, edge.destination], current, signal };
        const call = Object.freeze({ invocationId: crypto.randomUUID(), current, parameters, signal,
            forward: (route: CemApplicationCommandRoute, args: Parameters = {}) => deliver(host, host.edges.get(route), args, next),
        });
        // Synchronous reentry is part of this invocation. Async forwarding retains its own path.
        const previous = host.crossing;
        let work: Status | Promise<Status>;
        const owners = [edge.source, edge.destination];
        const identities = owners.flatMap(owner => {
            const child = host.registrations.get(owner)?.child;
            return child ? [child.identity.instanceId] : [];
        });
        for (const owner of owners) host.pending.set(owner, (host.pending.get(owner) ?? 0) + 1);
        for (const id of identities) host.pendingInstances.set(id, (host.pendingInstances.get(id) ?? 0) + 1);
        const settled = () => {
            for (const id of identities) {
                const count = host.pendingInstances.get(id)! - 1;
                if (count) host.pendingInstances.set(id, count);
                else host.pendingInstances.delete(id);
            }
            for (const owner of owners) host.pending.set(owner, host.pending.get(owner)! - 1);
        };
        try { host.crossing = next; work = edge.endpoint.run(call); }
        catch (error) { settled(); throw error; }
        finally { host.crossing = previous; }
        const completion = Promise.resolve(work).finally(settled);
        const status = await new Promise<Status>((resolve, reject) => {
            const stop = () => resolve('unavailable');
            if (signal.aborted) stop();
            else signal.addEventListener('abort', stop, { once: true });
            // Consume late settlement so a stopped service cannot report into the new epoch.
            void completion.then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
        });
        if (!current()) return result('unavailable');
        return result(status === 'succeeded' || status === 'unavailable' ? status : 'failed');
    } catch { return result(current() ? 'failed' : 'unavailable'); }
    finally { pending = false; }
}

interface Registration { child?: Child; listeners: Set<() => void> }
function registration({ registrations }: CommandHost, resources: Resources) {
    let slot = registrations.get(resources);
    if (!slot) { slot = { listeners: new Set() }; registrations.set(resources, slot); }
    return slot;
}
function belongsTo(element: Element, resources: Resources): boolean {
    try { return resources.live() && applicationResources(element) === resources; }
    catch { return false; }
}

function boundaryResources(boundary: Element): Resources {
    const resources = applicationResources(boundary);
    if (boundary.localName !== 'cem-application' || !resources?.live()) throw denied();
    return resources;
}

// Same-origin frames can import separate module copies. Use the mounted top application's
// host object for identity and forwarding, as the browser-service grants do for their owners.
const commandHost = Symbol.for('cem.elements.applicationCommands.v1');
function hostFor(resources: Resources): CommandHost {
    let root = resources;
    while (root.parent) root = root.parent;
    const owner = root as Resources & { [commandHost]?: CommandHost };
    if (!owner[commandHost]) Object.defineProperty(owner, commandHost, { value: {
        edges: new WeakMap(), registrations: new WeakMap(), managers: new WeakMap(), instances: new Map(), pendingInstances: new Map(), pending: new WeakMap(),
    } satisfies CommandHost });
    return owner[commandHost]!;
}

export function applicationCommandAdmission(owner: Resources): CemCommandAdmission | undefined {
    const child = hostFor(owner).registrations.get(owner)?.child;
    return child && Object.freeze({
        get applicationId() { return child.applicationId; },
        get epoch() { return child.epoch; },
        running: child.running,
    });
}

/** The trusted container owns registration, lifecycle and grants. Give apps only pinned routes. */
export function createCemApplicationCommandManager(container: Element) {
    const parent = boundaryResources(container);
    const host = hostFor(parent);
    let manager = host.managers.get(parent);
    if (!manager) { manager = commandManager(host, parent); host.managers.set(parent, manager); }
    return manager;
}

function commandManager(host: CommandHost, parent: Resources) {
    const children = new Map<string, Child>(), listeners = new Set<() => void>();
    let selected: string | undefined;
    function notify() { for (const listener of listeners) listener(); }
    function closeChild(id: string, child: Child) {
        children.delete(id);
        host.instances.delete(child.identity.instanceId);
        child.closed = true;
        child.resources.setExecutionRunning(false);
        child.exports.clear(); child.services.clear(); child.unlink(); child.advance();
        if (selected === id) selected = undefined;
    }
    function manage(command: 'app.activate' | 'app.start' | 'app.pause' | 'app.close' | 'app.next' | 'app.previous', id?: string) {
        if (!parent.live()) return false;
        if (command === 'app.next' || command === 'app.previous') {
            const order = [...children].filter(([, child]) => child.running()).map(([key]) => key);
            if (!order.length) return false;
            const index = selected === undefined ? -1 : order.indexOf(selected);
            selected = index < 0 ? (command === 'app.next' ? order[0] : order.at(-1))
                : order[(index + (command === 'app.next' ? 1 : -1) + order.length) % order.length];
        } else {
            if (!id) return false;
            const child = children.get(id);
            // The host must be able to retire a removed frame before reusing its instance ID.
            if (!child || child.restoring || (command !== 'app.close' && (!child.resources.live() || !child.ancestorsRunning()))) return false;
            switch (command) {
                case 'app.close':
                    closeChild(id, child);
                    break;
                case 'app.pause':
                    if (!child.paused) { child.paused = true; child.resources.setExecutionRunning(false); child.advance(); }
                    if (selected === id) selected = undefined;
                    break;
                case 'app.start':
                case 'app.activate':
                    if (child.paused) { child.paused = false; child.resources.setExecutionRunning(true); child.advance(); }
                    if (command === 'app.activate') selected = id;
                    break;
                default: return false;
            }
        }
        notify();
        return true;
    }
    const owner = JSON.stringify(parent.path);
    function portableChild(id: string, operation: 'save' | 'load' | 'offload', pinned?: Child) {
        const child = children.get(id);
        if (!child?.profile || child.restoring || (pinned && pinned !== child)) throw portableDenied('registration');
        const profile = child.profile;
        const consent = operation === 'offload' ? profile.allowOffload?.() : profile.allow(operation);
        if (consent !== true || children.get(id) !== child || !child.resources.live() ||
            !child.ancestorsRunning() || child.applicationId !== child.authoredId || hasApplicationChildren(child.root) || host.pending.get(child.resources) ||
            profile.journal?.hasUnsettledOperation(id)) throw portableDenied('admission');
        return { child, profile };
    }

    async function save(id: string) {
        const original = portableChild(id, 'save').child;
        const epoch = original.epoch;
        await initializeNativeRuntime();
        const { child, profile } = portableChild(id, 'save', original);
        if (epoch !== child.epoch) throw portableDenied('stale save');
        return encodeApplication(child, profile);
    }

    function encodeApplication(child: Child, profile: PortableProfile) {
        const { state } = child.resources.portableBrowserState(profile, false);
        return encodePortableState({ owner, authoredId: child.authoredId, registrationId: child.registrationId, definition: profile.definition,
            version: profile.version, ...child.identity, state });
    }

    const offloading = new WeakSet<Child>();
    async function offload(id: string, publication: CemCheckpointPublicationCoordinator,
        retain: (snapshot: CemOffloadedApplication) => boolean | Promise<boolean>) {
        const { child, profile } = portableChild(id, 'offload');
        if (offloading.has(child) || child.root.querySelector('iframe')) throw portableDenied('offload coverage');
        offloading.add(child);
        try {
            const epoch = child.epoch;
            const handoff = publication.applicationHandoff(child.root);
            await initializeNativeRuntime();
            portableChild(id, 'offload', child);
            if (child.epoch !== epoch || !handoff.current()) throw portableDenied('stale offload');
            const state = JSON.stringify(child.resources.portableBrowserState(profile, false).state);
            const application = encodeApplication(child, profile);
            const checkpoint = handoff.retain();
            const digest = await offloadDigest(application, checkpoint);
            const confirm = () => {
                portableChild(id, 'offload', child);
                if (child.epoch !== epoch || child.root.querySelector('iframe') || !handoff.current() ||
                    state !== JSON.stringify(child.resources.portableBrowserState(profile, false).state)) {
                    throw portableDenied('stale offload');
                }
            };
            confirm();
            const snapshot = Object.freeze({ version: 'cem-application-offload/1' as const, application, checkpoint, digest });
            if (await retain(snapshot) !== true) throw portableDenied('host handoff');
            confirm();
            try { closeChild(id, child); }
            finally {
                child.root.remove();
                child.root.replaceChildren();
                publication.dispose();
            }
            notify();
        } finally {
            offloading.delete(child);
        }
    }

    async function restoreOffloaded(id: string, boundary: Element, snapshot: CemOffloadedApplication,
        profile: CemPortableApplicationProfile,
        prepare: (checkpoint: Uint8Array, owners: readonly CemOffloadedOwnerSnapshot[]) =>
            ReadonlyMap<string, Element> | Promise<ReadonlyMap<string, Element>>) {
        if (snapshot?.version !== 'cem-application-offload/1' || !ArrayBuffer.isView(snapshot.checkpoint) ||
            !snapshot.checkpoint.byteLength || snapshot.checkpoint.byteLength > MAX_WORKSPACE_CHECKPOINT_BYTES ||
            !ArrayBuffer.isView(snapshot.application) || !snapshot.application.byteLength ||
            snapshot.application.byteLength > MAX_WORKSPACE_CHECKPOINT_BYTES) throw portableDenied('checkpoint');
        const checkpoint = new Uint8Array(snapshot.checkpoint);
        const application = new Uint8Array(snapshot.application);
        const digest = snapshot.digest;
        if (await offloadDigest(application, checkpoint) !== digest) throw portableDenied('checkpoint digest');
        await initializeNativeRuntime();
        let receipt: CemCommitReceipt;
        let owners: readonly CemOffloadedOwnerSnapshot[];
        try {
            const text = new TextDecoder('utf-8', { fatal: true }).decode(checkpoint);
            // This versioned native checkpoint DTO leaves owner islands opaque
            // until the trusted definition's mount adapter consumes them.
            const body = JSON.parse(text) as { receipt: CemCommitReceipt; owners: { instanceId: string; island: string }[] };
            receipt = body.receipt;
            if (!receipt.owners.length || receipt.nativeRuntimes?.length ||
                receipt.operations.some(operation => !['acknowledged', 'not-applied'].includes(operation.outcome)) ||
                text !== sealCommittedCheckpoint(text, JSON.stringify(receipt))) throw portableDenied('checkpoint');
            const islands = new Map(body.owners.map(owner => [owner.instanceId, owner.island]));
            owners = Object.freeze(receipt.owners.map(owner => Object.freeze({
                receipt: Object.freeze({ ...owner }), island: islands.get(owner.instanceId)!,
            })));
        } catch { throw portableDenied('checkpoint'); }
        return instantiate(id, boundary, application, profile, false, async () => {
            const restored = await prepare(checkpoint, owners);
            return () => {
                const census = applicationExecutableOwners(boundary)?.owners;
                if (restored.size !== receipt.owners.length || census?.size !== restored.size) throw portableDenied('restore coverage');
                const seen = new Set<Element>();
                for (const owner of receipt.owners) {
                    const element = restored.get(owner.instanceId);
                    if (!element || seen.has(element) || !boundary.contains(element) ||
                        census.get(element)?.declaration !== owner.declarationIdentity) throw portableDenied('restore coverage');
                    seen.add(element);
                }
            };
        });
    }

    async function load(id: string, bytes: Uint8Array) {
        const original = portableChild(id, 'load');
        const epoch = original.child.epoch;
        const decoded = await decodePortableState(bytes, original.profile, owner);
        const { child, profile } = portableChild(id, 'load', original.child);
        if (child.epoch !== epoch || decoded.instanceId !== child.identity.instanceId ||
            decoded.name !== child.identity.name || decoded.authoredId !== child.authoredId || decoded.registrationId !== id) throw portableDenied('identity');
        // Validate permissions and destination before retiring the current epoch.
        child.resources.portableBrowserState(profile, false).prepare(decoded.state);
        child.restoring = true;
        child.resources.setExecutionRunning(false);
        child.advance();
        try {
            if (!child.resources.live() || !child.ancestorsRunning()) throw portableDenied('owner');
            child.resources.portableBrowserState(profile, false).prepare(decoded.state)();
        } catch (error) {
            if (error instanceof PortableRollbackFailure) child.paused = true;
            throw error;
        } finally {
            child.restoring = false;
            if (!child.paused) child.resources.setExecutionRunning(true);
            else if (selected === id) selected = undefined;
            child.advance();
            notify();
        }
    }

    async function instantiate(id: string, boundary: Element, bytes: Uint8Array, requested: CemPortableApplicationProfile, clone: boolean, prepare?: () => Promise<() => void>) {
        const profile = portableProfile(requested);
        const action = clone ? 'clone' : 'load';
        if (profile.allow(action) !== true) throw portableDenied('admission');
        const decoded = await decodePortableState(bytes, profile, owner);
        const resources = boundaryResources(boundary);
        const source = host.instances.get(decoded.instanceId)?.deref();
        if (!parent.executionEpoch().current() || resources.parent !== parent || hasApplicationChildren(boundary) ||
            (prepare && (boundary.querySelector('iframe') || applicationExecutableOwners(boundary)?.owners.size)) ||
            host.registrations.get(resources)?.child || profile.allow(action) !== true ||
            host.pendingInstances.has(decoded.instanceId) || profile.journal?.hasUnsettledOperation(decoded.registrationId) ||
            source?.profile?.journal?.hasUnsettledOperation(source.registrationId) ||
            (clone ? boundary.id === decoded.authoredId || profile.name === decoded.name
                : id !== decoded.registrationId || boundary.id !== decoded.authoredId ||
                    (profile.name !== undefined && profile.name !== decoded.name)))
            throw portableDenied('admission');
        resources.portableBrowserState(profile, clone).prepare(decoded.state);
        const registration = register(id, boundary, profile, clone ? undefined : decoded, true);
        const child = children.get(id)!;
        try {
            const confirm = prepare && await prepare();
            if (!resources.live() || !child.ancestorsRunning() ||
                (prepare && (profile.allow(action) !== true || !parent.executionEpoch().current() ||
                    hasApplicationChildren(boundary) || boundary.querySelector('iframe')))) throw portableDenied('owner');
            confirm?.();
            resources.portableBrowserState(profile, clone).prepare(decoded.state)();
        } catch (error) {
            child.restoring = false;
            if (prepare) {
                try { closeChild(id, child); }
                finally { boundary.remove(); boundary.replaceChildren(); }
                notify();
            } else manage('app.close', id);
            throw error;
        }
        child.restoring = false;
        if (!manage('app.start', id)) {
            manage('app.close', id);
            throw portableDenied('activation');
        }
        return registration;
    }

    function register(id: string, boundary: Element, profile?: PortableProfile, original?: PortableState, paused = false) {
        const resources = boundaryResources(boundary);
        if (!id || children.has(id) || resources.parent !== parent) throw denied();
        const instanceId = original?.instanceId ?? crypto.randomUUID();
        let name = original?.name ?? profile?.name;
        if (name === undefined) {
            do { name = (profile?.definition ?? boundary.localName).slice(0, 60) + '-' + crypto.randomUUID().slice(0, 12); }
            while ([...children.values()].some(child => child.identity.name === name));
        }
        if (host.instances.get(instanceId)?.deref() || [...children.values()].some(child => child.identity.name === name) ||
            (profile && (!portableName(boundary.id) || !portableName(id)))) throw portableDenied('identity conflict');
        const identity = Object.freeze({ instanceId, name });
        const slot = registration(host, resources);
        if (slot.child && !slot.child.closed) throw denied();
        // Pin every enclosing registration, including an initially unmanaged container.
        const ancestors: { slot: Registration; original?: Child }[] = [];
        for (let app: Resources | null = parent; app; app = app.parent) {
            const registrationSlot = registration(host, app);
            ancestors.push({ slot: registrationSlot, original: registrationSlot.child });
        }
        const ancestorsRunning = () => ancestors.every(({ slot, original }) => slot.child === original &&
            (!original || (!original.paused && !original.closed && !original.restoring)));
        function parentChanged() { child.epoch++; commandLocaleLifecycleChanged(resources); notify(); }
        const child: Child = { resources, root: boundary, authoredId: boundary.id, registrationId: id, identity, profile, restoring: paused, get applicationId() { return boundary.id; },
            epoch: 0, closed: false, paused, exports: new Map(), services: new Map(), ancestorsRunning,
            running: () => !child.closed && !child.restoring && resources.live() && !child.paused && ancestorsRunning(),
            advance() {
                child.epoch++;
                commandLocaleLifecycleChanged(resources);
                for (const change of slot.listeners) change();
            },
            unlink() { for (const ancestor of ancestors) ancestor.slot.listeners.delete(parentChanged); },
        };
        for (const ancestor of ancestors) ancestor.slot.listeners.add(parentChanged);
        children.set(id, child); slot.child = child; for (const [stored, reference] of host.instances) if (!reference.deref()) host.instances.delete(stored);
        host.instances.set(instanceId, new WeakRef(child));
        resources.setExecutionRunning(!paused); child.advance();
        function grant(table: Map<string, Endpoint>, name: string, schema: Schema, run: Endpoint['run']) {
            if (!child.running() || !name || table.has(name) || typeof run !== 'function' ||
                Object.values(schema).some(type => !['string', 'number', 'boolean'].includes(type))) throw denied();
            const endpoint = { schema: Object.freeze({ ...schema }), run };
            table.set(name, endpoint);
            return { revoke() { if (table.get(name) === endpoint) table.delete(name); } };
        }
        function route(table: Map<string, Endpoint>, name: string, upward: boolean) {
            const endpoint = child.running() ? table.get(name) : undefined;
            const epoch = child.epoch;
            return pin(host, { source: upward ? resources : parent, destination: upward ? parent : resources, endpoint,
                current: () => child.running() && child.epoch === epoch && resources.executionEpoch().current() &&
                    commandLocaleAvailable(parent) && commandLocaleAvailable(resources) && table.get(name) === endpoint });
        }
        return {
            identity,
            exportCommand: (name: string, schema: Schema, run: Endpoint['run']) => grant(child.exports, name, schema, run),
            allowParentService: (name: string, schema: Schema, run: Endpoint['run']) => grant(child.services, name, schema, run),
            childCommand: (name: string) => route(child.exports, name, false),
            parentService: (name: string) => route(child.services, name, true),
        };
    }

    return {
        get activeInstanceId() { return selected && children.get(selected)?.running() ? selected : undefined; },
        ownsChrome(element: Element) { return belongsTo(element, parent); },
        manage,
        subscribe(listener: () => void) { listeners.add(listener); return () => listeners.delete(listener); },
        admission(id: string, owner: Element): CemCommandAdmission {
            const child = children.get(id);
            if (!child || !belongsTo(owner, child.resources)) throw denied();
            return Object.freeze({
                get applicationId() { return child.applicationId; },
                get epoch() { return child.epoch; },
                running: () => child.running() && belongsTo(owner, child.resources),
            });
        },
        register(id: string, boundary: Element, profile?: CemPortableApplicationProfile) {
            return register(id, boundary, profile && portableProfile(profile));
        },
        save, load, offload, restoreOffloaded,
        restore: (id: string, boundary: Element, bytes: Uint8Array, profile: CemPortableApplicationProfile) =>
            instantiate(id, boundary, bytes, profile, false),
        clone: (id: string, boundary: Element, bytes: Uint8Array, profile: CemPortableApplicationProfile) =>
            instantiate(id, boundary, bytes, profile, true),
    };
}

export type CemApplicationCommandManager = ReturnType<typeof createCemApplicationCommandManager>;
