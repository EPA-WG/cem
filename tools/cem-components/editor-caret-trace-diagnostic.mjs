import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { verifyTextSpacingInteractions } from './text-spacing-interactions.mjs';

// Read-only event tracing, separate from unchanged native acceptance assertions.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-caret-trace');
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
try {
    for (const width of [1280, 320]) {
        const page = await browser.newPage({ viewport: { width, height: 900 } });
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
                window.editorTrace.push({ type: event.type, key: event.key, shift: event.shiftKey, trusted: event.isTrusted,
                    target: identify(event.target), active: identify(document.activeElement),
                    anchor: identify(selection.anchorNode), anchorOffset: selection.anchorOffset,
                    focus: identify(selection.focusNode), focusOffset: selection.focusOffset,
                    selected: selection.toString(), at: performance.now() });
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
        try { outcome = { passed: true, observation: await verifyTextSpacingInteractions(page, 'cem-source-editor-gallery', 'normal') }; }
        catch (error) {
            outcome = { passed: false, error: String(error), active: await page.evaluate(() => {
                const node = document.activeElement;
                return { legend: node.closest('cem-demo-element')?.getAttribute('legend'), label: node.getAttribute('aria-label'),
                    selection: [node.selectionStart, node.selectionEnd], value: node.value, html: node.innerHTML };
            }) };
        }
        results.push({ engine, width, ...outcome, trace: await page.evaluate(() => window.editorTrace) });
        await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
        console.log(engine, width, outcome.passed, outcome.active);
        await page.close();
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
