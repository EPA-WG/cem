import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { installTextSpacing } from './text-spacing-interactions.mjs';

// Built-runtime regression: initialization must preserve native source, selection and undo.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-initialization-regression');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    if (path.endsWith('/__editor-initialization.html')) {
        const gallery = await readFile(resolve(root, 'packages/cem-components/playgrounds/cem-source-editor-gallery.html'), 'utf8');
        response.writeHead(200, { 'content-type': 'text/html' }).end(gallery.split('</head>')[0] + '</head><body><input aria-label=Outside><cem-element hidden><template type="text/cem-ml">{cem-element @tag=cem-source-editor @src="@epa-wg/cem-components/components/cem-source-editor/cem-source-editor.xhtml#cem-source-editor"}</template></cem-element></body></html>'); return;
    }
    try { response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path)); }
    catch { response.writeHead(404).end(); }
});
const rows = [];
const sources = ['Café\n', 'Café\n\n', '\n', '\n\n', 'Café\r\n', 'Café\r\n\r\n', '\r\n', '😀\r\n', '', 'plain'];
await mkdir(output, { recursive: true });
await new Promise(done => server.listen(0, '127.0.0.1', done));
const save = () => writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
try {
    for (const [engine, launcher] of Object.entries({ chromium, firefox })) {
        const browser = await launcher.launch();
        try {
            for (const mode of ['editable', 'readonly', 'hidden']) for (const spacing of [false, true]) {
                const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
                await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/__editor-initialization.html`);
                await page.waitForFunction(() => customElements.get('cem-source-editor'));
                if (spacing) await page.evaluate(installTextSpacing);
                await page.evaluate(() => {
                    window.editorProbes = 0;
                    new MutationObserver(records => {
                        for (const r of records) for (const node of r.addedNodes)
                            if (node.nodeName === 'PRE' && node.getAttribute('aria-hidden') === 'true') window.editorProbes++;
                    }).observe(document.documentElement, { childList: true });
                });
                const settle = () => page.evaluate(async () => {
                    await window.cemPlaygroundRuntime.whenRenderSettled(document.querySelector('cem-source-editor'));
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                });
                for (const source of sources) {
                    await page.evaluate(({ source, mode }) => {
                        const outside = document.querySelector('input'); outside.value = 'Outside draft'; outside.focus(); outside.setSelectionRange(2, 5);
                        const selection = document.getSelection();
                        window.editorBeforeSelection = [selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset];
                        const host = document.createElement('cem-source-editor'); host.setAttribute('value', source); host.setAttribute('highlight', 'off');
                        if (mode !== 'editable') host.setAttribute(mode, '');
                        document.body.append(host);
                    }, { source, mode });
                    await settle();
                    const host = page.locator('cem-source-editor'), control = host.locator('[part=control]');
                    const initialized = await page.evaluate(() => {
                        const outside = document.querySelector('input'), host = document.querySelector('cem-source-editor'), control = host.querySelector('[part=control]'), selection = document.getSelection();
                        return { source: host.value, text: control.textContent, html: control.innerHTML, probes: window.editorProbes,
                            focusPreserved: document.activeElement === outside, outsideSelection: [outside.selectionStart, outside.selectionEnd],
                            selectionPreserved: window.editorBeforeSelection.every((v, i) => v === [selection.anchorNode, selection.anchorOffset, selection.focusNode, selection.focusOffset][i]),
                            leakedProbes: document.documentElement.querySelectorAll(':scope > pre').length };
                    });
                    assert.equal(initialized.source, source); assert.equal(initialized.text, source);
                    assert.equal(initialized.probes, 1, 'one measured probe per document, including hidden initialization');
                    assert.ok(initialized.focusPreserved && initialized.selectionPreserved); assert.deepEqual(initialized.outsideSelection, [2, 5]); assert.equal(initialized.leakedProbes, 0);
                    await host.evaluate(node => node.removeAttribute('hidden')); await settle();
                    if (mode === 'readonly') {
                        await control.focus(); await page.keyboard.type('X'); await settle();
                        assert.equal(await host.evaluate(node => node.value), source);
                        await host.evaluate(node => node.removeAttribute('readonly')); await settle();
                    }
                    const before = await control.boundingBox();
                    const identity = await control.elementHandle();
                    await control.focus(); await page.keyboard.press('Control+a');
                    assert.deepEqual(await control.evaluate(node => [node.selectionStart, node.selectionEnd]), [0, source.length]);
                    const replacement = 'Replacement Café\n'; await page.keyboard.insertText(replacement); await settle();
                    assert.equal(await host.evaluate(node => node.value), replacement);
                    const markup = await control.innerHTML();
                    await host.evaluate(node => node.setAttribute('label', 'Updated status')); await settle();
                    assert.equal(await control.innerHTML(), markup, 'render preserves native editing DOM');
                    await page.keyboard.press('Control+z'); await settle(); assert.equal(await host.evaluate(node => node.value), source);
                    const restored = await control.boundingBox();
                    assert.ok(Math.abs(restored.height - before.height) < .1, 'undo restores initialized height');
                    await page.keyboard.press('Control+y'); await settle(); assert.equal(await host.evaluate(node => node.value), replacement);
                    assert.equal(await control.evaluate((node, old) => node === old, identity), true);
                    await identity.dispose();
                    rows.push({ engine, mode, spacing, source, initialized, height: before.height, restoredHeight: restored.height, wholeSourceSelection: true, undoRedo: true });
                    await host.evaluate(node => node.remove()); await save();
                }
                await page.close(); console.log(`${engine} ${mode} spacing=${spacing}: ${sources.length} passed`);
            }
        } finally { await browser.close(); }
    }
    assert.equal(rows.length, 120); console.log('120 native initialization cases passed.');
} finally { await save(); await new Promise(done => server.close(done)); }
