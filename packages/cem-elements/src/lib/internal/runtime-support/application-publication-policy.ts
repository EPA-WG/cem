import type { DomPatchOp, PatchFrame, RenderPlan, RenderPlanNode, SerializedNode } from '../../projection.js';

const activeTags = new Set(['script', 'base', 'meta', 'link', 'iframe', 'frame', 'frameset', 'object', 'embed', 'portal', 'fencedframe', 'applet', 'style',
    'animate', 'animatetransform', 'animatemotion', 'set', 'discard', 'foreignobject', 'noscript', 'plaintext', 'xmp', 'noembed', 'noframes']);
const activeAttributes = new Set(['srcdoc', 'srcset', 'imagesrcset', 'imagesizes', 'action', 'formaction', 'ping', 'archive',
    'code', 'codebase', 'classid', 'background', 'poster', 'longdesc', 'manifest', 'profile', 'lowsrc', 'dynsrc', 'usemap',
    'target', 'formtarget', 'formmethod', 'form', 'download', 'attributionsrc', 'shadowroot', 'shadowrootmode']);
const svg = 'http://www.w3.org/2000/svg', html = 'http://www.w3.org/1999/xhtml';

function deny(): never {
    throw new DOMException('Unmanaged browser network load in application output', 'NotAllowedError');
}

/** CSS is allowed only when its native emission has no browser-resource syntax.
 * Refuse escaped spellings and string-based image functions as well as url(). */
export function applicationCssIsNetworkFree(css: string) {
    return !/[\\]/u.test(css) &&
        !/@import\b|(?:url|src|(?:-webkit-)?image-set|image)\s*\(/iu.test(css);
}

function fragment(value: string, document: Document) {
    if (!value.startsWith('#')) return false;
    const target = new URL(value, document.baseURI), page = new URL(document.URL);
    target.hash = ''; page.hash = '';
    return target.href === page.href;
}

export function checkApplicationTag(tag: string, namespace?: string | null) {
    if (activeTags.has(tag) || (namespace && namespace !== svg && namespace !== html)) deny();
}

export function checkApplicationAttribute(tag: string, name: string, value: string | null, document: Document, namespace?: string | null) {
    name = name.toLowerCase().split(':').at(-1)!;
    if (tag === 'form' && name === 'method' && value?.toLowerCase() !== 'dialog') deny();
    if (value === null) return;
    if (name.startsWith('on') || name === 'is' || (tag === 'template' && name === 'for') || activeAttributes.has(name)) deny();
    const native = namespace === svg || !tag.includes('-');
    if (name === 'src' && (native || !['cem-element', 'http-request', 'location-element'].includes(tag))) deny();
    if (name === 'href' && native && !(namespace === svg &&
        ['use', 'textpath', 'lineargradient', 'radialgradient', 'pattern', 'filter'].includes(tag) && fragment(value, document))) deny();
    if ((name === 'style' || namespace === svg) && !applicationCssIsNetworkFree(value)) deny();
}

export function checkApplicationPreviewFrameAttribute(name: string, value: string | null): void {
    switch (name) {
        case 'allow': if (value === '') return; break;
        case 'sandbox': if (value === 'allow-same-origin') return; break;
        case 'referrerpolicy': if (value === 'no-referrer') return; break;
        case 'part': if (value?.split(/\s+/u).some(part => part === 'live-document' || part === 'artifact-document')) return; break;
        case 'loading': if (value === null || value === 'lazy' || value === 'eager') return; break;
        case 'title':
        case 'data-cem-render-scope': return;
    }
    deny();
}

function checkApplicationPreviewFrame(namespace: string | null | undefined, attributes: Record<string, string>, childCount: number): void {
    if (namespace && namespace !== html || childCount || attributes.allow !== '' || attributes.sandbox !== 'allow-same-origin'
        || attributes.referrerpolicy !== 'no-referrer') deny();
    checkApplicationPreviewFrameAttribute('part', attributes.part ?? null);
    for (const [name, value] of Object.entries(attributes)) checkApplicationPreviewFrameAttribute(name, value);
}

function guardedPlanNode(node: RenderPlanNode, doc: Document, preview: boolean): RenderPlanNode {
    if (node.kind !== 'element') return node;
    const tag = node.tag.toLowerCase().split(':').at(-1)!;
    if (preview && node.tag === 'iframe') {
        const attributes = Object.fromEntries(node.attributes.map(({ name, value }) => [name, value]));
        if (Object.keys(attributes).length !== node.attributes.length) deny();
        checkApplicationPreviewFrame(node.namespace, attributes, node.children.length);
        return node;
    }
    checkApplicationTag(tag, node.namespace);
    for (const { name, value } of node.attributes) checkApplicationAttribute(tag, name, value, doc, node.namespace);
    const attributes = tag === 'form' && !node.attributes.some(attr => attr.name.toLowerCase() === 'method')
        ? [...node.attributes, { name: 'method', value: 'dialog' }] : node.attributes;
    return { ...node, attributes, children: node.children.map(child => guardedPlanNode(child, doc, preview)) };
}

export function guardApplicationPlan(plan: RenderPlan, doc: Document, preview = false): RenderPlan {
    return { ...plan, nodes: plan.nodes.map(node => guardedPlanNode(node, doc, preview)) };
}

function serialized(node: SerializedNode, doc: Document, preview: boolean): SerializedNode {
    if (node.kind !== 'element') return node;
    const tag = node.tagName.toLowerCase().split(':').at(-1)!;
    if (preview && node.tagName === 'iframe') {
        checkApplicationPreviewFrame(node.namespace, node.attributes, node.children.length);
        return node;
    }
    checkApplicationTag(tag, node.namespace);
    for (const [name, value] of Object.entries(node.attributes)) checkApplicationAttribute(tag, name, value, doc, node.namespace);
    const attributes = tag === 'form' && !Object.keys(node.attributes).some(name => name.toLowerCase() === 'method')
        ? { ...node.attributes, method: 'dialog' } : node.attributes;
    return { ...node, attributes, children: node.children.map(child => serialized(child, doc, preview)) };
}

export function guardApplicationFrames(frames: readonly PatchFrame[], doc: Document, preview = false): PatchFrame[] {
    const guard = (op: DomPatchOp): DomPatchOp => {
        if (op.op === 'reconcileRoots' || op.op === 'reconcileChildren')
            return { ...op, children: op.children.map(child => ({ ...child, node: serialized(child.node, doc, preview) })) };
        if ('node' in op) return { ...op, node: { ...op.node, node: serialized(op.node.node, doc, preview) } };
        return op;
    };
    return frames.map(frame => frame.type === 'ops' ? { ...frame, ops: frame.ops.map(guard) } : frame);
}
