import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, basename } from 'node:path';
import { chromium, firefox } from 'playwright';
import { verifyWorkspacePointerInteractions } from './workspace-pointer-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/workspace-edit-diagnostic-live');
assert.ok(basename(output).startsWith('workspace-edit-diagnostic-'), 'diagnostics require separate output paths');
const option = name => process.argv.find(a => a.startsWith(`--${name}=`))?.split('=')[1];
const mode = option('mode') ?? 'live', engine = option('browser') ?? 'chromium';
assert.ok(['live', 'snapshot', 'before-delay', 'after-delay', 'mouse'].includes(mode));
assert.ok(['chromium', 'firefox'].includes(engine));
await mkdir(output, { recursive: true });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (req, res) => {
    const path = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) return res.writeHead(403).end();
    try { res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(await readFile(path)); }
    catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[engine].launch(), results = [];
try {
    for (const width of [1280, 320]) for (let trial = 0; trial < 3; trial++) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: true });
        await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
        let page = await context.newPage();
        await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/cem-workspace-gallery.html`);
        await page.waitForLoadState('networkidle');
        await page.locator('cem-gallery-page > [part=content]').evaluate(n => { n.setAttribute('data-theme', 'cem-theme-light'); n.dataset.cemDensity = 'normal'; });
        await page.evaluate(async () => {
            for (let i = 0; i < 3; i++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
                await new Promise(done => setTimeout(done, 100));
            }
            await document.fonts.ready;
        });
        if (mode === 'snapshot') {
            const html = `<base href="${page.url()}">` + (await page.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
            const snapshot = await context.newPage(); await snapshot.setContent(html); await snapshot.waitForLoadState('networkidle');
            assert.ok(await snapshot.evaluate(() => !document.scripts.length && !window.cemPlaygroundRuntime && !customElements.get('cem-workspace')));
            await page.close(); page = snapshot;
        }
        await page.evaluate(() => {
            window.workspaceEditTrace = [];
            const state = node => node ? { tag: node.localName, legend: node.closest('cem-demo-element')?.getAttribute('legend'), value: node.value,
                selection: [node.selectionStart, node.selectionEnd, node.selectionDirection], rect: node.getBoundingClientRect().toJSON() } : null;
            for (const type of ['pointerdown', 'pointerup', 'click', 'focusin', 'keydown', 'keyup', 'selectionchange', 'beforeinput', 'input']) document.addEventListener(type, event => {
                const row = { type, key: event.key, inputType: event.inputType, data: event.data, trusted: event.isTrusted,
                    x: event.clientX, y: event.clientY, at: performance.now(), target: state(event.target instanceof Element ? event.target : null), active: state(document.activeElement), scrollY };
                window.workspaceEditTrace.push(row);
                setTimeout(() => { row.defaultPreventedAfter = event.defaultPrevented; row.activeAfter = state(document.activeElement); }, 0);
            }, true);
        });
        const settle = () => page.evaluate(async () => { for (let i = 0; i < 2; i++) {
            if (window.cemPlaygroundRuntime) await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        } });
        const scrolls = [];
        const activate = async locator => {
            await locator.scrollIntoViewIfNeeded();
            scrolls.push(await locator.evaluate(n => ({ legend: n.closest('cem-demo-element')?.getAttribute('legend'), rect: n.getBoundingClientRect().toJSON(), scrollY })));
            if (mode === 'before-delay') await page.waitForTimeout(600);
            await locator[mode === 'mouse' ? 'click' : 'tap']();
            if (mode === 'after-delay') await page.waitForTimeout(500);
            await settle();
        };
        let outcome;
        try { outcome = { passed: true, observation: await verifyWorkspacePointerInteractions(page, 'cem-workspace-gallery', true, { activate, settle, scrolls, checks: [] }) }; }
        catch (error) { outcome = { passed: false, error: String(error), active: await page.evaluate(() => { const n = document.activeElement; return { legend: n.closest('cem-demo-element')?.getAttribute('legend'), value: n.value, selection: [n.selectionStart, n.selectionEnd, n.selectionDirection] }; }) }; }
        results.push({ engine, version: browser.version(), width, trial, mode, ...outcome, scrolls, trace: await page.evaluate(() => window.workspaceEditTrace) });
        await writeFile(resolve(output, 'observations.json'), JSON.stringify(results, null, 2) + '\n');
        console.log(engine, width, trial, mode, outcome.passed, outcome.active?.legend);
        await context.close();
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
// Outcomes, including failures, are diagnostic data; exit zero is not acceptance.
