import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve, extname } from 'node:path';
import ts from 'typescript';
import { chromium, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { verifyTextSpacingInteractions } from './text-spacing-interactions.mjs';

// Separate historical-initialization comparison; native assertions remain unchanged.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/editor-caret-initialization-comparison');
await mkdir(output, { recursive: true });
const baselineCommit = '676e3067';
const source = execFileSync('git', ['show', `${baselineCommit}:packages/cem-elements/src/lib/plaintext-editor-capability.ts`], { cwd: root, encoding: 'utf8' });
const baseline = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
let variant = 'current', baselineLoads = 0;
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const useBaseline = variant === 'baseline' && path.endsWith('/cem-elements/dist/lib/plaintext-editor-capability.js');
        if (useBaseline) baselineLoads++;
        response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(useBaseline ? baseline : await readFile(path));
    } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const engine = process.argv.find(arg => arg.startsWith('--browser='))?.split('=')[1] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(engine));
const browser = await ({ chromium, firefox })[engine].launch(), results = [];
try {
    for (variant of ['baseline', 'current']) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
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
        let outcome;
        try { outcome = { passed: true, observation: await verifyTextSpacingInteractions(page, 'cem-source-editor-gallery', 'normal') }; }
        catch (error) {
            outcome = { passed: false, error: String(error), active: await page.evaluate(() => {
                const node = document.activeElement;
                return { legend: node.closest('cem-demo-element')?.getAttribute('legend'), label: node.getAttribute('aria-label'),
                    selection: [node.selectionStart, node.selectionEnd], value: node.value, html: node.innerHTML };
            }) };
        }
        if (variant === 'baseline' && baselineLoads === 0) throw new Error('Historical initialization module was not served');
        results.push({ engine, variant, baselineCommit, baselineLoads, ...outcome });
        await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
        console.log(variant, outcome.passed, outcome.active);
        await page.close();
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
