import type { SerializedPayloadNode } from './cem-elements.js';
import { classifyRetainedPayloadElement, type CemRetainedPayloadContract } from './retained-payload-contract.js';

export interface NormalizedChoiceOption {
    value: string;
    label: string;
    disabled: boolean;
    defaultSelected: boolean;
    placeholder?: boolean;
    children: SerializedPayloadNode[];
    rich: boolean;
    group: number;
}

export interface NormalizedChoiceGroup {
    label: string;
    disabled: boolean;
    options: NormalizedChoiceOption[];
}

export interface NormalizeChoiceOptionsResult {
    groups: NormalizedChoiceGroup[];
    options: NormalizedChoiceOption[];
    issue: string | null;
}

const INTERACTIVE_DESCENDANTS = new Set([
    'a',
    'audio',
    'button',
    'details',
    'embed',
    'iframe',
    'input',
    'object',
    'select',
    'summary',
    'textarea',
    'video',
]);

export function normalizeChoiceOptions(nodes: readonly SerializedPayloadNode[], contract: CemRetainedPayloadContract | null): NormalizeChoiceOptionsResult {
    if (!contract || contract.topology === 'recursive') throw new TypeError('cem.choice.payload_contract: expected a flat or grouped declaration-owned payload contract');
    const authored = nodes.filter(
        (node): node is Extract<SerializedPayloadNode, { kind: 'element' }> =>
            node.kind === 'element' && node.attributes.slot !== 'label' && node.attributes.slot !== 'help',
    );
    const vocabularies = new Set<number>();
    for (const node of authored) {
        const role = classifyRetainedPayloadElement(contract, node);
        if (!role) continue;
        vocabularies.add(role.vocabulary);
        if (role.role === 'group') for (const child of node.children) {
            if (child.kind !== 'element') continue;
            const item = classifyRetainedPayloadElement(contract, child);
            if (item?.role === 'item') vocabularies.add(item.vocabulary);
        }
    }
    if (vocabularies.size > 1) {
        return { groups: [], options: [], issue: 'Do not mix declared choice payload vocabularies.' };
    }

    const groups: NormalizedChoiceGroup[] = [];
    let loose: NormalizedChoiceGroup | undefined;
    let issue: string | null = null;
    const seenValues = new Set<string>();

    const appendOption = (
        node: Extract<SerializedPayloadNode, { kind: 'element' }>,
        group: NormalizedChoiceGroup,
        inheritedDisabled: boolean,
    ) => {
        if (!isNativeOption(node) && !Object.hasOwn(node.attributes, 'value')) {
            issue ??= 'Every custom choice item requires an explicit value attribute; the invalid option was omitted.';
            return;
        }
        if (containsInteractiveContent(node.children)) {
            issue ??= 'Interactive descendants are not allowed inside a choice item; the invalid option was omitted.';
            return;
        }
        const label = node.attributes.label ?? collapseText(node.children);
        const value = node.attributes.value ?? label;
        if (seenValues.has(value)) {
            issue ??= `Duplicate option value "${value}" was omitted; values are component identities.`;
            return;
        }
        seenValues.add(value);
        const option: NormalizedChoiceOption = {
            value,
            label,
            disabled: inheritedDisabled || Object.hasOwn(node.attributes, 'disabled'),
            defaultSelected: Object.hasOwn(node.attributes, 'selected'),
            ...(Object.hasOwn(node.attributes, 'data-placeholder') ? { placeholder: true } : {}),
            children: node.children,
            rich: hasRichContent(node.children),
            group: groups.indexOf(group),
        };
        group.options.push(option);
    };

    for (const node of authored) {
        const role = classifyRetainedPayloadElement(contract, node);
        if (role?.role === 'item') {
            loose ??= { label: '', disabled: false, options: [] };
            if (!groups.includes(loose)) groups.push(loose);
            appendOption(node, loose, false);
            continue;
        }
        if (role?.role !== 'group') continue;
        const label = node.attributes.label ?? '';
        if (!label) issue ??= 'A choice group requires a non-empty label attribute.';
        const group: NormalizedChoiceGroup = {
            label,
            disabled: Object.hasOwn(node.attributes, 'disabled'),
            options: [],
        };
        groups.push(group);
        for (const child of node.children) {
            if (child.kind === 'element' && classifyRetainedPayloadElement(contract, child)?.role === 'item') {
                appendOption(child, group, group.disabled);
            }
        }
        loose = undefined;
    }

    const options = groups.flatMap((group, groupIndex) =>
        group.options.map((option) => ({ ...option, group: groupIndex })),
    );
    return { groups, options, issue };
}

function containsInteractiveContent(nodes: readonly SerializedPayloadNode[]): boolean {
    return nodes.some((node) => {
        if (node.kind !== 'element') return false;
        if (
            INTERACTIVE_DESCENDANTS.has(node.tag)
            || Object.hasOwn(node.attributes, 'tabindex')
            || Object.hasOwn(node.attributes, 'contenteditable')
        ) {
            return true;
        }
        return containsInteractiveContent(node.children);
    });
}

function hasRichContent(nodes: readonly SerializedPayloadNode[]): boolean {
    return nodes.some((node) => node.kind === 'element' || node.kind === 'comment');
}

function collapseText(nodes: readonly SerializedPayloadNode[]): string {
    return nodes
        .map((node) => (node.kind === 'text' || node.kind === 'comment' ? node.text : collapseText(node.children)))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
}

// Native HTML options retain their text-derived value contract. Custom declared
// items require explicit identities, regardless of their spelling or namespace.
function isNativeOption(node: Extract<SerializedPayloadNode, { kind: 'element' }>): boolean {
    return node.tag.slice(node.tag.lastIndexOf(':') + 1) === 'option'
        && (!node.namespace || node.namespace === 'http://www.w3.org/1999/xhtml');
}
