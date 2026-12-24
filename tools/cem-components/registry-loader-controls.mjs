// Additional negative and lifecycle controls with fresh package comparisons.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { collectRegistryComparison } from './registry-browser.mjs';
import { fixtureResponses } from './registry-loader-fixture.mjs';

const cases = ['immediate', 'reserved', 'receipt', 'reused', 'delayed', 'compiled', 'individual', 'bundle']
    .map(scenario => ({ scenario }));
const generated = resolve(import.meta.dirname, '../../dist/artifacts/cem_ql/compiled-form');
const read = (name, encoding) => readFile(resolve(generated, name), encoding);
const compiled = {
    metadataJson: await read('cem-text.json', 'utf8'),
    metadataHash: (await read('declarations.html', 'utf8')).match(/tag="cem-text"[^>]*compiled-hash="([^"]+)"/)[1],
    template: await read('cem-text.bin', 'base64'),
};

async function inspect({ scenario, compiled }) {
    const { CemElementRuntime, createCemDeclarationScope } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    let ready, release;
    const requested = new Promise(done => { ready = done; });
    const delayed = new Promise(done => { release = done; });
    const runtime = new CemElementRuntime({ declarationScope: root, ...(scenario === 'delayed' ? {
        loadSrcDocument: () => { ready(); return delayed; },
    } : {}) });
    const section = name => {
        const node = document.createElement('section');
        node.dataset.cemRegistry = name;
        document.body.append(node);
        return node;
    };
    const a = section('a'), b = section('b');
    const tag = compiled ? 'cem-text' : 'sample-box';
    const events = [];
    const codes = node => runtime.diagnosticsFor(node).map(d => [d.severity, d.code]);
    function create() {
        const node = document.createElement('cem-element');
        node.setAttribute('tag', tag);
        if (!compiled) node.innerHTML = '<template><style>span {color:rgb(1,2,3)}</style><span>Ready</span></template>';
        return node;
    }
    async function register(step, node, area) {
        area?.append(node);
        let accepted;
        if (compiled) {
            await runtime.registerCompiledDeclaration(node, {
                metadataJson: compiled.metadataJson, metadataHash: compiled.metadataHash,
                templateBytes: Uint8Array.from(atob(compiled.template), c => c.charCodeAt(0)).buffer,
            });
            accepted = true;
        } else {
            accepted = runtime.registerDeclaration(node);
            await runtime.whenDeclarationSettled(node);
        }
        events.push({ step, accepted, codes: codes(node) });
    }
    const host = () => {
        const node = document.createElement(tag);
        node.setAttribute('text', 'Ready');
        return node;
    };
    function lookup(area) {
        const probe = host();
        area.append(probe);
        const visible = runtime.hasDeclarationFor(probe);
        probe.remove();
        return visible;
    }
    const first = create();
    if (scenario === 'individual' || scenario === 'bundle') {
        document.body.className = 'cem-theme-light';
        for (const url of ['../../cem-theme/dist/lib/css/cem-combined.css', '../dist/styles.css']) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = url;
            const loaded = new Promise((done, fail) => { link.onload = done; link.onerror = fail; });
            document.head.append(link);
            await loaded;
        }
        runtime.install(window);
        for (const component of ['cem-icon-button', 'cem-tooltip']) {
            const node = document.createElement('cem-element');
            node.setAttribute('tag', component);
            node.setAttribute('src', (scenario === 'bundle' ? './components.xhtml' :
                '../src/components/' + component + '/' + component + '.xhtml') + '#' + component);
            document.body.append(node);
            await runtime.whenDeclarationSettled(node);
            events.push({ step: component, codes: codes(node) });
        }
        document.body.insertAdjacentHTML('beforeend', '<a href="#help">Before</a>' +
            '<cem-icon-button image="◐" variant="contextual" aria-label="Change theme"></cem-icon-button>' +
            '<cem-tooltip message="Save the current document" show-delay="0" hide-delay="0">' +
            '<button slot="trigger" type="button" aria-describedby="help">Save</button></cem-tooltip>' +
            '<span id="help">Existing help</span>');
        await Promise.all([...document.querySelectorAll('cem-icon-button, cem-tooltip')].map(node => runtime.whenRenderSettled(node)));
        await runtime.whenDeclarationSettled(document.querySelector('cem-element[tag="cem-icon"]'));
        await runtime.whenRenderSettled(document.querySelector('cem-icon'));
        return events;
    }
    if (scenario === 'delayed') {
        first.replaceChildren();
        first.setAttribute('src', './delayed.xhtml#card');
        const pending = register('start', first, document.body);
        await requested;
        b.append(first);
        release('<template id="card" type="text/cem-ml">{p | Ready}</template>');
        await pending;
        events.push({ step: 'late', defined: !!customElements.get(tag) });
    } else if (scenario === 'reserved') {
        await register('first', first);
        await register('reserved', create(), document.body);
        await register('mount', first, document.body);
        first.remove();
        await register('replacement', create(), document.body);
    } else if (scenario === 'receipt') {
        first.setAttribute('data-cem-ssr-registry', 'b');
        await register('mismatch', first, a);
        events.push({ step: 'receipt', defined: !!customElements.get(tag) });
    } else {
        await register('first', first, a);
        const ctor = customElements.get(tag);
        const old = host();
        a.append(old);
        await runtime.whenRenderSettled(old);
        const style = first.querySelector('style[data-cem-declaration-style]');
        first.remove();
        const gap = lookup(a);
        if (scenario === 'reused') {
            a.remove();
            const sameName = section('a');
            await register('reused', create(), sameName);
            events.push({ step: 'outside', visible: lookup(sameName) });
        } else {
            const next = create();
            await register('replacement', next, a);
            const fresh = host();
            a.append(fresh);
            await runtime.whenRenderSettled(fresh);
            events.push({ step: 'remount', gap, text: fresh.textContent.trim(), stable: ctor === customElements.get(tag),
                style: next.contains(style), visible: runtime.hasDeclarationFor(fresh), sibling: lookup(b) });
            a.append(first);
            runtime.registerDeclaration(first);
            next.remove();
            const immediate = runtime.hasDeclarationFor(fresh);
            await Promise.resolve();
            events.push({ step: 'reverse', immediate, style: first.contains(style) });
            root.dispose();
            events.push({ step: 'disposed', visible: runtime.hasDeclarationFor(fresh), styled: style?.isConnected,
                reconnect: runtime.registerDeclaration(first), codes: codes(first) });
        }
    }
    return events;
}

async function interact(page, row) {
    if (!['individual', 'bundle'].includes(row.test.scenario)) return;
    const surface = 'cem-tooltip [role=tooltip]';
    await page.locator('cem-icon [part~=glyph]').waitFor({ state: 'visible', timeout: 8000 });
    await page.locator(surface).waitFor({ state: 'attached', timeout: 8000 });
    for (const [i, key] of ['Tab', 'Tab', 'Tab', 'Escape', 'Shift+Tab'].entries()) {
        await page.keyboard.press(key);
        if (i === 2 || i === 3) await page.waitForFunction(({ surface, open }) =>
            document.querySelector(surface).matches(':popover-open') === open, { surface, open: i === 2 }, { timeout: 3000 });
        row.result.push(await page.evaluate(({ key, surface }) => {
            const el = document.activeElement, tip = document.querySelector(surface);
            const { width, height } = el.getBoundingClientRect();
            const refs = document.querySelector('cem-tooltip button').getAttribute('aria-describedby')?.split(/\s+/) ?? [];
            return { step: key, focus: el.getAttribute('aria-label') ?? el.textContent.trim(),
                glyph: el.querySelector('[part~=glyph]')?.textContent, size: [width, height],
                zone: getComputedStyle(el).getPropertyValue('--cem-coupling-zone-min').trim(),
                open: tip.matches(':popover-open'), authored: refs.includes('help'), supplemental: refs.includes(tip.id) };
        }, { key, surface }));
    }
}

await collectRegistryComparison({ cases, key: (engine, mode, test) => [engine, mode, test.scenario].join('-'),
    candidate: fixtureResponses, controls: true, inspect, interact, assets: test => test.scenario === 'compiled' ? { compiled } : {} });
