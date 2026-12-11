import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Diagnostic variants are explicit; event tracing does not alter selection.
// Timing/scrolling comparisons are never passing retries of acceptance failures.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-touch-layout');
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
const browser = await chromium.launch(), results = [];
try {
    for (const width of [1280, 320]) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: true });
        await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
        const source = await context.newPage();
        const url = `http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/cem-source-editor-gallery.html`;
        await source.goto(url); await source.waitForLoadState('networkidle');
        await source.locator('cem-demo-element[legend="Unsupported language"] [slot=demo] pre[part=control]').waitFor();
        await source.evaluate(async () => {
            for (let round = 0; round < 3; round++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => setTimeout(done, 100));
            }
            await document.fonts.ready;
        });
        const snapshot = `<base href="${url}">` + (await source.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
        for (const mode of ['live', 'native-snapshot', 'live-no-reveal']) {
            const page = mode === 'native-snapshot' ? await context.newPage() : source;
            if (mode === 'native-snapshot') {
                await page.setContent(snapshot); await page.waitForLoadState('networkidle');
                assert.ok(await page.evaluate(() => !document.scripts.length && !window.cemPlaygroundRuntime));
            }
            if (mode === 'live-no-reveal') await page.evaluate(() => {
                window.suppressedReveal = [];
                HTMLElement.prototype.scrollIntoView = function () { window.suppressedReveal.push(this.getAttribute('aria-label')); };
                window.scrollBy = () => { window.suppressedReveal.push('window.scrollBy'); };
            });
            const previous = page.locator('cem-demo-element[legend="Coloring disabled"] [slot=demo] pre[part=control]');
            const target = page.locator('cem-demo-element[legend="Unsupported language"] [slot=demo] pre[part=control]');
            const observe = () => target.evaluate(node => {
                const s = getSelection(), r = node.getBoundingClientRect();
                const owner = n => (n?.nodeType === 1 ? n : n?.parentElement)?.closest('cem-demo-element')?.getAttribute('legend');
                return { active: document.activeElement === node, ownsSelection: node.contains(s.anchorNode) && node.contains(s.focusNode),
                    anchorOwner: owner(s.anchorNode), focusOwner: owner(s.focusNode), anchorOffset: s.anchorOffset, focusOffset: s.focusOffset,
                    selected: s.toString(), text: node.textContent, value: node.closest('cem-source-editor').value,
                    rect: r.toJSON(), scrollY, suppressedReveal: window.suppressedReveal?.slice() };
            });
            for (const variant of ['center', 'text', 'mouse', 'delayed']) for (let trial = 0; trial < 3; trial++) {
                await previous.scrollIntoViewIfNeeded(); await previous.click();
                await page.keyboard.press('Control+a'); await page.keyboard.insertText('Previous restored'); await page.keyboard.press('Control+Home');
                await target.scrollIntoViewIfNeeded();
                if (variant === 'mouse') await target.click();
                else await target.tap(variant === 'text' ? { position: { x: 25, y: 25 } } : undefined);
                if (variant === 'delayed') await page.waitForTimeout(500);
                const focused = await observe();
                await page.keyboard.press('Control+a'); const selected = await observe();
                await page.keyboard.insertText('Changed source'); const edited = await observe();
                results.push({ width, mode, variant, trial, focused, selected, edited, changed: edited.text === 'Changed source' });
                console.log(width, mode, variant, trial, edited.text === 'Changed source');
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
            }
            if (page !== source) await page.close();
        }
        await context.close();
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
