import type { CemLocalizedView } from './application-localization.js';
import type { applicationResources } from './application-resources.js';

type Owner = NonNullable<ReturnType<typeof applicationResources>>;
export interface LocaleCommandPublication {
    readonly generation: number;
    readonly view: CemLocalizedView;
    readonly signal: AbortSignal;
    readonly restoring: boolean;
}
export interface LocaleCommandParticipant {
    /** Validate and capture all local projections before any are changed. */
    prepare(publication: LocaleCommandPublication): () => void | Promise<void>;
    changed(): void;
}
type Participant = { projection: LocaleCommandParticipant; lifetime: AbortController };

const localeSlot = Symbol.for('cem.application.command-locale.v1');
const localeWatchers = Symbol.for('cem.application.command-locale-watchers.v1');
type LocalizedOwner = Owner & { [localeSlot]?: CommandLocalePublication; [localeWatchers]?: Set<() => void> };

export function watchCommandLocaleAvailability(owner: LocalizedOwner, changed: () => void): () => void {
    const watchers = owner[localeWatchers] ??= new Set();
    watchers.add(changed);
    return () => { watchers.delete(changed); };
}

export function commandLocalePublication(owner: LocalizedOwner) {
    return owner[localeSlot] ??= new CommandLocalePublication(() => { for (const changed of owner[localeWatchers] ?? []) changed(); });
}

export function commandLocaleAvailable(owner: LocalizedOwner, epoch?: AbortSignal) {
    return owner[localeSlot]?.available(epoch) ?? true;
}

export function commandLocaleLifecycleChanged(owner: LocalizedOwner) {
    const publication = owner[localeSlot];
    publication?.fence();
    publication?.onJoin?.();
}

export class CommandLocalePublication {
    private admitted?: { current(): boolean; epoch: AbortSignal };
    private participants = new Set<Participant>();
    onJoin?: () => void;

    constructor(private readonly availabilityChanged?: () => void) {}

    available(epoch?: AbortSignal) { return !!this.admitted && (!epoch || this.admitted.epoch === epoch) && this.admitted.current(); }

    register(projection: LocaleCommandParticipant) {
        const entry = { projection, lifetime: new AbortController() };
        this.participants.add(entry);
        this.fence();
        this.onJoin?.();
        return () => {
            this.participants.delete(entry);
            entry.lifetime.abort();
        };
    }

    fence() { this.admitted = undefined; this.notify(); }
    commit(current: () => boolean, epoch: AbortSignal) { this.admitted = { current, epoch }; this.notify(); }
    notify() {
        for (const { projection } of this.participants) projection.changed();
        this.availabilityChanged?.();
    }

    prepare(publication: LocaleCommandPublication) {
        const plans = Array.from(this.participants, entry => {
            const signal = AbortSignal.any([publication.signal, entry.lifetime.signal]);
            return { entry, signal, apply: entry.projection.prepare({ ...publication, signal }) };
        });
        return () => Promise.all(plans.map(({ entry, signal, apply }) => {
            if (signal.aborted) return;
            // Retirement and supersession stop waiting for an old native callback.
            return new Promise<void>((resolve, reject) => {
                const settled = (error?: unknown) => {
                    clearTimeout(timer);
                    signal.removeEventListener('abort', retired);
                    if (error !== undefined && !entry.lifetime.signal.aborted) reject(error);
                    else resolve();
                };
                const retired = () => settled();
                const timer = setTimeout(() => settled(Error('cem.locale.acknowledgment')), 10_000);
                signal.addEventListener('abort', retired, { once: true });
                try { Promise.resolve(apply()).then(() => settled(), error => settled(error ?? Error('cem.locale.acknowledgment'))); }
                catch (error) { settled(error ?? Error('cem.locale.acknowledgment')); }
            });
        })).then(() => undefined);
    }
}
