import { ambiguousPath, hostMatcher, matchesGlobSegment, pathMatcher } from './application-network-policy.js';

export interface CemCookieIdentity {
    readonly name: string;
    readonly domain: string;
    readonly hostOnly: boolean;
    readonly path: string;
}
export interface CemCookie extends CemCookieIdentity {
    readonly value: string;
    readonly secure?: boolean;
    /** Unix time in milliseconds. Omit for a session cookie. */
    readonly expires?: number;
}
export interface CemCookieChange {
    readonly type: 'set' | 'remove';
    readonly cookie: CemCookie;
}
export interface CemApplicationCookieJar {
    get(url: string, identity: CemCookieIdentity): CemCookie | null;
    entries(url: string): readonly CemCookie[];
    set(url: string, cookie: CemCookie): void;
    remove(url: string, identity: CemCookieIdentity): void;
    subscribe(url: string, listener: (change: CemCookieChange) => void): () => void;
}
type Entry = CemCookie & { readonly httpOnly: boolean };
type Operation = 'read' | 'enumerate' | 'set' | 'remove' | 'subscribe';
type Rule = (operation: Operation, url: URL, cookie?: CemCookieIdentity) => boolean;
type Layer = readonly Rule[];

function invalid(): never { throw new TypeError('Invalid application cookie declaration or value'); }
export function denyCookie(): never { throw new DOMException('Application cookie operation denied', 'NotAllowedError'); }
const token = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

function attributes(node: Element, allowed: string[]) {
    if (Array.from(node.attributes).some(attr => !allowed.includes(attr.name))) invalid();
}

function isIp(host: string) { return host.startsWith('[') || /^\d+(?:\.\d+){3}$/.test(host); }
function domainMatches(host: string, domain: string) {
    return host === domain || (!isIp(host) && host.endsWith('.' + domain));
}

function request(input: string) {
    const url = new URL(input);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || ambiguousPath(url.pathname)
        || url.hostname.endsWith('.')) invalid();
    return url;
}

function identity(value: CemCookieIdentity): CemCookieIdentity {
    const { name, domain: hostname, path, hostOnly } = value;
    if (typeof name !== 'string' || !token.test(name) || typeof hostname !== 'string' || !hostname
        || /[\s\\/@%*?#]/u.test(hostname) || hostname.startsWith('.') || hostname.endsWith('.')
        || (hostname.includes(':') && !(hostname.startsWith('[') && hostname.endsWith(']')))
        || typeof hostOnly !== 'boolean' || typeof path !== 'string' || !path.startsWith('/') || /[\\*;?#\s]/u.test(path)
        || ambiguousPath(path) || new URL('https://example.invalid' + path).pathname !== path) invalid();
    const domain = new URL('https://' + hostname).hostname;
    if (!hostOnly && (isIp(domain) || !domain.includes('.'))) invalid();
    return { name, domain, hostOnly, path };
}

function pathMatches(path: string, cookie: string) {
    return path === cookie || path.startsWith(cookie.endsWith('/') ? cookie : cookie + '/');
}

function applies(url: URL, cookie: CemCookieIdentity) {
    return (cookie.hostOnly ? url.hostname === cookie.domain : domainMatches(url.hostname, cookie.domain)) &&
        pathMatches(url.pathname, cookie.path);
}

function entry(cookie: CemCookie, httpOnly: boolean): Entry {
    const id = identity(cookie);
    const { value, expires, secure = false } = cookie;
    if (typeof value !== 'string' || !/^[\x21\x23-\x2B\x2D-\x3A\x3C-\x5B\x5D-\x7E]*$/.test(value)
        || typeof secure !== 'boolean' || (expires !== undefined && !Number.isFinite(expires))
        || (id.name.startsWith('__Secure-') && !secure)
        || (id.name.startsWith('__Host-') && !(secure && id.hostOnly && id.path === '/'))) invalid();
    return Object.freeze({ ...id, value, secure, ...(expires === undefined ? {} : { expires }), httpOnly });
}

function rules(node: Element): Layer {
    return Array.from(node.children, allow => {
        if (allow.localName !== 'allow' || allow.namespaceURI !== node.namespaceURI || allow.childElementCount) invalid();
        attributes(allow, ['host', 'path', 'cookie-scope', 'name', 'name-mask', 'operations']);
        const host = allow.getAttribute('host') ?? '', path = allow.getAttribute('path') ?? '';
        const matchesHost = hostMatcher(host), matchesPath = pathMatcher(path);
        const scope = allow.getAttribute('cookie-scope');
        const name = allow.getAttribute('name'), mask = allow.getAttribute('name-mask');
        const rights = allow.getAttribute('operations')?.trim().split(/\s+/);
        if ((scope !== 'host-only' && scope !== 'domain') || (name !== null && mask !== null)
            || (name !== null && !token.test(name)) || (mask !== null && (!token.test(mask) || mask.includes('**')))
            || !rights?.every(op => ['read', 'enumerate', 'set', 'remove', 'subscribe'].includes(op))) invalid();
        const recursiveDomain = host.startsWith('**.') ? new URL('https://' + host.slice(3)).hostname : undefined;
        return (operation, url, cookie) => {
            if (!rights.includes(operation) || !matchesHost(url.hostname) || !matchesPath(url.pathname)) return false;
            if (!cookie) return true;
            if ((scope === 'host-only') !== cookie.hostOnly || !matchesHost(cookie.domain) || !matchesPath(cookie.path)
                || (name !== null && cookie.name !== name) || (mask !== null && !matchesGlobSegment(mask, cookie.name))) return false;
            if (operation !== 'set' && operation !== 'remove') return true;
            // A cookie path is itself a subtree. A domain cookie also reaches every subdomain.
            return path.endsWith('/**') && (cookie.hostOnly || !!recursiveDomain && cookie.domain !== recursiveDomain &&
                domainMatches(cookie.domain, recursiveDomain));
        };
    });
}

export function isCookieDeclaration(node: Element) {
    return node.getAttribute('api') === 'cookies' && ['filter', 'export'].includes(node.localName);
}

export class ApplicationCookiePolicy {
    readonly filters: readonly Layer[];
    private readonly offers: { to: string; scope: string | null; layer: Layer }[];
    constructor(policy?: Element) {
        const nodes = Array.from(policy?.children ?? []).filter(isCookieDeclaration);
        const filters = nodes.filter(node => node.localName === 'filter');
        if (filters.length > 1) invalid();
        this.filters = filters.map(node => { attributes(node, ['api']); return rules(node); });
        this.offers = nodes.filter(node => node.localName === 'export').map(node => {
            attributes(node, ['api', 'to', 'scope']);
            const to = node.getAttribute('to'), scope = node.getAttribute('scope');
            if (!to || scope === '') invalid();
            return { to, scope, layer: rules(node) };
        });
    }

    exportFor(id: string, scope: string | null) {
        const offers = this.offers.filter(offer => offer.to === id && offer.scope === scope);
        if (offers.length !== 1) denyCookie();
        return offers[0].layer;
    }
}

function key(id: CemCookieIdentity) { return JSON.stringify([id.name, id.domain, id.path, id.hostOnly]); }

function publicCookie({ httpOnly: _, ...cookie }: Entry): CemCookie { return Object.freeze(cookie); }

export function createCookieJar() {
    const entries = new Map<string, Entry>();
    const observers = new Set<(type: CemCookieChange['type'], entry: Entry) => void>();
    function current(id: string) {
        const cookie = entries.get(id);
        if (cookie?.expires !== undefined && cookie.expires <= Date.now()) {
            entries.delete(id); return undefined;
        }
        return cookie;
    }
    function publish(type: CemCookieChange['type'], cookie: Entry) {
        const listeners = [...observers];
        if (listeners.length) queueMicrotask(() => {
            for (const listener of listeners) if (observers.has(listener)) listener(type, cookie);
        });
    }
    function write(id: string, cookie?: Entry) {
        const prior = current(id);
        if (cookie && (cookie.expires === undefined || cookie.expires > Date.now())) {
            if (prior && JSON.stringify(prior) === JSON.stringify(cookie)) return;
            entries.set(id, cookie); publish('set', cookie);
        } else if (prior) {
            entries.delete(id); publish('remove', prior);
        }
    }
    function bind(layers: readonly Layer[], live: () => boolean, signal: AbortSignal): CemApplicationCookieJar {
        const permits = (op: Operation, url: URL, cookie?: CemCookieIdentity) =>
            live() && !signal.aborted && layers.every(layer => layer.some(rule => rule(op, url, cookie)));
        const visible = (url: URL, cookie: Entry) => !cookie.httpOnly && (!cookie.secure || url.protocol === 'https:') &&
            (cookie.expires === undefined || cookie.expires > Date.now()) && applies(url, cookie) && permits('read', url, cookie);
        function authorize(op: Operation, url: URL, id?: CemCookieIdentity) {
            if (!permits(op, url, id) || (id && !applies(url, id))) denyCookie();
        }
        function mutate(op: 'set' | 'remove', input: string, value: CemCookieIdentity, proposed?: Entry) {
            const url = request(input), id = identity(value);
            authorize(op, url, id);
            const slot = key(id), prior = current(slot);
            // An opaque or secure entry cannot be modified through an ineligible context.
            if (prior?.httpOnly || ((prior?.secure || proposed?.secure) && url.protocol !== 'https:')) return;
            write(slot, proposed);
        }
        return Object.freeze({
            get(input: string, value: CemCookieIdentity) {
                const url = request(input), id = identity(value);
                authorize('read', url, id);
                const cookie = current(key(id));
                return cookie && visible(url, cookie) ? publicCookie(cookie) : null;
            },
            entries(input: string) {
                const url = request(input);
                authorize('enumerate', url);
                return Object.freeze(Array.from(entries.keys()).flatMap(id => {
                    const cookie = current(id);
                    return cookie && visible(url, cookie) && permits('enumerate', url, cookie) ? [publicCookie(cookie)] : [];
                }));
            },
            set(input: string, value: CemCookie) {
                const cookie = entry(value, false);
                mutate('set', input, cookie, cookie);
            },
            remove(input: string, value: CemCookieIdentity) { mutate('remove', input, value); },
            subscribe(input: string, listener: (change: CemCookieChange) => void) {
                const url = request(input);
                authorize('subscribe', url);
                if (typeof listener !== 'function') throw new TypeError('Expected a cookie change listener');
                const dispatch = (type: CemCookieChange['type'], cookie: Entry) => {
                    if (!visible(url, cookie) || !permits('subscribe', url, cookie)) return;
                    try { listener(Object.freeze({ type, cookie: publicCookie(cookie) })); } catch (error) { reportError(error); }
                };
                function stop() { observers.delete(dispatch); signal.removeEventListener('abort', stop); }
                observers.add(dispatch); signal.addEventListener('abort', stop, { once: true });
                return stop;
            },
        });
    }
    return {
        bind,
        seed(value: CemCookie, httpOnly: boolean) {
            const cookie = entry(value, httpOnly);
            write(key(cookie), cookie);
        },
    };
}
