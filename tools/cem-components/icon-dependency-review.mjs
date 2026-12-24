// Compare the public standalone paths with real gallery headers. The packed
// browser contexts can resolve files only from the extracted npm archives.
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { observeBundle, walkBundle } from './icon-bundle-focus.mjs';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

const trace = process.argv[4] === '--bundle-trace' ? process.argv[5] : null;
if (trace !== null) assert.ok(['authored', 'without-autofocus', 'inert-payload'].includes(trace));
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
const origin = 'http://127.0.0.1';
const text = path => readFile(path, 'utf8');
const save = (name, value) => writeFile(join(output, name + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
await mkdir(output);
const archives = process.argv[3] === '--fresh' ? undefined : process.argv[3];
const installed = await unpackPlaygroundPackages(root, output, archives);
const source = join(root, 'packages/cem-components');
const packed = join(installed, 'node_modules/@epa-wg/cem-components');
const manifest = JSON.parse(await text(join(packed, 'package.json')));
const component = tag => 'src/components/' + tag + '/' + tag + '.xhtml';
const nested = '{cem-element @tag=cem-icon @src="../cem-icon/cem-icon.xhtml#cem-icon"}';
const bundle = await text(join(packed, 'dist/components.xhtml'));
assert.equal(manifest.exports['./components.xhtml'], './dist/components.xhtml');
for (const tag of ['cem-icon', 'cem-icon-button', 'cem-theme-switch', 'cem-nav']) {
    const file = component(tag);
    assert.equal(manifest.exports['./components/*'].replaceAll('*', tag), './' + file);
    assert.equal(await text(join(source, file)), await text(join(packed, file)));
    const section = bundle.split(`<section xml:base="../${file}">`);
    assert.equal(section.length, 2, tag);
    assert.ok(section[1].split('>', 1)[0].includes(` tag="${tag}"`), tag);
}
assert.equal(bundle.split(nested).length, 2);
assert.equal((await text(join(source, component('cem-icon-button')))).split(nested).length, 2);
assert.equal(await text(join(source, 'playgrounds/cem-gallery-page.xhtml')), await text(join(packed, 'dist/cem-gallery-page.xhtml')));

function declarations(body) {
    return [...body.matchAll(/\{cem-element\s+@tag=(cem-(?:icon-button|icon|gallery-page|theme-switch|nav))\s+[^}]*?@src="([^"]+)"/g)]
        .map(([, tag, src]) => ({ tag, src }));
}
const pages = {};
for (const name of (await readdir(join(source, 'playgrounds'))).filter(n => n.endsWith('.html'))) {
    const body = await text(join(source, 'playgrounds', name));
    const tags = declarations(body);
    assert.deepEqual(declarations(await text(join(packed, 'dist', name))), tags, name);
    const exported = manifest.exports['./playgrounds/' + name];
    if (exported) assert.equal(exported, './dist/' + name);
    pages[name] = { tags, exported: !!exported, gallery: body.includes('<cem-gallery-page ') };
}
const extraHtml = (await readdir(join(packed, 'dist'))).filter(n => n.endsWith('.html') && !(n in pages));
await save('inventory', { pages, extraHtml });

function standalone(map, fragment, siblings) {
    const src = fragment ? '@epa-wg/cem-components/components.xhtml#cem-icon-button' :
        '@epa-wg/cem-components/components/cem-icon-button/cem-icon-button.xhtml#cem-icon-button';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="text-scale" content="scale">
<title>Standalone icon consumer</title><script type="importmap">${map}</script>
<link rel="stylesheet" href="../../cem-theme/dist/lib/css/cem-combined.css">
<link rel="stylesheet" href="../dist/styles.css">
<style>body { font-family: system-ui, sans-serif; } header { display: flex; align-items: center; gap: var(--cem-gap-related); }</style>
<script type="module">import { installCemElementRuntime } from '@epa-wg/cem-elements';
window.cemPlaygroundRuntime = installCemElementRuntime(window);</script></head>
<body class="cem-theme-light" data-cem-density="super-compact" data-cem-spacing="normal">
<cem-element tag="cem-icon-button" src="${src}"></cem-element>
<header>${siblings ? '<cem-icon-button href="./index.html" image="⌂" variant="contextual" aria-label="Component playground"><template>Playground</template></cem-icon-button>' : ''}
<cem-icon-button image="◐" variant="contextual" aria-label="Change theme"></cem-icon-button></header></body></html>`;
}

async function visit(browser, engine, delivery, name) {
    const archive = delivery === 'packed';
    const base = archive ? installed : root;
    const folder = archive ? '/node_modules/@epa-wg/cem-components/dist/' : '/packages/cem-components/playgrounds/';
    const demo = name.endsWith('.html');
    const siblings = name.endsWith('-siblings');
    const url = origin + folder + (demo ? name : 'consumer.html');
    const html = !demo && standalone(await text(join(archive ? packed : source,
        'playgrounds/bundle.importmap.' + (archive ? 'package' : 'source') + '.json')), name.startsWith('bundle'), siblings);
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    const row = { engine, version: browser.version(), delivery, name, requests: [], blocked: [], errors: [], focus: [] };
    if (trace) {
        row.trace = { variant: trace };
        await page.addInitScript(observeBundle);
    }
    page.on('pageerror', error => row.errors.push(error.message));
    page.on('requestfailed', r => {
        if (r.url().startsWith(origin + '/')) row.errors.push([r.url(), r.failure()]);
    });
    await page.route('**/*', async route => {
        const u = new URL(route.request().url());
        const file = resolve(base, '.' + u.pathname);
        if (u.origin !== origin || !file.startsWith(base + '/')) {
            row.blocked.push(u.href);
            return route.abort();
        }
        if (html && u.href === url) return route.fulfill({ contentType: 'text/html', body: html });
        if (u.pathname.endsWith('.xhtml')) row.requests.push(u.pathname);
        try {
            if (trace && trace !== 'authored' && u.href === url) {
                const input = '<input autofocus aria-label="Draft">';
                const body = await text(file);
                assert.equal(body.split(input).length, 2);
                const inert = '<template>' + input + '</template>';
                const replacement = trace === 'inert-payload' ? inert : '<input aria-label="Draft">';
                // Keep historical response controls usable with either page revision.
                const original = body.includes(inert) ? inert : input;
                await route.fulfill({ contentType: 'text/html', body: body.replace(original, replacement) });
            } else await route.fulfill({ path: file });
        } catch (error) {
            row.errors.push(error.message);
            await route.abort();
        }
    });
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        const trigger = demo ? 'header cem-theme-switch [part=trigger] button' : 'header button';
        const index = demo ? 'header [part=index] a' : 'header a';
        const glyph = page.locator(trigger + ' [part~=glyph]');
        const start = Date.now();
        try {
            await glyph.waitFor({ state: 'attached', timeout: 15000 });
        } catch (error) {
            if (error.name !== 'TimeoutError') throw error;
            row.atTimeout = await page.evaluate(() => ({
                header: document.querySelector('header[part=navigation]')?.outerHTML.slice(0, 2400),
                buttons: document.querySelectorAll('cem-icon-button').length,
                glyphs: document.querySelectorAll('[part~=glyph]').length,
            }));
            await glyph.waitFor({ state: 'attached', timeout: 45000 });
        }
        row.observedAfterMs = Date.now() - start;
        if (demo) await page.locator('header cem-theme-switch cem-menu button').last().waitFor({ state: 'attached', timeout: 15000 });
        await page.waitForLoadState('networkidle', { timeout: 15000 });
        row.initialFocus = await page.evaluate(() => document.activeElement.outerHTML.slice(0, 210));
        row.declarations = await page.evaluate(async () => {
            const runtime = window.cemPlaygroundRuntime;
            const get = s => [...document.querySelectorAll(s)];
            await Promise.all(get('cem-icon-button, cem-icon').map(node => runtime.whenRenderSettled(node)));
            const declarations = get('cem-element[tag="cem-icon-button"],cem-element[tag="cem-icon"]');
            await Promise.all(declarations.map(node => runtime.whenDeclarationSettled(node)));
            return declarations.map(node => ({
                tag: node.getAttribute('tag'), src: node.getAttribute('src'),
                owner: node.parentElement.localName, inHeader: !!node.closest('header'),
                diagnostics: runtime.diagnosticsFor(node).map(d => [d.severity, d.code]),
            }));
        });
        if (trace) row.trace.order = await page.evaluate(() => window.bundleTrace.settled());
        // Probe only settled navigation. Do not assign focus or activate a menu.
        for (const key of demo || siblings ? ['Tab', 'Tab', 'Shift+Tab'] : ['Tab']) {
            await page.keyboard.press(key);
            row.focus.push(await page.evaluate(({ index, trigger }) => {
                const el = document.activeElement;
                const { width, height, x, y } = el.getBoundingClientRect();
                const css = getComputedStyle(el);
                return { target: el.matches(index) ? 'link' : el.matches(trigger) ? 'button' : 'other',
                    element: el.outerHTML.slice(0, 200),
                    glyph: el.querySelector('[part~=glyph]')?.textContent, width, height,
                    hit: el.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
                    focusVisible: el.matches(':focus-visible'), density: el.closest('[data-cem-density]')?.dataset.cemDensity,
                    minHeight: css.minHeight, zone: css.getPropertyValue('--cem-coupling-zone-min').trim() };
            }, { index, trigger }));
        }
        if (trace) await walkBundle(page, row);
    } catch (error) {
        row.errors.push(error.message);
    } finally {
        if (trace) row.trace.events = await page.evaluate(() => window.bundleTrace?.events);
        await save([engine, delivery, name].join('-'), row);
        await page.close();
    }
    const icons = row.declarations?.filter(d => d.tag === 'cem-icon') ?? [];
    console.log(engine, delivery, name, icons.length, icons.filter(d => !d.diagnostics.length).map(d => d.owner),
        row.focus.map(e => e.target), row.errors.length);
    if (row.errors.length) process.exitCode = 1;
}

await Promise.all(Object.entries({ chromium, firefox }).map(async ([engine, type]) => {
    const browser = await type.launch();
    try {
        for (const delivery of ['packed', 'source']) {
            const cases = ['individual', 'bundle', 'individual-siblings', 'bundle-siblings',
                'index.html', 'cem-slider-gallery.html', 'cem-icon-gallery.html', 'cem-icon-button-gallery.html', 'cem-bundle.html'];
            for (const name of trace ? ['cem-bundle.html'] : process.argv.length > 4 ? process.argv.slice(4) : cases) {
                assert.ok(cases.includes(name));
                await visit(browser, engine, delivery, name);
            }
        }
    } finally {
        await browser.close();
    }
}));
