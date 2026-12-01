import { portableDenied, PortableRollbackFailure, type PortableProfile, type PrivateState } from './application-portable-state.js';
import { commandLocaleAvailable } from './command-locale-publication.js';
import { connectProvider, offerProvider, providerOrigin, type ProviderCall, type ProviderOperation } from './internal/runtime-support/cross-origin-provider.js';
import { ApplicationStoragePolicy, permitsStorage } from './internal/runtime-support/application-storage-policy.js';
import { databaseLifecycle, type DatabaseAdmission } from './internal/runtime-support/application-database-lifecycle.js';
import { bindApplicationCache, denyCache, type CemApplicationCache, type CemApplicationCacheGrant } from './internal/runtime-support/application-cache-storage.js';
export type { CemApplicationCache, CemApplicationCacheGrant, CemCacheMutation, CemCacheRequest } from './internal/runtime-support/application-cache-storage.js';
import { bindApplicationDatabase, databaseDelegationCeiling, deleteApplicationDatabase, planApplicationDatabaseUpgrade,
    denyDatabase, snapshotApplicationDatabaseDefinition, snapshotDatabaseStores, type ApplicationDatabaseCeiling,
    ApplicationDatabasePolicy, type ApplicationDatabaseLayer, type CemApplicationIndexedDatabase, type CemIndexedDatabaseDelegation,
    type CemIndexedDatabaseGrant } from './internal/runtime-support/application-indexed-db.js';
export type { CemApplicationIndexedDatabase, CemIndexedDatabaseDelegation, CemIndexedDatabaseDelegationRight,
    CemIndexedDatabaseGrant, CemIndexedDatabaseIndex, CemIndexedDatabaseMutation } from './internal/runtime-support/application-indexed-db.js';
import { createCookieJar, denyCookie, type CemApplicationCookieJar, type CemCookie } from './internal/runtime-support/application-cookie-jar.js';
export type { CemApplicationCookieJar, CemCookie, CemCookieChange, CemCookieIdentity } from './internal/runtime-support/application-cookie-jar.js';
import { checkNetwork, denyNetwork } from './internal/runtime-support/application-network-policy.js';
import { ApplicationBrowserPolicy, bindGroupStorage, bindLocation, LogicalLocation,
    type ApplicationLocation, type BrowserGroup, type BrowserServiceStorageLayers, type CemBrowserServiceDelegation, type CemBrowserServiceGrant } from './internal/runtime-support/application-browser-policy.js';
import { sessionSharedStore } from './internal/runtime-support/session-shared-store.js';
import { durableSharedStore } from './internal/runtime-support/durable-shared-store.js';
import { bindSharedStore, type CemApplicationSharedStore, type CemSharedStoreChange, type SharedStoreProvider } from './internal/runtime-support/shared-store.js';
import { pageLocalStorage, privateStorage, privateStorageOccupied, type CemApplicationStorage, type ResourceStorage } from './internal/runtime-support/browser-storage.js';
export type { ApplicationLocation, CemBrowserServiceDelegation, CemBrowserServiceGrant } from './internal/runtime-support/application-browser-policy.js';
export type { CemApplicationSharedStore, CemSharedStoreValue, CemSharedStoreChange } from './internal/runtime-support/shared-store.js';
export type { CemApplicationStorage, ResourceStorage } from './internal/runtime-support/browser-storage.js';

/** Resource providers for a mounted application. Symbols share the same owner across
 * independent runtime modules in same-origin frames without serializing authority. */
const mounted = Symbol.for('cem.elements.applicationResources.v1');
const claims = Symbol.for('cem.elements.applicationSlots.v1');
const pageAddress = Symbol.for('cem.elements.applicationPage.v1');
const applicationBoundary = 'cem-application';

type Boundary = Element & { [mounted]?: ApplicationResources };
type HostPage = Document & { [pageAddress]?: string };
type Container = (Document | Element) & { [claims]?: Map<string, WeakRef<Element>> };
type Segment = readonly [string, string, number?];

const offlinePreviewDocuments = new WeakSet<Document>();

/** Trusted preview documents resolve their own sealed resources. Host transports
 * must pin their authority at the embedding frame outside this boundary. */
export function isolateCemPreviewDocument(document: Document): void {
    offlinePreviewDocuments.add(document);
}

function embeddingElement(doc: Document): Element | null {
    return doc.defaultView?.frameElement ?? null;
}

function nearest(node: Element | null, doc: Document): Boundary | null {
    for (;;) {
        const boundary = node?.closest(applicationBoundary);
        if (boundary) return boundary;
        if (offlinePreviewDocuments.has(doc)) return null;
        node = embeddingElement(doc);
        if (!node) return null;
        doc = node.ownerDocument;
    }
}

/** Count application slots across layout wrappers. A same-origin frame contributes its
 * root slots at its placement. Stop at each app so equal IDs under other owners are local. */
function childBoundaries(root: Document | Element, strict = false, frameDepth = 0): Boundary[] {
    const children: Boundary[] = [];
    const enclosing = root.nodeType === 1 ? root : null;
    for (const element of root.querySelectorAll(applicationBoundary + ', iframe')) {
        if ((element.parentElement?.closest(applicationBoundary) ?? null) !== enclosing) continue;
        if (element.localName === 'iframe') {
            const doc = (element as HTMLIFrameElement).contentDocument;
            const roots = doc && !offlinePreviewDocuments.has(doc) && (!strict || frameDepth < 64)
                ? childBoundaries(doc, strict, frameDepth + 1) : [];
            if (strict && !roots.length) throw portableDenied('unrepresented iframe');
            children.push(...roots);
        } else children.push(element);
    }
    return children;
}

function initialAddress(doc: HostPage): string {
    const cached = doc[pageAddress];
    if (cached) return cached;
    const source = doc.URL === 'about:blank' || doc.URL === 'about:srcdoc' ? doc.baseURI : doc.URL;
    const url = new URL(source);
    url.hash = '';
    url.search = '';
    url.username = '';
    url.password = '';
    Object.defineProperty(doc, pageAddress, { value: url.href });
    return url.href;
}

interface DatabaseProvider {
    readonly window: Window;
    readonly name: string;
    readonly definition: CemIndexedDatabaseGrant;
    readonly admission: DatabaseAdmission;
}

interface DatabaseBinding {
    readonly database: () => CemApplicationIndexedDatabase;
    readonly provider: DatabaseProvider;
    readonly stores: readonly string[];
    readonly layers: readonly ApplicationDatabaseLayer[];
    readonly ceiling: ApplicationDatabaseCeiling;
    readonly signal: AbortSignal;
    readonly revoke: () => void;
    current(): boolean;
}

interface ApplicationEpoch {
    readonly signal: AbortSignal;
    readonly restarted: boolean;
    current(): boolean;
}

function requireEpoch(epoch: ApplicationEpoch) {
    if (!epoch.current()) throw new DOMException('Application execution is unavailable', 'InvalidStateError');
}

/** Keep a provider grant across stops while expiring every issued access handle. */
function epochService<T>(owner: ApplicationResources, signal: AbortSignal | undefined,
    bind: (epoch: ApplicationEpoch, signal: AbortSignal) => T): () => T {
    let cached: { epoch: ApplicationEpoch; handle: T } | undefined;
    return () => {
        const epoch = owner.executionEpoch();
        requireEpoch(epoch);
        if (cached?.epoch !== epoch) cached = { epoch, handle: bind(epoch, signal ? AbortSignal.any([signal, epoch.signal]) : epoch.signal) };
        return cached.handle;
    };
}

class ApplicationResources {
    private readonly stores = new Map<'local' | 'session', () => ResourceStorage>();
    private execution = new AbortController();
    private readonly executionListeners = new Set<() => void>();
    private restarted = false;
    private inherited?: ApplicationEpoch;
    private effective?: { local: AbortController; epoch: ApplicationEpoch };

    setExecutionRunning(running: boolean) {
        if (running === !this.execution.signal.aborted) return;
        if (running) { this.restarted = true; this.execution = new AbortController(); }
        else this.execution.abort();
        for (const listener of this.executionListeners) listener();
    }

    watchExecution(listener: () => void) {
        const owners: ApplicationResources[] = [];
        for (let owner: ApplicationResources | null = this; owner; owner = owner.parent) {
            owners.push(owner);
            owner.executionListeners.add(listener);
        }
        return () => { for (const owner of owners) owner.executionListeners.delete(listener); };
    }

    executionEpoch(): ApplicationEpoch {
        const parent = this.parent?.executionEpoch(), local = this.execution;
        if (this.effective?.local !== local || this.inherited !== parent) {
            this.inherited = parent;
            const signal = parent ? AbortSignal.any([parent.signal, local.signal]) : local.signal;
            const restarted = this.restarted || !!parent?.restarted;
            let ready = !restarted;
            this.effective = { local, epoch: { signal, restarted, current: () => {
                if (signal.aborted || this.execution !== local || !this.live() || (parent && !parent.current())) return false;
                ready ||= commandLocaleAvailable(this, signal);
                return ready;
            } } };
        }
        return this.effective.epoch;
    }
    private writerId?: string;
    get sharedWriterId(): string { return this.writerId ??= crypto.randomUUID(); }
    private readonly sessionProviders = new Map<string, SharedStoreProvider>();
    readonly sharedStores = new Map<string, { issuer: ApplicationResources; store: () => CemApplicationSharedStore; lifetime: AbortController }>();

    private readonly jars = new Map<string, ReturnType<typeof createCookieJar>>();
    readonly cacheGrants = new Map<string, { cache: () => CemApplicationCache; lifetime: AbortController }>();
    readonly databaseGrants = new Map<string, DatabaseBinding>();
    readonly cookieGrants = new Map<string, { jar: () => CemApplicationCookieJar; lifetime: AbortController }>();

    cookieProvider(id: string) {
        let jar = this.jars.get(id);
        if (!jar) { jar = createCookieJar(); this.jars.set(id, jar); }
        return jar;
    }

    private readonly groups = new Map<string, BrowserGroup>();
    private readonly privateAddress?: LogicalLocation;
    private readonly privateLocation?: () => ApplicationLocation;
    private sharedLocation?: { signal: AbortSignal; view: () => ApplicationLocation };
    private readonly sharedStorageViews = new Map<'local' | 'session', { signal: AbortSignal; view: () => ResourceStorage }>();

    constructor(readonly document: Document, readonly parent: ApplicationResources | null,
        readonly path: readonly Segment[], readonly policy: ApplicationBrowserPolicy, pageApp: boolean,
        readonly live: () => boolean) {
        if (!(pageApp && policy.pageProjection)) {
            const location = this.privateAddress = new LogicalLocation(initialAddress(document));
            this.privateLocation = epochService(this, undefined, (epoch, signal) =>
                bindLocation(location, true, () => epoch.current() && policy.isPrivate('location'), signal));
        }
    }

    get location(): ApplicationLocation | undefined {
        const binding = this.policy.resolve('location');
        if (!binding) { requireEpoch(this.executionEpoch()); return this.privateLocation?.(); }
        const signal = binding.signal;
        if (this.sharedLocation?.signal !== signal) this.sharedLocation = { signal,
            view: epochService(this, signal, (epoch, accessSignal) => bindLocation(binding.group.location,
                binding.grant.location === 'read-write', () => epoch.current() && binding.current(), accessSignal)) };
        return this.sharedLocation.view();
    }

    browserGroup(id: string): BrowserGroup {
        let group = this.groups.get(id);
        if (!group) {
            // A tagged group segment cannot collide with a private app ID or the async named-store namespace.
            const namespace = JSON.stringify([...this.path, ['browser-group', id]]);
            const stores = new Map<'local' | 'session', ResourceStorage>();
            group = { location: new LogicalLocation(initialAddress(this.document)), storage: kind => {
                let store = stores.get(kind);
                if (!store) {
                    store = this.partition(kind, namespace, this.live);
                    stores.set(kind, store);
                }
                return store;
            } };
            this.groups.set(id, group);
        }
        return group;
    }

    sharedProvider(kind: 'local' | 'session', storeId: string): SharedStoreProvider {
        const window = this.document.defaultView;
        if (!window) throw new DOMException('Shared store provider unavailable', 'InvalidStateError');
        const namespace = JSON.stringify([this.path, storeId]);
        if (kind === 'local') return durableSharedStore(window, namespace);
        let provider = this.sessionProviders.get(storeId);
        if (!provider) {
            const page = window.top;
            if (!page) throw new DOMException('Page session unavailable', 'InvalidStateError');
            provider = sessionSharedStore(page, namespace);
            this.sessionProviders.set(storeId, provider);
        }
        return provider;
    }
    storage(kind: 'local' | 'session'): ResourceStorage {
        if (!this.live()) throw Error('cem.application.owner-changed');
        const family = kind === 'local' ? 'local-storage' : 'session-storage';
        const binding = this.policy.resolve(family);
        if (binding) {
            const signal = binding.signal;
            let cached = this.sharedStorageViews.get(kind);
            if (cached?.signal !== signal) {
                cached = { signal, view: epochService(this, signal, (epoch, accessSignal) => bindGroupStorage(binding.group.storage(kind),
                    binding.grant[family] === 'read-write', () => epoch.current() && binding.current(),
                    [...(binding.storageLayers[family] ?? []), ...this.policy.storage.filters(family)], accessSignal)) };
                this.sharedStorageViews.set(kind, cached);
            }
            return cached.view();
        }
        let store = this.stores.get(kind);
        if (!store) {
            const provider = this.partition(kind, JSON.stringify(this.path), this.live);
            store = epochService(this, undefined, (epoch, signal) =>
                bindGroupStorage(provider, true, () => epoch.current() && this.policy.isPrivate(family), this.policy.storage.filters(family), signal));
            this.stores.set(kind, store);
        }
        return store();
    }

    /** Trusted manager only. Ordinary consumer APIs remain fenced during restore. */
    portableBrowserState(profile: PortableProfile, fresh: boolean) {
        const namespace = JSON.stringify(this.path);
        if (!this.live()) throw portableDenied('owner');
        const storage = (kind: 'local' | 'session', keys: readonly string[]) => {
            if (!keys.length) return [];
            const family = kind === 'local' ? 'local-storage' : 'session-storage';
            const layers = this.policy.storage.filters(family);
            if (!this.policy.isPrivate(family) || keys.some(key => !permitsStorage(layers, 'read', key))) throw portableDenied('storage');
            const partition = this.partition(kind, namespace, this.live);
            return keys.map(key => ({ key, value: partition.getItem(key), partition, layers }));
        };
        if (fresh) {
            const view = this.document.defaultView;
            if (!view?.top || privateStorageOccupied(view, 'local', namespace) || privateStorageOccupied(view.top, 'session', namespace))
                throw portableDenied('occupied partition');
        }
        const local = storage('local', profile.localKeys), session = storage('session', profile.sessionKeys);
        const location = profile.location ? this.privateAddress : undefined;
        if (profile.location && (!location || !this.policy.isPrivate('location'))) throw portableDenied('location');
        const address = location?.href ?? null;
        const origin = new URL(initialAddress(this.document)).origin;
        const validateAddress = (href: string) => {
            const url = new URL(href);
            if (url.origin !== origin || !['http:', 'https:'].includes(url.protocol) || url.username || url.password)
                throw portableDenied('location');
        };
        if (address !== null) validateAddress(address);
        const state: PrivateState = { local: local.map(({ key, value }) => [key, value]),
            session: session.map(({ key, value }) => [key, value]), location: address };
        return { state, prepare: (next: PrivateState) => {
            const edits = [...local, ...session].map((slot, index) => {
                const value = (index < local.length ? next.local[index] : next.session[index - local.length])[1];
                // A rollback must be able to restore the exact original, including absence.
                if (value !== slot.value && (!permitsStorage(slot.layers, 'set', slot.key) || !permitsStorage(slot.layers, 'remove', slot.key)))
                    throw portableDenied('storage');
                return { ...slot, next: value };
            }).filter(slot => slot.next !== slot.value);
            if (location) validateAddress(next.location!);
            return () => {
                const applied: typeof edits = [];
                const write = (slot: typeof edits[number], value: string | null) =>
                    value === null ? slot.partition.removeItem(slot.key) : slot.partition.setItem(slot.key, value);
                const addressChanged = location && next.location !== address;
                const undo = () => {
                    let restored = true;
                    if (addressChanged && location.href !== address) {
                        try { location.write('history.replaceState', address!); } catch { restored = false; }
                    }
                    for (const slot of applied.reverse()) {
                        try { write(slot, slot.value); } catch { restored = false; }
                    }
                    applied.length = 0;
                    if (!restored) throw new PortableRollbackFailure('Application state rollback failed');
                };
                try {
                    for (const slot of edits) { write(slot, slot.next); applied.push(slot); }
                    if (addressChanged) location.write('history.replaceState', next.location!);
                    return undo;
                } catch (error) {
                    undo();
                    throw error;
                }
            };
        } };
    }

    private partition(kind: 'local' | 'session', namespace: string, live: () => boolean) {
        const owner = this.document.defaultView;
        const provider = kind === 'session' ? owner?.top : owner;
        if (!provider) throw Error('cem.application.storage-unavailable');
        return privateStorage(provider, kind, namespace, live);
    }
}

function admit(root: Boundary): ApplicationResources {
    const existing = root[mounted];
    if (existing) {
        if (!existing.live()) throw Error('cem.application.owner-changed');
        return existing;
    }
    const doc = root.ownerDocument;
    const parentRoot = nearest(root.parentElement, doc);
    const parent = parentRoot ? admit(parentRoot) : null;
    let page = doc;
    const frames: { frame: HTMLIFrameElement; document: Document }[] = [];
    for (let frame = embeddingElement(page); frame; frame = embeddingElement(page)) {
        frames.push({ frame: frame as HTMLIFrameElement, document: page });
        page = frame.ownerDocument;
    }
    if (page.defaultView && page.defaultView !== page.defaultView.top) throw Error('cem.application.embedding-provider-required');
    const container: Container = parentRoot ?? page;
    const peers = new Set(childBoundaries(container));
    if (!peers.has(root)) throw Error('cem.application.slot-unavailable');
    const slots = container[claims] ?? new Map<string, WeakRef<Element>>();
    if (!container[claims]) Object.defineProperty(container, claims, { value: slots });
    for (const [name, owner] of slots) if (!owner.deref()) slots.delete(name);
    const occupied = (segment: Segment) => {
        const owner = slots.get(JSON.stringify(segment))?.deref();
        return owner !== undefined && peers.has(owner);
    };
    const policy = new ApplicationBrowserPolicy(root);
    let segment: Segment;
    if (root.id) {
        segment = ['id', root.id];
        if (Array.from(peers).some(peer => peer !== root && peer.id === root.id)) throw Error('cem.application.duplicate-id');
    } else {
        const origin = doc.defaultView?.origin;
        if (!origin || origin === 'null') segment = ['ephemeral', crypto.randomUUID()];
        else {
            const anonymous = Array.from(peers).filter(peer => !peer.id && peer.ownerDocument.defaultView?.origin === origin);
            let position = anonymous.indexOf(root) + 1;
            // An insertion or reorder cannot take a previously admitted live app's slot.
            while (occupied(['slot', origin, position])) position++;
            segment = ['slot', origin, position];
        }
    }
    const path: Segment[] = [...(parent?.path ?? [['page', initialAddress(page)] as Segment]), segment];
    if (occupied(segment)) throw Error('cem.application.occupied-slot');
    const key = JSON.stringify(segment);
    const pageApp = !parent && doc.defaultView === doc.defaultView?.top && peers.size === 1;
    const resources = new ApplicationResources(doc, parent, path, policy, pageApp,
        () => slots.get(key)?.deref() === root && root.isConnected && root.ownerDocument === doc
            && page.defaultView?.document === page
            && nearest(root.parentElement, doc) === parentRoot && (!parent || parent.live())
            && frames.every(edge => edge.frame.isConnected && edge.frame.contentDocument === edge.document));
    slots.set(key, new WeakRef(root));
    Object.defineProperty(root, mounted, { value: resources });
    return resources;
}

export function applicationResources(instance: Element): ApplicationResources | null {
    const root = nearest(instance, instance.ownerDocument);
    return root && admit(root);
}

// Record every connected CEM instance, including those without checkpoint
// enrollment. Same-origin frames can have a separate copy of this module.
const executableOwners = Symbol.for('cem.elements.applicationExecutableOwners.v1');
interface ExecutableOwnerCensus {
    readonly owners: Map<Element, { declaration: string; registration: string | null; publication?: object }>;
    revision: number;
}
type ExecutionBoundary = Element & { [executableOwners]?: ExecutableOwnerCensus };

export function trackApplicationExecutableOwner(instance: Element, declaration: string, registration: string | null, publication?: object): (() => void) | undefined {
    const root: ExecutionBoundary | null = nearest(instance, instance.ownerDocument);
    if (!root) return;
    const census = root[executableOwners] ??= { owners: new Map(), revision: 0 };
    census.owners.set(instance, { declaration, registration, publication });
    census.revision++;
    return () => { if (census.owners.delete(instance)) census.revision++; };
}

export function applicationExecutableOwners(root: ExecutionBoundary): ExecutableOwnerCensus | undefined {
    return root[executableOwners];
}

export function applicationTreeChildren(boundary: Element): readonly Element[] {
    return childBoundaries(boundary, true);
}

export function hasApplicationChildren(boundary: Element) {
    return childBoundaries(boundary).length > 0;
}

function requireApplication(application: Element): ApplicationResources {
    if (!application.matches(applicationBoundary) || !application.isConnected) throw Error('cem.application.boundary-required');
    return admit(application);
}

/** Trusted host admission of one guarded cache partition. */
export function grantCemApplicationCache(owner: Element, recipient: Element,
    definition: CemApplicationCacheGrant): { revoke(): void } {
    const issuer = requireApplication(owner), target = requireApplication(recipient);
    const { scope, cache } = definition;
    if (typeof cache !== 'string' || !cache || typeof scope !== 'string' || !scope) throw new TypeError('Invalid application cache grant');
    const shared = issuer !== target, filters = target.policy.caches.filters;
    if (shared ? target.parent !== issuer || target.policy.cacheIsolation !== 'shared' || target.policy.scope !== scope
        : target.policy.cacheIsolation !== 'private' || !filters.length) denyCache();
    const layers = shared ? [issuer.policy.caches.exportFor(recipient.id, scope), ...filters] : filters;
    const factory = issuer.document.defaultView?.indexedDB;
    if (!factory) denyCache();
    const name = 'cem.application.cache/1:' + JSON.stringify([issuer.path, cache]);
    const lifetime = new AbortController();
    const live = () => target.live() && issuer.live() && target.cacheGrants.get(scope)?.cache === binding;
    const binding: () => CemApplicationCache = epochService(target, lifetime.signal, (epoch, signal) =>
        bindApplicationCache(factory, name, cache, layers, () => live() && epoch.current(), signal));
    const prior = target.cacheGrants.get(scope);
    target.cacheGrants.set(scope, { cache: binding, lifetime });
    prior?.lifetime.abort();
    return Object.freeze({ revoke() {
        if (target.cacheGrants.get(scope)?.cache === binding) target.cacheGrants.delete(scope);
        lifetime.abort();
    } });
}

export function getCemApplicationCache(application: Element, scope: string): CemApplicationCache {
    return requireApplication(application).cacheGrants.get(scope)?.cache() ?? denyCache();
}

function databaseName(issuer: ApplicationResources, database: string) {
    return 'cem.application.indexedDB/1:' + JSON.stringify([issuer.path, database]);
}

/** Host-only schema maintenance, pinned to one owner partition and its current generation. */
export function getCemApplicationIndexedDatabaseMaintenance(owner: Element, database: string, right: 'upgrade' | 'delete') {
    const issuer = requireApplication(owner);
    if (typeof database !== 'string' || !database || (right !== 'upgrade' && right !== 'delete'))
        throw new TypeError('Invalid application database maintenance target or right');
    const window = issuer.document.defaultView;
    if (!window?.indexedDB) denyDatabase();
    const name = databaseName(issuer, database), lifecycle = databaseLifecycle(window, name);
    const expected = lifecycle.maintenanceGeneration();
    return Object.freeze({
        async upgrade(schema: Pick<CemIndexedDatabaseGrant, 'stores' | 'indexes'>, blocked?: () => void) {
            if (right !== 'upgrade') denyDatabase();
            const { stores } = schema;
            if (!Array.isArray(stores) || !stores.length || Array.from(stores).some(store => typeof store !== 'string' || !store)
                || new Set(stores).size !== stores.length) throw new TypeError('Invalid application database schema');
            const plan = planApplicationDatabaseUpgrade(schema);
            await lifecycle.upgrade(issuer.live, expected, plan.signature, version => plan.run(window.indexedDB, name, version, blocked));
        },
        async delete(blocked?: () => void) {
            if (right !== 'delete') denyDatabase();
            return lifecycle.remove(issuer.live, expected, () => deleteApplicationDatabase(window.indexedDB, name, blocked));
        },
    });
}

function installDatabaseGrant(target: ApplicationResources, scope: string, stores: readonly string[],
    provider: Omit<DatabaseProvider, 'admission'> & { admission?: DatabaseAdmission },
    layers: readonly ApplicationDatabaseLayer[], ceiling: ApplicationDatabaseCeiling, issuerLive: () => boolean,
    ancestor?: AbortSignal): { revoke(): void } {
    const lifetime = new AbortController();
    const signal = ancestor ? AbortSignal.any([ancestor, lifetime.signal]) : lifetime.signal;
    let binding: DatabaseBinding;
    const current = () => !signal.aborted && target.live() && issuerLive() && target.databaseGrants.get(scope) === binding;
    const admission = provider.admission ?? databaseLifecycle(provider.window, provider.name).admit(current);
    const database = epochService(target, signal, (epoch, accessSignal) => {
        const { keys: _keys, ...methods } = bindApplicationDatabase(provider.window.indexedDB,
            provider.name, provider.definition, layers, () => current() && epoch.current(), accessSignal, admission);
        return Object.freeze(methods);
    });
    binding = { database, provider: { ...provider, admission }, stores, layers, ceiling,
        signal, current, revoke: () => lifetime.abort() };
    const prior = target.databaseGrants.get(scope);
    target.databaseGrants.set(scope, binding);
    prior?.revoke();
    return Object.freeze({ revoke() {
        if (target.databaseGrants.get(scope) === binding) target.databaseGrants.delete(scope);
        binding.revoke();
    } });
}

/** Trusted host admission of a partitioned database with a host-selected schema. */
export function grantCemApplicationIndexedDatabase(owner: Element, recipient: Element,
    definition: CemIndexedDatabaseGrant): { revoke(): void } {
    const issuer = requireApplication(owner), target = requireApplication(recipient);
    const schema = snapshotApplicationDatabaseDefinition(definition);
    const { database, scope, stores } = schema;
    const ceiling = databaseDelegationCeiling(stores, schema.indexes ?? [], definition.delegate);
    const shared = issuer !== target, filters = target.policy.databases.filters;
    if (shared ? target.parent !== issuer || target.policy.databaseIsolation !== 'shared' || target.policy.scope !== scope
        : target.policy.databaseIsolation !== 'private' || !filters.length) denyDatabase();
    const layers = shared ? [issuer.policy.databases.exportFor(recipient.id, scope), ...filters] : filters;
    const window = issuer.document.defaultView;
    if (!window?.indexedDB) denyDatabase();
    return installDatabaseGrant(target, scope, stores, { window, name: databaseName(issuer, database), definition: schema },
        layers, ceiling, issuer.live);
}

/** Forward the original provider and native generation to a direct child. */
export function delegateCemApplicationIndexedDatabase(owner: Element, recipient: Element,
    definition: CemIndexedDatabaseDelegation): { revoke(): void } {
    const issuer = requireApplication(owner), target = requireApplication(recipient);
    const { fromScope, scope } = definition;
    if (typeof fromScope !== 'string' || !fromScope || typeof scope !== 'string' || !scope
        || Object.keys(definition).some(key => !['fromScope', 'scope', 'stores', 'delegate'].includes(key)))
        throw new TypeError('Invalid application database delegation');
    const stores = snapshotDatabaseStores(definition.stores);
    if (target.parent !== issuer || target.policy.databaseIsolation !== 'shared' || target.policy.scope !== scope) denyDatabase();
    const { upstream, layers } = forwardedDatabase(issuer, recipient.id, fromScope, scope, stores);
    const ceiling = databaseDelegationCeiling(stores, upstream.provider.definition.indexes ?? [], definition.delegate, upstream.ceiling);
    return installDatabaseGrant(target, scope, stores, upstream.provider, [...layers, ...target.policy.databases.filters],
        ceiling, upstream.current, upstream.signal);
}

function forwardedDatabase(issuer: ApplicationResources, recipient: string, fromScope: string, scope: string, stores: readonly string[]) {
    const upstream = issuer.databaseGrants.get(fromScope);
    if (!upstream?.current() || !upstream.provider.admission.canDelegate()
        || stores.some(store => !upstream.stores.includes(store) || !upstream.ceiling.hasStore(store))) denyDatabase();
    const limits: ApplicationDatabaseLayer = [
        (operation, _database, store, _compare, _key, index) => stores.includes(store) && upstream.ceiling.permits(store, index?.name, operation),
    ];
    return { upstream, layers: [...upstream.layers, limits, issuer.policy.databases.exportFor(recipient, scope)] };
}

export function getCemApplicationIndexedDatabase(application: Element, scope: string): CemApplicationIndexedDatabase {
    const remote = providerConnections.get(application)?.get(providerKey('indexed-db', scope));
    if (remote) return remote.facade as CemApplicationIndexedDatabase;
    const binding = requireApplication(application).databaseGrants.get(scope);
    return binding?.current() ? binding.database() : denyDatabase();
}

/** Trusted host admission of one memory-backed cookie jar. An alias is local to the recipient. */
export function grantCemApplicationCookieJar(owner: Element, recipient: Element,
    grant: { jarId: string; scope: string }): { revoke(): void } {
    const issuer = requireApplication(owner), target = requireApplication(recipient);
    const { scope, jarId } = grant;
    if (typeof scope !== 'string' || !scope || typeof jarId !== 'string' || !jarId) throw new TypeError('Invalid cookie jar grant');
    const shared = issuer !== target, filters = target.policy.cookies.filters;
    if (shared ? target.parent !== issuer || target.policy.cookieIsolation !== 'shared' || target.policy.scope !== scope
        : target.policy.cookieIsolation !== 'private' || !filters.length) denyCookie();
    const layers = shared ? [issuer.policy.cookies.exportFor(recipient.id, scope), ...filters] : filters;
    const provider = issuer.cookieProvider(jarId);
    const lifetime = new AbortController();
    const live = () => target.live() && issuer.live() && target.cookieGrants.get(scope)?.jar === jar;
    const jar: () => CemApplicationCookieJar = epochService(target, lifetime.signal, (epoch, signal) => provider.bind(layers, () => live() && epoch.current(), signal));
    const prior = target.cookieGrants.get(scope);
    target.cookieGrants.set(scope, { jar, lifetime });
    prior?.lifetime.abort();
    return Object.freeze({ revoke() {
        if (target.cookieGrants.get(scope)?.jar === jar) target.cookieGrants.delete(scope);
        lifetime.abort();
    } });
}

/** Trusted host input for its own jar. HttpOnly cookies are invisible to application handles. */
export function seedCemApplicationCookie(owner: Element, jarId: string, cookie: CemCookie, httpOnly = false): void {
    if (typeof jarId !== 'string' || !jarId || typeof httpOnly !== 'boolean') throw new TypeError('Invalid cookie jar input');
    requireApplication(owner).cookieProvider(jarId).seed(cookie, httpOnly);
}

export function getCemApplicationCookieJar(application: Element, scope: string): CemApplicationCookieJar {
    return requireApplication(application).cookieGrants.get(scope)?.jar() ?? denyCookie();
}

function browserServiceChild(owner: Element, recipient: Element) {
    const issuer = requireApplication(owner);
    const target = requireApplication(recipient);
    if (target.parent !== issuer) throw new DOMException('A browser service export requires the direct container', 'NotAllowedError');
    return { issuer, target };
}

function browserServiceExports(issuer: ApplicationResources, recipient: Element,
    rights: CemBrowserServiceDelegation): BrowserServiceStorageLayers {
    const layers: BrowserServiceStorageLayers = {};
    for (const family of ['local-storage', 'session-storage'] as const) {
        if (rights[family]) layers[family] = issuer.policy.storage.exports(family, recipient.id, rights.scope ?? null);
    }
    return layers;
}

/** Publish an issuer-owned virtual group to one direct child. */
export function grantCemApplicationBrowserServices(owner: Element, recipient: Element, grant: CemBrowserServiceGrant): { revoke(): void } {
    const { issuer, target } = browserServiceChild(owner, recipient);
    return target.policy.export(grant, id => issuer.browserGroup(id), browserServiceExports(issuer, recipient, grant), issuer.live);
}

/** Forward the live upstream group without selecting or reconstructing a provider. */
export function delegateCemApplicationBrowserServices(owner: Element, recipient: Element,
    rights: CemBrowserServiceDelegation): { revoke(): void } {
    const { issuer, target } = browserServiceChild(owner, recipient);
    return issuer.policy.forward(target.policy, rights, browserServiceExports(issuer, recipient, rights), issuer.live);
}

/** Trusted host operation. A root ceiling is supplied out of band. Child exports
 * come from the immediate issuer's admission snapshot and require upstream delegation. */
export function grantCemApplicationNetwork(owner: Element | null, recipient: Element, ceiling?: Element): { revoke(): void } {
    const target = requireApplication(recipient);
    if (owner === null) {
        if (target.parent || !ceiling || ceiling.getAttribute('to') !== recipient.id
            || ceiling.getAttribute('scope') !== target.policy.scope) return denyNetwork();
        return target.policy.network.install(ceiling);
    }
    const issuer = requireApplication(owner);
    const upstream = issuer.policy.network.binding;
    if (target.parent !== issuer || ceiling || !upstream) return denyNetwork();
    return target.policy.network.install(issuer.policy.network.exportFor(recipient.id, target.policy.scope), upstream);
}

/** Pin the initiating consumer, its mounted owner and every issuing generation before resolving a URL. */
export function applicationNetworkLease(consumer: Element) {
    const owner = applicationResources(consumer);
    if (!owner) return null;
    const grant = owner.policy.network.binding;
    if (!grant) return denyNetwork();
    const epoch = owner.executionEpoch();
    const signal = AbortSignal.any([grant.signal, epoch.signal]);
    const ownsConsumer = () => epoch.current() && consumer.isConnected && applicationResources(consumer) === owner;
    const current = () => {
        signal.throwIfAborted();
        if (!ownsConsumer()) denyNetwork();
    };
    current();
    return { signal, current, ownsConsumer,
        check(url: URL, method: string, credentials: RequestCredentials, following = false, transport: 'http' | 'websocket' = 'http') {
            current();
            checkNetwork(grant, { url, method, credentials, transport }, following);
        } };
}

export interface CemSharedStoreGrant {
    /** Storage lifetime. Omission preserves the durable local store. */
    readonly kind?: 'local' | 'session';
    /** Stable ID in the granting application's partition for this kind. */
    readonly storeId: string;
    /** Alias exposed only to this recipient. */
    readonly scope: string;
    readonly read: boolean;
    readonly write: boolean;
    /** Opt in to change delivery for readable keys. */
    readonly subscribe?: boolean;
    /** Omit for the whole store. A key-limited binding cannot clear the store. */
    readonly keys?: readonly string[];
}

function snapshotSharedStoreGrant(grant: CemSharedStoreGrant): CemSharedStoreGrant {
    const { storeId, scope, read, write, keys, subscribe = false, kind = 'local' } = grant;
    if (typeof storeId !== 'string' || !storeId || typeof scope !== 'string' || !scope
        || (kind !== 'local' && kind !== 'session')
        || typeof read !== 'boolean' || typeof write !== 'boolean' || (!read && !write)
        || typeof subscribe !== 'boolean' || (subscribe && !read)
        || (keys !== undefined && (!Array.isArray(keys) || !keys.every(key => typeof key === 'string'))))
        throw new TypeError('Invalid shared store grant');
    return { storeId, scope, read, write, keys: keys && [...keys], subscribe, kind };
}

function encloses(issuer: ApplicationResources, recipient: ApplicationResources): boolean {
    for (let app: ApplicationResources | null = recipient; app; app = app.parent) {
        if (app === issuer) return true;
    }
    return false;
}

/** Trusted host operation. Reissuing an alias replaces its current binding.
 * The returned revoker only applies to the generation it issued. */
export function grantCemApplicationSharedStore(owner: Element, recipient: Element, grant: CemSharedStoreGrant): { revoke(): void } {
    const issuer = requireApplication(owner);
    const target = requireApplication(recipient);
    const { storeId, scope, read, write, keys, subscribe = false, kind = 'local' } = snapshotSharedStoreGrant(grant);
    const current = target.sharedStores.get(scope);
    if (!encloses(issuer, target) || (current && !encloses(issuer, current.issuer)))
        throw new DOMException('Shared store grant requires the owning application', 'NotAllowedError');
    const layers = [
        ...issuer.policy.storage.exports('named-store', recipient.id, scope, kind),
        ...target.policy.storage.filters('named-store', scope, kind),
    ];
    const provider = issuer.sharedProvider(kind, storeId);
    const bound = () => target.sharedStores.get(scope)?.store === store;
    const lifetime = new AbortController();
    const keySet = keys && new Set(keys);
    const store: () => CemApplicationSharedStore = epochService(target, lifetime.signal, (epoch, signal) => bindSharedStore(provider,
        { read, write, subscribe, scope, writer: target.sharedWriterId, signal },
        keySet, () => bound() && epoch.current() && issuer.live(), layers));
    target.sharedStores.set(scope, { issuer, store, lifetime });
    current?.lifetime.abort();
    return Object.freeze({ revoke() {
        if (bound()) target.sharedStores.delete(scope);
        lifetime.abort();
    } });
}

/** Look up the named grant on this exact application, including across a same-origin frame. */
export function getCemApplicationSharedStore(application: Element, scope: string): CemApplicationSharedStore {
    const remote = providerConnections.get(application)?.get(providerKey('named-store', scope));
    if (remote) return remote.facade as CemApplicationSharedStore;
    const binding = requireApplication(application).sharedStores.get(scope);
    if (!binding) throw new DOMException('Shared store scope has no grant', 'NotAllowedError');
    return binding.store();
}

/** Resolve a store for a host-admitted service at the application boundary.
 * No cem-element, declaration registration or renderer is required. */
export function getCemApplicationStorage(application: Element, kind: 'local' | 'session' = 'local'): CemApplicationStorage {
    const app = requireApplication(application);
    if (kind !== 'local' && kind !== 'session') throw Error('cem.application.storage-kind');
    return app.storage(kind);
}

/** A declarative reader uses the owning app's service. A denied app never resolves to page storage. */
export function resolveLocalStorage(consumer: Element): ResourceStorage | null {
    try {
        const app = applicationResources(consumer);
        return app ? app.storage('local') : pageLocalStorage(consumer.ownerDocument.defaultView);
    } catch { return null; }
}

export type CemCrossOriginProviderGrant = { readonly origin: string; readonly recipient: string } & (
    { readonly api: 'named-store' } & CemSharedStoreGrant |
    { readonly api: 'indexed-db'; readonly fromScope: string; readonly scope: string; readonly stores: readonly string[] }
);

export interface CemCrossOriginProviderConnection {
    readonly api: 'named-store' | 'indexed-db';
    readonly scope: string;
    readonly parentOrigin: string;
    readonly signal?: AbortSignal;
}

const providerKey = (api: string, scope: string) => JSON.stringify([api, scope]);
const providerConnections = new WeakMap<Element, Map<string, {
    facade: CemApplicationSharedStore | CemApplicationIndexedDatabase;
}>>();
const sharedMethods = ['getItem', 'read', 'keys', 'setItem', 'removeItem', 'clear'] as const;
const databaseMethods = ['get', 'scan', 'count', 'scanIndex', 'countIndex', 'write'] as const;
const bridgeDenied = () => new DOMException('Cross-origin application provider denied', 'NotAllowedError');
const bridgeName = (value: unknown): value is string => typeof value === 'string' && !!value && value.length <= 256;

function providerMethods<T, K extends keyof T & string>(service: T, names: readonly K[]): Map<string, ProviderOperation> {
    return new Map(names.map(name => [name, args => Reflect.apply(service[name] as (...params: unknown[]) => unknown, service, args)]));
}

/** Local filter declarations travel as data. Compile a layer with the existing policy parser on the host. */
function remotePolicy(document: Document, api: string, filters: unknown): Element {
    const policy = document.createElement('div');
    const rules = (pairs: unknown, node: Element) => {
        if (!Array.isArray(pairs) || pairs.length > 16) throw bridgeDenied();
        for (const pair of pairs) {
            if (!Array.isArray(pair) || pair.length !== 2 || typeof pair[0] !== 'string' ||
                !/^[a-z][a-z-]*$/.test(pair[0]) || typeof pair[1] !== 'string' || node.hasAttribute(pair[0])) throw bridgeDenied();
            node.setAttribute(pair[0], pair[1]);
        }
    };
    if (!Array.isArray(filters) || filters.length > 16) throw bridgeDenied();
    for (const declaration of filters) {
        if (!Array.isArray(declaration) || declaration.length !== 2 || !Array.isArray(declaration[1]) ||
            declaration[1].length > 64) throw bridgeDenied();
        const filter = policy.appendChild(document.createElement('filter'));
        rules(declaration[0], filter);
        if (filter.getAttribute('api') !== api) throw bridgeDenied();
        for (const rule of declaration[1]) rules(rule, filter.appendChild(document.createElement('allow')));
    }
    return policy;
}

function guestFilters(root: Element, api: string) {
    const attrs = (node: Element) => Array.from(node.attributes, attribute => [attribute.name, attribute.value]);
    const policy = Array.from(root.children).find(node => node.localName === 'browser-policy' && node.namespaceURI === root.namespaceURI);
    return Array.from(policy?.children ?? []).filter(node => node.localName === 'filter' && node.getAttribute('api') === api)
        .map(node => [attrs(node), Array.from(node.children, attrs)]);
}

/** Offer one terminal provider alias to a directly owned, already loaded foreign frame. */
export function grantCemApplicationCrossOriginProvider(owner: Element, frame: HTMLIFrameElement,
    definition: CemCrossOriginProviderGrant): { revoke(): void } {
    const issuer = requireApplication(owner);
    const { api, recipient, scope } = definition;
    const origin = providerOrigin(definition.origin);
    const view = frame.ownerDocument.defaultView;
    const epoch = issuer.executionEpoch();
    const current = () => epoch.current() && frame.isConnected && frame.ownerDocument === issuer.document
        && nearest(frame.parentElement, issuer.document) === owner;
    if (frame.localName !== 'iframe' || !view || view !== globalThis.window || !frame.contentWindow || !current() || origin === view.origin ||
        !bridgeName(recipient) || !bridgeName(scope)) throw bridgeDenied();
    providerOrigin(view.origin);
    const address = { api, recipient, scope };
    if (api === 'indexed-db') {
        if (!bridgeName(definition.fromScope)) throw bridgeDenied();
        const { upstream, layers } = forwardedDatabase(issuer, recipient, definition.fromScope, scope,
            snapshotDatabaseStores(definition.stores));
        const { admission, window, name, definition: schema } = upstream.provider;
        const databaseCurrent = () => current() && upstream.current() && admission.canDelegate();
        return offerProvider(frame, origin, address, databaseCurrent, (signal, _emit, filters) => {
            const policy = new ApplicationDatabasePolicy(remotePolicy(issuer.document, api, filters));
            const database = bindApplicationDatabase(window.indexedDB, name, schema, [...layers, ...policy.filters],
                () => databaseCurrent() && !signal.aborted, signal, admission);
            return providerMethods(database, databaseMethods);
        }, AbortSignal.any([upstream.signal, epoch.signal]));
    }
    if (api !== 'named-store') throw bridgeDenied();
    const { kind = 'local', storeId, keys, read, write, subscribe = false } = snapshotSharedStoreGrant(definition);
    const exported = issuer.policy.storage.exports(api, recipient, scope, kind, true);
    const provider = issuer.sharedProvider(kind, storeId);
    return offerProvider(frame, origin, address, current, (signal, emit, filters) => {
        const policy = new ApplicationStoragePolicy(remotePolicy(issuer.document, api, filters));
        const store = bindSharedStore(provider, { scope, read, write, subscribe, signal, writer: crypto.randomUUID() },
            keys && new Set(keys), () => current() && !signal.aborted, [...exported, ...policy.filters(api, scope, kind)]);
        const methods = providerMethods(store, sharedMethods);
        const subscriptions = new Map<number, () => void>();
        signal.addEventListener('abort', () => subscriptions.clear(), { once: true });
        methods.set('subscribe', async ([id]) => {
            if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0 ||
                subscriptions.has(id) || subscriptions.size >= 16) throw bridgeDenied();
            const stop = await store.subscribe(change => emit(id, change));
            if (signal.aborted) stop();
            else subscriptions.set(id, stop);
        });
        methods.set('unsubscribe', ([id]) => {
            if (typeof id !== 'number') throw bridgeDenied();
            subscriptions.get(id)?.();
            subscriptions.delete(id);
        });
        return methods;
    }, epoch.signal);
}

function providerFacade<K extends string>(call: ProviderCall, methods: readonly K[]) {
    return Object.fromEntries(methods.map(method => [method, (...args: unknown[]) => call(method, ...args)]));
}

/** Join one host offer. The two async provider getters resolve the resulting facade by local alias. */
export async function connectCemApplicationCrossOriginProvider(application: Element, options: CemCrossOriginProviderConnection):
    Promise<{ dispose(): void }> {
    const { api, scope, signal } = options;
    const parentOrigin = providerOrigin(options.parentOrigin);
    const recipient = application.id, document = application.ownerDocument, view = document.defaultView;
    const current = () => application.isConnected && application.ownerDocument === document && application.id === recipient
        && document.getElementById(recipient) === application && !application.parentElement?.closest(applicationBoundary);
    if (!view || view !== globalThis.window || view.parent === view || view.frameElement || parentOrigin === view.origin
        || application.localName !== applicationBoundary || !bridgeName(recipient)
        || !bridgeName(scope) || !current() || (api !== 'named-store' && api !== 'indexed-db')) throw bridgeDenied();
    providerOrigin(view.origin);
    if (Array.from(document.querySelectorAll('[id]')).some(node => node !== application && node.id === recipient)) throw bridgeDenied();
    const policy = new ApplicationBrowserPolicy(application);
    if (api === 'indexed-db' && (policy.databaseIsolation !== 'shared' || policy.scope !== scope)) throw bridgeDenied();
    const key = providerKey(api, scope), connections = providerConnections.get(application) ?? new Map();
    if (connections.has(key)) throw bridgeDenied();
    providerConnections.set(application, connections);
    const listeners = new Map<number, (change: CemSharedStoreChange) => void>();
    let subscription = 0;
    const endpoint = await connectProvider(view, parentOrigin, { api, recipient, scope }, guestFilters(application, api),
        (id, value) => {
            try { listeners.get(id)?.(Object.freeze(value as CemSharedStoreChange)); } catch (error) { reportError(error); }
        }, current, signal);
    if (endpoint.signal.aborted || !current() || connections.has(key)) {
        endpoint.dispose();
        throw bridgeDenied();
    }
    const facade = api === 'indexed-db' ? providerFacade(endpoint.call, databaseMethods) as unknown as CemApplicationIndexedDatabase :
        {
            ...providerFacade(endpoint.call, sharedMethods),
            async subscribe(listener: (change: CemSharedStoreChange) => void) {
                if (typeof listener !== 'function') throw new TypeError('Expected a shared store change listener');
                const id = ++subscription;
                listeners.set(id, listener);
                try { await endpoint.call('subscribe', id); }
                catch (error) { listeners.delete(id); throw error; }
                return () => {
                    if (listeners.delete(id)) void endpoint.call('unsubscribe', id).catch(() => endpoint.dispose());
                };
            },
        } as unknown as CemApplicationSharedStore;
    const entry = { facade: Object.freeze(facade) };
    connections.set(key, entry);
    endpoint.signal.addEventListener('abort', () => {
        if (connections.get(key) === entry) connections.delete(key);
        listeners.clear();
    }, { once: true });
    return Object.freeze({ dispose: endpoint.dispose });
}
