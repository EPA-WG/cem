import { keyMatcher } from './application-storage-policy.js';

type Operation = 'get' | 'put' | 'delete' | 'scan' | 'count' | 'clear';
type CompareKeys = (a: IDBValidKey, b: IDBValidKey) => number;
export type ApplicationDatabaseRule = (operation: Operation, database: string, store: string, compare: CompareKeys, key?: IDBValidKey) => boolean;
type Layer = readonly ApplicationDatabaseRule[];
export type CemIndexedDatabaseMutation =
    | { readonly type: 'put'; readonly store: string; readonly key: IDBValidKey; readonly value: unknown }
    | { readonly type: 'delete'; readonly store: string; readonly key: IDBValidKey }
    | { readonly type: 'clear'; readonly store: string };

export interface CemApplicationIndexedDatabase {
    get(store: string, key: IDBValidKey): Promise<unknown>;
    scan(store: string): Promise<readonly (readonly [IDBValidKey, unknown])[]>;
    count(store: string): Promise<number>;
    write(mutations: readonly CemIndexedDatabaseMutation[]): Promise<void>;
}

export interface CemIndexedDatabaseGrant {
    readonly database: string;
    readonly scope: string;
    /** Host-owned, out-of-line-key object stores in the initial schema. */
    readonly stores: readonly string[];
}

function invalid(): never { throw new TypeError('Invalid application IndexedDB policy or request'); }
export function denyDatabase(): never { throw new DOMException('Application database operation denied', 'NotAllowedError'); }

function attributes(element: Element, allowed: readonly string[]) {
    if (Array.from(element.attributes).some(attr => !allowed.includes(attr.name))) invalid();
}

function typedKey(type: string, input: string): IDBValidKey {
    switch (type) {
        case 'string': return input;
        case 'number': {
            // JSON supplies unambiguous decimal syntax. Infinity cannot be declared.
            const value: unknown = JSON.parse(input);
            if (typeof value !== 'number' || !Number.isFinite(value)) invalid();
            return value;
        }
        case 'date': {
            const value = new Date(input);
            if (!Number.isFinite(value.valueOf()) || value.toISOString() !== input) invalid();
            return value;
        }
        case 'binary': {
            if (!/^(?:[0-9a-f]{2})*$/i.test(input)) invalid();
            return Uint8Array.from(input.match(/../g) ?? [], byte => parseInt(byte, 16));
        }
        case 'array': {
            const parts: unknown = JSON.parse(input);
            if (!Array.isArray(parts)) invalid();
            return parts.map(part => {
                if (!Array.isArray(part) || part.length !== 2 || part.some(item => typeof item !== 'string')) invalid();
                return typedKey(part[0], part[1]);
            });
        }
        default: return invalid();
    }
}

function matchesType(type: string, key: IDBValidKey) {
    switch (type) {
        case 'string': return typeof key === 'string';
        case 'number': return typeof key === 'number';
        case 'array': return Array.isArray(key);
        case 'date': return Object.prototype.toString.call(key) === '[object Date]';
        case 'binary': return Object.prototype.toString.call(key) === '[object ArrayBuffer]' || ArrayBuffer.isView(key);
        default: return false;
    }
}

function selector(element: Element) {
    const exact = element.getAttribute('key'), mask = element.getAttribute('key-mask');
    const low = element.getAttribute('lower'), high = element.getAttribute('upper'), type = element.getAttribute('key-type');
    if (mask !== null) {
        if (exact !== null || low !== null || high !== null || type !== null) invalid();
        const match = keyMatcher(mask);
        return (_compare: CompareKeys, key: IDBValidKey) => typeof key === 'string' && match(key);
    }
    if (exact === null && low === null && high === null) {
        if (type !== null) invalid();
        return undefined;
    }
    if (!type || (exact !== null && (low !== null || high !== null))) invalid();
    const target = exact === null ? undefined : typedKey(type, exact);
    const lower = low === null ? undefined : typedKey(type, low);
    const upper = high === null ? undefined : typedKey(type, high);
    return (compare: CompareKeys, key: IDBValidKey) => matchesType(type, key) &&
        (target !== undefined ? compare(key, target) === 0 :
            (lower === undefined || compare(key, lower) >= 0) && (upper === undefined || compare(key, upper) <= 0));
}

function rules(element: Element): Layer {
    return Array.from(element.children, node => {
        if (node.localName !== 'allow' || node.namespaceURI !== element.namespaceURI || node.childElementCount) invalid();
        attributes(node, ['database', 'store', 'operations', 'key', 'key-mask', 'key-type', 'lower', 'upper']);
        const database = node.getAttribute('database'), store = node.getAttribute('store');
        const rights = node.getAttribute('operations')?.trim().split(/\s+/);
        const matches = selector(node);
        if (!database || !store || !rights?.every(op => ['get', 'put', 'delete', 'scan', 'count', 'clear'].includes(op))
            || (matches && rights.includes('clear'))) invalid();
        return (op, db, table, compare, key) => rights.includes(op) && database === db && store === table &&
            (key === undefined || !matches || matches(compare, key));
    });
}

export function isDatabaseDeclaration(node: Element) {
    return node.getAttribute('api') === 'indexed-db' && ['filter', 'export'].includes(node.localName);
}

export class ApplicationDatabasePolicy {
    readonly filters: readonly Layer[];
    private readonly offers: { to: string; scope: string; layer: Layer }[];
    constructor(policy?: Element) {
        const nodes = Array.from(policy?.children ?? []).filter(isDatabaseDeclaration);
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
        const offers = this.offers.filter(offer => offer.to === id && offer.scope === scope);
        if (offers.length !== 1) denyDatabase();
        return offers[0].layer;
    }
}

function open(factory: IDBFactory, name: string, stores: readonly string[], check: () => void): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = factory.open(name);
        let abandoned = false;
        request.onblocked = () => { abandoned = true; reject(new DOMException('Application database blocked', 'InvalidStateError')); };
        request.onupgradeneeded = () => {
            try {
                if (abandoned) denyDatabase();
                check();
                for (const store of stores) request.result.createObjectStore(store);
            } catch (error) { request.transaction?.abort(); reject(error); }
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            if (abandoned) { db.close(); return; }
            if (db.objectStoreNames.length !== stores.length || stores.some(store => !db.objectStoreNames.contains(store))) {
                db.close();
                reject(new DOMException('Application database schema does not match the host definition', 'InvalidStateError'));
                return;
            }
            db.onversionchange = () => db.close();
            resolve(db);
        };
    });
}

export function bindApplicationDatabase(factory: IDBFactory, name: string, definition: CemIndexedDatabaseGrant,
    layers: readonly Layer[], current: () => boolean, signal: AbortSignal): CemApplicationIndexedDatabase & { keys(store: string): Promise<readonly IDBValidKey[]> } {
    const { database } = definition, stores = Object.freeze([...definition.stores]);
    const compare = factory.cmp.bind(factory);
    const live = () => !signal.aborted && current();
    const allowed = (op: Operation, store: string, key?: IDBValidKey) =>
        stores.includes(store) && layers.every(layer => layer.some(rule => rule(op, database, store, compare, key)));
    function check() { if (!live()) denyDatabase(); }
    function authorize(op: Operation, store: string, key?: IDBValidKey) {
        check();
        if (!allowed(op, store, key)) denyDatabase();
    }
    function keyCopy(raw: IDBValidKey) {
        const copy = structuredClone(raw);
        compare(copy, copy); // Native validation for canonical IndexedDB key types.
        return copy;
    }

    async function transaction<T>(tables: string[], mode: IDBTransactionMode, start: (tx: IDBTransaction, result: (value: T) => void) => void) {
        check();
        let db: IDBDatabase | undefined;
        try {
            const connection = db = await open(factory, name, stores, check);
            check();
            return await new Promise<T>((resolve, reject) => {
                const tx = connection.transaction(tables, mode);
                let output: T;
                let failure: unknown;
                function abort() {
                    try { tx.abort(); } catch { /* Native commit already won. */ }
                }
                function cleanup() { signal.removeEventListener('abort', abort); }
                tx.oncomplete = () => { cleanup(); resolve(output); };
                tx.onabort = () => { cleanup(); reject(failure ?? tx.error ?? new DOMException('Database transaction aborted', 'AbortError')); };
                signal.addEventListener('abort', abort, { once: true });
                try { check(); start(tx, value => { output = value; }); }
                catch (error) { failure = error; abort(); }
            });
        } catch {
            check();
            // Provider diagnostics can include backing names or stored data.
            throw new DOMException('Application database transaction failed', 'OperationError');
        } finally { db?.close(); }
    }

    function gate(tx: IDBTransaction, action: () => void) {
        if (!live()) { tx.abort(); return; }
        action();
    }

    function rows(store: string, operation: 'scan' | 'count' | 'keys') {
        const right = operation === 'keys' ? 'scan' : operation;
        authorize(right, store);
        return transaction<readonly (readonly [IDBValidKey, unknown])[] | readonly IDBValidKey[] | number>([store], 'readonly', (tx, output) => {
            const entries: (readonly [IDBValidKey, unknown])[] = [];
            const keys: IDBValidKey[] = [];
            let count = 0;
            const table = tx.objectStore(store);
            const cursor = operation === 'scan' ? table.openCursor() : table.openKeyCursor();
            cursor.onsuccess = () => gate(tx, () => {
                const row = cursor.result;
                if (!row) { output(operation === 'count' ? count : operation === 'keys' ? Object.freeze(keys) : Object.freeze(entries)); return; }
                if (allowed(right, store, row.primaryKey) && allowed('get', store, row.primaryKey)) {
                    count++;
                    if (operation === 'keys') keys.push(row.primaryKey);
                    if ('value' in row) entries.push(Object.freeze([row.primaryKey, row.value]));
                }
                row.continue();
            });
        }).then(value => { check(); return value; });
    }

    return Object.freeze({
        async get(store: string, raw: IDBValidKey) {
            check();
            const key = keyCopy(raw);
            authorize('get', store, key);
            const value = await transaction<unknown>([store], 'readonly', (tx, output) => {
                const request = tx.objectStore(store).get(key);
                request.onsuccess = () => gate(tx, () => output(request.result));
            });
            check();
            return value;
        },
        scan: (store: string) => rows(store, 'scan') as Promise<readonly (readonly [IDBValidKey, unknown])[]>,
        keys: (store: string) => rows(store, 'keys') as Promise<readonly IDBValidKey[]>,
        count: (store: string) => rows(store, 'count') as Promise<number>,
        async write(mutations: readonly CemIndexedDatabaseMutation[]) {
            check();
            if (!Array.isArray(mutations) || !mutations.length) invalid();
            const changes = Array.from(mutations, (change): CemIndexedDatabaseMutation => {
                const { type, store } = change;
                if (type === 'clear') { authorize(type, store); return { type, store } as const; }
                if (type !== 'put' && type !== 'delete') return invalid();
                const key = keyCopy(change.key);
                authorize(type, store, key);
                return type === 'put' ? { type: 'put', store, key, value: structuredClone(change.value) } : { type: 'delete', store, key };
            });
            if (!changes.length) invalid();
            await transaction<void>([...new Set(changes.map(change => change.store))], 'readwrite', tx => {
                for (const change of changes) {
                    const table = tx.objectStore(change.store);
                    const request = change.type === 'put' ? table.put(change.value, change.key) :
                        change.type === 'delete' ? table.delete(change.key) : table.clear();
                    request.onsuccess = () => { if (!live()) tx.abort(); };
                }
            });
        },
    });
}
