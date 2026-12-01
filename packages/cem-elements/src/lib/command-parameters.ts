import { focusSurface, restoreSurfaceFocus } from './surface-references.js';
/** Desktop v1 command resources, consumed from the CEM-ML XML projection. */
// Same-origin frame runtimes can load independent module instances. The symbol marks
// only host-created parameter controls and does not survive HTML serialization.
const privateDialog = Symbol.for('cem.elements.privateCommandDialog');
type Marked = Element & { [privateDialog]?: true };
export function isCemParameterElement(node: Element): boolean {
    return (node as Marked)[privateDialog] === true;
}
export function isCemParameterEvent(event: Event): boolean {
    return event.composedPath().some(node => (node as Marked)[privateDialog] === true);
}

function required(element: Element, attribute: string): string {
    const value = element.getAttribute(attribute);
    if (!value) throw Error('cem.command.invalid-resource');
    return value;
}
function unique(elements: Element[]): Element;
function unique(elements: Element[], optional: true): Element | undefined;
function unique(elements: Element[], optional = false): Element | undefined {
    if (elements.length === 1) return elements[0];
    if (!elements.length && optional) return;
    throw Error('cem.command.ambiguous-resource');
}
function children(element: Element, tag: string): Element[] {
    return Array.from(element.children).filter(node => node.localName === tag);
}

interface Parameter {
    name: string;
    label: string;
    description: string | null;
    type: string;
    sensitive: boolean;
    required: boolean;
    minLength: number;
    choices: Map<string, string>;
}

export function readCommandResource(manifest: Element, id: string, profile: string) {
    if (manifest.localName !== 'manifest' || manifest.getAttribute('version') !== '1') throw Error('cem.command.manifest-version');
    const command = unique(children(manifest, 'command').filter(node => node.getAttribute('id') === id));
    const revision = required(command, 'revision');
    const presentation = unique(children(command, 'presentation'));
    const schema = unique(children(command, 'parameters'));
    const parameters = new Map<string, Parameter>();
    for (const node of children(schema, 'parameter')) {
        const name = required(node, 'name'), type = required(node, 'type');
        const minLength = Number(node.getAttribute('min-length') ?? 0);
        if (parameters.has(name) || !Number.isSafeInteger(minLength) || minLength < 0)
            throw Error('cem.command.invalid-parameter');
        const choices = new Map<string, string>();
        for (const choice of children(node, 'choice')) {
            const value = required(choice, 'value');
            if (choices.has(value)) throw Error('cem.command.duplicate-choice');
            choices.set(value, required(choice, 'label-key'));
        }
        if ((type === 'enum') !== !!choices.size) throw Error('cem.command.invalid-choices');
        parameters.set(name, { name, label: required(node, 'label-key'), description: node.getAttribute('description-key'), type,
            minLength, required: node.getAttribute('required') === 'true', choices,
            sensitive: node.getAttribute('sensitive') === 'true' || node.getAttribute('delivery') === 'endpoint-only' });
    }
    const groups = new Map<string, Map<string, { text: string; accessibleText?: string }>>();
    const directions = new Map<string, string>();
    for (const group of children(manifest, 'resources')) {
        const lang = required(group, 'lang'), messages = new Map<string, { text: string; accessibleText?: string }>();
        if (groups.has(lang)) throw Error('cem.command.duplicate-locale');
        for (const msg of children(group, 'message')) {
            const key = required(msg, 'key');
            if (messages.has(key)) throw Error('cem.command.duplicate-message');
            messages.set(key, { text: msg.textContent ?? '', accessibleText: msg.getAttribute('accessible-text')?.trim() || undefined });
        }
        groups.set(lang, messages);
        const dir = group.getAttribute('dir');
        if (dir === 'ltr' || dir === 'rtl') directions.set(lang, dir);
    }
    const defaultLocale = required(manifest, 'default-locale');
    if (!groups.has(defaultLocale)) throw Error('cem.command.default-locale');
    const shortcutProfiles = children(manifest, 'shortcut-profile').map(node => node.cloneNode(true) as Element);
    function shortcutFor(name: string) {
        const shortcuts = unique(shortcutProfiles.filter(node => node.getAttribute('id') === name));
        const binding = unique(children(shortcuts, 'binding').filter(node => node.getAttribute('command-id') === id
            && node.getAttribute('command-revision') === revision));
        if (binding.getAttribute('match') !== 'key' || binding.getAttribute('target') !== 'focused-content'
            || binding.getAttribute('repeat') !== 'ignore') throw Error('cem.command.unsupported-binding');
        const modifiers = unique(children(binding, 'modifiers'));
        const key = required(binding, 'key').toLowerCase();
        const ctrl = modifiers.getAttribute('control') === 'true', shift = modifiers.getAttribute('shift') === 'true';
        const alt = modifiers.getAttribute('alt') === 'true', meta = modifiers.getAttribute('meta') === 'true';
        const shortcut = [ctrl && 'Control', alt && 'Alt', shift && 'Shift', meta && 'Meta', key.toUpperCase()].filter(Boolean).join('+');
        return { shortcut, matches(event: KeyboardEvent) {
            return !event.defaultPrevented && !event.repeat && !event.isComposing && event.keyCode !== 229
                && !event.getModifierState('AltGraph') && event.key.toLowerCase() === key
                && event.ctrlKey === ctrl && event.shiftKey === shift && event.altKey === alt && event.metaKey === meta;
        } };
    }
    const resultSchema = unique(children(command, 'result'), true);
    const caller = resultSchema && unique(children(resultSchema, 'deliver-result').filter(rule =>
        rule.getAttribute('to') === 'originating-invoker'), true);
    const fields = new Set(caller?.getAttribute('fields')?.split(/\s+/));
    const callerReceivesStatus = fields.has('invocationId') && fields.has('status');
    const callerReceivesCode = fields.has('code');
    const templates = children(manifest, 'template').filter(node => node.getAttribute('command-revision') === revision &&
        node.getAttribute('kind') === 'parameter-form').map(node => node.cloneNode(true) as Element);
    function message(locale: string, name: string) {
        const lang = groups.get(locale)?.has(name) ? locale : defaultLocale;
        return { ...(groups.get(lang)?.get(name) ?? { text: name }), lang, dir: directions.get(lang) ?? 'auto' };
    }
    return { id, revision, parameters, defaultLocale, templates, callerReceivesStatus, callerReceivesCode, parameterDialog: command.getAttribute('parameter-dialog'),
        title: required(presentation, 'name-key'), menu: required(presentation, 'menu-name-key'),
        description: required(presentation, 'description-key'), ...shortcutFor(profile), shortcutFor,
        message, direction: (locale: string) => directions.get(locale) ?? 'auto',
    };
}

type Resource = ReturnType<typeof readCommandResource>;
export interface CommandPresentation {
    lang: string;
    dir: string;
    message(key: string): { text: string; lang: string; dir: string; accessibleText?: string };
}
export function manifestCommandPresentation(resource: Resource, lang: string): CommandPresentation {
    return { lang, dir: resource.direction(lang), message: key => resource.message(lang, key) };
}
export class ParameterFormError extends Error {
    constructor(readonly code: 'invalid-parameter-form' | 'parameter-form-unavailable' | 'parameters-required') { super(code); }
}

function templateBody(template: Element): ParentNode {
    // HTML templates keep children in content. XML resource projections keep them inline.
    return (template as HTMLTemplateElement).content ?? template;
}

export function resolveParameterForm(root: HTMLElement, resource: Resource, explicit: string | null,
    boundary: (node: HTMLElement) => boolean): ParentNode | undefined {
    const reference = explicit ?? resource.parameterDialog;
    const id = reference ?? resource.id;
    const candidates: Element[] = [];
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
        acceptNode(node) {
            const element = node as HTMLElement;
            if (boundary(element) || element.parentElement?.localName === 'cem-element') return NodeFilter.FILTER_REJECT;
            return element.matches('template[kind="parameter-form"], cem-element[kind="parameter-form"]') &&
                (element.getAttribute('resource-id') ?? element.id) === id ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        },
    });
    for (let node = walker.nextNode(); node; node = walker.nextNode()) candidates.push(node as Element);
    const matches = candidates.length ? candidates : resource.templates.filter(template => template.getAttribute('resource-id') === id);
    if (!matches.length) {
        if (reference !== null) throw new ParameterFormError('parameter-form-unavailable');
        return;
    }
    const revisions = matches.filter(el => !el.hasAttribute('command-revision') || el.getAttribute('command-revision') === resource.revision);
    if (revisions.length !== 1 || !id) throw new ParameterFormError('invalid-parameter-form');
    const declaration = revisions[0];
    const body = templateBody(declaration.localName === 'cem-element' ? unique(children(declaration, 'template')) : declaration);
    const wrapper = body.firstElementChild;
    if (body.childElementCount === 1 && wrapper?.localName === 'cem-dialog') {
        if (wrapper.getAttribute('mode') !== 'nonmodal') throw new ParameterFormError('invalid-parameter-form');
        return wrapper;
    }
    return body;
}

const tags = new Set(['span', 'form', 'label', 'select', 'option', 'input', 'button']);
const attrs = new Set(['slot', 'id', 'name', 'type', 'value', 'aria-labelledby', 'text-key', 'submit-role',
    'required', 'disabled', 'selected', 'autocomplete', 'formnovalidate', 'for', 'aria-label', 'aria-describedby']);

/** Build only inertly described native controls. The XML is never injected as HTML. */
function copyControl(document: Document, source: Element): HTMLElement {
    if (!tags.has(source.localName)) throw Error('cem.command.unsupported-form');
    const node = document.createElement(source.localName);
    for (const attribute of source.attributes) {
        if (attrs.has(attribute.name)) node.setAttribute(attribute.name, attribute.value);
        else if (!(source.localName === 'form' && attribute.name === 'method' && attribute.value === 'dialog'))
            throw Error('cem.command.unsupported-form');
    }
    for (const child of source.childNodes) {
        if (child.nodeType === Node.ELEMENT_NODE) node.append(copyControl(document, child as Element));
        else if (child.nodeType === Node.TEXT_NODE) node.append(child.textContent ?? '');
    }
    return node;
}

export function openCommandParameters(root: HTMLElement, resource: Resource, presentation: CommandPresentation,
    accept: (values: Readonly<Record<string, string>>) => void, cancel: () => void,
    options: { source?: ParentNode; seed?: readonly [string, string]; entry: HTMLElement }) {
    const { source, seed, entry } = options;
    const fields = new Map(resource.parameters);
    for (const [name, field] of fields) {
        if (field.type === 'string' || field.type === 'enum') continue;
        if (field.required) throw new ParameterFormError('parameters-required');
        fields.delete(name);
    }
    const document = root.ownerDocument;
    const dialog = document.createElement('dialog');
    dialog.setAttribute('data-cem-command-parameters', resource.id);
    if (source) {
        for (const child of source.children) dialog.append(copyControl(document, child));
    } else {
        const form = document.createElement('form');
        dialog.append(form);
        for (const field of fields.values()) {
            const label = document.createElement('label'), text = document.createElement('span');
            text.setAttribute('text-key', field.label);
            const control = field.type === 'enum' ? document.createElement('select') : document.createElement('input');
            if (control.localName === 'select') {
                control.append(document.createElement('option'));
                for (const [value, labelKey] of field.choices) {
                    const option = document.createElement('option');
                    option.value = value; option.setAttribute('text-key', labelKey); control.append(option);
                }
            }
            control.name = field.name; label.append(text, control); form.append(label);
            if (field.description) {
                const hint = document.createElement('span');
                hint.id = crypto.randomUUID();
                hint.setAttribute('text-key', field.description);
                control.setAttribute('aria-describedby', hint.id);
                form.append(hint);
            }
        }
        const button = document.createElement('button');
        button.type = 'submit'; button.setAttribute('submit-role', 'accept'); button.setAttribute('text-key', resource.title);
        form.append(button);
    }
    // IDREFs are document-wide in light DOM. Concurrent forms can use the same template.
    const ids = new Map<string, string>();
    for (const node of dialog.querySelectorAll('[id]')) {
        if (ids.has(node.id)) throw Error('cem.command.duplicate-form-id');
        const scoped = 'cem-form-' + crypto.randomUUID();
        ids.set(node.id, scoped); node.id = scoped;
    }
    for (const attribute of ['for', 'aria-labelledby', 'aria-describedby']) {
        for (const node of dialog.querySelectorAll('[' + attribute + ']')) {
            const names = required(node, attribute).trim().split(/\s+/);
            if (names.some(name => !ids.has(name))) throw Error('cem.command.invalid-form-label');
            node.setAttribute(attribute, names.map(name => ids.get(name)).join(' '));
        }
    }
    const form = unique([...dialog.querySelectorAll('form')]) as HTMLFormElement;
    const controls = new Map<string, HTMLInputElement | HTMLSelectElement>();
    const submitters = new Map<Element, string>();
    for (const element of form.elements) {
        if (element.localName === 'button' && element.getAttribute('type') === 'submit'
            && ['accept', 'cancel'].includes(element.getAttribute('submit-role') ?? '')) {
            const role = element.getAttribute('submit-role')!;
            submitters.set(element, role);
            if (role === 'cancel') (element as HTMLButtonElement).formNoValidate = true;
            continue;
        }
        const name = required(element, 'name'), field = fields.get(name);
        if (!field || controls.has(name) || element.localName !== (field.type === 'enum' ? 'select' : 'input')
            || (element.localName === 'input' && (element as HTMLInputElement).type !== 'text'))
            throw Error('cem.command.invalid-form-binding');
        const control = element as HTMLInputElement | HTMLSelectElement;
        if (field.required && control.disabled) throw Error('cem.command.invalid-form-binding');
        if (field.type === 'enum') {
            const options = [...(control as HTMLSelectElement).options];
            if (options.some(option => option.value && !field.choices.has(option.value)) ||
                (field.required && !options.some(option => option.value && !option.disabled))) throw Error('cem.command.invalid-form-binding');
        }
        control.required = field.required;
        if (control.localName === 'input') (control as HTMLInputElement).minLength = field.minLength;
        // Keep the binding in this collector. Native FormData must omit the draft
        // even if an unrelated collector enumerates every form in the document.
        control.removeAttribute('name');
        controls.set(name, control);
    }
    if (controls.size !== fields.size || ![...submitters.values()].includes('accept'))
        throw Error('cem.command.incomplete-form');

    function prepareLocalization(next: CommandPresentation) {
        const { lang } = next;
        const title = next.message(resource.title);
        const messages = Array.from(dialog.querySelectorAll<HTMLElement>('[text-key]'),
            node => ({ node, message: next.message(required(node, 'text-key')) }));
        return () => {
            dialog.lang = title.lang;
            dialog.dir = next.dir;
            dialog.setAttribute('aria-label', title.accessibleText ?? title.text);
            form.lang = lang;
            for (const { node, message } of messages) {
                node.lang = message.lang;
                node.dir = message.dir;
                if (node.textContent !== message.text) node.textContent = message.text;
            }
            // The accessibility object for a field needs the label language directly.
            // Resolve explicit ID references before the native label association.
            for (const control of controls.values()) {
                const nativeLabels = Array.from(control.labels ?? []);
                const references = control.getAttribute('aria-labelledby')?.split(/\s+/);
                const labels = references ? references.map(id => dialog.querySelector<HTMLElement>('#' + id)) : nativeLabels;
                const label = labels.map(node => node?.matches('[text-key]') ? node : node?.querySelector<HTMLElement>('[text-key]'))
                    .find(node => node !== undefined && node !== null);
                const labelLanguage = label?.lang || lang;
                control.lang = labelLanguage;
                for (const nativeLabel of nativeLabels) nativeLabel.lang = labelLanguage;
            }
        };
    }
    form.addEventListener('submit', event => {
        if (event.defaultPrevented || event.target !== form) return;
        event.preventDefault();
        if (!dialog.open || dialog.parentElement !== root || !root.isConnected || !dialog.contains(form)) return;
        const button = event.submitter;
        if (!event.isTrusted || !button || !submitters.has(button) || !form.contains(button) || button.matches(':disabled')) return;
        if (submitters.get(button) === 'cancel') return cancel();
        if (!form.reportValidity()) return;
        const values: Record<string, string> = Object.create(null);
        for (const [name, control] of controls) {
            const field = resource.parameters.get(name);
            if (!field || control.form !== form || !form.contains(control)) return;
            const value = control.value;
            if ((!value || control.disabled) && !field.required) continue;
            if (control.disabled || value.length < field.minLength || (field.required && !value)
                || (field.type === 'enum' && !field.choices.has(value))) {
                control.setAttribute('aria-invalid', 'true');
                control.focus();
                return;
            }
            values[name] = value;
        }
        accept(Object.freeze(values));
    });
    form.addEventListener('input', event => (event.target as Element).removeAttribute('aria-invalid'));
    dialog.addEventListener('close', cancel);
    dialog.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
            event.preventDefault(); cancel();
        }
    });
    // Keep text, composition, keystrokes and clipboard events out of bubbling view bindings.
    for (const event of ['beforeinput','input','change','keydown','keyup','keypress','compositionstart','compositionupdate',
        'compositionend','paste','copy','cut','submit','formdata','click']) dialog.addEventListener(event, e => e.stopPropagation());
    const initial = seed && controls.get(seed[0]);
    if (seed && initial) initial.value = seed[1];
    for (const element of [dialog, ...dialog.querySelectorAll('*')]) {
        Object.defineProperty(element, privateDialog, { value: true });
    }
    prepareLocalization(presentation)();
    root.append(dialog);
    try {
        dialog.show();
        if (!document.hasFocus() || !dialog.contains(document.activeElement)) focusSurface(root, dialog);
    } catch (error) { dialog.remove(); throw error; }
    const acceptButtons = Array.from(submitters).filter(([, role]) => role === 'accept').map(([button]) =>
        [button as HTMLButtonElement, (button as HTMLButtonElement).disabled] as const);
    return { prepareLocalization, fence(pending: boolean) {
        for (const [button, disabled] of acceptButtons) button.disabled = pending || disabled;
    }, close() {
        dialog.removeEventListener('close', cancel);
        for (const control of controls.values()) control.value = '';
        const ownsFocus = document.hasFocus() && dialog.contains(document.activeElement);
        // Firefox can restore the original invoker even after focus has moved
        // outside a nonmodal dialog. Retire that task without running native focus steps.
        if (ownsFocus) dialog.close();
        dialog.remove();
        dialog.open = false;
        if (ownsFocus && entry) restoreSurfaceFocus(root, entry);
    } };
}
