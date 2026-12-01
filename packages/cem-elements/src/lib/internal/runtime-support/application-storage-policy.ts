import { matchesGlobSegment } from './application-network-policy.js';

export type StorageFamily = 'local-storage' | 'session-storage' | 'named-store';
export type StorageOperation = 'read' | 'set' | 'remove' | 'subscribe' | 'enumerate' | 'clear';
type Rule = (operation: StorageOperation, key?: string) => boolean;
export type StorageLayer = readonly Rule[];
const families = ['local-storage', 'session-storage', 'named-store'];
const operations = ['read', 'set', 'remove', 'subscribe', 'enumerate', 'clear'];

function invalid(): never { throw new TypeError('Invalid application storage policy'); }
export function denyStorage(): never { throw new DOMException('Application storage operation denied', 'NotAllowedError'); }

function attributes(element: Element, allowed: readonly string[]) {
    if (Array.from(element.attributes).some(attr => !allowed.includes(attr.name))) invalid();
}

export function keyMatcher(mask: string) {
    const segments = mask.split('/');
    const recursive = segments.at(-1) === '**';
    if (recursive) segments.pop();
    if (!mask || segments.some(segment => segment.includes('**'))) invalid();
    return (key: string) => {
        const actual = key.split('/');
        return (recursive ? actual.length >= segments.length : actual.length === segments.length)
            && segments.every((segment, i) => matchesGlobSegment(segment, actual[i]));
    };
}

/** Match the exact logical key before any physical namespace or key encoding. */
function rules(element: Element, family: string): StorageLayer {
    return Array.from(element.children, node => {
        if (node.localName !== 'allow' || node.namespaceURI !== element.namespaceURI || node.childElementCount) invalid();
        attributes(node, ['key', 'key-mask', 'operations']);
        const exact = node.getAttribute('key'), mask = node.getAttribute('key-mask');
        if (exact !== null && mask !== null) invalid();
        const rights = node.getAttribute('operations')?.trim().split(/\s+/);
        if (!rights?.every(right => operations.includes(right)
            && (family === 'named-store' || right !== 'clear' && right !== 'enumerate'))) invalid();
        if (rights.includes('clear') && (exact !== null || mask !== null)) invalid();
        const match = exact !== null ? (key: string) => key === exact : mask === null ? undefined : keyMatcher(mask);
        return (operation, key) => rights.includes(operation) && (key === undefined || !match || match(key));
    });
}

export function isStorageDeclaration(node: Element) {
    return families.includes(node.getAttribute('api') ?? '') && ['filter', 'export'].includes(node.localName);
}

interface Declaration {
    readonly family: string;
    readonly to: string | null;
    readonly scope: string | null;
    readonly lifetime: string | null;
    readonly layer: StorageLayer;
}

export class ApplicationStoragePolicy {
    private readonly declarations: Declaration[];
    constructor(policy?: Element) {
        this.declarations = Array.from(policy?.children ?? []).filter(isStorageDeclaration).map(node => {
            const family = node.getAttribute('api')!;
            const exporting = node.localName === 'export';
            const allowed = exporting ? ['api', 'to', 'scope'] : ['api'];
            if (family === 'named-store') allowed.push('lifetime', ...(!exporting ? ['scope'] : []));
            attributes(node, allowed);
            const to = node.getAttribute('to'), scope = node.getAttribute('scope'), lifetime = node.getAttribute('lifetime');
            if ((exporting && !to) || scope === '' || (family === 'named-store' && exporting && !scope)
                || (lifetime !== null && lifetime !== 'local' && lifetime !== 'session')) invalid();
            return { family, to, scope, lifetime, layer: rules(node, family) };
        });
    }

    filters(family: StorageFamily, scope?: string, kind?: 'local' | 'session') {
        return this.declarations.filter(rule => rule.to === null && rule.family === family &&
            (rule.scope === null || rule.scope === scope) && (rule.lifetime === null || rule.lifetime === kind)).map(rule => rule.layer);
    }

    exports(family: StorageFamily, id: string, scope: string | null, kind?: 'local' | 'session', required = false) {
        if (!id && !required) return [];
        const offers = this.declarations.filter(rule => rule.family === family && rule.to === id);
        if (!offers.length && !required) return [];
        const matching = offers.filter(rule => rule.scope === scope && (rule.lifetime === null || rule.lifetime === kind));
        if (!matching.length) denyStorage();
        return matching.map(rule => rule.layer);
    }
}

export function permitsStorage(layers: readonly StorageLayer[], operation: StorageOperation, key?: string) {
    return layers.every(layer => layer.some(rule => rule(operation, key)));
}
