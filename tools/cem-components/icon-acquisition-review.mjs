// Fresh installed-package documents, one unmodified control per experiment.
import { collectRegistryComparison } from './registry-browser.mjs';
import { acquisitionResponses } from './icon-acquisition-fixture.mjs';
import { cases, key } from './icon-acquisition-cases.mjs';

async function inspect({ layout, source, target, order }) {
    const { CemElementRuntime, CEM_RESOURCE_BASE_URL, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    document.body.className = 'cem-theme-light';
    document.body.dataset.cemSpacing = 'normal';
    for (const url of ['../../cem-theme/dist/lib/css/cem-combined.css', './styles.css']) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url;
        await new Promise((done, fail) => {
            link.onload = done;
            link.onerror = () => fail(Error('stylesheet ' + url));
            document.head.append(link);
        });
    }
    const icon = 'cem-icon', button = 'cem-icon-button';
    const shared = layout === 'shared';
    const paired = layout === 'paired' || shared;
    const racing = order?.endsWith('-fast');
    const individual = tag => tag.startsWith('cem-gallery-') ? './' + tag + '.xhtml'
        : '../src/components/' + tag + '/' + tag + '.xhtml';
    const bundle = './components.xhtml';
    const path = src => new URL(src, document.baseURI).pathname;
    const events = [];
    const deadline = racing && new Promise((_, fail) => setTimeout(() =>
        fail(Error('incomplete loading barrier ' + JSON.stringify(events))), 30000));
    const define = customElements.define.bind(customElements);
    customElements.define = (name, ...rest) => {
        define(name, ...rest);
        events.push(['defined', name]);
    };
    const root = createCemDeclarationScope({ document });
    const runtime = new CemElementRuntime({ declarationScope: root });
    const peer = shared ? new CemElementRuntime({ declarationScope: root, declarationTag: 'fixture-owner' }) : runtime;
    const loader = node => node.localName === 'fixture-owner' ? peer : runtime;
    const declarationsSelector = 'cem-element[tag], fixture-owner[tag]';
    const load = runtime.loadSrcDocument.bind(runtime);
    // Hold the two real reads after transport, before parsing. Both must have
    // reached the barrier. Never use a delay as evidence of load order.
    const gates = new Map();
    function gate(name) {
        let open, reached, selected;
        const arrived = new Promise(done => { reached = done; });
        const wait = new Promise(done => { open = done; });
        const ready = new Promise(done => { selected = done; });
        gates.set(name, { open, reached, arrived, wait, selected, ready });
    }
    if (racing) { gate('explicit'); gate('automatic'); }
    const identify = url => racing && (url === path(bundle) ? 'explicit' : url === path(individual(target)) ? 'automatic' : null);
    // A bundle must also finish xml:base resolution before releasing its rival.
    const register = runtime.registerResolvedDeclaration.bind(runtime);
    runtime.registerResolvedDeclaration = (...args) => {
        const kind = racing && args[1] === target && identify(path(args[6].sourceRef.value));
        if (gates.has(kind)) {
            events.push(['selected', kind, args[6].resourceBaseUrl]);
            gates.get(kind).selected();
            gates.delete(kind);
        }
        return register(...args);
    };
    runtime.loadSrcDocument = async (src, ...rest) => {
        const url = path(src);
        events.push(['read', url]);
        const result = await load(src, ...rest);
        const kind = identify(url);
        const barrier = gates.get(kind);
        if (barrier) {
            events.push(['held', kind]);
            barrier.reached();
            await barrier.wait;
            events.push(['returned', kind]);
        }
        return result;
    };
    runtime.install(window);
    if (shared) {
        peer.install(window);
        const read = peer.loadSrcDocument.bind(peer);
        peer.loadSrcDocument = (src, ...rest) => {
            events.push(['peer-read', path(src)]);
            return read(src, ...rest);
        };
    }
    const names = new Map();
    function declare(name, tag, file) {
        const node = document.createElement(shared && name.startsWith('explicit') ? 'fixture-owner' : 'cem-element');
        node.setAttribute('tag', tag);
        node.setAttribute('src', file + '#' + tag);
        names.set(node, name);
        document.body.append(node);
        return node;
    }
    const codes = node => loader(node).diagnosticsFor(node).map(d => d.code);
    const ids = new Map();
    function id(object) {
        if (!object) return null;
        if (!ids.has(object)) ids.set(object, ids.size + 1);
        return ids.get(object);
    }
    const tagOf = node => node.getAttribute('tag');
    function snapshot() {
        const styles = [...document.querySelectorAll('style[data-cem-declaration-style]')].map(style => ({
            id: id(style), key: style.dataset.cemStyleKey,
            owner: names.get(style.parentElement) ?? 'nested-' + tagOf(style.parentElement),
            tag: style.textContent.includes('--cem-icon-size-small') ? icon :
                style.textContent.includes('--cem-control-height-xx-large') ? button : null,
        }));
        const declarations = [...document.querySelectorAll(declarationsSelector)].map(node => ({
            label: names.get(node) ?? 'nested', tag: tagOf(node), codes: codes(node),
            accepted: loader(node).declarationOwners.has(node),
            menu: !!node.closest('cem-menu'),
        }));
        return { styles, declarations, constructors: [id(customElements.get(icon)), id(customElements.get(button))] };
    }
    async function settle() {
        // Resolve the live graph one level at a time, including nested control declarations.
        const settled = new Set();
        for (let depth = 0; depth < 12; ++depth) {
            const declarations = [...document.querySelectorAll(declarationsSelector)];
            await Promise.all(declarations.map(node => loader(node).whenDeclarationSettled(node)));
            const hosts = [...document.querySelectorAll('cem-nav, cem-gallery-page, cem-gallery-nav, cem-theme-switch, cem-icon-button, cem-icon, cem-dropdown')];
            await Promise.all(hosts.map(node => (shared && peer.hasDeclarationFor(node) && order === 'explicit-first'
                ? peer : runtime).whenRenderSettled(node)));
            const attached = [...declarations, ...hosts];
            if (attached.every(node => settled.has(node))) return;
            for (const node of attached) settled.add(node);
        }
        throw Error('graph did not settle');
    }
    function automatic() {
        const parent = target === button ? 'cem-nav' : layout.startsWith('cem-gallery-') ? layout : button;
        const declaration = declare('requester', parent, source === 'bundle' ? bundle : individual(parent));
        const command = '<cem-icon-button image="◐" variant="contextual" aria-label="Change theme"></cem-icon-button>';
        const link = '<cem-icon-button href="./index.html" image="⌂" variant="contextual" aria-label="Component playground"><template>Playground</template></cem-icon-button>';
        document.body.insertAdjacentHTML('beforeend', parent === button ? (layout === 'single' ? '' : link) + command :
            parent === 'cem-nav' ? '<cem-nav label="Sections" collapsible expanded></cem-nav>' : '<' + parent + '></' + parent + '>');
        return declaration;
    }
    function explicit() {
        if (shared) declare('explicit-icon', icon, bundle);
        declare('explicit', target, bundle);
    }
    let first;
    if (racing) {
        const fast = order.split('-')[0];
        const slow = fast === 'explicit' ? 'automatic' : 'explicit';
        // Reserve the slow claim first. The later request returns first.
        const start = { automatic, explicit };
        start[slow]();
        await Promise.race([gates.get(slow).arrived, deadline]);
        start[fast]();
        await Promise.race([gates.get(fast).arrived, deadline]);
        const released = gates.get(fast);
        released.open();
        await Promise.race([released.ready, deadline]);
        gates.get(slow).open();
    } else if (paired) {
        const before = order === 'explicit-first';
        (before ? explicit : automatic)();
        await settle();
        first = snapshot();
        (before ? automatic : explicit)();
    } else automatic();
    await settle();
    if (target === button) {
        // The two headers also request a button at declaration time. Keep
        // them uninstantiated here to avoid a second explicit Theme switch.
        for (const tag of ['cem-theme-switch', 'cem-gallery-page', 'cem-gallery-nav']) declare(tag, tag, individual(tag));
        document.body.insertAdjacentHTML('beforeend', '<cem-theme-switch></cem-theme-switch>');
        await settle();
    }
    const controls = [...document.querySelectorAll(button)].map(host => {
        const control = host.querySelector('[part~=control]');
        const child = host.querySelector(icon);
        const glyph = child?.querySelector('[part~=glyph]');
        const box = control?.getBoundingClientRect();
        return {
            element: control?.localName, label: control?.getAttribute('aria-label'), glyph: glyph?.textContent,
            base: host[CEM_RESOURCE_BASE_URL], childBase: child?.[CEM_RESOURCE_BASE_URL],
            size: box && [box.width, box.height], codes: [...codes(host), ...(child ? codes(child) : [])],
        };
    });
    const ready = snapshot();
    events.push(['ready']);
    const challenges = [];
    // A dependency-only definition still has an explicit slot. Fill it
    // before challenging both live authored owners.
    for (const tag of [button, icon]) {
        if (!ready.declarations.some(d => d.tag === tag && d.label !== 'nested')) {
            const node = declare('late-' + tag, tag, bundle);
            await runtime.whenDeclarationSettled(node);
            challenges.push({ step: 'late', tag, codes: codes(node) });
        }
        const duplicate = declare('duplicate-' + tag, tag, bundle);
        await runtime.whenDeclarationSettled(duplicate);
        challenges.push({ step: 'duplicate', tag, codes: codes(duplicate) });
    }
    return { events, first, ready, controls, challenges, final: snapshot(),
        density: document.body.dataset.cemDensity, zone: getComputedStyle(document.body).getPropertyValue('--cem-coupling-zone-min') };
}

const handoff = process.argv[4] === '--handoff';
const lifecycle = process.argv[4] === '--lifecycle';
const guarded = process.argv[4] === '--guarded';
const filter = process.argv[guarded || lifecycle || handoff ? 5 : 4];
const selection = cases.filter(test => !filter || key('', '', test).includes(filter));
if (!selection.length) throw Error('no matching cases');
const candidate = handoff ? (await import('./icon-handoff-fixture.mjs')).handoffResponses :
    lifecycle ? (await import('./icon-lifecycle-fixture.mjs')).lifecycleResponses :
    guarded ? (await import('./icon-source-fixture.mjs')).guardedResponses : acquisitionResponses;
await collectRegistryComparison({ cases: selection, key, inspect, controls: true, candidate });
