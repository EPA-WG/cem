// One first claim per fresh document. Compare the packed loader with the
// same bytes plus observations at the DOM check, scope decision and binding.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { collectRegistryComparison } from './registry-browser.mjs';

export const cases = [];
for (const relation of ['one', 'shared', 'child', 'independent']) {
    for (const [from, to] of [['page', 'page'], ['a', 'a'], ['page', 'a'], ['a', 'page'],
        ['a', 'b'], ['a', 'inner'], ['inner', 'a']]) {
        cases.push({ relation, from, to, conflict: false });
        if (['child', 'independent'].includes(relation) && ['page-a', 'a-page', 'a-b'].includes(from + '-' + to)) {
            cases.push({ relation, from, to, conflict: true });
        }
    }
}

export const key = (engine, mode, test) => [engine, mode, test.relation, test.from, test.to,
    test.conflict ? 'different' : 'same'].join('-');

export function observe(source) {
    const insert = (statement, log, before = false) => {
        assert.equal(source.split(statement).length, 2, 'expected one occurrence of ' + statement);
        source = source.replace(statement, before ? log + '\n' + statement : statement + '\n' + log);
    };
    insert('const existing = this.declarationsByDocument.get(declarationElement.ownerDocument)?.get(tag);', `
        const observation = { existing: !!existing, incoming: this.domDeclarationOwners.get(declarationElement)?.dataset.cemRegistry ?? 'page' };
        window.registryTrace.push(observation);`);
    insert("if (decision.action === 'reject') {", `
        Object.assign(observation, { action: decision.action, same: !!logicalLookup.sameScope,
            inherited: !!logicalLookup.inherited, browser: !!browserLookup });`, true);
    insert('documentDeclarations.set(tag, effectiveDeclaration);', `
        observation.bound = true;
        observation.effectiveOwner = declarationRegistryOwner(effectiveDeclaration.declarationElement)?.dataset.cemRegistry ?? 'page';`);
    return source;
}

export async function inspect({ relation, from, to, conflict }) {
    window.registryTrace = [];
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    const first = new CemElementRuntime({ declarationScope: root });
    const otherScope = relation === 'shared' || relation === 'one' ? root :
        createCemDeclarationScope({ document, parent: relation === 'child' ? root : null });
    const second = relation === 'one' ? first : new CemElementRuntime({ declarationScope: otherScope });
    const locations = { page: document.body };
    for (const name of ['a', 'b', 'inner']) {
        const registry = document.createElement('section');
        registry.dataset.cemRegistry = name;
        locations[name === 'inner' ? 'a' : 'page'].append(registry);
        locations[name] = registry;
    }
    const tag = 'sample-entry';
    const diagnostics = (loader, element) => loader.diagnosticsFor(element).map(d => [d.severity, d.code, d.message]);
    const registrations = [];
    async function register(loader, location, different) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (different) node.setAttribute('scope', 'other-style-scope');
        const template = document.createElement('template');
        template.innerHTML = '<style>span { color: rgb(1, 2, 3); }</style><span>Ready</span>';
        node.append(template);
        locations[location].append(node);
        const started = loader.registerDeclaration(node);
        await loader.whenDeclarationSettled(node);
        registrations.push({ started, diagnostics: diagnostics(loader, node) });
        return node;
    }
    const owner = await register(first, from, false);
    const constructor = customElements.get(tag);
    let peer, originalStyle;
    const snapshots = {};
    async function mount() {
        const nodes = {};
        for (const [name, container] of Object.entries(locations)) {
            nodes[name] = document.createElement(tag);
            container.append(nodes[name]);
        }
        await Promise.all(Object.values(nodes).map(node => first.whenRenderSettled(node)));
        return nodes;
    }
    function hosts(nodes) {
        return Object.fromEntries(Object.entries(nodes).map(([name, host]) => {
            const span = host.querySelector('span');
            return [name, { first: first.hasDeclarationFor(host), second: second.hasDeclarationFor(host),
                text: span?.textContent ?? null, color: span ? getComputedStyle(span).color : null,
                diagnostics: diagnostics(first, host) }];
        }));
    }
    const initial = await mount();
    async function snapshot(name, fresh = false) {
        const nodes = fresh ? await mount() : undefined;
        await new Promise(done => requestAnimationFrame(() => done()));
        const styles = [...document.querySelectorAll('style[data-cem-declaration-style]')];
        originalStyle ??= styles[0];
        snapshots[name] = { stable: !!constructor && constructor === customElements.get(tag),
            count: styles.length, connected: originalStyle?.isConnected,
            owner: owner.contains(originalStyle) ? 'first' : peer?.contains(originalStyle) ? 'second' : null,
            initial: hosts(initial), fresh: nodes && hosts(nodes) };
    }
    await snapshot('before');
    peer = await register(second, to, conflict);
    await snapshot('claimed', true);
    owner.remove();
    await snapshot('handoff', true);
    peer.remove();
    await snapshot('removed');
    return { registrations, snapshots };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    await collectRegistryComparison({ cases, key, observe, inspect });
}
