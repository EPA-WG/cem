// Compare the untouched npm runtime, read-only observation and a single
// comparison varied in memory. Keep the wider control and narrower guard separate.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { run, story } from './registry-alias-cases.mjs';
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
