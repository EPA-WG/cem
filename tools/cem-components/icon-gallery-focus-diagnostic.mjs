import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { installTextSpacing } from './text-spacing-interactions.mjs';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

// Diagnostic observations, not a replacement for the failing acceptance checks.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/icon-gallery-focus');
await mkdir(output, { recursive: true });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const body = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});
const rows = [], calibrations = [];
const revealProbe = process.argv.includes('--reveal-probe');
const settle = page => page.evaluate(async () => {
    for (let round = 0; round < 2; round++) {
        if (window.cemPlaygroundRuntime) await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
            .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
        await new Promise(done => requestAnimationFrame(done));
    }
});
async function trace(page) {
    const link = page.locator('cem-demo-element[legend="Visible labels and projected content"] [slot=demo]').getByRole('link', { name: 'Details', exact: true });
    const region = page.getByRole('region', { name: 'Material icon specimens', exact: true });
    assert.equal(await link.count(), 1); assert.equal(await region.count(), 1);
    await page.evaluate(() => {
        window.focusTraceAbort?.abort();
        window.focusTraceAbort = new AbortController();
        window.focusEvents = [];
        for (const type of ['focusin','focusout','keydown','keyup']) document.addEventListener(type, event => {
            window.focusEvents.push({ type, key: event.key, at: performance.now(), tag: event.target.localName,
                name: (event.target.getAttribute('aria-label') || event.target.textContent || '').trim().slice(0, 90) });
        }, { capture: true, signal: window.focusTraceAbort.signal });
    });
    const states = [];
    const sample = async (stage, target) => states.push({ stage, ...await target.evaluate(node => {
        const rect = node.getBoundingClientRect(), active = document.activeElement;
        const order = [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')].filter(n => n.tabIndex >= 0 && !n.disabled && n.checkVisibility({ checkVisibilityCSS: true }));
        const index = order.indexOf(node);
        return { documentHasFocus: document.hasFocus(), focusIndex: index, focusCount: order.length, following: order.slice(index + 1, index + 4).map(n => ({ tag: n.localName, name: (n.getAttribute('aria-label') || n.textContent || '').trim().slice(0, 80) })), active: active === node, activeTag: active?.localName,
            activeName: (active?.getAttribute('aria-label') || active?.textContent || '').trim().slice(0, 90),
            activeHref: active?.getAttribute('href'), focusedMarkup: active?.outerHTML.slice(0, 500),
            focusVisible: node.matches(':focus-visible'), rect: rect.toJSON(), scroll: [scrollX, scrollY],
            fullyVisible: rect.left >= -1 && rect.right <= innerWidth + 1 && rect.top >= -1 && rect.bottom <= innerHeight + 1,
            scrollLeft: node.scrollLeft, scrollWidth: node.scrollWidth, clientWidth: node.clientWidth,
            tabIndex: node.tabIndex, connected: node.isConnected };
    }) });
    const roundTrip = async (target, prefix) => {
        await target.focus(); await settle(page); await sample(prefix + ':focus', target);
        await page.keyboard.press('Tab'); await settle(page); await sample(prefix + ':Tab', target);
        await page.keyboard.press('Shift+Tab'); await settle(page); await sample(prefix + ':reverseTab', target);
    };
    await roundTrip(link, 'details');
    const previous = page.locator('cem-demo-element[legend="Font Awesome"]').getByRole('link', { name: 'Search all', exact: true });
    await previous.focus(); await settle(page);
    for (let step = 0; step < 12; step++) {
        await page.keyboard.press('Tab'); await settle(page); await sample(`details:forward:${step + 1}`, link);
        if (await link.evaluate(node => document.activeElement === node)) break;
    }
    // Keep successful direct keyboard activation separate from round-trip focus.
    await link.focus(); await page.keyboard.press('Enter'); await settle(page);
    const directActivation = new URL(page.url()).hash === '#icon-labels';
    await page.evaluate(() => history.replaceState(null, '', location.pathname));
    await roundTrip(region, 'specimens');
    await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150);
    await sample('specimens:ArrowRight', region);
    await region.evaluate(node => { node.scrollLeft = 0; });
    return { states, directActivation, events: await page.evaluate(() => window.focusEvents) };
}
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const url = `${origin}/packages/cem-components/playgrounds/cem-icon-gallery.html`;
    for (const [engineName, engine] of Object.entries({ firefox, chromium })) {
        const browser = await engine.launch();
        try {
            const calibration = await browser.newPage();
            for (const trailing of [false, true]) {
                await calibration.setContent('<a href="#previous">Previous</a><a href="#last">Last</a>' + (trailing ? '<button>After</button>' : ''));
                const last = calibration.getByRole('link', { name: 'Last', exact: true }), states = [];
                const sample = async stage => states.push({ stage, ...await calibration.evaluate(() => ({
                    tag: document.activeElement?.localName, name: document.activeElement?.textContent, documentHasFocus: document.hasFocus()
                })) });
                await last.focus(); await sample('focus');
                await calibration.keyboard.press('Tab'); await sample('Tab');
                await calibration.keyboard.press('Shift+Tab'); await sample('reverseTab');
                calibrations.push({ engine: engineName, trailing, states });
            }
            await calibration.close();
            await writeFile(resolve(output, 'minimal-boundary.json'), JSON.stringify(calibrations, null, 2) + '\n');
            for (const width of [1280, 320]) for (const spacing of [false, true]) {
                const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
                await context.route(u => ['http:', 'https:'].includes(u.protocol) && u.origin !== origin, route => route.abort());
                const page = await context.newPage();
                await withLoadDiagnostics(page, output, { engineName, width, spacing }, async () => {
                    await page.goto(url); await page.locator('cem-gallery-page > [part=content] a').first().waitFor();
                    await page.waitForLoadState('networkidle');
                    await page.locator('cem-gallery-page').evaluate(async node => {
                        node.setAttribute('data-cem-density', 'normal'); await window.cemPlaygroundRuntime.whenRenderSettled(node);
                    });
                    await settle(page); await page.evaluate(() => document.fonts.ready);
                    await page.locator('cem-gallery-page > [part=content]').evaluate(node => {
                        node.setAttribute('data-theme', 'cem-theme-light'); node.setAttribute('data-cem-density', 'normal');
                    });
                });
                if (spacing) await page.evaluate(installTextSpacing);
                await settle(page);
                const snapshot = await page.evaluate(url => {
                    const copy = document.documentElement.cloneNode(true);
                    copy.querySelectorAll('script,template,base').forEach(node => node.remove());
                    const base = document.createElement('base'); base.href = url; copy.querySelector('head').prepend(base);
                    return '<!doctype html>' + copy.outerHTML;
                }, url);
                rows.push({ engine: engineName, version: browser.version(), width, spacing, mode: 'live', ...await trace(page) });
                // A fresh page has no registered custom elements or CEM runtime.
                const inert = await context.newPage();
                await inert.route(url, route => route.fulfill({ contentType: 'text/html', body: snapshot }));
                await inert.goto(url, { waitUntil: 'networkidle' });
                await inert.evaluate(() => document.fonts.ready);
                assert.equal(await inert.evaluate(() => !!window.cemPlaygroundRuntime), false);
                const inertTrace = await trace(inert);
                const liveTrace = rows.at(-1);
                for (const stage of ['details:focus', 'specimens:focus']) {
                    const live = liveTrace.states.find(state => state.stage === stage);
                    const copy = inertTrace.states.find(state => state.stage === stage);
                    for (const dimension of ['width', 'height']) assert.ok(Math.abs(live.rect[dimension] - copy.rect[dimension]) < .1, 'snapshot geometry parity');
                }
                assert.equal(await inert.evaluate(() => !!window.cemPlaygroundRuntime), false);
                rows.push({ engine: engineName, version: browser.version(), width, spacing, mode: 'inert', ...inertTrace });
                if (revealProbe) {
                    // Isolated diagnostic intervention: do not install in the live demo.
                    await inert.evaluate(async origin => {
                        const { revealFocusedControl } = await import(`${origin}/packages/cem-elements/dist/lib/focus-reveal.js`);
                        const region = document.querySelector('.demo-scroll-region');
                        region.addEventListener('focus', () => requestAnimationFrame(() => revealFocusedControl(region)));
                    }, origin);
                    rows.push({ engine: engineName, version: browser.version(), width, spacing, mode: 'inert+focus-reveal', ...await trace(inert) });
                }
                await context.close();
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
                console.log(`${engineName} ${width}px spacing=${spacing}: live/inert recorded`);
            }
        } finally { await browser.close(); }
    }
    assert.equal(rows.length, revealProbe ? 24 : 16);
} finally { await new Promise(done => server.close(done)); }
