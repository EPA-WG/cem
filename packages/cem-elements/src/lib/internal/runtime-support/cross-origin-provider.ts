const protocol = 'cem.provider.v1';
const timeout = 10_000;
const limit = 16;

export type ProviderOperation = (args: unknown[], id: number) => unknown;
export type ProviderCall = (method: string, ...args: unknown[]) => Promise<unknown>;
type Endpoint = { call: ProviderCall; signal: AbortSignal; dispose(): void };

const retired = () => new DOMException('Cross-origin provider connection closed', 'InvalidStateError');
const denied = () => new DOMException('Cross-origin provider request denied', 'NotAllowedError');

export function providerOrigin(value: string): string {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== value) throw new TypeError('Expected an exact HTTP(S) origin');
    return value;
}

/** Bound the admitted structured-clone subset and reject handles, cycles and unbounded replies. */
function wire(value: unknown): boolean {
    let bytes = 262_144, entries = 4096;
    function visit(item: unknown, depth: number): boolean {
        if (--entries < 0 || depth > 16) return false;
        if (typeof item === 'string') return (bytes -= item.length * 2) >= 0;
        if (item == null || ['number', 'boolean', 'bigint'].includes(typeof item)) return true;
        if (typeof item !== 'object') return false;
        if (item instanceof Date) return true;
        if (item instanceof ArrayBuffer) return (bytes -= item.byteLength) >= 0;
        if (ArrayBuffer.isView(item)) return item.buffer instanceof ArrayBuffer && (bytes -= item.buffer.byteLength) >= 0;
        if (Array.isArray(item) ? item.length > entries : ![Object.prototype, null].includes(Object.getPrototypeOf(item))) return false;
        for (const key of Object.keys(item)) {
            if (!visit(key, depth + 1) || !visit((item as Record<string, unknown>)[key], depth + 1)) return false;
        }
        return true;
    }
    return visit(value, 0);
}

const publicErrors = ['NotAllowedError', 'InvalidStateError', 'ConstraintError', 'AbortError', 'TypeError', 'OperationError',
    'DataError', 'QuotaExceededError'];
const errorName = (cause: unknown) => cause instanceof Error && publicErrors.includes(cause.name) ? cause.name : 'OperationError';

export interface ProviderAddress {
    readonly api: 'named-store' | 'indexed-db';
    readonly recipient: string;
    readonly scope: string;
}

function matchesAddress(data: unknown, address: ProviderAddress): data is ProviderAddress & { phase?: string; nonce?: string; filters?: unknown } {
    const message = data as Partial<ProviderAddress> & { type?: string } | null;
    return message?.type === protocol && message.api === address.api && message.recipient === address.recipient && message.scope === address.scope;
}

const offers = new WeakMap<HTMLIFrameElement, Map<string, () => void>>();

export function offerProvider(frame: HTMLIFrameElement, origin: string, address: ProviderAddress, current: () => boolean,
    prepare: (signal: AbortSignal, emit: (id: number, value: unknown) => void, filters: unknown) => ReadonlyMap<string, ProviderOperation>,
    ancestor?: AbortSignal): { revoke(): void } {
    const view = frame.ownerDocument.defaultView!;
    const source = frame.contentWindow!;
    const nonce = crypto.getRandomValues(new Uint32Array(4)).join('.');
    const invite = () => source.postMessage({ type: protocol, phase: 'available', ...address, nonce }, origin);
    const key = JSON.stringify([address.api, address.scope]);
    const frameOffers = offers.get(frame) ?? new Map();
    offers.set(frame, frameOffers);
    const lifetime = new AbortController();
    let port: MessagePort | undefined;
    const invalidated = (records: MutationRecord[]) => records.some(record => record.type === 'attributes' ||
        Array.from(record.removedNodes).some(node => node.contains(frame)));
    const live = () => !lifetime.signal.aborted && !ancestor?.aborted && source === frame.contentWindow
        && !invalidated(observer.takeRecords()) && current();
    const stop = () => {
        if (lifetime.signal.aborted) return;
        lifetime.abort();
        if (frameOffers.get(key) === stop) frameOffers.delete(key);
        view.removeEventListener('message', hello);
        view.removeEventListener('pagehide', stop);
        frame.removeEventListener('load', stop);
        ancestor?.removeEventListener('abort', stop);
        observer.disconnect();
        port?.postMessage({ type: 'closed' });
        port?.close();
    };
    const observer = new MutationObserver(records => {
        if (!live() || invalidated(records)) stop();
    });
    const hello = (event: MessageEvent) => {
        const data = event.data;
        if (event.source !== source || event.origin !== origin || !matchesAddress(data, address)) return;
        if (!live()) { stop(); return; }
        if (data.phase === 'discover' && !event.ports.length) { invite(); return; }
        if (data.phase !== 'connect' || data.nonce !== nonce || event.ports.length !== 1) return;
        view.removeEventListener('message', hello);
        port = event.ports[0];
        const send = (message: object) => {
            if (live()) port!.postMessage(message);
            else stop();
        };
        let methods: ReadonlyMap<string, ProviderOperation>;
        try {
            if (!wire(data.filters)) throw denied();
            methods = prepare(lifetime.signal, (id, value) => {
                if (wire(value)) send({ type: 'change', id, value });
                else stop();
            }, data.filters);
        } catch { stop(); return; }
        let sequence = 0, waiting = 0, queue = Promise.resolve();
        port.onmessageerror = stop;
        port.onmessage = ({ data: request, ports }) => {
            if (request?.type === 'closed') { stop(); return; }
            if (!live() || ports.length || request?.type !== 'call' || !Number.isSafeInteger(request.id)
                || request.id <= sequence || typeof request.method !== 'string' || !Array.isArray(request.args)
                || !wire(request.args) || waiting >= limit) { stop(); return; }
            const { id, method, args } = request;
            sequence = id;
            waiting++;
            queue = queue.then(async () => {
                if (!live()) { stop(); return; }
                try {
                    const run = methods.get(method);
                    if (!run) throw denied();
                    const value = await run(args, id);
                    if (!wire(value)) throw new DOMException('Provider reply exceeds transport limits', 'OperationError');
                    send({ type: 'reply', id, value });
                } catch (cause) { send({ type: 'reply', id, error: errorName(cause) }); }
            }).finally(() => { waiting--; });
        };
        send({ type: 'ready' });
    };
    frameOffers.get(key)?.();
    frameOffers.set(key, stop);
    observer.observe(frame.ownerDocument, { childList: true, subtree: true });
    observer.observe(frame, { attributes: true, attributeFilter: ['src', 'srcdoc', 'sandbox'] });
    frame.addEventListener('load', stop);
    view.addEventListener('pagehide', stop);
    view.addEventListener('message', hello);
    ancestor?.addEventListener('abort', stop, { once: true });
    invite();
    return Object.freeze({ revoke: stop });
}

export async function connectProvider(view: Window, parentOrigin: string, address: ProviderAddress, filters: unknown,
    changed: (id: number, value: unknown) => void, current: () => boolean, signal?: AbortSignal): Promise<Endpoint> {
    signal?.throwIfAborted();
    if (!wire(filters)) throw new TypeError('Provider filter exceeds transport limits');
    const channel = new MessageChannel(), port = channel.port1;
    const pending = new Map<number, { resolve(value: unknown): void; reject(cause: unknown): void; timer: number }>();
    const lifetime = new AbortController();
    const boundary = view.document.getElementById(address.recipient);
    const observer = new MutationObserver(records => {
        if (!current() || records.some(record => record.target === boundary && record.type === 'attributes' ||
            Array.from(record.removedNodes).some(node => node.contains(boundary)))) stop();
    });
    let id = 0, ready = false;
    let resolveReady!: () => void, rejectReady!: (cause: unknown) => void;
    const connected = new Promise<void>((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
    const readyTimer = view.setTimeout(() => stop(), timeout);
    const stop = (notify = true) => {
        if (lifetime.signal.aborted) return;
        lifetime.abort();
        observer.disconnect();
        view.clearTimeout(readyTimer);
        view.removeEventListener('pagehide', dispose);
        view.removeEventListener('message', offered);
        signal?.removeEventListener('abort', dispose);
        if (notify) port.postMessage({ type: 'closed' });
        port.close();
        rejectReady(retired());
        for (const entry of pending.values()) {
            view.clearTimeout(entry.timer);
            entry.reject(retired());
        }
        pending.clear();
    };
    const dispose = () => stop();
    const offered = (event: MessageEvent) => {
        if (event.source !== view.parent || event.origin !== parentOrigin || event.ports.length ||
            !matchesAddress(event.data, address) || event.data.phase !== 'available' || typeof event.data.nonce !== 'string') return;
        if (!current()) { stop(); return; }
        view.removeEventListener('message', offered);
        try {
            view.parent.postMessage({ type: protocol, phase: 'connect', ...address, nonce: event.data.nonce, filters },
                parentOrigin, [channel.port2]);
        } catch { stop(); }
    };
    observer.observe(view.document, { subtree: true, childList: true, attributes: true, attributeFilter: ['id'] });
    view.addEventListener('pagehide', dispose);
    signal?.addEventListener('abort', dispose, { once: true });
    port.onmessageerror = dispose;
    port.onmessage = ({ data }) => {
        if (!current()) { stop(); return; }
        if (data?.type === 'closed') { stop(false); return; }
        if (!ready && data?.type === 'ready') { ready = true; view.clearTimeout(readyTimer); resolveReady(); return; }
        if (ready && data?.type === 'change') { changed(data.id, data.value); return; }
        if (!ready || data?.type !== 'reply') { stop(); return; }
        const entry = pending.get(data.id);
        if (!entry) return;
        pending.delete(data.id);
        view.clearTimeout(entry.timer);
        if (publicErrors.includes(data.error)) entry.reject(new DOMException('Cross-origin provider request failed', data.error));
        else entry.resolve(data.value);
    };
    view.addEventListener('message', offered);
    try { view.parent.postMessage({ type: protocol, phase: 'discover', ...address }, parentOrigin); }
    catch { stop(); }
    await connected;
    return { signal: lifetime.signal, dispose, call: async (method, ...args) => {
        if (!current()) stop();
        if (lifetime.signal.aborted) throw retired();
        if (pending.size >= limit || !wire(args)) throw new TypeError('Provider request exceeds transport limits');
        const requestId = ++id;
        return new Promise((resolve, reject) => {
            const timer = view.setTimeout(dispose, timeout);
            pending.set(requestId, { resolve, reject, timer });
            try { port.postMessage({ type: 'call', id: requestId, method, args }); }
            catch (cause) { view.clearTimeout(timer); pending.delete(requestId); reject(cause); }
        });
    } };
}
