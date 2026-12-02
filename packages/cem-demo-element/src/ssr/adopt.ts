import { highlightCemSource, renderCemMlSource } from '../cem-ml-runtime.js';

const ISLAND_SELECTOR = 'template[data-cem-island="instance"]';
const PROFILE_ATTRIBUTE = 'data-cem-ssr-demo-profile';
const PROFILE = 'cem-demo-element/1';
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
    const [identity, attributes, , payload] = Array.from(root.children);
    const fields = new Map(Array.from(identity.children).map(child =>
        [child.getAttribute('name'), child.textContent]));
    if (identity.childNodes.length !== 4 || fields.get('version') !== ISLAND_VERSION
        || fields.get('declarationVersion') !== version
        || !fields.get('instanceId') || fields.get('outputTarget') !== 'light-dom'
        || payload.getAttribute('content-type') !== 'text/html'
        || payload.getAttribute('schema') !== 'https://cem.dev/ns/data/html/1'
        || payload.getAttribute('data-cem-explicit-payload') !== 'true'
        || payload.hasAttribute('data-cem-external-payload')) throw refusal('island identity');
    // Import into an inert document before normalizing the canonical HTML
    // payload. The original island and all published nodes stay untouched.
    const inert = host.ownerDocument.implementation.createHTMLDocument();
    const authored = inert.importNode(payload, true);
    stripCanonicalHtmlNamespaces(authored);
    const source = captureSource(authored);
    if (source === undefined) throw refusal('canonical source');
    const language = (host.getAttribute('type') ?? 'html').toLowerCase();
    if (language !== 'html' && language !== 'cem-ml') throw refusal('source language');
    const enabled = host.getAttribute('demo') !== 'false';
    const islandMarkup = island.innerHTML;
    const title = host.getAttribute('legend');
    const description = host.getAttribute('description');
    const { html: highlight, status } = await highlightCemSource(
        source, language === 'html' ? 'text/html' : 'application/cem',
    );
    const result = enabled && language === 'cem-ml' ? await renderCemMlSource(source) : undefined;
    if (status !== 'highlighted' || (result && (result.status !== 'rendered' || result.diagnostics.length))) {
        throw refusal('source rendering');
    }

    const range = Array.from(host.childNodes).filter(node =>
        !(node.nodeType === Node.TEXT_NODE && /^[\t\n\f\r ]*$/.test(node.nodeValue ?? '')));
    if (range.length !== REGION_NAMES.length + 3 || range[0] !== island
        || island.innerHTML !== islandMarkup
        || island.getAttribute(PROFILE_ATTRIBUTE) !== PROFILE
        || !recordsMatch(host, attributes)
        || !rangeComment(range[1], 'cem-render-start')
        || !rangeComment(range.at(-1), 'cem-render-end')) throw refusal('owned range');

    const regions = new Map<RegionName, HTMLElement>();
    for (const [index, name] of REGION_NAMES.entries()) {
        const actual = range[index + 2];
        if (!(actual instanceof HTMLElement)) throw refusal('region node');
        const expected = inert.createElement('div');
        expected.slot = name;
        expected.dataset.cemDemoRegion = name;
        if (name === 'legend' && title !== null) appendText(expected, 'h3', title);
        if (name === 'description' && description !== null) appendText(expected, 'div', description);
        if (name === 'text') {
            const code = inert.createElement('code');
            code.className = `cem-source-code language-${language}`;
            code.dataset.language = language;
            code.innerHTML = highlight;
            expected.appendChild(inert.createElement('pre')).append(code);
        }
        if (name === 'status') {
            expected.setAttribute('role', 'status');
            expected.setAttribute('aria-live', 'polite');
        }
        if (name === 'demo' && enabled) {
            if (result) expected.innerHTML = result.html;
            else expected.append(...Array.from(authored.childNodes));
        }
        const snapshot = inert.importNode(actual, true);
        if (name === 'demo') recoverNestedPayloads(snapshot);
        snapshot.normalize();
        expected.normalize();
        if (!expected.isEqualNode(snapshot)) throw refusal(`${name} region`);
        regions.set(name, actual);
    }
    return { regions, source, result };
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
    parent.append(element);
}

function recoverNestedPayloads(snapshot: Element): void {
    for (const island of Array.from(snapshot.querySelectorAll<HTMLTemplateElement>(ISLAND_SELECTOR))) {
        const owner = island.parentElement;
        if (!owner || owner === snapshot || !owner.localName.includes('-')
            || owner.firstChild !== island || island.hasAttribute(PROFILE_ATTRIBUTE)
            || !rangeComment(island.nextSibling ?? undefined, 'cem-render-start')
            || !rangeComment(owner.lastChild ?? undefined, 'cem-render-end')) continue;
        const root = island.content.firstElementChild;
        if (root?.localName !== 'cem-island:context-root' || root.getAttribute('version') !== ISLAND_VERSION) continue;
        const payload = root.children[3];
        if (payload?.localName !== 'cem-payload:payload'
            || payload.getAttribute('content-type') !== 'text/html') continue;
        // The child DCE proves its own live range. For this comparison project
        // the child's canonical input back into its original host shell.
        if (payload.hasAttribute('data-cem-explicit-payload')) continue;
        stripCanonicalHtmlNamespaces(payload);
        owner.replaceChildren(...Array.from(payload.childNodes));
        owner.removeAttribute('data-cem-render-scope');
    }
}

function stripCanonicalHtmlNamespaces(root: ParentNode): void {
    for (const node of Array.from(root.children)) {
        if (node.namespaceURI === HTML_NAMESPACE && node.getAttribute('xmlns') === HTML_NAMESPACE) {
            node.removeAttribute('xmlns');
        }
        stripCanonicalHtmlNamespaces(node instanceof HTMLTemplateElement ? node.content : node);
    }
}
