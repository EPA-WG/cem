// Compare the untouched npm runtime, read-only observation and a single
// comparison varied in memory. Keep the wider control and narrower guard separate.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { chromium, firefox } from 'playwright';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
await mkdir(output);
const installed = await unpackPlaygroundPackages(root, output, process.argv[3]);
const read = path => readFile(path, 'utf8');
const origin = 'http://127.0.0.1';
const folder = '/node_modules/@epa-wg/cem-components/';
const lib = '/node_modules/@epa-wg/cem-elements/dist/lib/';
const runtime = await read(join(installed, lib, 'cem-elements.js'));
const map = await read(join(installed, folder, 'playgrounds/bundle.importmap.package.json'));
const pageHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<script type="importmap">${map}</script></head><body data-cem-density="super-compact"></body></html>`;
// Serve the existing story alongside the installed modules it imports.
const story = ts.transpileModule(await read(join(root,
    'packages/cem-elements/src/lib/cem-elements.registration-scope.stories.ts')), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;

function observe(mode) {
    if (mode === 'packed') return runtime;
    const comparison = `if (existing && this.domDeclarationOwners.get(existing.declarationElement)
            !== this.domDeclarationOwners.get(declarationElement)) {`;
    assert.equal(runtime.split(comparison).length, 2, 'expected one DOM registry comparison');
    const bind = 'documentDeclarations.set(tag, effectiveDeclaration);';
    assert.equal(runtime.split(bind).length, 2, 'expected one binding site');
    const condition = { trace: '', proof: ' && !proven', bounded: ' && !bounded' }[mode];
    // Only this short-lived test document retains the actual alias for inspection.
    const observed = runtime.replace(bind, `${bind}
        if (!peerOwners.has(this)) peerOwners.set(this, new WeakMap());
        peerOwners.get(this).set(effectiveDeclaration, { element: declarationElement, owner: incoming, scope: declarationScope });`);
    return 'const originalOwners = new WeakMap(), peerOwners = new WeakMap();\n' + observed.replace(comparison, `
        const incoming = this.domDeclarationOwners.get(declarationElement);
        originalOwners.set(compiled, incoming);
        const previous = existing && this.domDeclarationOwners.get(existing.declarationElement);
        const original = existing && originalOwners.get(existing);
        const live = existing && declarationRegistryOwner(existing.declarationElement);
        const current = declarationRegistryOwner(declarationElement);
        const proven = existing && previous === undefined && original === null && live === null
            && incoming === null && current === null
            && existing.declarationElement.ownerDocument === declarationElement.ownerDocument;
        const peer = existing && peerOwners.get(this)?.get(existing);
        const bounded = proven && peer?.owner === null && peer.scope === declarationScope
            && peer.element.ownerDocument === declarationElement.ownerDocument
            && declarationRegistryOwner(peer.element) === null;
        const describe = value => value === undefined ? 'missing' : value === null ? 'none'
            : value.getAttribute('data-cem-registry');
        window.registryTrace.push({ tag, existing: !!existing, previous: describe(previous),
            original: describe(original), live: describe(live), incoming: describe(incoming),
            current: describe(current), peer: describe(peer?.owner), proven: !!proven, bounded: !!bounded });
        if (existing && previous !== incoming${condition}) {`);
}

async function run({ lib, scenario }) {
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

async function visit(browser, engine, mode, scenario) {
    const page = await browser.newPage();
    const row = { engine, version: browser.version(), mode, scenario, errors: [] };
    page.on('pageerror', error => row.errors.push(error.message));
    const source = observe(mode);
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        const path = url.pathname;
        const file = resolve(installed, '.' + path);
        if (url.origin !== origin || !file.startsWith(installed + '/')) return route.abort();
        if (path === folder + 'dist/probe.html') return route.fulfill({ contentType: 'text/html', body: pageHtml });
        if (path === lib + 'scope-story.js') return route.fulfill({ contentType: 'text/javascript', body: story });
        if (path === lib + 'cem-elements.js') return route.fulfill({ contentType: 'text/javascript', body: source });
        try {
            await route.fulfill({ path: file });
        } catch (error) {
            row.errors.push(error.message);
            await route.abort();
        }
    });
    try {
        await page.goto(origin + folder + 'dist/probe.html');
        row.result = await page.evaluate(run, { lib, scenario });
        row.trace = await page.evaluate(() => window.registryTrace);
    } catch (error) {
        row.errors.push(error.message);
    } finally {
        const file = [engine, mode, scenario].join('-') + '.json';
        await writeFile(join(output, file), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(engine, mode, scenario, row.errors, row.result?.message ?? row.result?.events?.length ?? row.result?.passed);
    assert.deepEqual(row.errors, []);
}

for (const [engine, type] of Object.entries({ chromium, firefox })) {
    const browser = await type.launch();
    try {
        for (const mode of ['packed', 'trace', 'proof', 'bounded']) {
            for (const scenario of ['story', 'inline-parent', 'inline-child', 'icon-parent', 'icon-child',
                'named', 'boundaries', 'move', 'peer-move', 'cross-named', 'cross-page']) {
                await visit(browser, engine, mode, scenario);
            }
        }
    } finally {
        await browser.close();
    }
}
