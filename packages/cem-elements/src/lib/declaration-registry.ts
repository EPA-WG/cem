import { createCemDeclarationScope, type CemDeclarationScope } from './declaration-scope.js';

export const DECLARATION_REGISTRY_ATTR = 'data-cem-registry';
export const SSR_REGISTRY_ATTR = 'data-cem-ssr-registry';
const DECLARATION_REGISTRY_SELECTOR = `[${DECLARATION_REGISTRY_ATTR}]`;
const DECLARATION_REGISTRY_TAGS = new Set(['div', 'section', 'main', 'article', 'aside', 'cem-application']);

export function declarationRegistryOwner(declaration: Element): Element | null {
    return declaration.parentElement?.closest(DECLARATION_REGISTRY_SELECTOR) ?? null;
}

export function validDomDeclarationRegistry(owner: Element): boolean {
    const name = owner.getAttribute(DECLARATION_REGISTRY_ATTR);
    if (name?.startsWith('ssr-demo-')) {
        const region = owner.parentElement;
        const demo = region?.parentElement;
        const island = demo?.firstElementChild;
        if (owner.localName !== 'div' || owner !== region?.firstChild || owner !== region.lastChild
            || region.getAttribute('slot') !== 'demo' || demo?.localName !== 'cem-demo-element'
            || !(island instanceof owner.ownerDocument.defaultView!.HTMLTemplateElement)
            || island.getAttribute('data-cem-island') !== 'instance'
            || island.getAttribute('data-cem-ssr-demo-profile') !== 'cem-demo-element/1') return false;
        const identity = island.content.firstElementChild?.firstElementChild;
        const instance = Array.from(identity?.children ?? []).find(field => field.getAttribute('name') === 'instanceId');
        if (name !== `ssr-demo-${instance?.textContent}`) return false;
    }
    return name !== null && /^[A-Za-z0-9_-]{1,64}$/u.test(name)
        && owner.namespaceURI === 'http://www.w3.org/1999/xhtml' && DECLARATION_REGISTRY_TAGS.has(owner.localName)
        && owner.ownerDocument.querySelectorAll(`[${DECLARATION_REGISTRY_ATTR}="${name}"]`).length === 1;
}

// Scope identity follows the logical parent and container, even across runtimes.
// Neither key should keep a discarded registry alive.
const childScopes = new WeakMap<CemDeclarationScope, WeakMap<Element, CemDeclarationScope>>();

export interface DeclarationRegistry {
    readonly scope: CemDeclarationScope;
    readonly receipt: string | null;
    /** Nearest first. Only an originally empty chain denotes the page. */
    readonly lineage: readonly { element: WeakRef<Element>; name: string }[];
}

export function resolveDeclarationRegistry(
    declaration: HTMLElement, root: CemDeclarationScope, scopes: WeakMap<Element, CemDeclarationScope>,
): DeclarationRegistry {
    const owner = declarationRegistryOwner(declaration);
    if (owner && owner !== declaration.parentElement) throw new Error('A scoped declaration must be a direct registry child');
    const ancestors: Element[] = [];
    for (let current = owner; current; current = declarationRegistryOwner(current)) {
        if (ancestors.length >= 64 || !validDomDeclarationRegistry(current)) {
            throw new Error('Invalid or duplicate declaration registry owner');
        }
        ancestors.push(current);
    }
    const lineage = ancestors.map(element => ({
        element: new WeakRef(element), name: element.getAttribute(DECLARATION_REGISTRY_ATTR)!,
    }));
    const receipt = declaration.getAttribute(SSR_REGISTRY_ATTR);
    if (receipt !== null && receipt !== lineage.map(entry => entry.name).reverse().join('/')) {
        throw new Error('cem.ssr.resume_declaration_registry');
    }
    let scope = root;
    for (const ancestor of ancestors.reverse()) {
        let child = scopes.get(ancestor);
        if (child && child.parent !== scope) throw new Error('A declaration registry changed scope ancestry');
        if (!child) {
            let children = childScopes.get(scope);
            if (!children) {
                children = new WeakMap();
                childScopes.set(scope, children);
            }
            child = children.get(ancestor);
            if (!child) {
                child = createCemDeclarationScope({ document: declaration.ownerDocument, parent: scope });
                children.set(ancestor, child);
            }
            scopes.set(ancestor, child);
        }
        scope = child;
    }
    return { scope, lineage, receipt };
}

export function sameDeclarationRegistry(original: DeclarationRegistry, incoming: DeclarationRegistry): boolean {
    return original.scope.document === incoming.scope.document && original.lineage.length === incoming.lineage.length
        && original.lineage.every(({ element, name }, i) => {
            const owner = element.deref();
            return !!owner && owner === incoming.lineage[i].element.deref() && name === incoming.lineage[i].name;
        });
}

/** Recheck live DOM synchronously. A same-named replacement cannot inherit authority. */
export function registryCurrent(binding: DeclarationRegistry, declaration: HTMLElement, consumer: Element = declaration): boolean {
    if (binding.scope.document !== declaration.ownerDocument || consumer.ownerDocument !== declaration.ownerDocument
        || binding.receipt !== declaration.getAttribute(SSR_REGISTRY_ATTR)) return false;
    for (let scope: CemDeclarationScope | null = binding.scope; scope; scope = scope.parent) {
        if (scope.disposed) return false;
    }
    let current = declarationRegistryOwner(declaration);
    if (current && (current !== declaration.parentElement || !current.contains(consumer))) return false;
    for (const { element, name } of binding.lineage) {
        if (!current || current !== element.deref() || current.getAttribute(DECLARATION_REGISTRY_ATTR) !== name
            || !validDomDeclarationRegistry(current)) return false;
        current = declarationRegistryOwner(current);
    }
    return !current;
}
