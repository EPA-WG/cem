import { DatabaseUpgradeAborted, type DatabaseAdmission } from './application-database-lifecycle.js';
import { keyMatcher } from './application-storage-policy.js';

const storeOperations = ['get', 'put', 'delete', 'scan', 'count', 'clear'] as const;
const indexOperations = ['index-scan', 'index-count'] as const;
type Operation = (typeof storeOperations)[number] | (typeof indexOperations)[number];

export interface ApplicationDatabaseCeiling {
    hasStore(store: string): boolean;
    permits(store: string, index: string | undefined, operation: Operation): boolean;
}
export interface CemIndexedDatabaseDelegationRight {
    readonly store: string;
    readonly index?: string;
    readonly operations: readonly Operation[];
}
export interface CemIndexedDatabaseDelegation {
    readonly fromScope: string;
    readonly scope: string;
    readonly stores: readonly string[];
    /** Optional ceiling for a further hop. Missing rights are use only. */
    readonly delegate?: readonly CemIndexedDatabaseDelegationRight[];
}
interface IndexPosition { readonly name: string; readonly key?: IDBValidKey }
type CompareKeys = (a: IDBValidKey, b: IDBValidKey) => number;
export type ApplicationDatabaseRule = (operation: Operation, database: string, store: string, compare: CompareKeys, key?: IDBValidKey, index?: IndexPosition) => boolean;
export type ApplicationDatabaseLayer = readonly ApplicationDatabaseRule[];
export type CemIndexedDatabaseMutation =
    | { readonly type: 'put'; readonly store: string; readonly key: IDBValidKey; readonly value: unknown }
    | { readonly type: 'delete'; readonly store: string; readonly key: IDBValidKey }
    | { readonly type: 'clear'; readonly store: string };

export interface CemApplicationIndexedDatabase {
    get(store: string, key: IDBValidKey): Promise<unknown>;
    scan(store: string): Promise<readonly (readonly [IDBValidKey, unknown])[]>;
    count(store: string): Promise<number>;
    scanIndex(store: string, index: string, key?: IDBValidKey): Promise<readonly (readonly [IDBValidKey, unknown])[]>;
    countIndex(store: string, index: string, key?: IDBValidKey): Promise<number>;
    write(mutations: readonly CemIndexedDatabaseMutation[]): Promise<void>;
}

export interface CemIndexedDatabaseIndex {
    readonly store: string;
    readonly name: string;
    readonly keyPath: string | readonly string[];
    readonly multiEntry?: boolean;
}

export interface CemIndexedDatabaseGrant {
    readonly database: string;
    readonly scope: string;
    /** Host-owned, out-of-line-key object stores in the initial schema. */
    readonly stores: readonly string[];
    readonly indexes?: readonly CemIndexedDatabaseIndex[];
    readonly delegate?: readonly CemIndexedDatabaseDelegationRight[];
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

function selector(element: Element, prefix = '') {
    const attr = (name: string) => element.getAttribute(prefix + name);
    const exact = attr('key'), mask = attr('key-mask');
    const low = attr('lower'), high = attr('upper'), type = attr('key-type');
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

function rules(element: Element): ApplicationDatabaseLayer {
    return Array.from(element.children, node => {
        if (node.localName !== 'allow' || node.namespaceURI !== element.namespaceURI || node.childElementCount) invalid();
        attributes(node, ['database', 'store', 'operations', 'key', 'key-mask', 'key-type', 'lower', 'upper',
            'index', 'index-key', 'index-key-mask', 'index-key-type', 'index-lower', 'index-upper']);
        const database = node.getAttribute('database'), store = node.getAttribute('store'), index = node.getAttribute('index');
        const rights = node.getAttribute('operations')?.trim().split(/\s+/);
        const matches = selector(node), matchesIndex = selector(node, 'index-');
        const accepted: readonly string[] = index === null ? storeOperations : indexOperations;
        if (!database || !store || index === '' || (index === null && matchesIndex)
            || !rights?.every(op => accepted.includes(op)) || (matches && rights.includes('clear'))) invalid();
        return (op, db, table, compare, key, position) => rights.includes(op) && database === db && store === table &&
            index === (position?.name ?? null) &&
            (key === undefined || !matches || matches(compare, key)) &&
            (position?.key === undefined || !matchesIndex || matchesIndex(compare, position.key));
    });
}

export function isDatabaseDeclaration(node: Element) {
    return node.getAttribute('api') === 'indexed-db' && ['filter', 'export'].includes(node.localName);
}

export class ApplicationDatabasePolicy {
    readonly filters: readonly ApplicationDatabaseLayer[];
    private readonly offers: { to: string; scope: string; layer: ApplicationDatabaseLayer }[];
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

export function snapshotDatabaseStores(input: readonly string[]): readonly string[] {
    if (!Array.isArray(input) || !input.length) invalid();
    const stores = Array.from(input);
    if (stores.some(store => typeof store !== 'string' || !store) || new Set(stores).size !== stores.length) invalid();
    return stores;
}

export function databaseDelegationCeiling(stores: readonly string[], indexes: readonly CemIndexedDatabaseIndex[],
    input: readonly CemIndexedDatabaseDelegationRight[] | undefined, upstream?: ApplicationDatabaseCeiling): ApplicationDatabaseCeiling {
    if (input !== undefined && !Array.isArray(input)) invalid();
    const rules = Array.from(input ?? [], rule => {
        const { store, index } = rule;
        const accepted: readonly string[] = index === undefined ? storeOperations : indexOperations;
        if (Object.keys(rule).some(key => key !== 'store' && key !== 'index' && key !== 'operations')
            || !stores.includes(store) || (index !== undefined && !indexes.some(item => item.store === store && item.name === index))
            || !Array.isArray(rule.operations) || !rule.operations.length) invalid();
        const operations: Operation[] = Array.from(rule.operations);
        if (operations.some(operation => !accepted.includes(operation))) invalid();
        if (upstream && operations.some(operation => !upstream.permits(store, index, operation))) denyDatabase();
        return { store, index, operations };
    });
    return {
        hasStore: store => rules.some(rule => rule.store === store),
        permits: (store, index, operation) => rules.some(rule =>
            rule.store === store && rule.index === index && rule.operations.includes(operation)),
    };
}

function snapshotIndexes(stores: readonly string[], input: readonly CemIndexedDatabaseIndex[] | undefined) {
    if (input !== undefined && !Array.isArray(input)) invalid();
    const seen = new Set<string>();
    return Array.from(input ?? [], definition => {
        const { store, name, keyPath, multiEntry = false } = definition;
        if (Object.keys(definition).some(key => !['store', 'name', 'keyPath', 'multiEntry'].includes(key))) invalid();
        const path = Array.isArray(keyPath) ? Array.from(keyPath) : keyPath;
        const paths = typeof path === 'string' ? [path] : path;
        const id = JSON.stringify([store, name]);
        if (!stores.includes(store) || typeof name !== 'string' || !name || seen.has(id)
            || !Array.isArray(paths) || !paths.length || paths.some(part => typeof part !== 'string' || !part)
            || typeof multiEntry !== 'boolean' || (multiEntry && typeof path !== 'string')) invalid();
        seen.add(id);
        return { store, name, keyPath: path as string | string[], multiEntry };
    });
}

export function snapshotApplicationDatabaseDefinition(definition: CemIndexedDatabaseGrant): CemIndexedDatabaseGrant {
    const { database, scope } = definition;
    if (typeof database !== 'string' || !database || typeof scope !== 'string' || !scope) invalid();
    const stores = snapshotDatabaseStores(definition.stores);
    return { database, scope, stores, indexes: snapshotIndexes(stores, definition.indexes) };
}

type IndexDefinition = ReturnType<typeof snapshotIndexes>[number];

function schemaMatches(db: IDBDatabase, stores: readonly string[], indexes: readonly IndexDefinition[]) {
    if (db.objectStoreNames.length !== stores.length || stores.some(store => !db.objectStoreNames.contains(store))) return false;
    const tx = db.transaction([...stores], 'readonly');
    return stores.every(name => {
        const store = tx.objectStore(name), selected = indexes.filter(index => index.store === name);
        return store.keyPath === null && !store.autoIncrement && store.indexNames.length === selected.length && selected.every(expected => {
            if (!store.indexNames.contains(expected.name)) return false;
            const index = store.index(expected.name);
            return !index.unique && index.multiEntry === expected.multiEntry &&
                JSON.stringify(index.keyPath) === JSON.stringify(expected.keyPath);
        });
    });
}

function open(factory: IDBFactory, name: string, stores: readonly string[], indexes: readonly IndexDefinition[], check: () => void, version?: number): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = factory.open(name, version);
        let abandoned = false;
        request.onblocked = () => { abandoned = true; reject(new DOMException('Application database blocked', 'InvalidStateError')); };
        request.onupgradeneeded = event => {
            try {
                if (abandoned || event.oldVersion !== 0 || (version !== undefined && version !== 1)) denyDatabase();
                check();
                for (const name of stores) {
                    const store = request.result.createObjectStore(name);
                    for (const index of indexes.filter(index => index.store === name))
                        store.createIndex(index.name, index.keyPath, { multiEntry: index.multiEntry });
                }
            } catch (error) { request.transaction?.abort(); reject(error); }
        };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            if (abandoned) { db.close(); return; }
            if (!schemaMatches(db, stores, indexes)) {
                db.close();
                reject(new DOMException('Application database schema does not match the host definition', 'InvalidStateError'));
                return;
            }
            db.onversionchange = () => db.close();
            resolve(db);
        };
    });
}

/** Host maintenance is additive and never exposed by a data handle. */
export function planApplicationDatabaseUpgrade(definition: Pick<CemIndexedDatabaseGrant, 'stores' | 'indexes'>) {
    const stores = [...definition.stores].sort();
    const indexes = snapshotIndexes(stores, definition.indexes).sort((a, b) =>
        a.store < b.store ? -1 : a.store > b.store ? 1 : a.name < b.name ? -1 : Number(a.name > b.name));
    const signature = JSON.stringify([stores, indexes]);
    function run(factory: IDBFactory, name: string, version: number, blocked?: () => void): Promise<void> {
        return new Promise((resolve, reject) => {
            const request = factory.open(name, version);
            request.onblocked = () => notifyBlocked(blocked);
            request.onupgradeneeded = () => {
                const db = request.result, tx = request.transaction!;
                try {
                    for (const name of db.objectStoreNames) {
                        if (!stores.includes(name)) invalid();
                        const store = tx.objectStore(name);
                        if (store.keyPath !== null || store.autoIncrement) invalid();
                        for (const index of store.indexNames) {
                            const existing = store.index(index);
                            const expected = indexes.find(item => item.store === name && item.name === index);
                            if (!expected || existing.unique || existing.multiEntry !== expected.multiEntry ||
                                JSON.stringify(existing.keyPath) !== JSON.stringify(expected.keyPath)) invalid();
                        }
                    }
                    for (const name of stores) {
                        const store = db.objectStoreNames.contains(name) ? tx.objectStore(name) : db.createObjectStore(name);
                        for (const index of indexes.filter(item => item.store === name && !store.indexNames.contains(item.name)))
                            store.createIndex(index.name, index.keyPath, { multiEntry: index.multiEntry });
                    }
                } catch { tx.abort(); }
            };
            request.onerror = () => reject(request.error?.name === 'AbortError' ? new DatabaseUpgradeAborted() : request.error);
            request.onsuccess = () => {
                const db = request.result;
                try {
                    if (!schemaMatches(db, stores, indexes)) invalid();
                    resolve();
                } catch (error) { reject(error); }
                finally { db.close(); }
            };
        });
    }
    return { signature, run };
}

function notifyBlocked(blocked: (() => void) | undefined) {
    try { blocked?.(); } catch { /* An observer cannot settle native maintenance. */ }
}

export function deleteApplicationDatabase(factory: IDBFactory, name: string, blocked?: () => void): Promise<void> {
    return new Promise((resolve, reject) => {
        const request = factory.deleteDatabase(name);
        request.onblocked = () => notifyBlocked(blocked);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve();
    });
}

export function bindApplicationDatabase(factory: IDBFactory, name: string, definition: CemIndexedDatabaseGrant,
    layers: readonly ApplicationDatabaseLayer[], current: () => boolean, signal: AbortSignal, admission?: DatabaseAdmission): CemApplicationIndexedDatabase & { keys(store: string): Promise<readonly IDBValidKey[]> } {
    const { database } = definition, stores = Object.freeze([...definition.stores]);
    const indexes = snapshotIndexes(stores, definition.indexes);
    const compare = factory.cmp.bind(factory);
    const live = () => !signal.aborted && current();
    const allowed = (op: Operation, store: string, key?: IDBValidKey, index?: IndexPosition) =>
        stores.includes(store) && layers.every(layer => layer.some(rule => rule(op, database, store, compare, key, index)));
    function check() { if (!live()) denyDatabase(); }
    function checkDelivery() { if (!live() || (admission && !admission.live())) denyDatabase(); }
    function authorize(op: Operation, store: string, key?: IDBValidKey, index?: IndexPosition) {
        check();
        if (!allowed(op, store, key, index)) denyDatabase();
    }
    function keyCopy(raw: IDBValidKey) {
        const copy = structuredClone(raw);
        compare(copy, copy); // Native validation for canonical IndexedDB key types.
        return copy;
    }

    async function transaction<T>(tables: string[], mode: IDBTransactionMode, start: (tx: IDBTransaction, result: (value: T) => void) => void) {
        check();
        return admission ? admission.run(generation => execute(tables, mode, start, generation.version)) : execute(tables, mode, start);
    }
    async function execute<T>(tables: string[], mode: IDBTransactionMode,
        start: (tx: IDBTransaction, result: (value: T) => void) => void, version?: number) {
        check();
        let db: IDBDatabase | undefined;
        try {
            const connection = db = await open(factory, name, stores, indexes, checkDelivery, version);
            checkDelivery();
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

    function rows(store: string, operation: 'scan' | 'count' | 'keys', index?: IndexPosition) {
        check();
        if (index && !indexes.some(item => item.store === store && item.name === index.name)) denyDatabase();
        const right = index ? (operation === 'count' ? 'index-count' : 'index-scan') : operation === 'keys' ? 'scan' : operation;
        authorize(right, store, undefined, index);
        return transaction<readonly (readonly [IDBValidKey, unknown])[] | readonly IDBValidKey[] | number>([store], 'readonly', (tx, output) => {
            const entries: (readonly [IDBValidKey, unknown])[] = [];
            const keys: IDBValidKey[] = [];
            let count = 0;
            const table = tx.objectStore(store);
            const source = index ? table.index(index.name) : table;
            const cursor = operation === 'scan' ? source.openCursor(index?.key) : source.openKeyCursor(index?.key);
            cursor.onsuccess = () => gate(tx, () => {
                const row = cursor.result;
                if (!row) { output(operation === 'count' ? count : operation === 'keys' ? Object.freeze(keys) : Object.freeze(entries)); return; }
                if (allowed(right, store, row.primaryKey, index && { name: index.name, key: row.key }) && allowed('get', store, row.primaryKey)) {
                    count++;
                    if (operation === 'keys') keys.push(row.primaryKey);
                    if ('value' in row) entries.push(Object.freeze([row.primaryKey, row.value]));
                }
                row.continue();
            });
        }).then(value => { checkDelivery(); return value; });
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
            checkDelivery();
            return value;
        },
        scan: (store: string) => rows(store, 'scan') as Promise<readonly (readonly [IDBValidKey, unknown])[]>,
        keys: (store: string) => rows(store, 'keys') as Promise<readonly IDBValidKey[]>,
        count: (store: string) => rows(store, 'count') as Promise<number>,
        async scanIndex(store: string, name: string, key?: IDBValidKey) {
            check();
            return rows(store, 'scan', { name, key: key === undefined ? undefined : keyCopy(key) }) as Promise<readonly (readonly [IDBValidKey, unknown])[]>;
        },
        async countIndex(store: string, name: string, key?: IDBValidKey) {
            check();
            return rows(store, 'count', { name, key: key === undefined ? undefined : keyCopy(key) }) as Promise<number>;
        },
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
            checkDelivery();
        },
    });
}
