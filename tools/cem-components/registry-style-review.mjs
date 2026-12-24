// Isolate attribute changes. Do not insert hosts, reconnect declarations or
// manually reconcile while checking loss and restoration of eligibility.
import { collectRegistryComparison } from './registry-browser.mjs';
import { ancestryResponses } from './registry-ancestry-fixture.mjs';
import { edit } from './registry-loader-fixture.mjs';
import { filteredResponses } from './registry-style-fixture.mjs';

const variant = process.argv[4];
if (!['control', 'filtered'].includes(variant)) throw Error('Choose control or filtered');

function observed(loader, styles) {
    const responses = variant === 'filtered' ? filteredResponses(loader, styles)
        : ancestryResponses(loader, styles, '--ssr-commit');
    const name = 'declaration-style-ownership.js';
    const anchor = 'function reconcileDocument(registrations, records) {';
    responses[name] = edit(responses[name], anchor, `${anchor}
    if (window.registryTrace && records.length) window.registryTrace.push({
        step: window.registryStep,
        records: records.map(record => record.attributeName ?? record.type),
    });`);
    return responses;
}

async function inspect({ scenario }) {
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationScope: root });
    const registry = 'data-cem-registry', receipt = 'data-cem-ssr-registry';
    const path = 'a/inner', tag = 'sample-entry';
    document.body.className = 'cem-theme-light';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '../../cem-theme/dist/lib/css/cem-combined.css';
    await new Promise((done, fail) => {
        link.onload = done;
        link.onerror = () => fail(Error('Missing theme'));
        document.head.append(link);
    });
    const section = (name, parent = document.body) => {
        const node = document.createElement('section');
        node.setAttribute(registry, name);
        parent.append(node);
        return node;
    };
    const outer = section('a'), inner = section('inner', outer), sibling = section('b');
    const diagnostics = [];
    async function register(loader) {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (scenario !== 'plain') node.setAttribute(receipt, path);
        node.innerHTML = '<template><style>span { color: rgb(1, 2, 3); }</style><span>Ready</span></template>';
        inner.append(node);
        loader.registerDeclaration(node);
        await loader.whenDeclarationSettled(node);
        diagnostics.push(loader.diagnosticsFor(node).map(d => [d.severity, d.code]));
        return node;
    }
    const original = await register(runtime);
    const peer = scenario === 'alias' ? await register(new CemElementRuntime({
        declarationScope: createCemDeclarationScope({ document }),
    })) : undefined;
    const host = document.createElement(tag);
    inner.append(host);
    await runtime.whenRenderSettled(host);
    const frame = () => new Promise(done => requestAnimationFrame(() => done()));
    await frame();
    const ctor = customElements.get(tag);
    const content = host.querySelector('span');
    const selector = 'style[data-cem-declaration-style]';
    const style = original.querySelector(selector);
    if (!style || !content || !ctor) throw Error(JSON.stringify(diagnostics));
    const owner = () => original.contains(style) ? 'original' : peer?.contains(style) ? 'peer' : null;
    const snapshots = {};
    window.registryTrace = [];
    async function sample(step, change) {
        window.registryStep = step;
        change();
        const immediate = { visible: runtime.hasDeclarationFor(host), owner: owner() };
        await frame();
        await frame();
        const rect = host.getBoundingClientRect();
        snapshots[step] = {
            immediate, visible: runtime.hasDeclarationFor(host), owner: owner(),
            count: document.querySelectorAll(selector).length, color: getComputedStyle(content).color,
            retained: content === host.querySelector('span') && content.textContent === 'Ready',
            stable: ctor === customElements.get(tag), size: [rect.width, rect.height],
            zone: getComputedStyle(host).getPropertyValue('--cem-coupling-zone-min').trim(),
        };
    }
    await sample('initial', () => {});
    await sample('unrelated', () => {
        original.setAttribute('title', 'Declaration');
        original.setAttribute('data-cem-registry-note', 'unchanged');
        outer.setAttribute('aria-label', 'Region');
    });
    await sample('batch', () => {
        outer.setAttribute(registry, 'temp');
        outer.setAttribute(registry, 'a');
    });
    await sample('rename', () => outer.setAttribute(registry, 'changed'));
    await sample('restore', () => outer.setAttribute(registry, 'a'));
    await sample('unset', () => inner.removeAttribute(registry));
    await sample('reset', () => inner.setAttribute(registry, 'inner'));
    await sample('conflict', () => sibling.setAttribute(registry, 'inner'));
    await sample('unique', () => sibling.setAttribute(registry, 'b'));
    await sample('receipt', () => scenario === 'plain'
        ? original.setAttribute(receipt, path) : original.removeAttribute(receipt));
    if (peer) await sample('neither', () => peer.setAttribute(receipt, 'b'));
    await sample('restored', () => scenario === 'plain'
        ? original.removeAttribute(receipt) : original.setAttribute(receipt, path));
    if (peer) {
        await sample('both', () => peer.setAttribute(receipt, path));
        await sample('handoff', () => original.setAttribute(receipt, 'b'));
        await sample('rejoin', () => original.setAttribute(receipt, path));
        await sample('return', () => peer.removeAttribute(receipt));
    }
    await sample('dispose', () => root.dispose());
    await sample('afterDispose', () => outer.setAttribute(registry, 'other'));
    await sample('afterReturn', () => outer.setAttribute(registry, 'a'));
    return { diagnostics, snapshots };
}

await collectRegistryComparison({
    cases: ['plain', 'receipt', 'alias'].map(scenario => ({ scenario, variant })),
    key: (engine, mode, test) => [engine, variant, test.scenario].join('-'),
    candidate: observed, inspect,
});
