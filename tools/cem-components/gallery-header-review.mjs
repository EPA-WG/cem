// Serve the original galleries or the opt-in button fixture. No delayed responses,
// injected declarations, focus changes, retries or early visibility waits.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { headerFallback } from './gallery-header-fixture.mjs';
import { observeHeader } from './gallery-header-trace.mjs';
import { unpackPlaygroundPackages } from './playground-packages.mjs';

const args = process.argv.slice(2);
const fallback = args.includes('--fallback');
const [output, archives, rounds] = args.filter(arg => arg !== '--fallback');
const root = resolve(import.meta.dirname, '../..');
const out = resolve(output);
await mkdir(out);
const installed = await unpackPlaygroundPackages(root, out, archives);
const folders = { source: '/packages/cem-components/playgrounds/', packed: '/node_modules/@epa-wg/cem-components/dist/' };
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript',
    '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/favicon.ico') return res.writeHead(204).end();
    if (!/^\/(packages|node_modules\/@epa-wg)\/cem-[a-z-]+\//.test(path)) return res.writeHead(403).end();
    const base = path.startsWith('/packages/') ? root : installed;
    const file = resolve(base, '.' + path);
    if (!file.startsWith(base + '/')) return res.writeHead(403).end();
    let body;
    try { body = await readFile(file); }
    catch { return res.writeHead(404).end(); }
    if (fallback && path.endsWith('/cem-icon-button/cem-icon-button.xhtml')) {
        body = headerFallback(body.toString());
    }
    res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body);
});

async function visit(browser, engine, delivery, gallery, route, trial) {
    const name = [engine, delivery, gallery, route, trial].join('-');
    const row = { fallback, engine, version: browser.version(), delivery, gallery, route, trial, errors: [], requests: [] };
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    const origin = 'http://127.0.0.1:' + server.address().port;
    const prefix = delivery === 'source' ? '/packages/' : '/node_modules/@epa-wg/';
    page.on('pageerror', e => row.errors.push(e.message));
    page.on('requestfailed', r => row.errors.push([r.url(), r.failure()]));
    page.on('response', r => {
        const url = new URL(r.url());
        if (url.origin !== origin || !url.pathname.startsWith(prefix) || !r.ok()) row.errors.push([url.href, r.status()]);
        if (url.pathname.endsWith('.xhtml')) row.requests.push(url.pathname);
    });
    await page.addInitScript(observeHeader, fallback);
    try {
        await page.goto(origin + folders[delivery] + 'cem-' + gallery + '-gallery.html', { waitUntil: 'domcontentloaded' });
        if (route !== 'settled') {
            await page.evaluate(key => window.headerTrace.wait(key), route === 'upgrade' ? 'upgrade' : 'link');
            await page.keyboard.press('Tab');
            if (route === 'theme') await page.evaluate(() => window.headerTrace.wait('theme'));
            if (route !== 'upgrade') await page.keyboard.press('Tab');
        }
        for (const selector of ['[part=index] a [part~=glyph]', 'cem-theme-switch [part=trigger] button [part~=glyph]',
            'cem-theme-switch cem-menu cem-icon-button[aria-label="System"] button [part~=glyph]']) {
            await page.locator('header ' + selector).waitFor({ state: 'attached', timeout: 45000 });
        }
        await page.waitForLoadState('networkidle');
        row.declarations = await page.evaluate(() => window.headerTrace.settle());
        if (route === 'settled') {
            for (const key of ['Tab', 'Tab', 'Shift+Tab']) await page.keyboard.press(key);
        }
    } catch (e) {
        row.errors.push(e.message);
    } finally {
        try { Object.assign(row, await page.evaluate(() => window.headerTrace.finish())); }
        catch (e) { row.errors.push(e.message); }
        await writeFile(join(out, name + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(name, row.events?.filter(e => e.type === 'focusin').map(e => [e.target, e[e.target]?.width]), row.errors);
    if (row.errors.length) process.exitCode = 1;
}

const routes = ['pair', 'theme', 'upgrade', 'settled'];
const trials = Number(rounds ?? 2);
assert.ok(Number.isInteger(trials) && trials > 0 && trials <= 10);
await new Promise(done => server.listen(0, '127.0.0.1', done));
try {
    await Promise.all(Object.entries({ chromium, firefox }).map(async ([engine, type]) => {
        const browser = await type.launch();
        try {
            for (let trial = 1; trial <= trials; trial++) {
                for (const gallery of ['slider', 'action']) for (const route of routes) {
                    if (route === 'settled' && trial > 1) continue;
                    const order = trial % 2 ? ['source', 'packed'] : ['packed', 'source'];
                    for (const delivery of order) await visit(browser, engine, delivery, gallery, route, trial);
                }
            }
        } finally { await browser.close(); }
    }));
} finally { server.close(); }
