import { captureFormReset, observeNativeFormResets } from './form-reset-publication.js';
import { isDomInstance } from './dom-realm.js';
import type { CemValueArtifactLimits } from './native-values.js';

interface SelectionProvider { read(): readonly string[]; current(): boolean; form?(): HTMLFormElement | null }
// Same-realm source and packaged capabilities share transient identity, not authored properties.
const KEY = Symbol.for('cem.native-selection-providers.v1');
const realm = globalThis as typeof globalThis & { [KEY]?: WeakMap<HTMLElement, SelectionProvider> };
const providers = realm[KEY] ??= new WeakMap<HTMLElement, SelectionProvider>();
export function registerNativeSelectionProvider(host: HTMLElement, provider: SelectionProvider): () => void {
    observeNativeFormResets(host.ownerDocument);
    providers.set(host, provider);
    return () => { if (providers.get(host) === provider) providers.delete(host); };
}
export interface CapturedNativeStrings { scalar: string; units: Uint16Array; lengths: Uint32Array; current(): boolean; release(): void; resetEvent?: Event }
/** Synchronous control-value boundary. Never inspect an arbitrary selectedValues getter. */
export function captureNativeSelectedStrings(target: Element, limits: CemValueArtifactLimits): CapturedNativeStrings {
    let values: readonly string[], current: () => boolean, formOwner: () => HTMLFormElement | null;
    if (isDomInstance(target, 'HTMLSelectElement')) {
        const prototype = target.ownerDocument.defaultView!.HTMLSelectElement.prototype;
        const multiple = Object.getOwnPropertyDescriptor(prototype, 'multiple')!.get!;
        if (!multiple.call(target)) throw Error('Typed selection requires a multiple select');
        const selected = Object.getOwnPropertyDescriptor(prototype, 'selectedOptions')!.get!.call(target) as HTMLCollectionOf<HTMLOptionElement>;
        if (selected.length >= limits.maxValues) throw Error('Native CEM string capture count limit exceeded');
        const value = Object.getOwnPropertyDescriptor(target.ownerDocument.defaultView!.HTMLOptionElement.prototype, 'value')!.get!;
        values = Array.from(selected, option => value.call(option) as string);
        current = () => !!multiple.call(target);
        const form = Object.getOwnPropertyDescriptor(prototype, 'form')!.get!;
        formOwner = () => form.call(target) as HTMLFormElement | null;
    } else {
        const provider = isDomInstance(target, 'HTMLElement') ? providers.get(target) : undefined;
        if (!provider?.current()) throw Error('Typed selection requires an admitted multiple choice-select');
        values = provider.read();
        current = () => providers.get(target as HTMLElement) === provider && provider.current();
        formOwner = () => provider.form?.() ?? null;
    }
    if (values.length >= limits.maxValues) throw Error('Native CEM string capture count limit exceeded');
    let size = 0;
    for (const value of values) {
        if (typeof value !== 'string') throw Error('Native CEM string capture requires strings');
        size += value.length;
        if (size > limits.maxBytes / 2) throw Error('Native CEM string capture input limit exceeded');
    }
    const units = new Uint16Array(size), lengths = new Uint32Array(values.length);
    let offset = 0;
    values.forEach((value, index) => {
        lengths[index] = value.length;
        for (let i = 0; i < value.length; i++) units[offset++] = value.charCodeAt(i);
    });
    const form = formOwner(), reset = captureFormReset(form);
    return { scalar: values[0] ?? '', units, lengths, resetEvent: reset.resetEvent,
        current: () => current() && formOwner() === form && reset.current(), release: reset.release };
}

/** An event keeps its original connection even if a detached node is reinserted. */
export function captureConnection(elements: Element[], bindingSignal: AbortSignal) {
    const abort = new AbortController();
    const ancestors = new Set<Node>();
    for (const element of elements) for (let node: Node | null = element; node; node = node.parentNode) ancestors.add(node);
    const inspect = (records: MutationRecord[]) => {
        if (records.some(record => [...record.removedNodes].some(node => ancestors.has(node)))) abort.abort();
    };
    const observer = new MutationObserver(inspect);
    for (const doc of new Set(elements.map(element => element.ownerDocument))) observer.observe(doc, { childList: true, subtree: true });
    const stop = () => abort.abort();
    bindingSignal.addEventListener('abort', stop, { once: true });
    if (bindingSignal.aborted) stop();
    return {
        signal: abort.signal,
        current() { inspect(observer.takeRecords()); return !abort.signal.aborted && elements.every(element => element.isConnected); },
        release() { abort.abort(); observer.disconnect(); bindingSignal.removeEventListener('abort', stop); },
    };
}

/** Latest observed event owns each slice, independent of conversion completion order. */
export class OrderedNativeSliceCaptures {
    onStop?: () => void;
    private readonly latest = new Map<string, object>();
    private readonly jobs = new Set<Promise<void>>();
    private readonly ready = new Map<object, () => void>();
    private readonly releases = new Map<object, () => void>();
    private readonly revisions = new Map<string, number>();
    get pending(): boolean { return this.jobs.size > 0 || this.ready.size > 0; }
    publication = 0;
    revision(name: string, published: number): number {
        const next = Math.max(this.revisions.get(name) ?? 0, published) + 1;
        this.revisions.set(name, next); return next;
    }
    private readonly abort = new AbortController();
    supersede(names: readonly string[]): object {
        const stamp = {};
        for (const name of names) this.latest.set(name, stamp);
        const retained = new Set(this.latest.values());
        for (const prior of this.releases.keys()) if (!retained.has(prior)) { this.ready.delete(prior); this.release(prior); }
        return stamp;
    }
    submit<T>(names: readonly string[], convert: () => Promise<T>, current: () => boolean,
        publish: (names: string[], value: T) => void, fail: (error: unknown) => void, signal: AbortSignal, cleanup: () => void = () => {}): void {
        const stamp = this.supersede(names);
        this.releases.set(stamp, cleanup);
        const active = () => !this.abort.signal.aborted && !signal.aborted && current();
        const owned = () => names.filter(name => this.latest.get(name) === stamp);
        let release!: () => void;
        const canceled = new Promise<void>(resolve => { release = resolve; });
        this.abort.signal.addEventListener('abort', release, { once: true });
        signal.addEventListener('abort', release, { once: true });
        let conversion: Promise<T>;
        try { conversion = convert(); } catch (error) { conversion = Promise.reject(error); }
        // Conversion may finish between event listeners. Publication belongs to
        // the owner's render task, after the complete burst is known.
        const result = conversion.then(value => {
            if (active() && owned().length) this.ready.set(stamp, () => {
                if (active() && owned().length) { publish(owned(), value); this.publication++; }
            });
        }, error => {
            if (active() && owned().length) this.ready.set(stamp, () => { if (active() && owned().length) fail(error); });
        });
        const job = Promise.race([result, canceled]).finally(() => {
            this.jobs.delete(job);
            this.abort.signal.removeEventListener('abort', release);
            signal.removeEventListener('abort', release);
            if (!this.ready.has(stamp)) this.release(stamp);
        });
        this.jobs.add(job);
        if (this.abort.signal.aborted || signal.aborted) release();
    }
    private release(stamp: object): void {
        const release = this.releases.get(stamp); this.releases.delete(stamp); release?.();
    }
    async settled(): Promise<void> {
        do {
            while (this.jobs.size) await Promise.all(this.jobs);
            const ready = [...this.ready.entries()]; this.ready.clear();
            for (const [stamp, publish] of ready) { try { publish(); } finally { this.release(stamp); } }
        } while (this.jobs.size || this.ready.size);
    }
    stop(): void {
        if (this.abort.signal.aborted) return;
        this.abort.abort(); this.latest.clear(); this.ready.clear(); this.revisions.clear();
        for (const stamp of this.releases.keys()) this.release(stamp);
        this.onStop?.(); this.onStop = undefined;
    }
}
