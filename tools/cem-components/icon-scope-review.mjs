// Exercise public registration APIs in fresh documents without installing
// an automatic connectedCallback that could register a node in two runtimes.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

const output = resolve(process.argv[2]);
await mkdir(output);
const installed = await unpackPlaygroundPackages(resolve(import.meta.dirname, '../..'), output, process.argv[3]);
const origin = 'http://127.0.0.1';
const folder = '/node_modules/@epa-wg/cem-components/';
const map = await readFile(join(installed, folder, 'playgrounds/bundle.importmap.package.json'), 'utf8');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script type="importmap">${map}</script></head>
<body class="cem-theme-light" data-cem-density="super-compact"></body></html>`;

async function inspect(scenario) {
    const { CemElementRuntime, createCemDeclarationScope, CEM_RESOURCE_BASE_URL } = await import('@epa-wg/cem-elements');
    const root = createCemDeclarationScope({ document });
    const child = createCemDeclarationScope({ document, parent: root });
    const runtimes = new Map();
    function runtime(scope) {
        if (!runtimes.has(scope)) runtimes.set(scope, new CemElementRuntime({ declarationScope: scope }));
        return runtimes.get(scope);
    }
    const tag = scenario.startsWith('relocated') ? 'cem-icon-button' : 'cem-icon';
    const individual = '../src/components/' + tag + '/' + tag + '.xhtml#' + tag;
    const bundle = './components.xhtml#' + tag;
    const events = [];
    const nodes = new Map();
    const styles = () => [...document.querySelectorAll('style[data-cem-declaration-style]')];
    let constructor, style;
    async function record(step, entry) {
        await Promise.resolve();
        constructor ??= customElements.get(tag);
        style ??= styles()[0];
        const probe = document.createElement(tag);
        const event = {
            step, defined: !!constructor, stable: constructor === customElements.get(tag),
            base: probe[CEM_RESOURCE_BASE_URL],
            resolvable: [runtime(root).hasDeclarationFor(probe), runtime(child).hasDeclarationFor(probe)],
            styles: styles().length, originalStyle: style?.isConnected,
            styleOwner: [...nodes].find(([, node]) => style && node.contains(style))?.[0],
            ...entry,
        };
        events.push(event);
    }
    async function register(step, scope, src, parent = document.body, conflict = false) {
        const declaration = document.createElement('cem-element');
        declaration.setAttribute('tag', tag);
        declaration.setAttribute('src', src);
        if (conflict) declaration.setAttribute('scope', 'different-style-scope');
        parent.append(declaration);
        nodes.set(step, declaration);
        const loader = runtime(scope);
        const started = loader.registerDeclaration(declaration);
        await loader.whenDeclarationSettled(declaration);
        const diagnostics = loader.diagnosticsFor(declaration).map(d => [d.severity, d.code, d.message]);
        await record(step, { started, diagnostics });
        return declaration;
    }
    if (scenario === 'concurrent') {
        const pair = await Promise.all(['one', 'two'].map(step => register(step, root, individual)));
        const accepted = pair.filter(node => !runtime(root).diagnosticsFor(node).length);
        for (const node of accepted) node.remove();
        await register('remount', root, individual);
    } else if (scenario.startsWith('registry-')) {
        const registry = document.createElement('section');
        registry.dataset.cemRegistry = 'icons';
        document.body.append(registry);
        if (scenario === 'registry-first') {
            await register('registry', root, individual, registry);
            await register('page', root, bundle);
        } else {
            await register('page', root, bundle);
            await register('registry', root, individual, registry);
        }
        const inside = document.createElement(tag);
        inside.setAttribute('image', '◐');
        registry.append(inside);
        await runtime(root).whenRenderSettled(inside);
        await record('inside', { visible: runtime(root).hasDeclarationFor(inside),
            glyph: inside.querySelector('[part~=glyph]')?.textContent });
        const wrapper = document.createElement('div');
        registry.append(wrapper);
        await register('indirect', root, individual, wrapper);
    } else if (scenario.startsWith('relocated')) {
        const mirror = '/mirror/cem-icon-button/cem-icon-button.xhtml#cem-icon-button';
        const mirrorFirst = scenario === 'relocated-first';
        await register('first', root, mirrorFirst ? mirror : bundle);
        await register('alias', child, mirrorFirst ? bundle : mirror);
        const button = document.createElement(tag);
        button.setAttribute('image', '◐');
        document.body.append(button);
        await runtime(root).whenRenderSettled(button);
        const nested = button.querySelector('cem-element[tag="cem-icon"]');
        const icon = button.querySelector('cem-icon');
        const loader = runtime(root);
        loader.registerDeclaration(nested);
        await loader.whenDeclarationSettled(nested);
        await loader.whenRenderSettled(icon);
        await record('nested', { glyph: icon.querySelector('[part~=glyph]')?.textContent,
            iconBase: icon[CEM_RESOURCE_BASE_URL], diagnostics: loader.diagnosticsFor(nested).map(d => [d.severity, d.code]) });
    } else {
        const childFirst = scenario === 'child-first';
        const first = childFirst ? child : root;
        const second = childFirst ? root : child;
        const owner = await register('first', first, childFirst ? individual : bundle);
        await register('same-scope', first, childFirst ? bundle : individual);
        await register('conflict', second, individual, document.body, true);
        const aliasSource = childFirst ? bundle : individual;
        const alias = await register('alias', second, aliasSource);
        await register('second-alias', second, aliasSource);
        const icons = ['⌂', '◐'].map(image => {
            const node = document.createElement(tag);
            node.setAttribute('image', image);
            document.body.append(node);
            return node;
        });
        await Promise.all(icons.map(node => runtime(first).whenRenderSettled(node)));
        const glyphs = () => icons.map(node => node.querySelector('[part~=glyph]')?.textContent);
        await record('consumers', { glyphs: glyphs() });
        owner.remove();
        await record('owner-removed', { glyphs: glyphs() });
        const remount = await register('remount', first, childFirst ? individual : bundle);
        alias.remove();
        await record('alias-removed');
        remount.remove();
        await record('all-removed');
        document.body.append(owner);
        runtime(first).registerDeclaration(owner);
        await record('reconnect');
        await register('peer-remount', second, aliasSource);
        // A failed replacement is not a live alias. Reconnect the accepted
        // element before checking disposal with both owners still present.
        document.body.append(alias);
        const reconnected = runtime(second).registerDeclaration(alias);
        await record('peer-reconnect', { reconnected });
        child.dispose();
        await record('child-disposed', { pageConnected: (childFirst ? alias : owner).isConnected });
        await register('after-disposal', child, individual);
        await register('fresh-root', createCemDeclarationScope({ document }), individual);
        root.dispose();
        await record('root-disposed');
    }
    return events;
}

async function visit(browser, engine, scenario) {
    const page = await browser.newPage();
    const row = { engine, version: browser.version(), scenario, requests: [], errors: [] };
    page.on('pageerror', error => row.errors.push(error.message));
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        const path = url.pathname;
        if (url.origin !== origin) return route.abort();
        if (path === folder + 'dist/probe.html') return route.fulfill({ contentType: 'text/html', body: html });
        if (path.endsWith('.xhtml')) row.requests.push(path);
        const source = path.replace(/^\/mirror\//, folder + 'src/components/');
        const file = resolve(installed, '.' + source);
        if (!file.startsWith(installed + '/')) return route.abort();
        try {
            await route.fulfill({ path: file });
        } catch (error) {
            row.errors.push(error.message);
            await route.abort();
        }
    });
    try {
        await page.goto(origin + folder + 'dist/probe.html');
        row.events = await page.evaluate(inspect, scenario);
    } catch (error) {
        row.errors.push(error.message);
    } finally {
        await writeFile(join(output, engine + '-' + scenario + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(engine, scenario, row.errors, row.events?.length);
    assert.deepEqual(row.errors, []);
}

for (const [engine, type] of Object.entries({ chromium, firefox })) {
    const browser = await type.launch();
    try {
        for (const scenario of ['concurrent', 'page-first', 'child-first', 'registry-first', 'registry-last', 'relocated-first', 'relocated-last']) {
            await visit(browser, engine, scenario);
        }
    } finally {
        await browser.close();
    }
}
