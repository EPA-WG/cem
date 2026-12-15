import { isDomInstance } from './dom-realm.js';

interface ResetWitness { events: Event[] }
interface ResetObservation {
    documents: WeakSet<Document>;
    active: WeakMap<HTMLFormElement, Set<ResetWitness>>;
    latest: WeakMap<HTMLFormElement, Event>;
}
const KEY = Symbol.for('cem.native-form-reset-observation.v1');
const realm = globalThis as typeof globalThis & { [KEY]?: ResetObservation };
const observation = realm[KEY] ??= { documents: new WeakSet(), active: new WeakMap(), latest: new WeakMap() };

/** Observe facts only, without changing controls or canceling browser behavior. */
export function observeNativeFormResets(document: Document): void {
    if (observation.documents.has(document)) return;
    observation.documents.add(document);
    document.addEventListener('reset', event => {
        const form = event.target;
        if (!event.isTrusted || !isDomInstance(form, 'HTMLFormElement')) return;
        observation.latest.set(form, event);
        for (const witness of observation.active.get(form) ?? []) witness.events.push(event);
    }, true);
}

export function currentNativeFormReset(form: HTMLFormElement | null): Event | undefined {
    const event = form && observation.latest.get(form);
    return event && event.eventPhase !== Event.NONE ? event : undefined;
}

/** Native getters only: an authored `.form` getter is not a reset receipt. */
export function nativeFormOwner(element: Element): HTMLFormElement | null {
    if (isDomInstance(element, 'HTMLFormElement')) return element;
    for (const name of ['HTMLInputElement', 'HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLButtonElement'] as const) {
        if (isDomInstance(element, name)) {
            const prototype = element.ownerDocument.defaultView![name].prototype;
            return Object.getOwnPropertyDescriptor(prototype, 'form')!.get!.call(element) as HTMLFormElement | null;
        }
    }
    return null;
}

/** A synthetic reset event does not prove that native controls were reset. */
export function captureFormReset(form: HTMLFormElement | null) {
    const witness: ResetWitness = { events: [] };
    let released = false, resetEvent: Event | undefined;
    if (form) {
        observeNativeFormResets(form.ownerDocument);
        let active = observation.active.get(form);
        if (!active) { active = new Set(); observation.active.set(form, active); }
        active.add(witness);
        const dispatching = observation.latest.get(form);
        // A nested change captured during reset is also older than its default action.
        if (dispatching && dispatching.eventPhase !== Event.NONE) {
            resetEvent = dispatching; witness.events.push(dispatching);
        }
    }
    return {
        resetEvent,
        current: () => !released && !witness.events.some(event => event.eventPhase === Event.NONE && !event.defaultPrevented),
        release: () => { released = true; if (form) observation.active.get(form)?.delete(witness); witness.events.length = 0; },
    };
}

interface PendingReset {
    event: Event;
    sequence: number;
    keys: readonly string[];
    current(): boolean;
    publish(keys: readonly string[]): void;
    release(): void;
}
interface WriteStamp { sequence: number; resetEvent?: Event; reset?: PendingReset }
/** Cancelable proposals reserve order without superseding an earlier valid edit. */
export class FormResetPublications {
    onStop?: () => void;
    private sequence = 0;
    private readonly latest = new Map<string, WriteStamp>();
    private pending: PendingReset[] = [];
    get hasPending(): boolean { return this.pending.length > 0; }
    observe(keys: readonly string[]): WriteStamp {
        const stamp = { sequence: ++this.sequence };
        for (const key of keys) this.latest.set(key, stamp);
        return stamp;
    }
    defer(event: Event, keys: readonly string[], current: () => boolean, publish: (keys: readonly string[]) => void, release: () => void): void {
        this.pending.push({ event, sequence: ++this.sequence, keys, current, publish, release });
    }
    flush(): void {
        const pending = this.pending; this.pending = [];
        const completedStamps = new Set(this.latest.values());
        try {
            const admitted = pending.filter(item => item.current());
            for (const item of admitted) for (const key of item.keys) {
                const latest = this.latest.get(key);
                // A nested capture precedes this native reset's default action.
                // An edit after reset() returns has no such receipt and stays newer.
                if (item.sequence > (latest?.sequence ?? 0) || latest?.resetEvent === item.event)
                    this.latest.set(key, { sequence: Math.max(item.sequence, latest?.sequence ?? 0), reset: item });
            }
            for (const stamp of this.latest.values()) completedStamps.add(stamp);
            for (const item of admitted) {
                const keys = item.keys.filter(key => this.latest.get(key)?.reset === item);
                if (keys.length && item.current()) item.publish(keys);
            }
        } finally {
            for (const item of pending) item.release();
            for (const stamp of completedStamps) { delete stamp.reset; delete stamp.resetEvent; }
        }
    }
    stop(): void {
        for (const item of this.pending) item.release(); this.pending = []; this.latest.clear();
        this.onStop?.(); this.onStop = undefined;
    }
}
