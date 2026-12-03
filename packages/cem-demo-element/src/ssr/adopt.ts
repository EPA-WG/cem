import { highlightCemSource, renderCemMlSource } from '../cem-ml-runtime.js';

const ISLAND_SELECTOR = 'template[data-cem-island="instance"]';
const PROFILE_ATTRIBUTE = 'data-cem-ssr-demo-profile';
const PROFILE = 'cem-demo-element/1';
const SOURCE_RECEIPT = 'data-cem-ssr-demo-source';
const REGISTRY = 'data-cem-registry';
const REGISTRY_RECEIPT = 'data-cem-ssr-registry';

export type CemDemoSsrSourceReader = (host: HTMLElement, url: string, receipt: string, signal: AbortSignal)
    => Promise<{ source: string; current(): void }>;

const sourceReaders = new WeakMap<Document, CemDemoSsrSourceReader>();

/** Install the trusted host's resource adapter before upgrading SSR demos. */
export function setCemDemoSsrSourceReader(document: Document, reader: CemDemoSsrSourceReader): void {
    sourceReaders.set(document, reader);
}
type ReflectedDefaults = ReadonlyMap<string, ReadonlyMap<string, string>>;
export type CemDemoSsrRegistryVerifier = (host: HTMLElement, region: HTMLElement, registry: HTMLElement | undefined,
    signal: AbortSignal) => Promise<ReflectedDefaults>;

const registryVerifiers = new WeakMap<Document, CemDemoSsrRegistryVerifier>();

/** Install the trusted runtime's registry verifier before upgrading SSR demos. */
export function setCemDemoSsrRegistryVerifier(document: Document, verify: CemDemoSsrRegistryVerifier): void {
    registryVerifiers.set(document, verify);
}

const ISLAND_VERSION = '0.2.0';
const HTML_NAMESPACE = 'http://www.w3.org/1999/xhtml';
const SECTION_TAGS = [
    'cem-hydration:data', 'cem-attributes:attributes', 'cem-dataset:dataset',
    'cem-payload:payload', 'cem-slices:slices', 'cem-resources:resources',
    'cem-form:form-state', 'cem-validation:validation-state', 'cem-events:event-state',
];
export const REGION_NAMES = ['legend', 'description', 'text', 'demo', 'status'] as const;
export type RegionName = typeof REGION_NAMES[number];

export function hasSsrDemoIsland(host: HTMLElement): boolean {
    return Array.from(host.children).some(child =>
        child.hasAttribute(PROFILE_ATTRIBUTE) || child.matches(ISLAND_SELECTOR));
}

export async function verifySsrDemo(
    host: HTMLElement,
    captureSource: (node: Element) => string | undefined,
    version: string,
    baseUrl: () => string,
    parseHtml: (document: Document, source: string, url: string | undefined) => DocumentFragment,
    signal: AbortSignal,
) {
    const refusal = (part: string) => new Error(`Demo SSR adoption refused: ${part} did not match`);
    const island = host.firstChild;
    if (!(island instanceof HTMLTemplateElement)
        || !island.matches(ISLAND_SELECTOR)
        || island.getAttribute(PROFILE_ATTRIBUTE) !== PROFILE) throw refusal('participant profile');
    const root = island.content.firstChild;
    if (!(root instanceof Element) || root !== island.content.lastChild
        || root.localName !== 'cem-island:context-root'
        || root.getAttribute('version') !== ISLAND_VERSION
        || root.getAttribute('xmlns:cem-island') !== 'https://cem.dev/ns/runtime/data-island'
        || root.childNodes.length !== SECTION_TAGS.length
        || SECTION_TAGS.some((tag, index) => root.children[index]?.localName !== tag)) throw refusal('island context');
    const src = host.getAttribute('src');
    const raw = island.getAttribute(SOURCE_RECEIPT);
    if ((src === null) !== (raw === null)) throw refusal('source receipt');
    const [identity, attributes, , payload] = Array.from(root.children);
    const fields = new Map(Array.from(identity.children).map(child =>
        [child.getAttribute('name'), child.textContent]));
    const instanceId = fields.get('instanceId');
    if (identity.childNodes.length !== 4 || fields.get('version') !== ISLAND_VERSION
        || fields.get('declarationVersion') !== version
        || !instanceId || fields.get('outputTarget') !== 'light-dom'
        || payload.getAttribute('content-type') !== 'text/html'
        || payload.getAttribute('schema') !== 'https://cem.dev/ns/data/html/1'
        || payload.hasAttribute('data-cem-external-payload')) throw refusal('island identity');
    // Import into an inert document before normalizing the canonical HTML
    // payload. The original island and all published nodes stay untouched.
    const inert = host.ownerDocument.implementation.createHTMLDocument();
    const authored = inert.importNode(payload, true);
    stripCanonicalHtmlNamespaces(authored);
    const explicit = payload.getAttribute('data-cem-explicit-payload') === 'true';
    const sourceControl = explicit ? undefined : Array.from(authored.children)
        .find((child): child is HTMLTemplateElement => child instanceof HTMLTemplateElement);
    if (src === null && !explicit && !sourceControl) throw refusal('source control');
    const expectedRegions = layoutRegions(inert, authored, sourceControl);
    if (!expectedRegions) throw refusal('authored layout');
    const sourceNodes = sourceControl?.content ?? authored;
    const language = (host.getAttribute('type') ?? 'html').toLowerCase();
    if (language !== 'html' && language !== 'cem-ml') throw refusal('source language');
    const enabled = host.getAttribute('demo') !== 'false';
    const islandMarkup = island.innerHTML;
    const title = host.getAttribute('legend');
    const description = host.getAttribute('description');
    const sourceUrl = src === null ? undefined : new URL(src, baseUrl()).href;
    let external: Awaited<ReturnType<CemDemoSsrSourceReader>> | undefined;
    if (sourceUrl && raw !== null) {
        const reader = sourceReaders.get(host.ownerDocument);
        const receipt = raw.length <= 8192 ? JSON.parse(raw) : null;
        const expectedType = language === 'html' ? 'text/html' : 'text/cem-ml';
        if (!reader || !receipt || receipt.url !== sourceUrl || receipt.contentType !== expectedType
            || Array.from(sourceNodes.childNodes).some(node => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim())) {
            throw refusal('external source authority');
        }
        external = await reader(host, sourceUrl, raw, signal);
    }
    const source = external?.source ?? captureSource(sourceControl ?? authored);
    if (source === undefined) throw refusal('canonical source');
    const { html: highlight, status } = await highlightCemSource(
        source, language === 'html' ? 'text/html' : 'application/cem', sourceUrl,
    );
    const result = enabled && language === 'cem-ml' ? await renderCemMlSource(source, sourceUrl) : undefined;
    if (status !== 'highlighted' || (result && (result.status !== 'rendered' || result.diagnostics.length))) {
        throw refusal('source rendering');
    }

    let verifiedRegistry: HTMLElement | undefined;
    let defaults: ReflectedDefaults = new Map();
    if (enabled) {
        const region = Array.from(host.children).find(child => child.getAttribute('slot') === 'demo');
        const local = src === null && language === 'html'
            && Array.from(sourceNodes.children).some(node => node.localName === 'cem-element');
        const registry = local ? region?.firstElementChild : undefined;
        const verify = registryVerifiers.get(host.ownerDocument);
        if (local && (!(registry instanceof HTMLElement) || !verify)) throw refusal('demo registry authority');
        if (verify && region instanceof HTMLElement) {
            verifiedRegistry = registry instanceof HTMLElement ? registry : undefined;
            defaults = await verify(host, region, verifiedRegistry, signal);
        }
    }

    const range = Array.from(host.childNodes).filter(node =>
        !(node.nodeType === Node.TEXT_NODE && /^[\t\n\f\r ]*$/.test(node.nodeValue ?? '')));
    if (range.length !== REGION_NAMES.length + 3 || range[0] !== island
        || island.innerHTML !== islandMarkup
        || island.getAttribute(PROFILE_ATTRIBUTE) !== PROFILE
        || island.getAttribute(SOURCE_RECEIPT) !== raw
        || (src !== null && new URL(src, baseUrl()).href !== sourceUrl)
        || !recordsMatch(host, attributes)
        || !rangeComment(range[1], 'cem-render-start')
        || !rangeComment(range.at(-1), 'cem-render-end')) throw refusal('owned range');

    const regions = new Map<RegionName, HTMLElement>();
    for (const [index, [name, expected]] of expectedRegions.entries()) {
        const actual = range[index + 2];
        if (!(actual instanceof HTMLElement)) throw refusal('region node');
        if (name === 'legend' && title !== null) appendText(expected, 'h3', title);
        if (name === 'description' && description !== null) appendText(expected, 'div', description);
        if (name === 'text') {
            const code = inert.createElement('code');
            code.className = `cem-source-code language-${language}`;
            code.dataset.language = language;
            code.innerHTML = highlight;
            const pre = inert.createElement('pre');
            pre.append(code);
            expected.replaceChildren(pre);
        }
        if (name === 'status') {
            expected.replaceChildren();
            expected.setAttribute('role', 'status');
            expected.setAttribute('aria-live', 'polite');
        }
        if (name === 'demo') {
            expected.replaceChildren();
            if (enabled) {
                if (result) expected.innerHTML = result.html;
                else if (external) expected.append(parseHtml(inert, source, sourceUrl));
                else expected.append(...Array.from(sourceNodes.childNodes));
            }
        }
        const snapshot = inert.importNode(actual, true);
        if (name === 'demo') {
            const declarations = Array.from(expected.children).filter(node => node.localName === 'cem-element');
            if (declarations.length) {
                const registryName = `ssr-demo-${instanceId}`;
                const registry = snapshot.firstChild;
                const actualRegistry = actual.firstElementChild;
                if (external || language !== 'html' || !/^[A-Za-z0-9_-]{1,64}$/u.test(registryName)
                    || !(registry instanceof HTMLElement) || registry !== snapshot.lastChild
                    || registry.localName !== 'div' || registry.getAttribute(REGISTRY) !== registryName
                    || host.ownerDocument.querySelectorAll(`[${REGISTRY}="${registryName}"]`).length !== 1
                    || actualRegistry !== verifiedRegistry
                    || !actualRegistry?.matches(`[${REGISTRY}="${registryName}"]`)) throw refusal('demo registry');
                const names = [];
                for (let owner: Element | null = actualRegistry; owner;
                    owner = owner.parentElement?.closest(`[${REGISTRY}]`) ?? null) {
                    if (names.length >= 64) throw refusal('demo registry depth');
                    names.push(owner.getAttribute(REGISTRY));
                }
                const registryPath = names.reverse().join('/');
                for (const declaration of Array.from(registry.children)) {
                    if (declaration.localName !== 'cem-element') continue;
                    if (declaration.getAttribute(REGISTRY_RECEIPT) !== registryPath) throw refusal('declaration owner');
                    declaration.removeAttribute(REGISTRY_RECEIPT);
                    // The CEM runtime proves these appended styles against
                    // the declaration and checks the installed CSSOM.
                    while (declaration.lastChild instanceof HTMLElement
                        && declaration.lastChild.matches('style[data-cem-declaration-style]')) {
                        declaration.lastChild.remove();
                    }
                }
                const wrapper = inert.createElement('div');
                wrapper.setAttribute(REGISTRY, registryName);
                wrapper.append(...Array.from(expected.childNodes));
                expected.append(wrapper);
            }
            snapshot.normalize();
            expected.normalize();
            recoverNestedPayloads(snapshot, expected, defaults);
        }
        snapshot.normalize();
        expected.normalize();
        if (!equalAuthoredTree(expected, snapshot)) throw refusal(`${name} region`);
        regions.set(name, actual);
    }
    signal.throwIfAborted();
    external?.current();
    return { regions, source, sourceUrl, result, ownedRegistry: verifiedRegistry !== undefined };
}

function recordsMatch(host: HTMLElement, section: Element): boolean {
    const current = Array.from(host.attributes).filter(attribute =>
        attribute.namespaceURI !== 'http://www.w3.org/2000/xmlns/');
    const records = new Map<string, string>();
    for (const record of Array.from(section.children)) {
        const name = record.getAttribute('name');
        const value = record.getAttribute('value');
        if (record.localName !== 'cem-attributes:attribute' || name === null || value === null
            || records.has(name)) return false;
        records.set(name, value);
    }
    return records.size === current.length
        && current.every(attribute => records.get(attribute.name) === attribute.value);
}

function rangeComment(node: Node | undefined, value: string): boolean {
    return node?.nodeType === Node.COMMENT_NODE && node.nodeValue === value;
}

function appendText(parent: HTMLElement, tag: string, text: string): void {
    const element = parent.ownerDocument.createElement(tag);
    element.textContent = text;
    parent.replaceChildren(element);
}

function layoutRegions(document: Document, authored: Element, source: HTMLTemplateElement | undefined):
    [RegionName, HTMLElement][] | undefined {
    const generated = (name: RegionName) => {
        const node = document.createElement('div');
        node.slot = name;
        node.dataset.cemDemoRegion = name;
        return node;
    };
    if (!source) return REGION_NAMES.map(name => [name, generated(name)]);
    const elements = Array.from(authored.children);
    const regions = new Map<RegionName, HTMLElement>();
    for (const node of elements) {
        if (node === source) continue;
        if (!(node instanceof HTMLElement) || !REGION_NAMES.includes(node.slot as RegionName)
            || regions.has(node.slot as RegionName) || node.hasAttribute('data-cem-demo-region')) return undefined;
        regions.set(node.slot as RegionName, node);
    }
    for (const name of REGION_NAMES) {
        if (regions.has(name)) continue;
        const region = generated(name);
        regions.set(name, region);
        const position = name === 'legend' ? 0 : name === 'description'
            ? elements.indexOf(regions.get('legend')!) + 1 : elements.indexOf(source);
        elements.splice(position, 0, region);
    }
    return elements.filter(element => element !== source)
        .map(element => [(element as HTMLElement).slot as RegionName, element as HTMLElement]);
}

function recoverNestedPayloads(snapshot: Element, expected: Element, defaults: ReflectedDefaults): void {
    const actualNodes = Array.from(snapshot.childNodes);
    const expectedNodes = Array.from(expected.childNodes);
    for (const [index, owner] of actualNodes.entries()) {
        const authored = expectedNodes[index];
        if (!(owner instanceof Element) || !(authored instanceof Element)
            || owner.localName !== authored.localName || owner.namespaceURI !== authored.namespaceURI) continue;
        const island = owner.firstChild;
        if (!(island instanceof HTMLTemplateElement) || !island.matches(ISLAND_SELECTOR)
            || island.hasAttribute(PROFILE_ATTRIBUTE) || !owner.localName.includes('-')
            || !rangeComment(island.nextSibling ?? undefined, 'cem-render-start')
            || !rangeComment(owner.lastChild ?? undefined, 'cem-render-end')) {
            recoverNestedPayloads(owner, authored, defaults);
            continue;
        }
        const root = island.content.firstElementChild;
        if (root?.localName !== 'cem-island:context-root' || root.getAttribute('version') !== ISLAND_VERSION) continue;
        const payload = root.children[3];
        if (payload?.localName !== 'cem-payload:payload'
            || payload.getAttribute('content-type') !== 'text/html'
            || payload.hasAttribute('data-cem-external-payload')) continue;
        // Compare the child's canonical input with the producing demo's
        // source. The child DCE independently proves its rendered range.
        stripCanonicalHtmlNamespaces(payload);
        if (payload.hasAttribute('data-cem-explicit-payload')) {
            const envelope = authored.firstElementChild;
            if (!(envelope instanceof HTMLTemplateElement) || envelope !== authored.lastElementChild) continue;
            const reconstructed = envelope.cloneNode(false) as HTMLTemplateElement;
            reconstructed.content.append(...Array.from(payload.childNodes));
            owner.replaceChildren(...Array.from(authored.childNodes, node =>
                node === envelope ? reconstructed : node.cloneNode(true)));
        } else {
            owner.replaceChildren(...Array.from(payload.childNodes));
        }
        const instance = Array.from(root.firstElementChild?.children ?? [])
            .find(field => field.getAttribute('name') === 'instanceId')?.textContent;
        for (const [name, value] of defaults.get(instance ?? '') ?? []) {
            if (!authored.hasAttribute(name) && owner.getAttribute(name) === value) owner.removeAttribute(name);
        }
        owner.removeAttribute('data-cem-render-scope');
    }
}

function equalAuthoredTree(expected: Element | DocumentFragment, actual: Element | DocumentFragment): boolean {
    if (!expected.isEqualNode(actual)) return false;
    // Template contents sit outside the element's ordinary child list.
    const templates = Array.from(expected.querySelectorAll('template'));
    const copied = Array.from(actual.querySelectorAll('template'));
    return templates.length === copied.length && templates.every((template, index) => {
        const other = copied[index];
        if (!(template instanceof HTMLTemplateElement) || !(other instanceof HTMLTemplateElement)) return false;
        template.content.normalize();
        other.content.normalize();
        return equalAuthoredTree(template.content, other.content);
    });
}

function stripCanonicalHtmlNamespaces(root: ParentNode): void {
    for (const node of Array.from(root.children)) {
        if (node.namespaceURI === HTML_NAMESPACE && node.getAttribute('xmlns') === HTML_NAMESPACE) {
            node.removeAttribute('xmlns');
        }
        stripCanonicalHtmlNamespaces(node instanceof HTMLTemplateElement ? node.content : node);
    }
}
