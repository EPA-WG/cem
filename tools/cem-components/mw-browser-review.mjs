// MW-10/11: record platform capabilities and real playground behavior separately.
// Run from a built workspace or a copy of the same files on the target host.
import { calibrate, editorHighlight, galleryControls } from './mw-control-calibration.mjs';
import { unpackPlaygroundPackages } from './playground-packages.mjs';
import { collectProfiles, doubleCSS, paginatorKeyboard, spacingCSS } from './mw-profile-review.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { release } from 'node:os';
import { chromium, firefox, webkit } from 'playwright';

const [output, engine, ...selection] = process.argv.slice(2);
const timeout = Number(process.env.MW_TIMEOUT ?? 30000);
assert.ok(Number.isFinite(timeout) && timeout > 0);
const packaged = selection[0] === '--packaged';
if (packaged) selection.shift();
await mkdir(output);
const base = packaged
    ? join(await unpackPlaygroundPackages(resolve(import.meta.dirname, '../..'), resolve(output)), 'node_modules/@epa-wg')
    : resolve(import.meta.dirname, '../../packages');
const folder = packaged ? '/cem-components/dist/' : '/cem-components/playgrounds/';
const pages = join(base, folder);
const inventory = (await readdir(pages)).filter(file => file.endsWith('.html')).sort();
const touch = selection[0] === '--touch';
if (touch) selection.shift();
const mode = selection[0]?.startsWith('--') ? selection.shift() : undefined;
assert.ok([undefined, '--replacement', '--startup', '--engineering', '--profiles', '--keyboard', '--controls'].includes(mode), 'Unknown review mode');
const keyboard = mode === '--keyboard';
const controls = mode === '--controls';
const matrix = mode === '--profiles';
assert.ok(!(keyboard || controls) || selection.length === 0, 'Control comparisons use fixed pages');
if (['--replacement', '--engineering', '--startup'].includes(mode)) {
    assert.ok(selection.length, 'Specify the playground pages for this route');
}
const names = keyboard ? ['cem-paginator.html', 'cem-paginator-gallery.html']
    : controls ? ['cem-slider-gallery.html', 'cem-source-editor.html']
    : selection.length ? selection : inventory;
assert.ok(names.every(name => inventory.includes(name)) && new Set(names).size === names.length);
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript',
    '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = resolve(base, '.' + path);
    if (!file.startsWith(base + sep) || !/^\/cem-[a-z-]+\//.test(path)) return res.writeHead(403).end();
    try {
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
});
const save = (file, data) => writeFile(join(output, file + '.json'), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const browser = await ({ chromium, firefox, webkit })[engine].launch();
let nativeTab;
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

async function features() {
    const page = await browser.newPage();
    try {
        await page.setContent(`<style>@scope (.root) to (.boundary) { .probe { --scoped: yes } }
            .anchor {position: absolute; top: 20px; left: 50px; width:20px; height:20px; anchor-name:--a}
            .panel {position:absolute;position-anchor:--a;left:anchor(left);top:anchor(bottom)}</style>
            <section class="root"><b class="probe">A</b><div class="boundary"><b class="probe">B</b></div></section>
            <span class="anchor"></span><span class="panel">X</span><div hidden="until-found">Text</div>
            <button popovertarget="popup">Open</button><div popover id="popup">Popup</div>
            <dialog><input autofocus></dialog><div contenteditable="plaintext-only"></div>`);
        const flags = await page.evaluate(() => {
            const get = q => document.querySelector(q);
            const scoped = [...document.querySelectorAll('.probe')].map(e => getComputedStyle(e).getPropertyValue('--scoped').trim());
            const box = get('.panel').getBoundingClientRect();
            const dialog = get('dialog');
            let modal = false;
            if (dialog.showModal) {
                dialog.showModal();
                modal = dialog.matches(':modal') && document.activeElement === get('input');
                dialog.close();
            }
            return {
                scope: scoped.join(',') === 'yes,', modal, popover: 'showPopover' in HTMLElement.prototype,
                anchor: box.left === 50 && box.top === 40, anchorTry: CSS.supports('position-try-fallbacks: flip-block'),
                untilFound: get('[hidden]').hidden === 'until-found', beforematch: 'onbeforematch' in document,
                inert: 'inert' in HTMLElement.prototype, has: CSS.supports('selector(:has(*))'),
                plaintext: get('[contenteditable]').contentEditable === 'plaintext-only',
                internals: 'attachInternals' in HTMLElement.prototype,
                formData: 'FormDataEvent' in window, checkVisibility: 'checkVisibility' in HTMLElement.prototype,
                focusVisible: CSS.supports('selector(:focus-visible)'), forcedColors: matchMedia('(forced-colors: none)').matches
                    || matchMedia('(forced-colors: active)').matches,
                interest: 'interestForElement' in HTMLButtonElement.prototype,
                wasm: typeof WebAssembly === 'object', worker: typeof Worker === 'function',
            };
        });
        if (flags.popover) {
            await page.locator('button').press('Enter');
            flags.open = await page.locator('#popup').isVisible();
            await page.keyboard.press('Escape');
            flags.closed = !(await page.locator('#popup').isVisible());
        }
        return flags;
    } finally { await page.close(); }
}

// A dead browser transport must not leave the local server listening after
// the last observation. Treat a stalled close as a separate runner failure.
async function closeResource(resource, name) {
    let timer;
    try {
        await Promise.race([resource.close(), new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error('Timed out closing ' + name)), 15000);
        })]);
    } finally {
        clearTimeout(timer);
    }
}

async function visit(name) {
    const row = { name, errors: [], requests: [], checks: [] };
    const page = await browser.newPage({ hasTouch: touch || keyboard, viewport: { width: 320, height: 900 } });
    page.setDefaultTimeout(timeout);
    const messages = [];
    page.on('console', m => { if (messages.length < 8 && m.type() === 'error') messages.push(m.text().slice(0, 500)); });
    page.on('pageerror', e => row.errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) row.requests.push([r.url(), r.status()]); });
    page.on('requestfailed', r => { if (r.url().startsWith(origin)) row.requests.push([r.url(), r.failure()]); });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
    try {
        if (mode === '--startup') {
            const { startupRoute } = await import('./mw-engineering.mjs');
            await startupRoute(page, origin + folder + name, row, nativeTab, timeout);
            return;
        }
        const standalone = name.startsWith('cem-menu-keynav');
        await page.goto(origin + folder + name, { waitUntil: 'domcontentloaded' });
        if (name.endsWith('-rtl.html')) await page.waitForURL('**/cem-menu-keynav.html#rtl');
        await page.locator(standalone ? 'main cem-menu-item button' : 'header [part=trigger] button [part~=glyph]')
            .first().waitFor({ state: 'attached' });
        row.attachedMs = await page.evaluate(() => Math.round(performance.now()));
        await page.waitForLoadState('networkidle');
        row.render = await page.evaluate(async timeout => {
            const runtime = window.cemPlaygroundRuntime;
            const islands = () => [...document.querySelectorAll('template[data-cem-island="instance"]')].map(e => e.parentElement);
            const settle = async () => {
                for (let i = 0; i < 3; i++) {
                    await Promise.all(islands().map(e => runtime.whenRenderSettled(e)));
                    await new Promise(done => setTimeout(done, 100));
                }
                await document.fonts.ready;
            };
            await Promise.race([settle(), new Promise((_, reject) => setTimeout(() => reject(Error('render pending')), timeout))]);
            return { instances: islands().length, tags: [...new Set(islands().map(node => node.localName))].sort(),
                evaluation: islands().flatMap(e => runtime.diagnosticsFor(e).filter(d => d.code.startsWith('cem.ql.'))
                    .map(d => ({ host: e.localName, code: d.code, message: d.message }))),
                diagnostics: [...new Set([...document.querySelectorAll('cem-element'), ...islands()]
                    .flatMap(e => runtime.diagnosticsFor(e).map(d => d.code)))] };
        }, timeout);
        for (const mode of ['baseline', 'spacing', 'root200']) {
            const style = mode === 'baseline' ? null : await page.addStyleTag({ content: mode === 'spacing' ? spacingCSS : doubleCSS });
            row.checks.push(await page.evaluate(async mode => {
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                const root = document.documentElement;
                return { mode, width: root.clientWidth, overflow: root.scrollWidth - root.clientWidth,
                    root: getComputedStyle(root).fontSize, density: document.querySelector('cem-gallery-page')?.getAttribute('data-cem-density') };
            }, mode));
            await style?.evaluate(node => node.remove());
        }
        if (!standalone) {
            row.tab = [];
            for (const key of ['Tab', 'Tab', 'Shift+Tab']) {
                await page.keyboard.press(key);
                row.tab.push(await page.evaluate(() => {
                    const e = document.activeElement;
                    const r = e.getBoundingClientRect();
                    return { name: e.getAttribute('aria-label') ?? e.localName, ring: e.matches(':focus-visible'),
                        width: r.width, height: r.height, focused: e.matches(':focus') };
                }));
            }
        }
        if (mode === '--replacement') {
            assert.ok(touch);
            const { verifyReplacement } = await import('./mw-engineering.mjs');
            await verifyReplacement(page, name, row);
        }
        if (mode === '--engineering') {
            const { verifyEngineering } = await import('./mw-engineering.mjs');
            await verifyEngineering(page, name, touch, row);
        }
        if (keyboard) {
            row.keyboard = [];
            await paginatorKeyboard(page, name, row.keyboard);
        }
        if (matrix) {
            row.profiles = [];
            await collectProfiles(page, standalone, row.profiles);
        }
        if (controls && name === 'cem-source-editor.html') row.editor = await editorHighlight(page);
        else if (controls) row.controls = await galleryControls(page);
    } catch (e) {
        row.errors.push(e.message);
        row.messages = messages;
        row.debug = await page.evaluate(() => {
            const runtime = window.cemPlaygroundRuntime;
            return {
                runtime: !!runtime, defined: !!customElements.get('cem-gallery-page'), header: document.querySelector('header')?.innerHTML.slice(0, 320),
                title: document.title, elements: document.querySelectorAll('cem-element').length,
                islands: document.querySelectorAll('template[data-cem-island]').length,
                issues: [...document.querySelectorAll('cem-element,cem-gallery-page,cem-theme-switch,cem-icon-button')]
                    .flatMap(e => runtime?.diagnosticsFor(e) ?? []).slice(0, 8),
                last: performance.getEntriesByType('resource').map(e => e.name).slice(-5),
            };
        }).catch(e => e.message);
    }
    finally {
        if (row.errors.length || row.requests.length) process.exitCode = 1;
        await save(name, row);
        console.log(name, row.render?.instances, row.checks.map(c => c.overflow), row.tab?.map(t => t.name), row.errors.slice(0, 2), row.requests.length);
        await closeResource(page, name);
    }
}
try {
    await save('environment', { engine, packaged, touch, version: browser.version(), platform: process.platform, release: release(),
        features: await features(), timeout, names });
    if (controls || mode === '--startup') {
        const native = await calibrate(browser);
        nativeTab = native.tab;
        await save('native', native);
    }
    for (const name of names) await visit(name);
} finally {
    server.close();
    server.closeAllConnections();
    await closeResource(browser, engine);
}
