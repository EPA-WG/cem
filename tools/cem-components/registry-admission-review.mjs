// One first claim per fresh document. Compare the packed loader with the
// same bytes plus observations at the DOM check, scope decision and binding.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox } from 'playwright';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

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

function observe(source) {
    const insert = (statement, log, before = false) => {
        assert.equal(source.split(statement).length, 2, 'expected one occurrence of ' + statement);
        source = source.replace(statement, before ? log + '\n' + statement : statement + '\n' + log);
    };
    insert('const existing = this.declarationsByDocument.get(declarationElement.ownerDocument)?.get(tag);', `
        const observation = { existing: !!existing, incoming: this.domDeclarationOwners.get(declarationElement)?.dataset.cemRegistry ?? 'page' };
        window.admissions.push(observation);`);
    insert("if (decision.action === 'reject') {", `
        Object.assign(observation, { action: decision.action, same: !!logicalLookup.sameScope,
            inherited: !!logicalLookup.inherited, browser: !!browserLookup });`, true);
    insert('documentDeclarations.set(tag, effectiveDeclaration);', `
        observation.bound = true;
        observation.effectiveOwner = declarationRegistryOwner(effectiveDeclaration.declarationElement)?.dataset.cemRegistry ?? 'page';`);
    return source;
}

async function inspect({ relation, from, to, conflict }) {
    window.admissions = [];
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

async function collect() {
    const output = resolve(process.argv[2]);
    await mkdir(output);
    const installed = await unpackPlaygroundPackages(resolve(import.meta.dirname, '../..'), output, process.argv[3]);
    const origin = 'http://127.0.0.1';
    const folder = '/node_modules/@epa-wg/cem-components/';
    const lib = '/node_modules/@epa-wg/cem-elements/dist/lib/cem-elements.js';
    const packed = await readFile(join(installed, lib), 'utf8');
    const traced = observe(packed);
    const map = await readFile(join(installed, folder, 'playgrounds/bundle.importmap.package.json'), 'utf8');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script type="importmap">${map}</script></head><body data-cem-density="super-compact"></body></html>`;
    async function visit(browser, engine, mode, test) {
        const page = await browser.newPage();
        const row = { engine, version: browser.version(), mode, test, errors: [] };
        page.on('pageerror', error => row.errors.push(error.message));
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            const file = resolve(installed, '.' + url.pathname);
            if (url.origin !== origin || !file.startsWith(installed + '/')) return route.abort();
            if (url.pathname === folder + 'dist/probe.html') return route.fulfill({ contentType: 'text/html', body: html });
            if (url.pathname === lib && mode === 'trace') return route.fulfill({ contentType: 'text/javascript', body: traced });
            try {
                await route.fulfill({ path: file });
            } catch (error) {
                row.errors.push(error.message);
                await route.abort();
            }
        });
        const name = key(engine, mode, test);
        try {
            await page.goto(origin + folder + 'dist/probe.html');
            row.result = await page.evaluate(inspect, test);
            row.trace = await page.evaluate(() => window.admissions);
        } catch (error) {
            row.errors.push(error.message);
        } finally {
            await writeFile(join(output, name + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
            await page.close();
        }
        console.log(name, row.errors, row.trace?.[1]?.action, row.result?.snapshots.handoff.owner);
        assert.deepEqual(row.errors, []);
    }
    await Promise.all(Object.entries({ chromium, firefox }).map(async ([engine, type]) => {
        const browser = await type.launch();
        try {
            for (const test of cases) {
                for (const mode of ['packed', 'trace']) await visit(browser, engine, mode, test);
            }
        } finally {
            await browser.close();
        }
    }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await collect();
