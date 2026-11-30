// The containing host and an iframe's component runtime can load separate module
// instances. Keep their read-only command-name lookup in the element's realm.
const scopesKey = Symbol.for('cem.application.command-scopes');
type Scopes = WeakMap<Element, Map<string, number>>;
function scopes(element: Element): Scopes {
    const doc = element.ownerDocument as Document & { [scopesKey]?: Scopes };
    return doc[scopesKey] ??= new WeakMap();
}

export function registerCommandScope(element: HTMLElement, id: string) {
    const registry = scopes(element);
    const ids = registry.get(element) ?? new Map<string, number>();
    registry.set(element, ids);
    ids.set(id, (ids.get(id) ?? 0) + 1);
    return () => {
        const count = ids.get(id)! - 1;
        if (count) ids.set(id, count);
        else ids.delete(id);
        if (!ids.size) registry.delete(element);
    };
}

export function resourceBinding(element: Element, id: string) {
    const command = element.getAttribute('command'), alias = element.getAttribute('command-id');
    if (command !== '--' + id && alias !== id) return;
    return command !== null && alias !== null ? 'conflict' : 'bound';
}

/** The surface capability leaves registered resource commands to their application. */
export function applicationOwnsCommand(host: HTMLElement) {
    if (!host.hasAttribute('command-id') && !host.getAttribute('command')?.startsWith('--')) return false;
    const registry = scopes(host);
    for (let node: Element | null = host; node; node = node.parentElement) {
        const ids = registry.get(node);
        if (ids) return [...ids.keys()].some(id => resourceBinding(host, id));
        if (node.localName === 'cem-application') break;
    }
    return false;
}
