import { commandLocaleAvailable, commandLocaleLifecycleChanged } from './command-locale-publication.js';
import { applicationResources } from './application-resources.js';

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

interface Child extends CemCommandAdmission {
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
        try { host.crossing = next; work = edge.endpoint.run(call); }
        finally { host.crossing = previous; }
        const status = await new Promise<Status>((resolve, reject) => {
            const stop = () => resolve('unavailable');
            if (signal.aborted) stop();
            else signal.addEventListener('abort', stop, { once: true });
            // Consume late settlement so a stopped service cannot report into the new epoch.
            void Promise.resolve(work).then(resolve, reject).finally(() => signal.removeEventListener('abort', stop));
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
        edges: new WeakMap(), registrations: new WeakMap(), managers: new WeakMap(),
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
            if (!child || (command !== 'app.close' && (!child.resources.live() || !child.ancestorsRunning()))) return false;
            switch (command) {
                case 'app.close':
                    children.delete(id); child.closed = true; child.resources.setExecutionRunning(false);
                    child.exports.clear(); child.services.clear(); child.unlink(); child.advance();
                    if (selected === id) selected = undefined;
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
        register(id: string, boundary: Element) {
            const resources = boundaryResources(boundary);
            if (!id || children.has(id) || resources.parent !== parent) throw denied();
            const slot = registration(host, resources);
            if (slot.child && !slot.child.closed) throw denied();
            // Pin every enclosing registration, including an initially unmanaged container.
            const ancestors: { slot: Registration; original?: Child }[] = [];
            for (let app: Resources | null = parent; app; app = app.parent) {
                const registrationSlot = registration(host, app);
                ancestors.push({ slot: registrationSlot, original: registrationSlot.child });
            }
            const ancestorsRunning = () => ancestors.every(({ slot, original }) => slot.child === original &&
                (!original || (!original.paused && !original.closed)));
            function parentChanged() { child.epoch++; commandLocaleLifecycleChanged(resources); notify(); }
            const child: Child = { resources, get applicationId() { return boundary.id; },
                epoch: 0, closed: false, paused: false, exports: new Map(), services: new Map(), ancestorsRunning,
                running: () => !child.closed && resources.live() && !child.paused && ancestorsRunning(),
                advance() {
                    child.epoch++;
                    commandLocaleLifecycleChanged(resources);
                    for (const change of slot.listeners) change();
                },
                unlink() { for (const ancestor of ancestors) ancestor.slot.listeners.delete(parentChanged); },
            };
            for (const ancestor of ancestors) ancestor.slot.listeners.add(parentChanged);
            children.set(id, child); slot.child = child; resources.setExecutionRunning(true); child.advance();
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
                exportCommand: (name: string, schema: Schema, run: Endpoint['run']) => grant(child.exports, name, schema, run),
                allowParentService: (name: string, schema: Schema, run: Endpoint['run']) => grant(child.services, name, schema, run),
                childCommand: (name: string) => route(child.exports, name, false),
                parentService: (name: string) => route(child.services, name, true),
            };
        },
    };
}

export type CemApplicationCommandManager = ReturnType<typeof createCemApplicationCommandManager>;
