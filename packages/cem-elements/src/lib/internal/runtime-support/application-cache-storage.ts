import { ambiguousPath, hostMatcher, pathMatcher } from './application-network-policy.js';
import { bindApplicationDatabase, type ApplicationDatabaseRule, type CemIndexedDatabaseMutation } from './application-indexed-db.js';

export interface CemCacheRequest {
    readonly url: string;
    readonly method?: 'GET';
}
export type CemCacheMutation =
    | { readonly type: 'put'; readonly request: CemCacheRequest; readonly response: Response }
    | { readonly type: 'delete'; readonly request: CemCacheRequest };
export interface CemApplicationCache {
    match(request: CemCacheRequest): Promise<Response | undefined>;
    keys(): Promise<readonly CemCacheRequest[]>;
    write(mutations: readonly CemCacheMutation[]): Promise<void>;
}
export interface CemApplicationCacheGrant {
    readonly cache: string;
    readonly scope: string;
}

type Operation = 'match' | 'put' | 'delete' | 'enumerate';
type Layer = readonly ((op: Operation, cache: string, url?: URL) => boolean)[];
interface CachedResponse {
    readonly status: number;
    readonly statusText: string;
    readonly headers: [string, string][];
    readonly body: ArrayBuffer | null;
}

function invalid(): never { throw new TypeError('Invalid application cache policy or request'); }
export function denyCache(): never { throw new DOMException('Application cache operation denied', 'NotAllowedError'); }

function attributes(element: Element, allowed: readonly string[]) {
    if (Array.from(element.attributes).some(attr => !allowed.includes(attr.name))) invalid();
}

function rules(element: Element): Layer {
    return Array.from(element.children, node => {
        if (node.localName !== 'allow' || node.namespaceURI !== element.namespaceURI || node.childElementCount) invalid();
        attributes(node, ['cache', 'scheme', 'host', 'port', 'path', 'method', 'query', 'operations']);
        const cache = node.getAttribute('cache'), scheme = node.getAttribute('scheme');
        const host = hostMatcher(node.getAttribute('host') ?? ''), path = pathMatcher(node.getAttribute('path') ?? '');
        const port = node.getAttribute('port') ?? (scheme === 'https' ? '443' : '80');
        const query = node.getAttribute('query') ?? '';
        const rights = node.getAttribute('operations')?.trim().split(/\s+/);
        if (!cache || (scheme !== 'http' && scheme !== 'https') || node.getAttribute('method') !== 'GET'
            || !/^[1-9]\d{0,4}$/.test(port) || +port > 65535
            || (query !== '' && query !== 'any' && (!query.startsWith('?') || new URL('https://example.invalid/' + query).search !== query))
            || !rights?.every(right => ['match', 'put', 'delete', 'enumerate'].includes(right))) invalid();
        return (op, name, url) => rights.includes(op) && cache === name && (!url ||
            url.protocol === scheme + ':' && (url.port || (url.protocol === 'https:' ? '443' : '80')) === port &&
            host(url.hostname) && path(url.pathname) && (query === 'any' || url.search === query));
    });
}

export function isCacheDeclaration(node: Element) {
    return node.getAttribute('api') === 'cache-storage' && ['filter', 'export'].includes(node.localName);
}

export class ApplicationCachePolicy {
    readonly filters: readonly Layer[];
    private readonly offers: { to: string; scope: string; layer: Layer }[];
    constructor(policy?: Element) {
        const nodes = Array.from(policy?.children ?? []).filter(isCacheDeclaration);
        const filters = nodes.filter(node => node.localName === 'filter');
        if (filters.length > 1) invalid();
        this.filters = filters.map(node => { attributes(node, ['api']); return rules(node); });
        this.offers = nodes.filter(node => node.localName === 'export').map(node => {
            attributes(node, ['api', 'to', 'scope']);
            const to = node.getAttribute('to'), scope = node.getAttribute('scope');
            if (!to || !scope) invalid();
            return { to, scope, layer: rules(node) };
        });
    }
    exportFor(id: string, scope: string) {
        const matching = this.offers.filter(offer => offer.to === id && offer.scope === scope);
        if (matching.length !== 1) denyCache();
        return matching[0].layer;
    }
}

function requestKey(input: CemCacheRequest) {
    if (input.method !== undefined && input.method !== 'GET') invalid();
    const url = new URL(input.url);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hostname.endsWith('.') ||
        ambiguousPath(url.pathname)) invalid();
    url.hash = '';
    return url;
}

async function serialize(response: Response): Promise<CachedResponse> {
    const copy = Response.prototype.clone.call(response);
    if (copy.status < 200 || copy.status === 206 || copy.redirected || copy.headers.has('vary')) invalid();
    const headers = Array.from(copy.headers.entries()).filter(([name]) => name !== 'set-cookie' && name !== 'set-cookie2');
    return { status: copy.status, statusText: copy.statusText, headers, body: copy.body ? await copy.arrayBuffer() : null };
}

const operations = { get: 'match', put: 'put', delete: 'delete', scan: 'enumerate' } as const;
const store = 'responses';

/** Commit a cache batch in a single provider transaction. The handle exposes HTTP
 * cache operations and never exposes the backing database or native origin cache. */
export function bindApplicationCache(factory: IDBFactory, name: string, cache: string,
    layers: readonly Layer[], current: () => boolean, signal: AbortSignal): CemApplicationCache {
    const live = () => current() && !signal.aborted;
    const permits = (op: Operation, url?: URL) => layers.every(layer => layer.some(rule => rule(op, cache, url)));
    function authorize(op: Operation, url?: URL) { if (!live() || !permits(op, url)) denyCache(); }
    const rule: ApplicationDatabaseRule = (op, _db, _store, _compare, key) => {
        if (!(op in operations) || (key !== undefined && typeof key !== 'string')) return false;
        return permits(operations[op as keyof typeof operations], key === undefined ? undefined : new URL(key));
    };
    const backend = bindApplicationDatabase(factory, name, { database: cache, scope: cache, stores: [store] }, [[rule]], live, signal);
    return Object.freeze({
        async match(request: CemCacheRequest) {
            const url = requestKey(request);
            authorize('match', url);
            const response = await backend.get(store, url.href) as CachedResponse | undefined;
            authorize('match', url);
            return response && new Response(response.body, response);
        },
        async keys() {
            authorize('enumerate');
            const keys = await backend.keys(store);
            authorize('enumerate');
            return Object.freeze(keys.map(url => Object.freeze({ url: String(url), method: 'GET' as const })));
        },
        async write(mutations: readonly CemCacheMutation[]) {
            if (!live()) denyCache();
            if (!Array.isArray(mutations) || !mutations.length) invalid();
            const changes = Array.from(mutations, change => {
                const { type, request } = change;
                if (type !== 'put' && type !== 'delete') invalid();
                const url = requestKey(request);
                authorize(type, url);
                return type === 'put' ? { type, url, response: change.response } : { type, url };
            });
            if (!changes.length) invalid();
            const batch: CemIndexedDatabaseMutation[] = await Promise.all(changes.map(async change => change.type === 'put'
                ? { type: 'put', store, key: change.url.href, value: await serialize(change.response) }
                : { type: 'delete', store, key: change.url.href }));
            if (!live()) denyCache();
            await backend.write(batch);
        },
    });
}
