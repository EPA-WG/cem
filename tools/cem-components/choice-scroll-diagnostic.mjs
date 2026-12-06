import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
import { chromium, firefox } from 'playwright';

// Isolate the key that preceded the apparent rapid Tab/reverse-Tab failure.
// Native zoom coverage remains in native-zoom-probes.mjs; this diagnostic uses
// a 640x456 CSS viewport to compare browser defaults without changing a gallery.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/choice-scroll-diagnostic');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    if (pathname === '/__choice_scroll_control') {
        response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><html lang="en"><title>Choice scroll diagnostic</title><main></main></html>'); return;
    }
    const file = resolve(root, '.' + pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const data = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(data); }
    catch { response.writeHead(404).end(); }
});
const rows = [];
await mkdir(output, { recursive: true });
await new Promise(done => server.listen(0, '127.0.0.1', done));
try {
    for (const [name, engine] of [['chromium', chromium], ['firefox', firefox]]) {
        const browser = await engine.launch();
        try {
            const page = await browser.newPage({ viewport: { width: 640, height: 456 } });
            await page.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            const origin = `http://127.0.0.1:${server.address().port}`;
            await page.goto(`${origin}/packages/cem-components/playgrounds/cem-option-gallery.html`);
            const host = page.locator('cem-demo-element[legend="light variation matrix"] [slot=demo] cem-select');
            await host.getByRole('listbox').waitFor();
            await page.waitForLoadState('networkidle');
            await page.evaluate(async () => {
                await document.fonts.ready;
                for (let round = 0; round < 3; round++) {
                    await Promise.all([...document.querySelectorAll('template[data-cem-island=instance]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                    await new Promise(done => requestAnimationFrame(done));
                }
            });
            const settle = () => host.evaluate(async node => {
                await window.cemPlaygroundRuntime.whenRenderSettled(node);
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            });
            await settle();
            const measure = async (variant, control) => {
                await control.evaluate(async node => {
                    await node.scrollIntoView({ behavior: 'instant', block: 'center' });
                    node.focus({ preventScroll: true });
                    window.choiceScrollKey = null;
                    document.addEventListener('keydown', event => queueMicrotask(() => {
                        window.choiceScrollKey = { key: event.key, prevented: event.defaultPrevented };
                    }), { once: true });
                });
                const inspect = () => control.evaluate(node => {
                    const r = node.getBoundingClientRect();
                    return { active: document.activeElement === node, scrollY, top: r.top, bottom: r.bottom,
                        innerScroll: node.scrollTop, fullyVisible: r.top >= -1 && r.bottom <= innerHeight + 1,
                        key: window.choiceScrollKey, selected: [...node.querySelectorAll('[aria-selected=true],option:checked')].map(n => n.textContent.trim()) };
                });
                const before = await inspect(); assert.ok(before.active && before.fullyVisible);
                assert.deepEqual(before.selected, ['One']);
                await page.keyboard.press('Space');
                const immediate = await inspect();
                // Observe the browser's page-scroll animation; this delay is measurement,
                // not a pause inserted into the rapid keyboard acceptance sequence.
                await page.waitForTimeout(600);
                const after = await inspect();
                assert.ok(after.active); assert.equal(after.key.key, ' ');
                assert.deepEqual(after.selected, variant === 'cem-multiple' ? [] : ['One']);
                const scrolls = variant === 'static-listbox' || variant === 'cem-single' && name === 'chromium';
                assert.equal(after.key.prevented, variant === 'cem-multiple');
                if (scrolls) assert.ok(after.scrollY > before.scrollY + 1, `${name} ${variant}: expected native page scrolling: ${JSON.stringify({ before, after })}`);
                // Firefox's native default on the styled single listbox differs;
                // record its geometry without assigning a CEM scrolling contract.
                else if (variant !== 'cem-single') assert.ok(Math.abs(after.scrollY - before.scrollY) <= 1, `${name} ${variant}: unexpected page scrolling`);
                rows.push({ browser: name, version: browser.version(), variant, before, immediate, after });
            };
            await measure('cem-single', host.getByRole('listbox'));
            await host.evaluate(node => node.setAttribute('multiple', '')); await settle();
            await measure('cem-multiple', host.getByRole('listbox'));
            for (const variant of ['static-listbox', 'native-select']) {
                // New document: no runtime, component registration or event handler.
                await page.goto(`${origin}/__choice_scroll_control`);
                assert.ok(await page.evaluate(() => !customElements.get('cem-select') && !window.cemPlaygroundRuntime));
                await page.locator('main').evaluate((main, variant) => {
                    document.body.style.height = '3000px';
                    const control = document.createElement(variant === 'native-select' ? 'select' : 'div');
                    control.setAttribute('aria-label', 'Choices');
                    if (variant === 'native-select') { control.size = 3; control.innerHTML = '<option selected>One</option><option disabled>Two</option>'; }
                    else { control.setAttribute('role', 'listbox'); control.tabIndex = 0; control.innerHTML = '<div role="option" aria-selected="true">One</div><div role="option" aria-disabled="true">Two</div>'; }
                    control.style.cssText = 'position:absolute;top:900px;left:50px;width:500px;height:144px;box-sizing:border-box;overflow:auto;';
                    main.append(control);
                }, variant);
                await measure(variant, page.getByRole('listbox'));
            }
        } finally { await browser.close(); }
    }
    await writeFile(join(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
    console.log(`Verified ${rows.length} key-default comparisons; evidence: ${output}`);
} finally { await new Promise(done => server.close(done)); }
