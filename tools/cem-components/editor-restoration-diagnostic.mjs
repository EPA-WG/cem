import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { installTextSpacing } from './text-spacing-interactions.mjs';

// Separate native DOM evidence, never an acceptance retry or normalization.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-restoration-diagnostic');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path)); }
    catch { response.writeHead(404).end(); }
});
const rows = [];
await mkdir(output, { recursive: true });
await new Promise(done => server.listen(0, '127.0.0.1', done));
try {
    for (const [engine, launcher] of Object.entries({ chromium, firefox })) {
        const browser = await launcher.launch();
        try {
            for (const spacing of [false, true]) for (const initialization of ['legacy-placeholder', 'current']) {
                const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
                await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/cem-source-editor-gallery.html`);
                await page.waitForLoadState('networkidle');
                const host = page.locator('cem-demo-element[legend="Incomplete CSS"] [slot=demo] cem-source-editor');
                const control = host.locator('[part=control]'); await control.waitFor();
                const settle = () => page.evaluate(async () => {
                    for (let i = 0; i < 3; i++) {
                        await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
                        await new Promise(done => requestAnimationFrame(done));
                    }
                });
                await settle();
                const snapshot = () => control.evaluate(node => ({ value: node.value, text: node.textContent, html: node.innerHTML,
                    rect: node.getBoundingClientRect().toJSON(), clientHeight: node.clientHeight, scrollHeight: node.scrollHeight,
                    lineHeight: getComputedStyle(node).lineHeight, selection: [node.selectionStart, node.selectionEnd] }));
                const initial = await snapshot();
                // A diagnostic alternative only: inspect a connected, nonfocused
                // plain pre. Do not use UA detection or modify the live selection.
                const probe = await page.evaluate(() => {
                    const beforeFocus = document.activeElement, selection = document.getSelection();
                    const beforeSelection = [selection?.anchorNode, selection?.anchorOffset, selection?.focusNode, selection?.focusOffset];
                    const pre = document.createElement('pre');
                    pre.contentEditable = 'plaintext-only'; pre.setAttribute('aria-hidden', 'true'); pre.tabIndex = -1;
                    pre.style.cssText = 'position:fixed;inset:0 auto auto -10000px;visibility:hidden;white-space:pre;font:16px/20px monospace';
                    pre.textContent = 'one\n\n'; document.body.append(pre);
                    try {
                        const range = document.createRange(); range.setStart(pre.firstChild, pre.firstChild.length); range.collapse(true);
                        return { needsPlaceholder: range.getClientRects().length === 0,
                            focusUnchanged: document.activeElement === beforeFocus,
                            selectionUnchanged: beforeSelection.every((v, i) => v === [selection?.anchorNode, selection?.anchorOffset, selection?.focusNode, selection?.focusOffset][i]) };
                    } finally { pre.remove(); }
                });
                assert.ok(probe.focusUnchanged && probe.selectionUnchanged);
                // Reproduce the prior initialization without changing runtime code
                // or rewriting native edit DOM. Historical reports remain separate.
                if (initialization === 'legacy-placeholder') await control.evaluate(node => {
                    if (node.textContent.endsWith('\n') && node.lastChild?.nodeName !== 'BR') node.append(document.createElement('br'));
                });
                const before = await snapshot(), original = await host.evaluate(node => node.value);
                if (spacing) await page.evaluate(installTextSpacing);
                await control.focus(); await page.keyboard.press('Control+a');
                assert.deepEqual(await control.evaluate(node => [node.selectionStart, node.selectionEnd]), [0, original.length]);
                await page.keyboard.insertText('Temporary source\nsecond line'); await settle();
                await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
                assert.equal(await host.evaluate(node => node.value), original);
                const restoredWithOverride = await snapshot();
                if (spacing) await page.evaluate(() => { window.reflowProbeRestore(); delete window.reflowProbeRestore; });
                await settle();
                const after = await snapshot();
                await page.keyboard.press('Control+z'); await settle();
                assert.equal(await host.evaluate(node => node.value), 'Temporary source\nsecond line');
                await page.keyboard.press('Control+y'); await settle();
                assert.equal(await host.evaluate(node => node.value), original);
                rows.push({ engine, spacing, initialization, probe, wholeSourceSelection: true, undoRedo: true, initial, before, restoredWithOverride, after, heightDifference: after.rect.height - before.rect.height });
                await page.close();
            }
        } finally { await browser.close(); }
    }
    await writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
    console.log(JSON.stringify(rows.map(({ engine, spacing, initialization, probe, heightDifference, before, after }) => ({ engine, spacing, initialization, probe, heightDifference, beforeHTML: before.html, afterHTML: after.html })), null, 2));
} finally { await new Promise(done => server.close(done)); }
