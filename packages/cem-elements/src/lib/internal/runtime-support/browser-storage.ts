/** Keyed access supplied to application services and declarative resource consumers. */
export interface CemApplicationStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    /** Invalidate readers of this key, including readers in the writing app. */
    subscribe(key: string, notify: () => void): () => void;
}

export interface ResourceStorage extends CemApplicationStorage {
    readonly readOnly?: boolean;
    /** Fence checkpoint recovery if the backing storage methods change. */
    pinMethods(): () => boolean;
}

const pageChange = 'cem-local-storage';
const privatePrefix = 'cem.application.storage/1:';
// Shared by independently loaded runtime copies in this realm. The registry is
// installed on the prototype, never on Storage's named-property instance.
const interception = Symbol.for('cem.page-storage-interception/1');
interface TrackedArea { window: Window; subscribers: number; revision: number }
interface Interception {
    areas: WeakMap<Storage, TrackedArea>;
    subscribers: number;
    originals: WeakMap<(...args: never[]) => unknown, (...args: never[]) => unknown>;
    restore: () => void;
}
const pageStores = new WeakMap<Storage, ResourceStorage>();
const methods = ['setItem', 'removeItem', 'clear'] as const;

function tracking(storage: Storage): Interception | undefined {
    return Object.getPrototypeOf(storage)[interception];
}

function publishPageChange(window: Window, storage: Storage, key: string | null, value: string | null) {
    if (key?.startsWith(privatePrefix)) return;
    const area = tracking(storage)?.areas.get(storage);
    if (area) area.revision++;
    window.dispatchEvent(new CustomEvent(pageChange, { detail: { key, value } }));
}

/** Observe only subscribed page-local areas. Native receivers, exceptions and
 * private/session writes remain owned by the original methods. */
function trackPageStorage(window: Window, storage: Storage): () => void {
    const prototype = Object.getPrototypeOf(storage);
    let state = tracking(storage);
    if (!state) {
        state = { areas: new WeakMap(), subscribers: 0, originals: new WeakMap(), restore: () => undefined };
        try { Object.defineProperty(prototype, interception, { value: state }); }
        catch { return () => undefined; } // Frozen hosts retain explicit/native notification paths.
    }
    const shared = state;
    if (!shared.subscribers) {
        const installed: { name: typeof methods[number]; original: PropertyDescriptor; wrapper: (...args: unknown[]) => unknown }[] = [];
        shared.restore = () => {
            for (const { name, original, wrapper } of installed) {
                // Do not overwrite a later host replacement or fail if a host freezes us.
                if (Object.getOwnPropertyDescriptor(prototype, name)?.value === wrapper) {
                    try { Object.defineProperty(prototype, name, original); } catch { /* Now immutable. */ }
                }
            }
        };
        try {
            const originals = methods.map(name => Object.getOwnPropertyDescriptor(prototype, name));
            if (originals.some(d => !d || typeof d.value !== 'function' || (!d.writable && !d.configurable)))
                throw Error('Immutable storage methods');
            methods.forEach((name, index) => {
                const original = originals[index];
                if (!original) throw Error('Storage method unavailable');
                const wrapper = function(this: Storage, ...args: unknown[]) {
                    const area = shared.areas.get(this);
                    let current = false;
                    try { current = !!area && area.window.localStorage === this; } catch { /* Retained native receivers still work. */ }
                    if (!area || !current) return Reflect.apply(original.value, this, args);
                    // Match native DOMString conversion exactly once, including Symbol
                    // rejection. Missing required arguments still go to the native method.
                    const required = name === 'setItem' ? 2 : name === 'removeItem' ? 1 : 0;
                    if (args.length < required) return Reflect.apply(original.value, this, args);
                    const converted = args.slice();
                    for (let i = 0; i < required; i++) converted[i] = `${args[i]}`;
                    const revision = area.revision;
                    const result = Reflect.apply(original.value, this, converted);
                    // A host wrapper may delegate to an earlier CEM wrapper. Publish once.
                    if (area.revision === revision) publishPageChange(area.window, this,
                        name === 'clear' ? null : converted[0] as string,
                        name === 'setItem' ? converted[1] as string : null);
                    return result;
                };
                shared.originals.set(wrapper, original.value);
                Object.defineProperty(prototype, name, { ...original, value: wrapper });
                installed.push({ name, original, wrapper });
                if (prototype[name] !== wrapper) throw Error('Storage interception unavailable');
            });
        } catch { shared.restore(); } // Roll back a partial installation.
    }
    let area = shared.areas.get(storage);
    if (!area) { area = { window, subscribers: 0, revision: 0 }; shared.areas.set(storage, area); }
    area.subscribers++; shared.subscribers++;
    let active = true;
    return () => {
        if (!active) return;
        active = false;
        if (!--area.subscribers) shared.areas.delete(storage);
        if (!--shared.subscribers) shared.restore();
    };
}

function bindStorage(window: Window, backing: Storage, current: () => boolean, prefix: string): ResourceStorage {
    const changes = new EventTarget();
    function requireBinding() {
        if (!current()) throw Error('cem.application.storage-unavailable');
    }
    function write(key: string, value: string | null) {
        requireBinding();
        const physicalKey = prefix + key;
        if (prefix && backing.getItem(physicalKey) === value) return;
        const revision = tracking(backing)?.areas.get(backing)?.revision;
        if (value === null) backing.removeItem(physicalKey);
        else backing.setItem(physicalKey, value);
        if (prefix) changes.dispatchEvent(new CustomEvent('change', { detail: key }));
        else if (tracking(backing)?.areas.get(backing)?.revision === revision) publishPageChange(window, backing, key, value);
    }
    return Object.freeze({
        getItem(key: string) { requireBinding(); return backing.getItem(prefix + key); },
        setItem(key: string, value: string) { write(String(key), String(value)); },
        removeItem(key: string) { write(String(key), null); },
        subscribe(key: string, notify: () => void) {
            requireBinding();
            const physicalKey = prefix + key;
            const external = (event: StorageEvent) => {
                if (event.storageArea === backing && (event.key === null || event.key === physicalKey) && current()) notify();
            };
            const target = prefix ? changes : window;
            const type = prefix ? 'change' : pageChange;
            const local = (event: Event) => {
                const changed = prefix ? (event as CustomEvent<string>).detail : (event as CustomEvent).detail?.key;
                if ((changed == null || changed === key) && current()) notify();
            };
            const untrack = !prefix ? trackPageStorage(window, backing) : () => undefined;
            target.addEventListener(type, local);
            window.addEventListener('storage', external);
            return () => {
                target.removeEventListener(type, local);
                window.removeEventListener('storage', external);
                untrack();
            };
        },
        pinMethods() {
            // Subscription parking can remove/reinstall our own transparent wrappers.
            // Pin the backing implementation, while treating every host wrapper as new
            // authority (only functions installed by this registry may be unwrapped).
            const method = (name: 'getItem' | 'setItem' | 'removeItem') => {
                let value: (...args: never[]) => unknown = backing[name];
                const originals = tracking(backing)?.originals;
                for (let original = originals?.get(value); original; original = originals?.get(value)) value = original;
                return value;
            };
            const getItem = method('getItem'), setItem = method('setItem'), removeItem = method('removeItem');
            return () => current() && method('getItem') === getItem && method('setItem') === setItem && method('removeItem') === removeItem;
        },
    });
}

export function privateStorage(window: Window, kind: 'local' | 'session', namespace: string, live: () => boolean): ResourceStorage {
    const property = kind === 'local' ? 'localStorage' : 'sessionStorage';
    const area = window[property];
    if (!area) throw Error('cem.application.storage-unavailable');
    return bindStorage(window, area, () => live() && window[property] === area, privatePrefix + namespace + ':');
}

export function privateStorageOccupied(window: Window, kind: 'local' | 'session', namespace: string): boolean {
    const area = kind === 'local' ? window.localStorage : window.sessionStorage;
    const prefix = privatePrefix + namespace + ':';
    for (let index = 0; index < area.length; index++) if (area.key(index)?.startsWith(prefix)) return true;
    return false;
}

/** Only used for consumers outside an application. */
export function pageLocalStorage(window: Window | null): ResourceStorage | null {
    if (!window) return null;
    const area = window.localStorage;
    let binding = pageStores.get(area);
    if (!binding) {
        binding = bindStorage(window, area, () => window.localStorage === area, '');
        pageStores.set(area, binding);
    }
    return binding;
}
