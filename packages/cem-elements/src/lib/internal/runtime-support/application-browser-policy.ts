import { ApplicationCachePolicy, isCacheDeclaration } from './application-cache-storage.js';
import { ApplicationDatabasePolicy, isDatabaseDeclaration } from './application-indexed-db.js';
import { ApplicationCookiePolicy, isCookieDeclaration } from './application-cookie-jar.js';
import { ApplicationNetworkPolicy, isNetworkDeclaration } from './application-network-policy.js';
import { ApplicationStoragePolicy, denyStorage, isStorageDeclaration, permitsStorage, type StorageLayer, type StorageOperation } from './application-storage-policy.js';
import type { ResourceStorage } from './browser-storage.js';

type Isolation = 'private' | 'shared';
export type BrowserServiceStorageLayers = Partial<Record<'local-storage' | 'session-storage', readonly StorageLayer[]>>;
type Family = 'location' | 'local-storage' | 'session-storage';
const families: Family[] = ['location', 'local-storage', 'session-storage'];

/** Both profiles include live reads. Writing a shared route means navigating the virtual group URL. */
export type CemBrowserServiceAccess = 'read' | 'read-write';
type Rights = Readonly<Partial<Record<Family, CemBrowserServiceAccess>>>;

export interface CemBrowserServiceDelegation extends Rights {
    readonly scope?: string;
    /** Per-service ceiling for further forwarding. Omitted rights are use only. */
    readonly delegate?: Rights;
}

export interface CemBrowserServiceGrant extends CemBrowserServiceDelegation {
    readonly groupId: string;
}

interface BrowserServiceBinding {
    readonly grant: CemBrowserServiceDelegation;
    readonly group: BrowserGroup;
    readonly storageLayers: BrowserServiceStorageLayers;
    readonly signal: AbortSignal;
    readonly revoke: () => void;
    current(): boolean;
}

export interface ApplicationLocation {
    readonly href: string;
    write(method: string, src: string): void;
    subscribe(listener: () => void): () => void;
}

export class LogicalLocation implements ApplicationLocation {
    private readonly changes = new EventTarget();
    constructor(private address: string) {}
    get href(): string { return this.address; }
    write(method: string, src: string): void {
        const next = new URL(method === 'location.hash' ? this.href : src, this.href);
        if (method === 'location.hash') next.hash = src;
        if (method.startsWith('history.') && next.origin !== new URL(this.href).origin)
            throw new DOMException('History URL must have the same origin', 'SecurityError');
        if (next.href === this.href) return;
        this.address = next.href;
        queueMicrotask(() => this.changes.dispatchEvent(new Event('change')));
    }
    subscribe(listener: () => void) {
        this.changes.addEventListener('change', listener);
        return () => this.changes.removeEventListener('change', listener);
    }
}

export interface BrowserGroup {
    readonly location: ApplicationLocation;
    storage(kind: 'local' | 'session'): ResourceStorage;
}

function denied(): never {
    throw new DOMException('Application browser service unavailable', 'NotAllowedError');
}

function isolation(value: string | null): Isolation {
    if (value !== 'private' && value !== 'shared') throw new TypeError('Invalid application isolation');
    return value;
}

function name(value: unknown): value is string {
    return typeof value === 'string' && !!value && value === value.trim();
}

function permits(ceiling: CemBrowserServiceAccess | undefined, requested: CemBrowserServiceAccess): boolean {
    return ceiling === 'read-write' || ceiling === requested;
}

function validateGrant(grant: CemBrowserServiceDelegation, scope: string | null): void {
    if ((grant.scope !== undefined && !name(grant.scope)) || (grant.scope ?? null) !== scope
        || !families.some(key => grant[key] !== undefined)
        || Object.keys(grant).some(key => key !== 'scope' && key !== 'delegate' && !families.includes(key as Family)))
        throw new TypeError('Invalid browser service grant or recipient scope');
    for (const key of families) {
        const access = grant[key];
        if (access !== undefined && access !== 'read' && access !== 'read-write')
            throw new TypeError('Invalid browser service access');
    }
    if (grant.delegate !== undefined) {
        if (!grant.delegate || typeof grant.delegate !== 'object' || Array.isArray(grant.delegate))
            throw new TypeError('Invalid browser service delegation ceiling');
        for (const [key, access] of Object.entries(grant.delegate)) {
            if (!families.includes(key as Family) || (access !== 'read' && access !== 'read-write')
                || !permits(grant[key as Family], access)) throw new TypeError('Invalid browser service delegation ceiling');
        }
    }
}

/** One declaration snapshot per admission. Group handles belong to one recipient and one grant generation. */
export class ApplicationBrowserPolicy {
    readonly network: ApplicationNetworkPolicy;
    readonly storage: ApplicationStoragePolicy;
    readonly cookies: ApplicationCookiePolicy;
    readonly databases: ApplicationDatabasePolicy;
    readonly caches: ApplicationCachePolicy;
    readonly cacheIsolation: Isolation;
    readonly databaseIsolation: Isolation;
    readonly cookieIsolation: Isolation;
    readonly profile: Isolation;
    readonly scope: string | null;
    readonly pageProjection: boolean;
    private readonly overrides = new Map<Family, Isolation>();
    private readonly previouslyGranted = new Set<Family>();
    private binding?: BrowserServiceBinding;

    constructor(root: Element) {
        const presets = ['private', 'shared', 'isolation'].filter(key => root.hasAttribute(key));
        if (presets.length > 1) throw new TypeError('Declare one application isolation preset');
        const preset = presets[0];
        if ((preset === 'private' || preset === 'shared') && !['', preset, 'true'].includes(root.getAttribute(preset)!))
            throw new TypeError('Use a bare application isolation attribute');
        this.profile = isolation(preset === 'isolation' ? root.getAttribute(preset) : preset ?? 'private');
        const policies = Array.from(root.children).filter(node => node.localName === 'browser-policy' && node.namespaceURI === root.namespaceURI);
        if (policies.length > 1) throw new TypeError('Declare one direct browser-policy');
        const policy = policies[0];
        this.network = new ApplicationNetworkPolicy(policy);
        this.storage = new ApplicationStoragePolicy(policy);
        this.cookies = new ApplicationCookiePolicy(policy);
        this.databases = new ApplicationDatabasePolicy(policy);
        this.caches = new ApplicationCachePolicy(policy);
        this.cacheIsolation = policy?.hasAttribute('cache-storage') ? isolation(policy.getAttribute('cache-storage')) : this.profile;
        this.databaseIsolation = policy?.hasAttribute('indexed-db') ? isolation(policy.getAttribute('indexed-db')) : this.profile;
        this.cookieIsolation = policy?.hasAttribute('cookies') ? isolation(policy.getAttribute('cookies')) : this.profile;
        this.scope = policy?.getAttribute('scope') ?? null;
        if (this.scope !== null && !name(this.scope)) throw new TypeError('Invalid browser-policy scope');
        if (policy) {
            if (Array.from(policy.children).some(node => node.namespaceURI !== policy.namespaceURI || (!isNetworkDeclaration(node) && !isStorageDeclaration(node) && !isCookieDeclaration(node) && !isDatabaseDeclaration(node) && !isCacheDeclaration(node)))) throw new TypeError('Unsupported browser-policy child');
            for (const attr of policy.attributes) {
                if (attr.name === 'scope' || attr.name === 'cookies' || attr.name === 'indexed-db' || attr.name === 'cache-storage' || attr.namespaceURI === 'http://www.w3.org/2000/xmlns/') continue;
                const family = families.find(key => key === attr.name);
                if (!family) throw new TypeError('Unknown browser-policy service: ' + attr.name);
                this.overrides.set(family, isolation(attr.value));
            }
        }
        this.pageProjection = !preset && !this.overrides.has('location');
    }

    export(grant: CemBrowserServiceGrant, group: (id: string) => BrowserGroup,
        storageLayers: BrowserServiceStorageLayers, issuerLive: () => boolean) {
        const { groupId, ...rights } = grant;
        if (!name(groupId)) throw new TypeError('Invalid browser service group');
        validateGrant(rights, this.scope);
        return this.install(rights, group(groupId), storageLayers, issuerLive);
    }

    forward(target: ApplicationBrowserPolicy, rights: CemBrowserServiceDelegation,
        exports: BrowserServiceStorageLayers, issuerLive: () => boolean) {
        validateGrant(rights, target.scope);
        const upstream = this.binding;
        if (!upstream?.current() || !issuerLive()) denied();
        for (const key of families) {
            const access = rights[key];
            if (access !== undefined && (this.isPrivate(key) || !permits(upstream.grant.delegate?.[key], access)
                || (target.overrides.get(key) ?? target.profile) !== 'shared')) denied();
        }
        const layers: BrowserServiceStorageLayers = {};
        for (const key of ['local-storage', 'session-storage'] as const) {
            if (rights[key]) layers[key] = [...(upstream.storageLayers[key] ?? []),
                ...this.storage.filters(key), ...(exports[key] ?? [])];
        }
        return target.install(rights, upstream.group, layers, () => issuerLive() && upstream.current(), upstream.signal);
    }

    private install(grant: CemBrowserServiceDelegation, group: BrowserGroup, storageLayers: BrowserServiceStorageLayers,
        issuerLive: () => boolean, upstream?: AbortSignal) {
        const lifetime = new AbortController();
        const signal = upstream ? AbortSignal.any([upstream, lifetime.signal]) : lifetime.signal;
        const binding: BrowserServiceBinding = {
            grant: { ...grant, delegate: grant.delegate && { ...grant.delegate } }, group, storageLayers, signal,
            current: () => !signal.aborted && issuerLive(),
            revoke: () => lifetime.abort(),
        };
        const previous = this.binding;
        this.binding = binding;
        for (const key of families) if (grant[key]) this.previouslyGranted.add(key);
        previous?.revoke();
        return { revoke: () => {
            if (this.binding === binding) this.binding = undefined;
            binding.revoke();
        } };
    }

    /** A withdrawn family stays unavailable. Ordinary shared defaults use private services for unexported families. */
    resolve(key: Family) {
        if (this.isPrivate(key)) return undefined;
        if (this.binding?.grant[key] && this.binding.current()) return this.binding;
        return denied();
    }

    isPrivate(key: Family) {
        if ((this.overrides.get(key) ?? this.profile) === 'private') return true;
        return !this.overrides.has(key) && !this.previouslyGranted.has(key);
    }
}

function watch(subscribe: (listener: () => void) => () => void, listener: () => void,
    live: () => boolean, signal?: AbortSignal) {
    if (!live()) denied();
    const stop = subscribe(() => { if (live()) listener(); });
    const dispose = () => {
        stop();
        signal?.removeEventListener('abort', dispose);
    };
    signal?.addEventListener('abort', dispose, { once: true });
    return dispose;
}

export function bindLocation(source: ApplicationLocation, writable: boolean, live: () => boolean, signal?: AbortSignal): ApplicationLocation {
    return Object.freeze({
        get href() { return live() ? source.href : denied(); },
        write(method: string, src: string) {
            if (!live() || !writable) denied();
            source.write(method, src);
        },
        subscribe(listener: () => void) { return watch(fn => source.subscribe(fn), listener, live, signal); },
    });
}

export function bindGroupStorage(source: ResourceStorage, writable: boolean, live: () => boolean,
    layers: readonly StorageLayer[], signal?: AbortSignal): ResourceStorage {
    function check(operation: StorageOperation, key: string) {
        if (!live() || !permitsStorage(layers, operation, key)) denyStorage();
    }
    return Object.freeze({
        readOnly: !writable || !(permitsStorage(layers, 'set') || permitsStorage(layers, 'remove')),
        getItem(key: string) {
            key = String(key); check('read', key); return source.getItem(key);
        },
        setItem(key: string, value: string) {
            if (!writable) denied();
            key = String(key); value = String(value);
            check('set', key); source.setItem(key, value);
        },
        removeItem(key: string) {
            if (!writable) denied();
            key = String(key); check('remove', key); source.removeItem(key);
        },
        subscribe(key: string, listener: () => void) {
            key = String(key);
            check('read', key); check('subscribe', key);
            return watch(fn => source.subscribe(key, fn), listener, live, signal);
        },
        pinMethods() {
            if (!live()) denied();
            const current = source.pinMethods();
            return () => live() && current();
        },
    });
}
