import { commandLocaleAvailable } from './command-locale-publication.js';
import { applicationResources, getCemApplicationCache, getCemApplicationCookieJar, getCemApplicationIndexedDatabase,
    getCemApplicationSharedStore, getCemApplicationStorage, type CemCookieIdentity } from './application-resources.js';
import { bindCemHostCommands, type CemHostCommandRequest } from './host-view.js';

type Scalar = string | number | boolean;
type Kind = 'string' | 'number' | 'boolean';
type Parameters = Readonly<Record<string, Scalar>>;
type Plan = (application: Element, parameters: Parameters) => unknown;
type Status = 'succeeded' | 'unavailable' | 'failed';
export interface CemApplicationDataCommandResult {
    readonly invocationId: string;
    readonly status: Status;
}
interface Handler { readonly fields: Map<string, Kind>; readonly execute: Plan }

function invalid(): never { throw new TypeError('Invalid application data command declaration'); }
function attrs(node: Element, allowed: readonly string[]) {
    if (Array.from(node.attributes).some(attr => !allowed.includes(attr.name))) invalid();
}
function required(node: Element, name: string) { return node.getAttribute(name) || invalid(); }

function bindPlan(node: Element, fields: ReadonlyMap<string, Kind>): Plan {
    const api = required(node, 'api'), op = required(node, 'operation');
    const guarded = ['named-store', 'indexed-db', 'cache-storage', 'cookies'].includes(api);
    const scope = guarded ? required(node, 'scope') : '';
    const used = new Set<string>();
    function parameter(attribute: string, types: Kind[]) {
        const name = required(node, attribute), type = fields.get(name);
        if (!type || !types.includes(type)) invalid();
        used.add(name);
        return (values: Parameters) => values[name];
    }
    const database = api === 'indexed-db', cookie = api === 'cookies', cache = api === 'cache-storage';
    const keyed = !cookie && !cache;
    const writes = database ? op === 'put' : cache ? op === 'put' : op === 'set';
    attrs(node, ['api', 'operation', ...(guarded ? ['scope'] : []), ...(database ? ['store'] : []),
        ...(keyed ? ['key', 'key-param'] : ['url-param']),
        ...(cookie ? ['name', 'domain', 'path', 'cookie-scope'] : []), ...(writes ? ['value-param'] : [])]);
    if (node.childElementCount) invalid();
    const value = writes ? parameter('value-param', database ? ['string', 'number', 'boolean'] : ['string']) : undefined;
    let key: ((values: Parameters) => Scalar) | undefined;
    if (keyed) {
        const literal = node.getAttribute('key'), dynamic = node.hasAttribute('key-param');
        if ((literal === null) === !dynamic) invalid();
        key = literal === null ? parameter('key-param', database ? ['string', 'number'] : ['string']) : () => literal;
    }
    const url = keyed ? undefined : parameter('url-param', ['string']);
    if (used.size !== fields.size) invalid();

    if (database) {
        const store = required(node, 'store');
        if (op === 'get') return (app, args) => getCemApplicationIndexedDatabase(app, scope).get(store, key!(args) as IDBValidKey);
        if (op === 'put' || op === 'delete') return (app, args) => {
            const endpoint = getCemApplicationIndexedDatabase(app, scope), id = key!(args) as IDBValidKey;
            return endpoint.write(op === 'put' ? [{ type: op, store, key: id, value: value!(args) }] : [{ type: op, store, key: id }]);
        };
    } else if (cache) {
        if (op === 'match') return (app, args) => getCemApplicationCache(app, scope).match({ url: String(url!(args)) });
        if (op === 'put' || op === 'delete') return (app, args) => {
            const endpoint = getCemApplicationCache(app, scope), request = { url: String(url!(args)) };
            return endpoint.write(op === 'put' ? [{ type: op, request, response: new Response(String(value!(args))) }] : [{ type: op, request }]);
        };
    } else if (cookie) {
        const cookieScope = required(node, 'cookie-scope');
        if (cookieScope !== 'host-only' && cookieScope !== 'domain') invalid();
        const id: CemCookieIdentity = Object.freeze({ name: required(node, 'name'), domain: required(node, 'domain'),
            path: required(node, 'path'), hostOnly: cookieScope === 'host-only' });
        if (op === 'get') return (app, args) => getCemApplicationCookieJar(app, scope).get(String(url!(args)), id);
        if (op === 'set') return (app, args) => getCemApplicationCookieJar(app, scope).set(String(url!(args)), { ...id, value: String(value!(args)) });
        if (op === 'remove') return (app, args) => getCemApplicationCookieJar(app, scope).remove(String(url!(args)), id);
    } else if (api === 'local-storage' || api === 'session-storage' || api === 'named-store') {
        const handle = (app: Element) => api === 'named-store' ? getCemApplicationSharedStore(app, scope) :
            getCemApplicationStorage(app, api === 'local-storage' ? 'local' : 'session');
        if (op === 'get') return (app, args) => handle(app).getItem(String(key!(args)));
        if (op === 'set') return (app, args) => handle(app).setItem(String(key!(args)), String(value!(args)));
        if (op === 'remove') return (app, args) => handle(app).removeItem(String(key!(args)));
    }
    return invalid();
}

function compile(declaration: Element) {
    if (declaration.localName !== 'application-commands' || declaration.getAttribute('version') !== '1') invalid();
    attrs(declaration, ['version']);
    const handlers = new Map<string, Handler>();
    for (const node of declaration.children) {
        if (node.localName !== 'cem-command-handler' || node.getAttribute('procedure') !== 'application-api'
            || node.namespaceURI !== declaration.namespaceURI) invalid();
        attrs(node, ['name', 'procedure']);
        const name = required(node, 'name');
        if (handlers.has(name)) invalid();
        const fields = new Map<string, Kind>();
        let call: Element | undefined;
        for (const child of node.children) {
            if (child.namespaceURI !== node.namespaceURI) invalid();
            if (child.localName === 'api-call' && !call) { call = child; continue; }
            if (child.localName !== 'param' || child.childElementCount) invalid();
            attrs(child, ['name', 'type']);
            const field = required(child, 'name'), type = required(child, 'type');
            if ((type !== 'string' && type !== 'number' && type !== 'boolean') || fields.has(field)) invalid();
            fields.set(field, type);
        }
        if (!call) invalid();
        handlers.set(name, { fields, execute: bindPlan(call, fields) });
    }
    return handlers;
}

function decode(request: CemHostCommandRequest, fields: ReadonlyMap<string, Kind>): Parameters | undefined {
    const input = request.fields ?? {};
    if ((fields.size && request.eventType !== 'submit') || Object.keys(input).length !== fields.size) return;
    const params: Record<string, Scalar> = Object.create(null);
    for (const [name, type] of fields) {
        const values = input[name];
        if (!values || values.length !== 1) return;
        const value = values[0];
        if (type === 'string') params[name] = value;
        else if (type === 'boolean' && (value === 'true' || value === 'false')) params[name] = value === 'true';
        else if (type === 'number' && /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value)))
            params[name] = Number(value);
        else return;
    }
    return Object.freeze(params);
}

/** Bind compiled CEM-ML to an already mounted, owner-local view. The binding grants no APIs. */
export function bindCemApplicationDataCommands(application: Element, view: Element, declaration: Element,
    options: { readonly admission?: { readonly epoch: number; running(): boolean }; readonly result: (result: CemApplicationDataCommandResult) => void }): () => void {
    const owner = applicationResources(application);
    if (application.localName !== 'cem-application' || !owner || applicationResources(view) !== owner) invalid();
    const handlers = compile(declaration);
    let active = true;
    function owns(node: Element) {
        try { return applicationResources(node) === owner; }
        catch { return false; }
    }
    const current = () => active && owner.executionEpoch().current() && owns(view) && commandLocaleAvailable(owner) && (options.admission?.running() ?? true);
    function publish(invocationId: string, status: Status) {
        if (!current()) return;
        try { options.result(Object.freeze({ invocationId, status })); } catch { /* An observer cannot resettle a command. */ }
    }
    const commands: Record<string, (request: CemHostCommandRequest) => unknown> = Object.create(null);
    for (const [name, handler] of handlers) commands[name] = async request => {
        const invocationId = crypto.randomUUID();
        const epoch = options.admission?.epoch;
        const execution = owner.executionEpoch();
        let status: Status = 'unavailable';
        try {
            const parameters = decode(request, handler.fields);
            if (current() && parameters) {
                await handler.execute(application, parameters);
                status = 'succeeded';
            }
        } catch (error) {
            const name = (error as DOMException | null)?.name;
            status = name === 'NotAllowedError' || name === 'InvalidStateError' || name === 'AbortError' ? 'unavailable' : 'failed';
        }
        if (execution.current() && options.admission?.epoch === epoch) publish(invocationId, status);
    };
    const unbind = bindCemHostCommands(view, { commands, current, ownsControl: owns, report: () => {
        publish(crypto.randomUUID(), 'failed');
    } });
    return () => { active = false; unbind(); };
}
