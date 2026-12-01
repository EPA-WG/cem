import { decodePortableState, encodePortableState, portableDenied, portableName, portableProfile, PortableRollbackFailure,
    type CemApplicationInstanceIdentity, type CemPortableApplicationProfile, type PortableProfile, type PortableState } from './application-portable-state.js';
import type { CemCheckpointPublicationCoordinator } from './checkpoint-publication.js';
import { MAX_WORKSPACE_CHECKPOINT_BYTES } from './committed-checkpoint.js';
import { MAX_OFFLOAD_APPLICATIONS, isPortableDeclarationIdentity, offloadDigest, offloadTreeDigest, readOffloadedTree, validateOffloadCheckpoint,
    type CemOffloadedOwnerSnapshot, type CemOffloadedApplicationTree, type CemOffloadedTreeEntry, type CemOffloadedTreeMember } from './application-offload-artifact.js';
import initializeNativeRuntime from './internal/runtime-support/native-runtime.js';
import { commandLocaleAvailable, commandLocaleLifecycleChanged } from './command-locale-publication.js';
import { applicationExecutableOwners, applicationResources, applicationTreeChildren, hasApplicationChildren } from './application-resources.js';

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

export interface CemApplicationTreeMount {
    readonly boundary: Element;
    readonly profile: CemPortableApplicationProfile;
    prepare(owners: readonly CemOffloadedOwnerSnapshot[]): ReadonlyMap<string, Element> | Promise<ReadonlyMap<string, Element>>;
}

export interface CemApplicationRegistration {
    readonly identity: CemApplicationInstanceIdentity;
    exportCommand(name: string, schema: Schema, run: Endpoint['run']): { revoke(): void };
    allowParentService(name: string, schema: Schema, run: Endpoint['run']): { revoke(): void };
    childCommand(name: string): CemApplicationCommandRoute;
    parentService(name: string): CemApplicationCommandRoute;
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
interface ManagerState {
    readonly children: ReadonlyMap<string, Child>;
    register(id: string, boundary: Element, profile?: PortableProfile, original?: PortableState, paused?: boolean): CemApplicationRegistration;
    closeChild(id: string, child: Child): void;
    notify(): void;
}

function confirmRestoredOwners(boundary: Element, owners: readonly CemOffloadedOwnerSnapshot[], restored: ReadonlyMap<string, Element>) {
    const census = applicationExecutableOwners(boundary)?.owners;
    if (restored.size !== owners.length || census?.size !== restored.size) throw portableDenied('restore coverage');
    const seen = new Set<Element>();
    for (const { receipt } of owners) {
        const element = restored.get(receipt.instanceId);
        if (!element || seen.has(element) || !boundary.contains(element)) throw portableDenied('restore coverage');
        const declaration = census.get(element);
        const identity = isPortableDeclarationIdentity(receipt.declarationIdentity) ? declaration?.registration : declaration?.declaration;
        if (identity !== receipt.declarationIdentity) throw portableDenied('restore declaration');
        seen.add(element);
    }
}

interface CommandHost {
    edges: WeakMap<CemApplicationCommandRoute, Edge>;
    registrations: WeakMap<Resources, Registration>;
    instances: Map<string, WeakRef<Child>>;
    pendingInstances: Map<string, number>;
    pending: WeakMap<Resources, number>;
    managers: WeakMap<Resources, ReturnType<typeof commandManager>>;
    managerStates: WeakMap<Resources, ManagerState>;
    offloading: WeakSet<Child>;
    treeTransitions: WeakSet<Resources>;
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
        edges: new WeakMap(), registrations: new WeakMap(), managers: new WeakMap(), instances: new Map(), pendingInstances: new Map(), pending: new WeakMap(), managerStates: new WeakMap(), offloading: new WeakSet(), treeTransitions: new WeakSet(),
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
    if (!manager) { manager = commandManager(host, parent, container); host.managers.set(parent, manager); }
    return manager;
}

function commandManager(host: CommandHost, parent: Resources, container: Element) {
    const children = new Map<string, Child>(), listeners = new Set<() => void>();
    let selected: string | undefined;
    function notify() { for (const listener of listeners) listener(); }
    function treeTransitioning(resources: Resources): boolean {
        for (let app: Resources | null = resources; app; app = app.parent) if (host.treeTransitions.has(app)) return true;
        return false;
    }
    function closeChild(id: string, child: Child) {
        if (children.get(id) !== child) return;
        children.delete(id);
        host.instances.delete(child.identity.instanceId);
        child.closed = true;
        child.exports.clear(); child.services.clear(); child.unlink();
        if (selected === id) selected = undefined;
        try { child.resources.setExecutionRunning(false); } finally { child.advance(); }
    }
    function manage(command: 'app.activate' | 'app.start' | 'app.pause' | 'app.close' | 'app.next' | 'app.previous', id?: string) {
        if (!parent.live() || treeTransitioning(parent)) return false;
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
            if (!child || child.restoring || treeTransitioning(child.resources) || (command !== 'app.close' && (!child.resources.live() || !child.ancestorsRunning()))) return false;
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
        if (consent !== true || children.get(id) !== child || !child.resources.live() || treeTransitioning(child.resources) ||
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
        return encodePortableState({ owner: JSON.stringify(child.resources.parent!.path), authoredId: child.authoredId, registrationId: child.registrationId, definition: profile.definition,
            version: profile.version, ...child.identity, state });
    }

    const offloading = host.offloading;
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
        const owners = await validateOffloadCheckpoint(checkpoint);
        return instantiate(id, boundary, application, profile, false, async () => {
            const restored = await prepare(checkpoint, owners);
            return () => confirmRestoredOwners(boundary, owners, restored);
        });
    }

    const managerState: ManagerState = { children, register, closeChild, notify };
    host.managerStates.set(parent, managerState);

    // Transaction commit/cleanup must finish even if a trusted lifecycle observer throws.
    function publishTreeChange(operation: () => void) {
        try { operation(); } catch (error) { reportError(error); }
    }

    interface TreeNode {
        child: Child;
        manager: ManagerState;
        parent: number | null;
    }

    function collectTree(id: string): TreeNode[] {
        const root = children.get(id);
        if (!root?.ancestorsRunning() || !parent.executionEpoch().current() || treeTransitioning(root.resources)) throw portableDenied('tree owner');
        const nodes: TreeNode[] = [];
        const add = (child: Child, manager: ManagerState, parentIndex: number | null) => {
            if (nodes.length >= MAX_OFFLOAD_APPLICATIONS || child.closed || !child.resources.live() ||
                child.applicationId !== child.authoredId) throw portableDenied('tree coverage');
            const index = nodes.length;
            nodes.push({ child, manager, parent: parentIndex });
            const boundaries = applicationTreeChildren(child.root);
            const inner = host.managerStates.get(child.resources);
            if (boundaries.length !== (inner?.children.size ?? 0)) throw portableDenied('tree coverage');
            const registrations = new Map(Array.from(inner?.children.values() ?? [], next => [next.root, next]));
            for (const boundary of boundaries) {
                const next = registrations.get(boundary);
                if (!inner || !next || next.resources.parent !== child.resources) throw portableDenied('tree coverage');
                add(next, inner, index);
            }
        };
        add(root, managerState, null);
        return nodes;
    }

    async function offloadTree(id: string, publications: ReadonlyMap<Element, CemCheckpointPublicationCoordinator>,
        retain: (snapshot: CemOffloadedApplicationTree) => boolean | Promise<boolean>) {
        const nodes = collectTree(id);
        if (nodes.length !== publications.size || nodes.some(({ child }) => offloading.has(child))) throw portableDenied('tree checkpoint coverage');
        for (const { child } of nodes) offloading.add(child);
        try {
            const pins = nodes.map(({ child }) => {
                const publication = publications.get(child.root);
                if (!child.profile || !publication) throw portableDenied('tree checkpoint coverage');
                return { child, profile: child.profile, publication, epoch: child.epoch, paused: child.paused };
            });
            const confirmTopology = () => {
                const current = collectTree(id);
                if (current.length !== nodes.length || current.some((node, index) =>
                    node.child !== nodes[index].child || node.parent !== nodes[index].parent) ||
                    pins.some(({ child, epoch, paused }) => child.restoring || child.epoch !== epoch ||
                        child.paused !== paused || host.pending.get(child.resources))) throw portableDenied('stale offload tree');
            };
            const confirmAdmission = () => {
                if (pins.some(({ child, profile }) => profile.allowOffload?.() !== true ||
                    profile.journal?.hasUnsettledOperation(child.registrationId))) throw portableDenied('tree consent or unsettled operation');
                confirmTopology();
            };
            confirmAdmission();
            const handoffs = pins.map(({ child, publication }) => publication.applicationHandoff(child.root));
            await initializeNativeRuntime();
            confirmAdmission();
            const browserState = pins.map(({ child, profile }) => JSON.stringify(child.resources.portableBrowserState(profile, false).state));
            const entries: CemOffloadedTreeEntry[] = [];
            let bytes = 0;
            for (const [i, { child, profile, paused }] of pins.entries()) {
                const application = encodeApplication(child, profile);
                const checkpoint = handoffs[i].retain();
                bytes += application.byteLength + checkpoint.byteLength;
                if (bytes > MAX_WORKSPACE_CHECKPOINT_BYTES) throw portableDenied('tree size');
                entries.push(Object.freeze({ parent: nodes[i].parent, id: child.registrationId, authoredId: child.authoredId, paused,
                    application, checkpoint }));
            }
            Object.freeze(entries);
            await Promise.all(entries.map(entry => validateOffloadCheckpoint(entry.checkpoint, true)));
            const digest = await offloadTreeDigest(entries);
            const confirm = () => {
                confirmAdmission();
                if (pins.some(({ child, profile }, i) => !handoffs[i].current() ||
                    browserState[i] !== JSON.stringify(child.resources.portableBrowserState(profile, false).state)))
                    throw portableDenied('stale offload tree');
                confirmTopology();
            };
            confirm();
            if (await retain(Object.freeze({ version: 'cem-application-offload-tree/1', entries, digest })) !== true)
                throw portableDenied('host handoff');
            confirm();

            const root = nodes[0].child.resources;
            host.treeTransitions.add(root);
            try {
                // Closing the root first fences every descendant before any DOM is removed.
                for (const { child, manager } of nodes) publishTreeChange(() => manager.closeChild(child.registrationId, child));
                // Disconnect each owned DOM subtree while its document is still alive.
                for (const { child } of [...nodes].reverse()) {
                    child.root.remove();
                    child.root.replaceChildren();
                }
                for (const { publication } of pins) publishTreeChange(() => publication.dispose());
            } finally { host.treeTransitions.delete(root); }
            for (const manager of new Set(nodes.map(node => node.manager))) publishTreeChange(manager.notify);
        } finally {
            for (const { child } of nodes) offloading.delete(child);
        }
    }

    async function restoreOffloadedTree(id: string, boundary: Element, artifact: CemOffloadedApplicationTree,
        mount: (member: CemOffloadedTreeMember, container: Element, root?: Element) => CemApplicationTreeMount | Promise<CemApplicationTreeMount>):
        Promise<ReadonlyMap<Element, CemApplicationRegistration>> {
        const { entries, owners } = await readOffloadedTree(artifact);
        if (entries[0].id !== id || entries[0].authoredId !== boundary.id) throw portableDenied('tree identity');
        const root = boundaryResources(boundary);
        if (root.parent !== parent || !parent.executionEpoch().current() || children.has(id) || treeTransitioning(root) ||
            host.registrations.get(root)?.child || applicationExecutableOwners(boundary)?.owners.size ||
            hasApplicationChildren(boundary) || boundary.querySelector('iframe')) throw portableDenied('tree destination');

        const staged: { node: TreeNode; profile: PortableProfile; saved: PortableState; restored?: ReadonlyMap<string, Element> }[] = [];
        const registrations = new Map<Element, CemApplicationRegistration>();
        const undo: (() => void)[] = [];
        host.treeTransitions.add(root);
        try {
            // Stage even the first mount callback with the root epoch closed.
            root.setExecutionRunning(false);
            for (const [index, entry] of entries.entries()) {
                const outer = entry.parent === null ? container : staged[entry.parent].node.child.root;
                const parentResources = entry.parent === null ? parent : staged[entry.parent].node.child.resources;
                const member = Object.freeze({ parent: entry.parent, id: entry.id, authoredId: entry.authoredId, paused: entry.paused });
                const plan = await mount(member, outer, index === 0 ? boundary : undefined);
                const destination = plan.boundary;
                if ((index === 0 && destination !== boundary) || destination.id !== entry.authoredId ||
                    applicationExecutableOwners(destination)?.owners.size || hasApplicationChildren(destination) ||
                    destination.querySelector('iframe')) throw portableDenied('tree destination');
                const resources = boundaryResources(destination);
                if (resources.parent !== parentResources || host.registrations.get(resources)?.child) throw portableDenied('tree destination');
                createCemApplicationCommandManager(outer);
                const manager = host.managerStates.get(parentResources)!;
                const profile = portableProfile(plan.profile);
                if (profile.allow('load') !== true) throw portableDenied('tree consent');
                const saved = await decodePortableState(entry.application, profile, JSON.stringify(parentResources.path));
                if (saved.registrationId !== entry.id || saved.authoredId !== entry.authoredId ||
                    profile.name !== undefined && saved.name !== profile.name ||
                    profile.journal?.hasUnsettledOperation(entry.id) || host.pendingInstances.has(saved.instanceId))
                    throw portableDenied('tree identity');
                if (!resources.live() || !parent.executionEpoch().current() || profile.allow('load') !== true)
                    throw portableDenied('tree admission');
                const registration = manager.register(entry.id, destination, profile, saved, true);
                const child = manager.children.get(entry.id)!;
                const stage = { node: { child, manager, parent: entry.parent }, profile, saved, restored: undefined as ReadonlyMap<string, Element> | undefined };
                staged.push(stage);
                registrations.set(destination, registration);
                stage.restored = new Map(await plan.prepare(owners[index]));
            }

            const expected = staged.map(() => new Set<Element>());
            for (const { node: { child, parent: index } } of staged) if (index !== null) expected[index].add(child.root);
            const confirm = () => {
                if (!parent.executionEpoch().current() || !staged[0].node.child.ancestorsRunning())
                    throw portableDenied('tree owner');
                for (const [index, { node: { child, manager }, profile, restored }] of staged.entries()) {
                    if (!child.resources.live() || child.applicationId !== entries[index].authoredId ||
                        manager.children.get(child.registrationId) !== child || profile.allow('load') !== true ||
                        profile.journal?.hasUnsettledOperation(child.registrationId) ||
                        host.pendingInstances.has(child.identity.instanceId)) throw portableDenied('tree admission');
                    const children = applicationTreeChildren(child.root);
                    if (children.length !== expected[index].size || children.some(next => !expected[index].has(next)) ||
                        (host.managerStates.get(child.resources)?.children.size ?? 0) !== expected[index].size)
                        throw portableDenied('tree restore coverage');
                    confirmRestoredOwners(child.root, owners[index], restored!);
                }
            };
            confirm();
            const apply = staged.map(({ node: { child }, profile, saved }) =>
                child.resources.portableBrowserState(profile, false).prepare(saved.state));
            for (const write of apply) undo.push(write());

            // Prepare descendants behind the inherited root fence. Open only that
            // root fence once every child and private state transaction is ready.
            for (const [index, { node: { child } }] of staged.entries()) {
                if (index !== 0) {
                    child.paused = entries[index].paused;
                    child.restoring = false;
                    child.resources.setExecutionRunning(!child.paused);
                }
                child.advance();
            }
            confirm();
        } catch (error) {
            let rollbackFailed = error instanceof PortableRollbackFailure;
            for (const revert of undo.reverse()) {
                try { revert(); } catch { rollbackFailed = true; }
            }
            for (const { node: { child, manager } } of staged)
                publishTreeChange(() => manager.closeChild(child.registrationId, child));
            for (const { node: { child: { root: target } } } of [...staged].reverse()) {
                if (target !== boundary) { target.remove(); target.replaceChildren(); }
            }
            boundary.remove();
            boundary.replaceChildren();
            host.treeTransitions.delete(root);
            for (const manager of new Set(staged.map(stage => stage.node.manager))) publishTreeChange(manager.notify);
            if (rollbackFailed) throw new PortableRollbackFailure('Application tree rollback failed');
            throw error;
        }
        const restoredRoot = staged[0].node.child;
        restoredRoot.paused = entries[0].paused;
        restoredRoot.restoring = false;
        host.treeTransitions.delete(root);
        publishTreeChange(() => root.setExecutionRunning(!restoredRoot.paused));
        for (const manager of new Set(staged.map(stage => stage.node.manager))) publishTreeChange(manager.notify);
        return registrations;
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
        if (!parent.executionEpoch().current() || resources.parent !== parent || treeTransitioning(resources) || hasApplicationChildren(boundary) ||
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

    function register(id: string, boundary: Element, profile?: PortableProfile, original?: PortableState, paused = false): CemApplicationRegistration {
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
            if (treeTransitioning(boundaryResources(boundary))) throw portableDenied('tree staging');
            return register(id, boundary, profile && portableProfile(profile));
        },
        save, load, offload, restoreOffloaded, offloadTree, restoreOffloadedTree,
        restore: (id: string, boundary: Element, bytes: Uint8Array, profile: CemPortableApplicationProfile) =>
            instantiate(id, boundary, bytes, profile, false),
        clone: (id: string, boundary: Element, bytes: Uint8Array, profile: CemPortableApplicationProfile) =>
            instantiate(id, boundary, bytes, profile, true),
    };
}

export type CemApplicationCommandManager = ReturnType<typeof createCemApplicationCommandManager>;
