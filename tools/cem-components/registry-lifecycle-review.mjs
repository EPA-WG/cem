// Keep the original lifecycle run independent of the optional SSR comparison.
import { collectRegistryComparison } from './registry-browser.mjs';
import { fixtureResponses } from './registry-loader-fixture.mjs';
import { buildSsr } from './registry-lifecycle-ssr.mjs';

const mode = process.argv[4];
if (mode && !['--ssr-control', '--ssr-late', '--ssr-ancestry', '--ssr-commit', '--filtered-styles'].includes(mode)) {
    throw Error('Unknown lifecycle mode');
}
const ssr = await buildSsr(process.argv[2] + '-ssr');
const scenarios = ['upgrade', 'rollback', 'ancestry', 'rename', 'receipt',
    'ssr-valid', 'ssr-wrong-path', 'ssr-no-path', 'ssr-no-source',
    'ssr-late-source', 'ssr-late-path', 'ssr-late-move', 'ssr-replaced-parent',
    'ssr-replaced-ancestor'];
if (mode) scenarios.push('ssr-before-read', 'ssr-during-verify', 'ssr-at-registration',
    'ssr-rollback', 'ssr-replaced-declaration');
const reference = mode === '--ssr-control' || mode === '--ssr-late';
const cases = scenarios.filter(name => !reference || name.startsWith('ssr-'))
    .map(scenario => ({ scenario }));

async function inspect({ scenario, html, traceSsr }) {
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationScope: root });
    const codes = (node, loader = runtime) => loader.diagnosticsFor(node).map(d => [d.severity, d.code, d.message]);
    const registry = 'data-cem-ssr-registry';
    const source = 'data-cem-ssr-declaration';
    const tag = 'x-entry';
    const defined = () => customElements.get(tag);
    const frame = () => new Promise(done => requestAnimationFrame(() => done()));

    if (html) {
        document.body.replaceChildren(...new DOMParser().parseFromString(html, 'text/html').body.children);
        const declaration = document.querySelector('cem-element');
        const host = document.querySelector(tag);
        const content = host.querySelector('p');
        const marker = host.querySelector('template[data-cem-ssr-profile]');
        const inner = declaration.parentElement;
        const middle = inner.parentElement;
        const sibling = document.querySelector('[data-cem-registry=b]');
        if (scenario === 'ssr-wrong-path') declaration.setAttribute(registry, 'b/middle/inner');
        if (scenario === 'ssr-no-path') declaration.removeAttribute(registry);
        if (scenario === 'ssr-no-source') declaration.removeAttribute(source);
        const reads = [];
        const events = [];
        let substitute;
        function replaceParent(retained) {
            const outer = retained.parentElement;
            const replacement = outer.cloneNode(false);
            outer.replaceWith(replacement);
            replacement.append(retained);
        }
        if (traceSsr) {
            const load = runtime.registerExternalDeclaration;
            runtime.registerExternalDeclaration = function (...args) {
                if (scenario === 'ssr-before-read') replaceParent(middle);
                return load.apply(this, args);
            };
            const support = runtime.renderSupport.bind(runtime);
            runtime.renderSupport = scope => {
                const helpers = support(scope);
                const observed = Object.create(helpers);
                Object.defineProperty(observed, 'verifyCanonicalSsrSource', { value(...args) {
                    events.push('verify');
                    const pending = helpers.verifyCanonicalSsrSource(...args);
                    if (scenario === 'ssr-during-verify') replaceParent(middle);
                    return pending;
                } });
                return observed;
            };
            const register = runtime.registerResolvedDeclaration;
            runtime.registerResolvedDeclaration = function (...args) {
                events.push('register');
                if (scenario === 'ssr-at-registration') replaceParent(middle);
                return register.apply(this, args);
            };
            const records = runtime.verifiedSsrDeclarations;
            let defining = false;
            records.get = function (element) {
                const value = WeakMap.prototype.get.call(this, element);
                if (defining && element === declaration) events.push(value ? 'proof-during-define' : 'missing-during-define');
                return value;
            };
            records.delete = function (element) {
                const removed = WeakMap.prototype.delete.call(this, element);
                if (removed) events.push('removed');
                return removed;
            };
            records.set = function (element, value) {
                events.push(element === declaration ? 'write' : 'other-write');
                return WeakMap.prototype.set.call(this, element, value);
            };
            const define = customElements.define;
            customElements.define = function (name, ...args) {
                if (name !== tag) return define.call(this, name, ...args);
                events.push('define');
                if (scenario === 'ssr-rollback') throw new DOMException('Fixture definition failure', 'NotSupportedError');
                defining = true;
                try { return define.call(this, name, ...args); }
                finally { defining = false; }
            };
        }
        const fetch = window.fetch.bind(window);
        window.fetch = async (url, options) => {
            const response = await fetch(url, options);
            if (response.url === location.origin + '/entry.html') {
                events.push('read');
                reads.push({ status: response.status, credentials: options.credentials });
                // Mutate after the real response arrives but before the loader consumes it.
                if (scenario === 'ssr-late-source') declaration.removeAttribute(source);
                if (scenario === 'ssr-late-path') declaration.removeAttribute(registry);
                if (scenario === 'ssr-late-move') sibling.append(inner);
                if (scenario === 'ssr-replaced-parent') replaceParent(inner);
                if (scenario === 'ssr-replaced-ancestor') replaceParent(middle);
                if (scenario === 'ssr-replaced-declaration') {
                    substitute = declaration.cloneNode(false);
                    substitute.removeAttribute(source);
                    declaration.replaceWith(substitute);
                }
            }
            return response;
        };
        runtime.install(window);
        await runtime.whenDeclarationSettled(declaration);
        if (substitute) await runtime.whenDeclarationSettled(substitute);
        if (defined()) await runtime.whenRenderSettled(host);
        await frame();
        return { reads, ...(traceSsr && { events }), ...(substitute && { substitute: {
            diagnostics: codes(substitute), verified: runtime.verifiedSsrDeclarations.has(substitute),
            owned: runtime.declarationOwners.has(substitute),
        } }), declaration: codes(declaration), host: codes(host), defined: !!defined(),
            visible: runtime.hasDeclarationFor(host), retained: content === host.querySelector('p'),
            text: content.textContent, marker: marker.hasAttribute('data-cem-ssr-profile'),
            verified: runtime.verifiedSsrDeclarations.has(declaration),
            owned: runtime.declarationOwners.has(declaration) };
    }

    document.body.className = 'cem-theme-light';
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '../../cem-theme/dist/lib/css/cem-combined.css';
    await new Promise((done, fail) => {
        link.onload = done;
        link.onerror = () => fail(Error('Missing theme'));
        document.head.append(link);
    });
    const { lookupCemDeclarationScopeRegistration } = await import('/node_modules/@epa-wg/cem-elements/dist/lib/declaration-scope.js');
    function section(name, parent = document.body) {
        const node = document.createElement('section');
        node.dataset.cemRegistry = name;
        parent.append(node);
        return node;
    }
    const a = section('a'), b = section('b'), middle = section('middle', a), inner = section('inner', middle);
    function declaration() {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (scenario === 'receipt') node.setAttribute(registry, 'a/middle/inner');
        node.innerHTML = '<template><style>span { color: rgb(1, 2, 3); }</style><span>Ready</span></template>';
        inner.append(node);
        return node;
    }
    const styleSelector = 'style[data-cem-declaration-style]';
    const original = declaration();
    const registrations = {};
    async function register(step, node, loader = runtime) {
        const started = loader.registerDeclaration(node);
        await loader.whenDeclarationSettled(node);
        registrations[step] = { started, diagnostics: codes(node, loader), owns: loader.declarationOwners.has(node) };
    }
    function mount(where) {
        const host = document.createElement(tag);
        where.append(host);
        return host;
    }
    const first = mount(inner), outside = mount(b);
    const state = node => ({
        defined: !!defined(),
        logical: !!lookupCemDeclarationScopeRegistration(runtime.domDeclarationScopes.get(inner), tag).sameScope,
        local: runtime.declarationsByDocument.get(document)?.has(tag) ?? false,
        owns: runtime.declarationOwners.has(node),
        visible: runtime.hasDeclarationFor(first), outside: runtime.hasDeclarationFor(outside),
        styles: document.querySelectorAll(styleSelector).length,
    });
    const trace = [];
    let depth = 0, reentrant;
    const define = customElements.define;
    const connect = runtime.connectProducedInstance;
    runtime.connectProducedInstance = function (host, ...args) {
        if (host === first) {
            trace.push({ phase: 'connect', depth, ...state(original) });
            if (scenario === 'upgrade') {
                reentrant = declaration();
                runtime.registerDeclaration(reentrant);
            }
        }
        return connect.call(this, host, ...args);
    };
    customElements.define = function (name, ...args) {
        if (name !== tag) return define.call(this, name, ...args);
        depth++;
        try {
            trace.push({ phase: 'define', depth, ...state(original) });
            if (scenario === 'rollback') throw new DOMException('Fixture definition failure', 'NotSupportedError');
            return define.call(this, name, ...args);
        } finally { depth--; }
    };
    await register('first', original);
    delete customElements.define;
    delete runtime.connectProducedInstance;
    const snapshots = {};
    let active = original;
    if (scenario === 'rollback') {
        snapshots.failed = state(original);
        await register('sameElement', original);
        snapshots.sameElement = state(original);
        active = declaration();
        await register('retry', active);
    }
    if (reentrant) {
        await runtime.whenDeclarationSettled(reentrant);
        registrations.reentrant = { diagnostics: codes(reentrant), owns: runtime.declarationOwners.has(reentrant) };
    }
    const ctor = defined();
    await runtime.whenRenderSettled(first);
    await frame();
    const style = active.querySelector(styleSelector);
    if (!style) throw Error(JSON.stringify({ registrations, trace, state: state(active), html: active.outerHTML }));
    const describe = host => {
        const css = getComputedStyle(host);
        const rect = host.getBoundingClientRect();
        const span = host.querySelector('span');
        return { text: span?.textContent, color: span && getComputedStyle(span).color, diagnostics: codes(host),
            size: [rect.width, rect.height], zone: css.getPropertyValue('--cem-coupling-zone-min').trim() };
    };
    let replacement, handoffStyle;
    async function snapshot(step) {
        const immediate = runtime.hasDeclarationFor(first);
        // Observe attribute-only changes before any host insertion can trigger reconciliation.
        await frame();
        await frame();
        const beforeInsert = { attached: style.isConnected, color: describe(first).color,
            count: document.querySelectorAll(styleSelector).length };
        const fresh = mount(inner);
        await Promise.all([first, outside, fresh].map(node => runtime.whenRenderSettled(node)));
        await frame();
        const current = document.querySelector(styleSelector);
        snapshots[step] = { immediate, beforeInsert, stable: ctor === defined(), ...state(active),
            originalStyle: current === style, handedOff: !!handoffStyle && current === handoffStyle,
            owner: active.contains(current) ? 'active' : replacement?.contains(current) ? 'replacement' : null,
            first: describe(first), fresh: describe(fresh), sibling: describe(outside) };
    }
    await snapshot('initial');
    if (['ancestry', 'rename', 'receipt'].includes(scenario)) {
        if (scenario === 'ancestry') b.append(middle);
        if (scenario === 'rename') a.dataset.cemRegistry = 'renamed';
        if (scenario === 'receipt') active.removeAttribute(registry);
        await snapshot('changed');
        await register('reconnect', active);
        const peer = new CemElementRuntime({ declarationScope: root });
        await register('peer', declaration(), peer);
        await snapshot('claimed');
        if (scenario === 'ancestry') a.append(middle);
        if (scenario === 'rename') a.dataset.cemRegistry = 'a';
        if (scenario === 'receipt') active.setAttribute(registry, 'a/middle/inner');
        await register('restored', active);
        await snapshot('restored');
    }
    await register('duplicate', declaration());
    handoffStyle = active.querySelector(styleSelector);
    active.remove();
    replacement = declaration();
    await register('replacement', replacement);
    await snapshot('handoff');
    replacement.remove();
    await frame();
    snapshots.end = state(active);
    return { registrations, trace, snapshots };
}

let candidate = fixtureResponses;
if (mode === '--filtered-styles') {
    candidate = (await import('./registry-style-fixture.mjs')).filteredResponses;
} else if (mode && mode !== '--ssr-control') {
    const { ancestryResponses } = await import('./registry-ancestry-fixture.mjs');
    candidate = (loader, styles) => ancestryResponses(loader, styles, mode);
}
await collectRegistryComparison({ cases, key: (engine, mode, test) => [engine, mode, test.scenario].join('-'),
    candidate, controls: !reference, inspect,
    resources: new Map([['/entry.html', { contentType: 'text/html', body: ssr.source }]]),
    assets: test => test.scenario.startsWith('ssr-') ? { html: ssr.html, traceSsr: !!mode } : {} });
