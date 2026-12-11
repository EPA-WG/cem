import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { verifyPointerInteractions } from './target-pointer-interactions.mjs';
import { verifyEditorPointerInteractions } from './editor-pointer-interactions.mjs';

// Diagnostic variants are explicit; event tracing does not alter selection.
// Timing/scrolling comparisons are never passing retries of acceptance failures.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-touch-selection');
await mkdir(output, { recursive: true });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };

const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path));
    } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const engine = process.argv.find(arg => arg.startsWith('--browser='))?.split('=')[1] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(engine));
const browser = await ({ chromium, firefox })[engine].launch(), results = [];
const tapDelay = Number(process.argv.find(arg => arg.startsWith('--tap-delay='))?.split('=')[1] ?? 0);
assert.ok([0, 600].includes(tapDelay));
try {
    for (const width of [1280, 320]) for (let trial = 0; trial < 3; trial++) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: true });
        let page = await context.newPage();
        await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
        await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/cem-source-editor-gallery.html`);
        await page.waitForLoadState('networkidle');
        await page.locator('cem-gallery-page > [part=content]').evaluate(node => {
            node.setAttribute('data-theme', 'cem-theme-light'); node.setAttribute('data-cem-density', 'normal');
        });
        await page.evaluate(async () => {
            for (let round = 0; round < 3; round++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => setTimeout(done, 100));
            }
            await document.fonts.ready;
        });
        const nativeSnapshot = process.argv.includes('--native-snapshot');
        if (nativeSnapshot) {
            const html = `<base href="${page.url()}">` + (await page.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
            const native = await context.newPage();
            await native.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            await native.setContent(html); await native.waitForLoadState('networkidle');
            assert.ok(await native.evaluate(() => !document.scripts.length && !window.cemPlaygroundRuntime && !customElements.get('cem-source-editor')));
            // Read-only value adapters let the unchanged gallery assertion helper
            // inspect native text. No editing, selection, event or render behavior.
            await native.evaluate(() => {
                for (const host of document.querySelectorAll('cem-source-editor')) Object.defineProperty(host, 'value', { get() {
                    const control = host.querySelector('[part=control]');
                    if ([...control.childNodes].every(node => node.nodeType === 3 || node === control.lastChild && node.nodeName === 'BR')) return control.textContent;
                    const text = control.innerText;
                    let last = control.lastChild; while (last?.lastChild) last = last.lastChild;
                    const placeholder = last?.nodeName === 'BR' || last?.nodeType === 3 && last.nodeValue === '\n' && last.previousSibling?.nodeName === 'BR';
                    return placeholder && text.endsWith('\n') ? text.slice(0, -1) : text;
                } });
            });
            await page.close(); page = native;
        }
        if (process.argv.includes('--suppress-reveal')) await page.evaluate(() => {
            window.suppressedReveal = [];
            HTMLElement.prototype.scrollIntoView = function () { window.suppressedReveal.push(this.getAttribute('aria-label')); };
            window.scrollBy = () => { window.suppressedReveal.push('window.scrollBy'); };
        });
        await page.evaluate(() => {
            const identify = node => {
                if (!node) return null;
                const el = node.nodeType === 1 ? node : node.parentElement;
                return { tag: el?.localName, part: el?.getAttribute('part'), label: el?.getAttribute('aria-label'),
                    legend: el?.closest('cem-demo-element')?.getAttribute('legend'), text: el?.textContent?.slice(0, 60) };
            };
            window.editorTrace = [];
            const record = event => {
                const selection = document.getSelection();
                const entry = { type: event.type, key: event.key, shift: event.shiftKey, trusted: event.isTrusted, defaultPrevented: event.defaultPrevented, inputType: event.inputType,
                    target: identify(event.target), active: identify(document.activeElement),
                    anchor: identify(selection.anchorNode), anchorOffset: selection.anchorOffset,
                    focus: identify(selection.focusNode), focusOffset: selection.focusOffset,
                    selected: selection.toString(), rangeCount: selection.rangeCount, at: performance.now() };
                window.editorTrace.push(entry);
                setTimeout(() => { entry.defaultPreventedAfter = event.defaultPrevented; }, 0);
                if (window.editorTrace.length > 5000) window.editorTrace.shift();
            };
            new MutationObserver(records => {
                for (const mutation of records) {
                    const target = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
                    if (target?.closest('pre[part=control]')) record({ type: 'mutation:' + mutation.type, target: mutation.target });
                }
            }).observe(document.body, { subtree: true, childList: true, characterData: true });
            for (const type of ['keydown', 'keyup', 'focus', 'blur', 'focusin', 'focusout', 'selectionchange', 'beforeinput', 'input']) document.addEventListener(type, record, true);
        });
        let outcome;
        try {
            const settle = () => page.evaluate(async () => { for (let i = 0; i < 2; i++) {
                if (window.cemPlaygroundRuntime) await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => requestAnimationFrame(done));
            } });
            const activate = async locator => { await locator.scrollIntoViewIfNeeded(); if (tapDelay) await page.waitForTimeout(tapDelay); await locator.tap(); await settle(); };
            const observation = nativeSnapshot || tapDelay
                ? await verifyEditorPointerInteractions(page, 'cem-source-editor-gallery', true, { activate, settle, checks: [], scrolls: [] })
                : await verifyPointerInteractions(page, 'cem-source-editor-gallery', true);
            outcome = { passed: true, observation };
        }
        catch (error) {
            outcome = { passed: false, error: String(error), active: await page.evaluate(() => {
                const node = document.activeElement;
                return { legend: node.closest('cem-demo-element')?.getAttribute('legend'), label: node.getAttribute('aria-label'),
                    selection: [node.selectionStart, node.selectionEnd], value: node.value, html: node.innerHTML };
            }) };
        }
        results.push({ engine, width, trial, nativeSnapshot, tapDelay, ...outcome, suppressedReveal: await page.evaluate(() => window.suppressedReveal ?? null), trace: await page.evaluate(() => window.editorTrace) });
        await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
        console.log(engine, width, trial, outcome.passed, outcome.active);
        await context.close();
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
