const containers = new Set(['div', 'span', 'section', 'article', 'aside', 'header', 'footer', 'main', 'nav',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

/** HTML wrappers whose tag can change while retaining independently owned children. */
export function isStructuralContainer(tag: string, namespace: string | null | undefined): boolean {
    return (namespace == null || namespace === 'http://www.w3.org/1999/xhtml') && containers.has(tag);
}
