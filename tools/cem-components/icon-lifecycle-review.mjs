// Observe the authority fixture and the lifecycle experiment in fresh pages.
// No runtime installation callback. Each declaration has one explicit caller.
import assert from 'node:assert/strict';
import { collectRegistryComparison } from './registry-browser.mjs';
import { guardedResponses } from './icon-source-fixture.mjs';
import { cases, key } from './icon-lifecycle-cases.mjs';

const variant = process.argv[4];
assert.ok(['guarded', 'lifecycle', 'handoff'].includes(variant));
const responses = variant === 'guarded' ? guardedResponses :
    variant === 'handoff' ? (await import('./icon-handoff-fixture.mjs')).handoffResponses :
    (await import('./icon-lifecycle-fixture.mjs')).lifecycleResponses;

// Read the actual dependency sets on both sides, independently of the
// handle events. A successful native child can survive a failed parent.
function candidate(loader, styles) {
    const modules = responses(loader, styles);
    modules['cem-elements.js'] += `
window.fixtureEdges = tag => {
    const provider = inspectBrowserTagRegistration(customElements.get(tag))?.declaration;
    if (!provider) return [];
    return [...(declarationStyleOwners.get(provider)?.fixtureParents ?? [])].map(p => p.producedTag).sort();
};`;
    return modules;
}

const graph = new Map();
for (const [name, edges] of Object.entries({
    self: ['a'], pair: ['b', 'a'], opposite: ['b', 'a'], limit: ['b', 'c', 'd', null], valid: ['b', 'c', null],
})) {
    for (const [index, dep] of edges.entries()) {
        const tag = 'test-' + 'abcd'[index];
        const edge = dep ? ' requires="./test-' + dep + '.xhtml#test-' + dep + '"' : '';
        graph.set('/' + name + '/' + tag + '.xhtml', { contentType: 'application/xhtml+xml',
            body: '<cem-element tag="' + tag + '"><template id="' + tag + '" type="text/cem-ml"' +
                edge + '>{span | Ready}</template></cem-element>' });
    }
}

async function inspect({ group, name, variant }) {
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const { lookupCemDeclarationScopeRegistration } = await import('/node_modules/@epa-wg/cem-elements/dist/lib/declaration-scope.js');
    const root = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationScope: root });
    const nav = 'cem-nav', theme = 'cem-theme-switch', button = 'cem-icon-button', icon = 'cem-icon';
    const tags = group === 'graph' ? ['test-a', 'test-b', 'test-c', 'test-d'] : [icon, button, nav, theme];
    const src = tag => new URL(group === 'graph' ? '/' + name + '/' + tag + '.xhtml' :
        '../src/components/' + tag + '/' + tag + '.xhtml', document.baseURI).href;
    const events = [], snapshots = {}, nodes = new Map(), attempts = [], ids = new Map();
    const id = value => {
        if (!value) return null;
        if (!ids.has(value)) ids.set(value, ids.size + 1);
        return ids.get(value);
    };
    function create(label, tag, bundle = false) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        node.setAttribute('src', (bundle ? './components.xhtml' : src(tag)) + '#' + tag);
        nodes.set(node, label);
        document.body.append(node);
        return node;
    }
    const codes = node => runtime.diagnosticsFor(node).map(d => d.code);
    function start(node, label = nodes.get(node)) {
        const before = codes(node).length;
        const entry = { label, status: 'pending' };
        attempts.push(entry);
        const task = async () => {
            entry.started = runtime.registerDeclaration(node);
            await runtime.whenDeclarationSettled(node);
            entry.status = 'settled';
            entry.accepted = runtime.declarationOwners.has(node);
            entry.codes = codes(node).slice(before);
        };
        return task().catch(error => { entry.status = 'exception'; entry.error = error.message; });
    }
    function snapshot(step) {
        const styles = [...document.querySelectorAll('style[data-cem-declaration-style]')];
        snapshots[step] = {
            definitions: tags.filter(t => customElements.get(t)).map(tag => [tag, id(customElements.get(tag))]),
            logical: tags.filter(t => lookupCemDeclarationScopeRegistration(root, t).sameScope),
            local: tags.filter(t => runtime.declarationsByDocument.get(document)?.has(t)),
            owners: [...nodes].filter(([node]) => runtime.declarationOwners.has(node)).map(([, label]) => label),
            edges: tags.flatMap(tag => window.fixtureEdges(tag).map(parent => [parent, tag])),
            styles: styles.map(s => [id(s), nodes.get(s.parentElement), s.dataset.cemStyleKey]),
            glyphs: [...document.querySelectorAll('[part~=glyph]')].map(g => [id(g), g.textContent]),
            traceLength: window.registryTrace.length,
        };
    }
    async function render() {
        const host = document.createElement(button);
        host.setAttribute('image', '◐');
        host.setAttribute('aria-label', 'Theme');
        document.body.append(host);
        await runtime.whenRenderSettled(host);
        const child = host.querySelector(icon);
        if (child) await runtime.whenRenderSettled(child);
    }
    async function within(task, ms) {
        let timer;
        try {
            return await Promise.race([task.then(() => true),
                new Promise(done => { timer = setTimeout(() => done(false), ms); })]);
        } finally { clearTimeout(timer); }
    }
    async function barrier(check) {
        const end = performance.now() + 15000;
        while (!check()) {
            if (performance.now() > end) throw Error('missing barrier ' + JSON.stringify(events));
            await new Promise(done => setTimeout(done, 5));
        }
    }
    const frame = () => new Promise(done => requestAnimationFrame(done));
    const native = customElements.define.bind(customElements);
    let fail;
    customElements.define = (tag, ...args) => {
        if (tag === fail) {
            fail = undefined;
            events.push(['failure', tag]);
            snapshot('defining');
            throw new DOMException('Injected definition failure', 'NotSupportedError');
        }
        native(tag, ...args);
        events.push(['defined', tag]);
    };
    let release;
    const held = new Promise(done => { release = done; });
    const gate = group === 'shared' ? button : group === 'stale' ? icon : null;
    let blocked = false;
    const load = runtime.loadSrcDocument.bind(runtime);
    runtime.loadSrcDocument = async (url, ...args) => {
        events.push(['read', url]);
        const response = await load(url, ...args);
        if (gate && url === src(gate) && !blocked) {
            blocked = true;
            events.push(['hold', gate]);
            await held;
            events.push(['return', gate]);
        }
        return response;
    };
    let heldParse;
    const parsed = runtime.loadSrcDocumentParsed.bind(runtime);
    runtime.loadSrcDocumentParsed = (node, url) => {
        const result = parsed(node, url);
        events.push(['request', url, id(result)]);
        if (gate && url === src(gate)) heldParse ??= result;
        return result;
    };
    if (group === 'graph') {
        const tasks = [start(create('a', 'test-a'))];
        if (name === 'opposite') tasks.push(start(create('b', 'test-b')));
        if (['self', 'pair', 'opposite'].includes(name)) {
            // Start the deadlock watchdog after the cyclic edges are present.
            await barrier(() => window.registryTrace.filter(e => e.phase === 'source').length >= (name === 'self' ? 1 : 2));
        }
        events.push(['completed', await within(Promise.all(tasks), 4000)]);
        snapshot('final');
    } else if (group === 'rollback') {
        if (name === 'shared') {
            await start(create('keeper', theme));
            await render();
        }
        snapshot('before');
        fail = name === 'icon' ? icon : name === 'button' ? button : nav;
        const requester = create('root', nav);
        await start(requester);
        await frame();
        snapshot('failed');
        await start(requester, 'retry');
        snapshot('retried');
        if (!runtime.declarationOwners.has(requester)) await start(create('replacement', nav));
        await render();
        snapshot('restored');
        await start(create('duplicate', nav));
        snapshot('final');
    } else {
        const first = create('first', group === 'shared' ? nav : button);
        const one = start(first);
        await barrier(() => blocked);
        let second, two;
        if (group === 'shared' || name === 'queued') {
            second = create('second', group === 'shared' ? theme : button, name === 'queued');
            two = start(second);
            await barrier(() => group === 'shared'
                ? events.filter(e => e[0] === 'request' && e[1] === src(button)).length === 2
                : window.registryTrace.filter(e => e.phase === 'source' && e.tag === button).length === 2);
        }
        snapshot('held');
        const cancelled = [];
        if (['first', 'both', 'reinsert', 'source'].includes(name)) {
            if (name === 'source') first.setAttribute('src', './components.xhtml#' + button);
            else first.remove();
            if (name === 'reinsert') document.body.append(first);
            cancelled.push(one);
        }
        if (['second', 'both', 'queued'].includes(name)) {
            second.remove();
            cancelled.push(two);
        }
        if (cancelled.length) events.push(['early', await within(Promise.all(cancelled), 1000)]);
        snapshot('cancelled');
        if (['reinsert', 'source'].includes(name) && attempts[0].status === 'settled') {
            events.push(['fresh', await within(start(first, 'retry'), 10000)]);
            await render();
            snapshot('fresh');
        }
        release();
        await heldParse;
        events.push(['parsed', id(heldParse)]);
        await Promise.all([one, two]);
        await frame();
        await frame();
        snapshot('returned');
        if (customElements.get(button) && !snapshots.fresh) await render();
        snapshot('final');
    }
    return { variant, snapshots, events, attempts };
}

const selection = cases.filter(t => !process.argv[5] || key('', '', t).includes(process.argv[5]));
assert.ok(selection.length);
await collectRegistryComparison({ cases: selection, key, candidate, resources: graph, inspect, assets: () => ({ variant }) });
