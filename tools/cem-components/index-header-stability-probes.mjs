import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { chromium, firefox } from 'playwright';

const output = resolve(process.argv[2]);
const engine = process.argv.find(arg => arg.startsWith('--browser='))?.split('=')[1];
assert.ok(['chromium', 'firefox'].includes(engine));
const withoutGate = process.argv.includes('--without-gate');
const candidate = process.argv.includes('--candidate');
const resources = ['cem-gallery-nav.xhtml', 'cem-icon-button.xhtml', 'cem-icon.xhtml', 'cem-dropdown.xhtml'];
const resourceOnly = process.argv.find(arg => arg.startsWith('--resource='))?.split('=')[1];
assert.ok(!resourceOnly || resources.includes(resourceOnly));
const root = resolve(import.meta.dirname, '../..'), rows = [];
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { let body = await readFile(path);
        if (candidate && !withoutGate && path === resolve(root, 'packages/cem-components/demo.css'))
            body = Buffer.concat([body, await readFile(resolve(import.meta.dirname, 'index-header-stability-candidate.css'))]);
        response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});

await mkdir(dirname(output), { recursive: true });
await mkdir(output);
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await ({ chromium, firefox }[engine]).launch();
try {
    for (const resource of resourceOnly ? [resourceOnly] : resources)
        for (const width of [320, 1280]) for (const hasTouch of [false, true]) {
            const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
            await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            let release;
            const gate = new Promise(done => { release = done; });
            await context.route(`**/${resource}`, async route => { await gate; await route.continue(); });
            const page = await context.newPage();
            const row = { engine, width, hasTouch, resource, withoutGate, candidate };
            try {
                await page.goto(`${origin}/packages/cem-components/playgrounds/index.html`);
                const link = page.locator('main a[href="./cem-accordion.html"]');
                await link.waitFor({ state: 'attached' });
                await page.waitForFunction(() => document.querySelector('cem-gallery-page > [part=content]'));
                row.pending = await link.evaluate(node => {
                    const box = node.getBoundingClientRect();
                    return { visibility: getComputedStyle(node).visibility, height: box.height,
                        hit: document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('a')?.getAttribute('href') ?? null };
                });
                assert.equal(row.pending.visibility, 'hidden', 'pending index must not expose moving links');
                assert.ok(row.pending.height > 0, 'preserve natural content layout');
                assert.notEqual(row.pending.hit, './cem-accordion.html');
                for (let i = 0; i < 4; i++) {
                    await page.keyboard.press('Tab');
                    assert.equal(await page.evaluate(() => !!document.activeElement?.closest('[part=content]')), false, 'pending content excluded from keyboard focus');
                }
                release();
                await link.waitFor({ state: 'visible' });
                await page.evaluate(() => scrollTo(0, 0));
                row.frames = await link.evaluate(async node => {
                    const frames = [];
                    for (let i = 0; i < 12; i++) {
                        await new Promise(requestAnimationFrame);
                        frames.push({ linkY: node.getBoundingClientRect().y,
                            headerHeight: document.querySelector('cem-gallery-page > [part=navigation]').getBoundingClientRect().height });
                    }
                    return frames;
                });
                assert.ok(row.frames.every(frame => Math.abs(frame.linkY - row.frames[0].linkY) < .1), 'revealed link stays stable');
                await link[hasTouch ? 'tap' : 'click']();
                await page.waitForURL('**/cem-accordion.html');
                row.navigation = page.url();
                row.outcome = 'passed';
            } catch (error) { row.outcome = 'failed'; row.error = String(error);
                row.failureState = await page.evaluate(() => {
                    const nav = document.querySelector('cem-gallery-page > [part=navigation]')?.cloneNode(true);
                    nav?.querySelectorAll('template').forEach(node => node.remove());
                    return { visibility: getComputedStyle(document.querySelector('main a')).visibility, parentVisibility: getComputedStyle(document.querySelector('cem-gallery-page > [part=content]')).visibility, matches: [...document.styleSheets].flatMap(sheet => [...sheet.cssRules].filter(rule => rule.cssText.includes('visibility: hidden')).map(rule => ({selector: rule.selectorText, matches: document.querySelectorAll(rule.selectorText).length}))), nav: nav?.outerHTML, styles: [...document.querySelectorAll('style')].map(node => node.textContent).filter(text => text.includes('visibility')) };
                }).catch(() => null);
                throw error; }
            finally {
                release(); rows.push(row);
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
                await context.close();
            }
            console.log(`${engine}: ${resource} ${width}px ${hasTouch ? 'coarse' : 'fine'} passed`);
        }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
