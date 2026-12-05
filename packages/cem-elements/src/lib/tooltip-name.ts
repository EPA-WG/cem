/** Conservative equality proof for supplemental hints, not a general AccName API. */
const normalize = (value: string) => value.replace(/\s+/g, ' ').trim();
function plainText(root: Element, referenced = false): string | undefined {
    if (referenced) {
        let depth = 0;
        for (let parent = root.parentElement; parent; parent = parent.parentElement) {
            const style = parent.ownerDocument.defaultView?.getComputedStyle(parent);
            if (++depth > 32 || parent.hasAttribute('hidden') || parent.getAttribute('aria-hidden') === 'true'
                || style?.display === 'none' || style?.contentVisibility === 'hidden') return undefined;
        }
    }
    const rootStyle = root.ownerDocument.defaultView?.getComputedStyle(root);
    const includeHidden = referenced && (root.hasAttribute('hidden') || root.getAttribute('aria-hidden') === 'true'
        || rootStyle?.display === 'none' || rootStyle?.visibility === 'hidden' || rootStyle?.visibility === 'collapse');
    let remaining = 256;
    const walk = (node: Node, depth: number): string | undefined => {
        if (--remaining < 0 || depth > 32) return undefined;
        if (node.nodeType === 3) return (node.textContent?.length ?? 0) <= 8192 ? node.textContent ?? '' : undefined;
        if (node.nodeType !== 1) return '';
        const element = node as HTMLElement;
        if (element.matches('template,script,style')) return '';
        const style = element.ownerDocument.defaultView?.getComputedStyle(element);
        if (!includeHidden && (element.hidden || element.getAttribute('aria-hidden') === 'true'
            || style?.display === 'none' || style?.visibility === 'hidden' || style?.visibility === 'collapse')) return '';
        if (element.hasAttribute('role') && !['tooltip', 'button', 'link', 'menuitem', 'none', 'presentation'].includes(element.getAttribute('role') ?? '')) return undefined;
        if (style?.contentVisibility === 'hidden') return undefined;
        if (style?.textTransform && style.textTransform !== 'none') return undefined;
        if (element.shadowRoot || element.localName.includes('-') || element.hasAttribute('aria-owns')
            || element.hasAttribute('aria-labelledby') || element.hasAttribute('aria-label')
            || element.matches('svg,canvas,iframe,input,select,textarea,[contenteditable]')) return undefined;
        for (const pseudo of ['::before', '::after']) {
            const content = element.ownerDocument.defaultView?.getComputedStyle(element, pseudo).content;
            if (content && !['none', 'normal', '""', "''"].includes(content)) return undefined;
        }
        if (element.localName === 'img') return element.hasAttribute('alt') ? ` ${element.getAttribute('alt')} ` : undefined;
        if (element !== root && style?.display !== 'inline' && style?.display !== 'contents') return undefined;
        let text = '';
        for (const child of element.childNodes) {
            const part = walk(child, depth + 1);
            if (part === undefined || text.length + part.length > 8192) return undefined;
            text += part;
        }
        return text;
    };
    return walk(root, 0);
}
function simpleName(source: HTMLElement): string | undefined {
    const ids = source.getAttribute('aria-labelledby')?.trim().split(/\s+/).filter(Boolean) ?? [];
    if (ids.length) {
        if (ids.length > 32 || new Set(ids).size !== ids.length) return undefined;
        const root = source.getRootNode() as Document | ShadowRoot;
        const targets = ids.map(id => root.getElementById(id));
        // Missing, duplicate or recursive references are outside this bounded proof.
        if (targets.some((target, index) => !target || target === source || root.querySelectorAll(`#${CSS.escape(ids[index])}`).length !== 1)) return undefined;
        const parts = targets.map(target => target ? plainText(target, true) : undefined);
        return parts.some(part => part === undefined) ? undefined : parts.join(' ');
    }
    const label = source.getAttribute('aria-label');
    if (label?.trim()) return label;
    const labels = (source as HTMLInputElement).labels;
    if (labels?.length) {
        if (labels.length > 32) return undefined;
        const parts = [...labels].map(node => plainText(node, true));
        return parts.some(part => part === undefined) ? undefined : parts.join(' ');
    }
    if (source.matches('button,a[href],summary') && !source.hasAttribute('aria-label')) {
        const text = plainText(source);
        if (text === undefined || normalize(text)) return text;
    } else if (!source.matches('input,select,textarea')) return undefined;
    if (source.matches('input[type=button],input[type=submit],input[type=reset],input[type=image]')) return undefined;
    // Input defaults/placeholder/value are not inferred as labels here.
    return source.getAttribute('title') || undefined;
}
export function tooltipRepeatsName(source: HTMLElement, tooltip: HTMLElement): boolean {
    const name = simpleName(source), hint = plainText(tooltip, true);
    return name !== undefined && hint !== undefined && name.length <= 8192 && hint.length <= 8192 && !!normalize(name) && normalize(name) === normalize(hint);
}

const roots = new WeakMap<Node, { observer: MutationObserver; callbacks: Set<() => void> }>();
/** Name-only refreshes avoid feeding geometry style writes back into layout. */
export function observeTooltipNames(host: HTMLElement, callback: () => void): () => void {
    const root = host.getRootNode();
    let group = roots.get(root);
    if (!group) {
        const callbacks = new Set<() => void>();
        const observer = new MutationObserver(() => { for (const update of callbacks) update(); });
        observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true,
            attributeFilter: ['aria-label', 'aria-labelledby', 'aria-hidden', 'aria-owns', 'role', 'alt', 'title', 'for', 'id', 'hidden', 'class', 'style'] });
        group = { observer, callbacks }; roots.set(root, group);
    }
    group.callbacks.add(callback);
    return () => {
        group.callbacks.delete(callback);
        if (!group.callbacks.size) { group.observer.disconnect(); roots.delete(root); }
    };
}
