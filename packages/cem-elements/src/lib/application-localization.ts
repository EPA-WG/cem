import { commandLocalePublication } from './command-locale-publication.js';
import { isCemParameterElement } from './command-parameters.js';
import { applicationResources } from './application-resources.js';
import { applicationCommandAdmission, type CemCommandAdmission } from './application-command-manager.js';
import initializeNativeRuntime, { disposeResourceCatalogV1, importResourceCatalogV1, projectResourceMessageV1,
    validateResourceTranslationV1 } from './internal/runtime-support/native-runtime.js';

type Direction = 'ltr' | 'rtl';
type MessageArguments = Readonly<Record<string, string | number>>;
const formats = ['text/cem-ml', 'application/json', 'application/yaml', 'text/csv'];
const mappingFields = ['key', 'text', 'args', 'kind', 'selector', 'case'];
const safeTextTargets = ['a', 'button', 'caption', 'dd', 'div', 'dt', 'figcaption', 'h1', 'h2', 'h3', 'h4', 'h5',
    'h6', 'label', 'legend', 'li', 'option', 'p', 'small', 'span', 'td', 'th'];
const fail = (code: string) => Error('cem.locale.' + code);
const localization = Symbol.for('cem.application.localization.v1');
type LocalizedRoot = Element & { [localization]?: () => void };

export interface CemLocalizationSource {
    readonly lang: string;
    readonly src: string;
    readonly type: string;
}

export interface CemLocalizationOptions {
    /** The owning host resolves only admitted source references. No ambient fetch fallback. */
    load(source: CemLocalizationSource, signal: AbortSignal): Promise<{ bytes: Uint8Array; sourceUri: string }>;
    /** Resolves once the host has adopted the canonical server-rendered controls. */
    hydration?: Promise<void>;
    environment?(): readonly string[];
    override?(): string | undefined;
    admission?: Pick<CemCommandAdmission, 'running' | 'epoch'>;
    subscribe?(change: () => void): () => void;
    onError?(code: string): void;
}

export interface CemLocalizedMessage {
    readonly text: string;
    readonly accessibleText: string;
    readonly lang: string;
    readonly dir: Direction;
    readonly formatLocale: string;
    readonly sourceUri: string;
    readonly sourceKey: string | null;
    readonly line: number | null;
}

interface MessageProjection {
    text: string;
    signature: { args: Record<string, 'string' | 'number'>; kind: 'text' | 'cardinal' | 'ordinal' | 'select'; selector: string | null };
    sourceUri: string;
    sourceKey: string | null;
    line: number | null;
}

interface Catalog extends CemLocalizationSource {
    dir: Direction;
    fallback: string;
    columns: Record<string, string>;
}
interface Manifest {
    declaration: Element;
    fallback: string;
    catalogs: Map<string, Catalog>;
}

function canonical(value: string): string {
    try { return Intl.getCanonicalLocales(value)[0] ?? ''; }
    catch { return ''; }
}
function language(value: string) {
    // Unicode extensions are formatter preferences and are not catalog identities.
    const locale = canonical(value);
    return locale && new Intl.Locale(locale).baseName;
}
function manifest(root: Element): Manifest {
    const declarations = Array.from(root.children).filter(element => element.localName === 'cem-localization');
    if (declarations.length !== 1) throw fail('manifest');
    const declaration = declarations[0];
    const fallback = language(declaration.getAttribute('default-lang') ?? '');
    if (declaration.getAttribute('version') !== '1' || !fallback) throw fail('manifest');
    const catalogs = new Map<string, Catalog>();
    for (const element of declaration.children) {
        const lang = language(element.getAttribute('lang') ?? '');
        const src = element.getAttribute('src');
        const type = element.getAttribute('type');
        const dir = element.getAttribute('dir') ?? 'ltr';
        const parent = element.getAttribute('fallback');
        if (element.localName !== 'catalog' || element.childElementCount || !lang || catalogs.has(lang) || !src ||
            !type || !formats.includes(type) || (dir !== 'ltr' && dir !== 'rtl') || (parent !== null && (!language(parent) || lang === fallback)))
            throw fail('manifest');
        const columns = Object.fromEntries(mappingFields.flatMap(field => {
            const column = element.getAttribute('column-' + field);
            return column === null ? [] : [[field, column]];
        }));
        if (type === 'text/csv' ? !columns.key || !columns.text : Object.keys(columns).length > 0) throw fail('manifest');
        catalogs.set(lang, { lang, src, type, dir, columns, fallback: parent === null ? fallback : language(parent) });
    }
    if (!catalogs.has(fallback) || catalogs.size > 64) throw fail('manifest');
    for (const catalog of catalogs.values()) {
        const visited = new Set<string>();
        for (let lang = catalog.lang; lang !== fallback;) {
            const entry = catalogs.get(lang);
            if (!entry || visited.has(lang)) throw fail('fallback-chain');
            visited.add(lang);
            lang = entry.fallback;
        }
    }
    return { declaration, fallback, catalogs };
}

function negotiate(catalogs: Manifest, requests: readonly string[]) {
    for (const request of requests) {
        for (let tag = language(request); tag;) {
            if (catalogs.catalogs.has(tag)) return tag;
            const cut = tag.lastIndexOf('-');
            if (cut < 0) break;
            tag = tag.slice(0, cut);
        }
    }
    return catalogs.fallback;
}

function selectedMessage(handles: ReadonlyMap<Catalog, number>, key: string,
    values: (args: MessageProjection['signature']['args']) => MessageArguments, explicitFormat: string): CemLocalizedMessage | undefined {
    for (const [catalog, id] of handles) {
        function project(branch: string): MessageProjection | null {
            return JSON.parse(projectResourceMessageV1(id, key, branch)) as MessageProjection | null;
        }
        const base = project('other');
        if (!base) continue;
        const { kind, selector, args } = base.signature;
        const parameters = values(args);
        if (Object.keys(parameters).length !== Object.keys(args).length || Object.entries(args).some(([name, type]) =>
            !Object.hasOwn(parameters, name) || typeof parameters[name] !== type ||
            (type === 'number' && !Number.isFinite(parameters[name])))) throw fail('arguments');
        const selected = selector ? parameters[selector] : undefined;
        const branch = typeof selected === 'number' ? new Intl.PluralRules(catalog.lang, { type: kind === 'ordinal' ? 'ordinal' : 'cardinal' }).select(selected) : selected;
        const message = branch && branch !== 'other' ? project(branch)! : base;
        const formatLocale = explicitFormat || catalog.lang;
        const format = (locale: string) => message.text.replace(/\[\[([a-zA-Z][a-zA-Z0-9._-]*)\]\]/g, (_token, name: string) => {
            const value = parameters[name];
            return typeof value === 'number' ? new Intl.NumberFormat(locale).format(value) : value;
        });
        return Object.freeze({ text: format(formatLocale), accessibleText: format(catalog.lang), lang: catalog.lang,
            dir: catalog.dir, formatLocale, sourceUri: message.sourceUri, sourceKey: message.sourceKey, line: message.line });
    }
    return undefined;
}

function targetArguments(target: Element, types: MessageProjection['signature']['args']): MessageArguments {
    return Object.fromEntries(Array.from(target.attributes).filter(attr => attr.name.startsWith('text-arg-')).map(attr => {
        const name = attr.name.slice('text-arg-'.length);
        if (types[name] !== 'number') return [name, attr.value];
        if (!/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/.test(attr.value)) throw fail('arguments');
        return [name, Number(attr.value)];
    }));
}

export interface CemLocalizedView {
    readonly lang: string;
    readonly dir: Direction;
    readonly fallback: readonly string[];
    readonly generation: number;
    resource(key: string, args?: MessageArguments): CemLocalizedMessage | undefined;
    close(): void;
}

interface PreparedView {
    view: CemLocalizedView;
    resolve(key: string, values: (args: MessageProjection['signature']['args']) => MessageArguments): CemLocalizedMessage | undefined;
}

/** Mount a v1 localization declaration in the application's resource context. */
export function bindCemApplicationLocalization(root: Element, options: CemLocalizationOptions) {
    const mountedRoot = root as LocalizedRoot;
    if (mountedRoot[localization]) throw fail('duplicate-owner');
    const owner = applicationResources(root);
    if (!owner || root.localName !== 'cem-application') throw fail('owner');
    const document = root.ownerDocument;
    const catalogs = manifest(root);
    const { declaration } = catalogs;
    const commands = commandLocalePublication(owner);
    const admission = options.admission ?? applicationCommandAdmission(owner);
    const hydration = options.hydration?.then(() => true, () => false);
    let disposed = false, generation = 0, publicationDirty = false;
    let publishedEpoch: number | undefined;
    let pending: AbortController | undefined, published: PreparedView | undefined;
    let publishedCommands: AbortController | undefined;
    const jobs = new Set<AbortController>();
    const views = new Set<CemLocalizedView>();
    const mounted = () => !disposed && owner.live() && root.ownerDocument === document && declaration.parentElement === root;
    const executionSignal = () => owner.executionEpoch().signal;
    const running = () => mounted() && !executionSignal().aborted && (admission?.running() ?? true);
    const lookup = () => declaration.getAttribute('locate') || 'auto';

    async function prepare(request: string, token: number, job: AbortController): Promise<PreparedView> {
        const epoch = admission?.epoch;
        const execution = executionSignal();
        const current = () => running() && execution === executionSignal() && epoch === admission?.epoch && !job.signal.aborted;
        const check = () => { if (!current()) throw fail('stale'); };
        check();
        if (jobs.size >= 16 || views.size >= 16) throw fail('view-limit');
        jobs.add(job);
        const handles = new Map<Catalog, number>();
        const stop = () => job.abort();
        const release = () => {
            execution.removeEventListener('abort', stop);
            jobs.delete(job);
            for (const id of handles.values()) disposeResourceCatalogV1(id);
            handles.clear();
        };
        job.signal.addEventListener('abort', release, { once: true });
        execution.addEventListener('abort', stop, { once: true });
        try {
            const requested = options.override?.() ?? request;
            const chosen = requested === 'auto' ? options.environment?.() ?? [] : [requested];
            const lang = negotiate(catalogs, chosen);
            const choice = catalogs.catalogs.get(lang)!;
            const formatSetting = declaration.getAttribute('format-locale');
            const format = formatSetting === null ? '' : canonical(formatSetting);
            if (formatSetting !== null && !format) throw fail('format-locale');
            await initializeNativeRuntime();
            check();
            for (let entry = choice;; entry = catalogs.catalogs.get(entry.fallback)!) {
                const { bytes, sourceUri } = await options.load(Object.freeze({ lang: entry.lang, src: entry.src, type: entry.type }), job.signal);
                check();
                if (!sourceUri || bytes.byteLength > 256 * 1024) throw fail('catalog-limit');
                handles.set(entry, importResourceCatalogV1(bytes, entry.type, sourceUri, entry.lang, JSON.stringify(entry.columns)));
                if (entry.lang === catalogs.fallback) break;
            }
            const base = handles.get(catalogs.catalogs.get(catalogs.fallback)!)!;
            for (const id of handles.values()) if (id !== base) validateResourceTranslationV1(id, base);
            check();
            const close = () => {
                if (!views.delete(view)) return;
                job.abort();
            };
            const resolve: PreparedView['resolve'] = (key, values) => {
                check();
                return selectedMessage(handles, key, values, format);
            };
            const view: CemLocalizedView = Object.freeze({
                lang, dir: choice.dir, generation: token,
                fallback: Object.freeze(Array.from(handles.keys(), entry => entry.lang)),
                resource: (key: string, args: MessageArguments = {}) => resolve(key, () => args), close,
            });
            views.add(view);
            return { view, resolve };
        } catch (error) {
            release();
            job.signal.removeEventListener('abort', release);
            throw error;
        } finally { jobs.delete(job); }
    }

    function localTarget(target: Element) {
        return target.closest('cem-application') === root && !isCemParameterElement(target);
    }
    function textPlan(prepared: PreparedView) {
        const plan = Array.from(root.querySelectorAll('[text-key]')).filter(localTarget).map(target => {
            if (!safeTextTargets.includes(target.localName) || target.namespaceURI !== 'http://www.w3.org/1999/xhtml' ||
                target.childElementCount) throw fail('text-target');
            const message = prepared.resolve(target.getAttribute('text-key')!, types => targetArguments(target, types));
            if ((!message || !message.text.trim()) && !target.hasAttribute('text-optional')) throw fail('resource-missing');
            return { target, message };
        });
        return () => {
            root.setAttribute('lang', prepared.view.lang);
            root.setAttribute('dir', prepared.view.dir);
            for (const { target, message } of plan) {
                const text = message?.text ?? '';
                if (target.textContent !== text) target.textContent = text;
                target.setAttribute('lang', message?.lang ?? prepared.view.lang);
                target.setAttribute('dir', message?.dir ?? prepared.view.dir);
                if (target.hasAttribute('text-accessible')) target.setAttribute('aria-label', message?.accessibleText ?? '');
            }
        };
    }
    async function refresh() {
        pending?.abort();
        if (!running()) {
            commands.fence();
            publishedCommands?.abort();
            publishedCommands = undefined;
            for (const job of jobs) job.abort();
            return false;
        }
        const job = pending = new AbortController(), catalogJob = new AbortController();
        const cancelCatalog = () => catalogJob.abort();
        job.signal.addEventListener('abort', cancelCatalog, { once: true });
        const epoch = admission?.epoch;
        const execution = executionSignal();
        const request = lookup();
        const format = declaration.getAttribute('format-locale');
        const token = ++generation;
        const current = () => running() && pending === job && !job.signal.aborted &&
            execution === executionSignal() && epoch === admission?.epoch && request === lookup() && format === declaration.getAttribute('format-locale');
        const admit = () => {
            const previous = publishedCommands;
            publishedCommands = job;
            commands.commit(() => running() && epoch === admission?.epoch, execution);
            previous?.abort();
        };
        let prepared: PreparedView | undefined;
        async function apply(view: PreparedView, restoring: boolean) {
            const text = textPlan(view);
            const attempt = new AbortController();
            const signal = AbortSignal.any([job.signal, attempt.signal]);
            try {
                const projection = commands.prepare({ generation: token, view: view.view, signal, restoring });
                if (!current()) return false;
                commands.fence();
                if (!current()) return false;
                publicationDirty = true;
                text();
                await projection();
                return current();
            } catch (error) {
                attempt.abort();
                throw error;
            } finally {
                if (!current()) attempt.abort();
            }
        }
        try {
            prepared = await prepare(request, token, catalogJob);
            if (hydration && !await hydration) throw fail('hydration');
            if (!current() || !await apply(prepared, false) || !current()) return false;
            const previous = published;
            published = prepared;
            job.signal.removeEventListener('abort', cancelCatalog);
            publishedEpoch = epoch;
            publicationDirty = false;
            admit();
            previous?.view.close();
            if (pending === job) pending = undefined;
            const Event = document.defaultView?.CustomEvent;
            if (Event) root.dispatchEvent(new Event('cem-localechange', { detail: { lang: prepared.view.lang, generation: token } }));
            return true;
        } catch (cause) {
            if (running() && pending === job && epoch === admission?.epoch &&
                request === lookup() && format === declaration.getAttribute('format-locale')) {
                if (published && publishedEpoch === epoch && (publicationDirty || !commands.available()) && !job.signal.aborted) {
                    try {
                        if (await apply(published, true) && current()) {
                            publicationDirty = false;
                            admit();
                        }
                    } catch { /* Recovery requires all active projections to acknowledge. */ }
                }
                if (publicationDirty) commands.fence();
                const code = typeof cause === 'string' ? cause : cause instanceof Error ? cause.message : '';
                options.onError?.(/^cem\.locale\.[a-z-]+$/.test(code) ? code : 'cem.locale.load');
            }
            return false;
        } finally {
            if (prepared && prepared !== published) prepared.view.close();
            if (publishedCommands !== job) job.abort();
            if (pending === job) pending = undefined;
        }
    }

    const changed = () => { if (!mounted()) dispose(); else void refresh(); };
    const observer = new MutationObserver(records => {
        if (!mounted()) { dispose(); return; }
        if (records.some(record => {
            const target = record.target;
            if (record.type === 'attributes') {
                const name = record.attributeName ?? '';
                return target === declaration ? name === 'locate' || name === 'format-locale' :
                    localTarget(target as Element) && (name === 'text-key' || name === 'text-optional' ||
                        name === 'text-accessible' || name.startsWith('text-arg-'));
            }
            return target.nodeType === 1 && localTarget(target as Element) &&
                [...record.addedNodes, ...record.removedNodes].some(node => node.nodeType === 1 && !isCemParameterElement(node as Element) &&
                    ((target as Element).hasAttribute('text-key') || (node as Element).matches('[text-key]') ||
                        (node as Element).querySelector('[text-key]')));
        })) changed();
    });
    let unsubscribe: (() => void) | undefined;
    mountedRoot[localization] = dispose;
    const unwatchExecution = owner.watchExecution(changed);
    commands.onJoin = changed;
    commands.fence();
    observer.observe(document, { subtree: true, childList: true, attributes: true });
    document.defaultView?.addEventListener('pagehide', dispose, { once: true });
    try {
        unsubscribe = options.subscribe?.(changed);
        if (disposed) unsubscribe?.();
    } catch (error) {
        dispose();
        throw error;
    }
    function dispose() {
        if (disposed) return;
        disposed = true;
        unwatchExecution();
        commands.onJoin = undefined;
        commands.fence();
        delete mountedRoot[localization];
        document.defaultView?.removeEventListener('pagehide', dispose);
        observer.disconnect();
        unsubscribe?.();
        pending?.abort();
        publishedCommands?.abort();
        for (const job of jobs) job.abort();
        for (const view of views) view.close();
    }
    return Object.freeze({
        ready: refresh(), refresh,
        async locate(request?: string): Promise<CemLocalizedView> {
            return (await prepare(request ?? lookup(), ++generation, new AbortController())).view;
        },
        resource(key: string, args?: MessageArguments) {
            return published?.view.resource(key, args);
        },
        dispose,
    });
}
