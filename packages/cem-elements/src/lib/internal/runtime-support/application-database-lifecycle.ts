export interface DatabaseGeneration {
    readonly id: string;
    readonly version: number;
}

type State = DatabaseGeneration & (
    { readonly phase: 'active' | 'retired' | 'deleting' } |
    { readonly phase: 'upgrading'; readonly schema: string }
);

function unavailable(): never {
    throw new DOMException('Application database generation unavailable', 'NotAllowedError');
}

/** A durable generation record and origin-wide lock for exactly one physical database. */
export function databaseLifecycle(host: Window, name: string) {
    const locks = host.navigator.locks;
    if (!locks) unavailable();
    const storage = host.localStorage, slot = 'cem.application.database-generation/1:' + name;
    function read(): State | undefined {
        const text = storage.getItem(slot);
        if (text === null) return;
        const state = JSON.parse(text) as State;
        if (typeof state.id !== 'string' || !Number.isSafeInteger(state.version) || state.version < 1 ||
            !['active', 'retired', 'deleting', 'upgrading'].includes(state.phase) ||
            (state.phase === 'upgrading' && typeof state.schema !== 'string')) unavailable();
        return state;
    }
    function write(state: State) { storage.setItem(slot, JSON.stringify(state)); }
    const exclusive = <T>(task: () => T | Promise<T>) => locks.request(slot, { mode: 'exclusive' }, task);
    function initialize() {
        const existing = read();
        if (existing) return existing;
        const state = { id: crypto.randomUUID(), version: 1, phase: 'active' } as const;
        write(state);
        return state;
    }
    return {
        admit(current: () => boolean) {
            // Capture an existing generation synchronously so a queued grant cannot adopt a replacement.
            const existing = read();
            const admitted = existing ? Promise.resolve(existing) : exclusive(() => {
                if (!current()) unavailable();
                return initialize();
            });
            let generation: DatabaseGeneration | undefined = existing?.phase === 'active' ? existing : undefined;
            let settled = false;
            const ready = admitted.then(state => {
                if (state.phase !== 'active' || !current()) unavailable();
                generation = state;
                return state;
            }).finally(() => { settled = true; });
            void ready.catch(() => {}); // Admission failure becomes visible when the handle is used.
            function live() {
                if (!generation || !current()) return false;
                try { const state = read(); return state?.phase === 'active' && state.id === generation.id; }
                catch { return false; }
            }
            return {
                live,
                canDelegate: () => current() && (existing || generation || settled ? live() : true),
                async run<T>(task: (generation: DatabaseGeneration) => Promise<T>) {
                    const bound = await ready;
                    return locks.request(slot, { mode: 'shared' }, () => {
                        if (!live()) unavailable();
                        return task(bound);
                    });
                },
            };
        },
        maintenanceGeneration: () => read()?.id,
        upgrade(current: () => boolean, expected: string | undefined, schema: string, perform: (version: number) => Promise<void>) {
            return exclusive(async () => {
                if (!current() || read()?.id !== expected) unavailable();
                const prior = initialize();
                if (prior.phase === 'deleting') unavailable();
                if (prior.phase === 'upgrading' && prior.schema !== schema) unavailable();
                const state = prior.phase === 'upgrading' ? prior : {
                    id: crypto.randomUUID(), version: prior.phase === 'retired' ? 1 : prior.version + 1,
                    phase: 'upgrading', schema,
                } as const;
                if (!Number.isSafeInteger(state.version)) unavailable();
                write(state);
                try { await perform(state.version); }
                catch (error) {
                    // Only a native, observed rollback permits the previous version to reopen.
                    if (error instanceof DatabaseUpgradeAborted && prior.phase !== 'upgrading')
                        write({ id: state.id, version: prior.version, phase: prior.phase });
                    throw error;
                }
                write({ id: state.id, version: state.version, phase: 'active' });
            });
        },
        remove(current: () => boolean, expected: string | undefined, perform: () => Promise<void>) {
            return exclusive(async () => {
                if (!current()) unavailable();
                const prior = read();
                if (prior?.id !== expected) unavailable();
                if (prior?.phase === 'retired') return;
                const state = { id: crypto.randomUUID(), version: prior?.version ?? 1, phase: 'deleting' } as const;
                write(state);
                await perform();
                write({ ...state, phase: 'retired' });
            });
        },
    };
}

export class DatabaseUpgradeAborted extends Error {
    constructor() { super('Application database schema upgrade rolled back'); }
}

export type DatabaseAdmission = ReturnType<ReturnType<typeof databaseLifecycle>['admit']>;
