import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '../..');
// Serve the existing story alongside the installed modules it imports.
export const story = ts.transpileModule(await readFile(join(root,
    'packages/cem-elements/src/lib/cem-elements.registration-scope.stories.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;

export async function run({ lib, scenario }) {
    window.registryTrace = [];
    if (scenario === 'story') {
        const { ScopedLogicalLookupWithDocumentGlobalRegistration: contract } = await import(lib + 'scope-story.js');
        const canvasElement = document.createElement('main');
        document.body.append(canvasElement);
        canvasElement.append(contract.render());
        try {
            await contract.play({ canvasElement });
            return { passed: true };
        } catch (error) {
            return { passed: false, message: error.message };
        }
    }

    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const parent = createCemDeclarationScope({ document });
    const child = createCemDeclarationScope({ document, parent });
    const reverse = scenario.endsWith('-child');
    const first = new CemElementRuntime({ declarationScope: reverse ? child : parent });
    const other = new CemElementRuntime({ declarationScope: reverse ? parent : child });
    const icon = scenario.startsWith('icon-');
    const tag = icon ? 'cem-icon' : 'trial-card';
    const events = [];
    const body = document.body;
    const registry = name => {
        const section = document.createElement('section');
        section.dataset.cemRegistry = name;
        body.append(section);
        return section;
    };
    const a = registry('a'), b = registry('b');
    const styles = () => [...document.querySelectorAll('style[data-cem-declaration-style]')];
    let constructor, style;
    const nodes = new Map();
    async function capture(step, detail = {}) {
        await Promise.resolve();
        constructor ??= customElements.get(tag);
        style ??= styles()[0];
        events.push({ step, stable: !!constructor && constructor === customElements.get(tag),
            styles: styles().length, original: style?.isConnected,
            owner: [...nodes].find(([, node]) => style && node.contains(style))?.[0], ...detail });
    }
    async function register(step, loader, container, conflict = false) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (icon) {
            const src = loader === first ? './components.xhtml' : '../src/components/cem-icon/cem-icon.xhtml';
            node.setAttribute('src', src + '#cem-icon');
        } else {
            const template = document.createElement('template');
            template.innerHTML = '<style>span { color: rgb(1, 2, 3); }</style><span>Ready</span>';
            node.append(template);
        }
        if (conflict) node.setAttribute('scope', 'different-style-scope');
        nodes.set(step, node);
        container?.append(node);
        const started = loader.registerDeclaration(node);
        await loader.whenDeclarationSettled(node);
        await capture(step, { started, diagnostics: loader.diagnosticsFor(node).map(d => [d.severity, d.code, d.message]) });
        return node;
    }
    async function consume(step, container) {
        const node = document.createElement(tag);
        if (icon) node.setAttribute('image', '◐');
        container.append(node);
        await first.whenRenderSettled(node);
        await capture(step, { visible: first.hasDeclarationFor(node),
            content: node.querySelector(icon ? '[part~=glyph]' : 'span')?.textContent ?? null,
            diagnostics: first.diagnosticsFor(node).map(d => [d.severity, d.code, d.message]) });
    }
    if (scenario === 'named') {
        const original = await register('first', first, a);
        await consume('before', a);
        original.remove();
        await register('replacement', first, a);
        await consume('after', a);
        a.append(original);
        const reconnected = first.registerDeclaration(original);
        await capture('reconnected', { reconnected });
        await consume('after-reconnect', a);
    } else if (scenario === 'boundaries') {
        const owner = await register('named', first, a);
        await register('outside', first, body);
        await register('sibling', first, b);
        await consume('inside', a);
        await consume('outside-host', body);
        b.append(owner);
        await register('moved', first, b);
        await consume('moved-host', b);
        a.append(owner);
        owner.remove();
        await register('named-remount', first, a);
        await consume('replacement-host', a);
    } else if (scenario.startsWith('cross-')) {
        const local = scenario === 'cross-named';
        const owner = await register('first', first, local ? a : body);
        await register('same-runtime', first, local ? body : a);
        const peer = await register('cross-runtime', other, local ? body : a);
        await consume('inside', a);
        await consume('outside', body);
        peer.remove();
        if (local) body.append(owner);
        await register('replacement', other, body);
    } else if (scenario === 'peer-move') {
        await register('first', first, body);
        const alias = await register('alias', other, body);
        a.append(alias);
        await register('while-moved', other, body);
        alias.remove();
        await register('after-removal', other, body);
        await consume('after', body);
    } else if (scenario === 'move') {
        const owner = await register('first', first, body);
        const alias = await register('alias', other, body);
        alias.remove();
        a.append(owner);
        await register('while-moved', other, body);
        await consume('moved-host', body);
        body.append(owner);
        await register('after-return', other, body);
        await consume('returned-host', body);
    } else {
        const owner = await register('first', first, body);
        await register('local-duplicate', first, body);
        const alias = await register('alias', other, body);
        await register('live-duplicate', other, body);
        await consume('before', body);
        alias.remove();
        await register('incompatible', other, body, true);
        const replacement = await register('replacement', other, body);
        owner.remove();
        await capture('handoff');
        await consume('after', body);
        replacement.remove();
        await capture('removed');
        body.append(alias);
        const reconnected = other.registerDeclaration(alias);
        await capture('reconnected', { reconnected });
        await register('local-remount', first, body);
        child.dispose();
        await capture('child-disposed');
        await register('disposed', reverse ? first : other, body);
        parent.dispose();
        await capture('parent-disposed');
    }
    return { events };
}
