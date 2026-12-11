import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { chromium, firefox } from 'playwright';

const output = resolve(process.argv[2]);
const engine = process.argv.find(arg => arg.startsWith('--browser='))?.split('=')[1];
assert.ok(['chromium', 'firefox'].includes(engine));
const densityOnly = process.argv.find(arg => arg.startsWith('--density='))?.split('=')[1];
assert.ok(!densityOnly || ['normal','compact','super-compact'].includes(densityOnly));
const resources = ['cem-gallery-nav.xhtml', 'cem-icon-button.xhtml', 'cem-theme-switch.xhtml', 'cem-icon.xhtml', 'cem-dropdown.xhtml'];
const resourceOnly = process.argv.find(arg => arg.startsWith('--resource='))?.split('=')[1];
assert.ok(!resourceOnly || resources.includes(resourceOnly));
const root = resolve(import.meta.dirname, '../..'), rows = [];
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { let body = await readFile(path);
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
        for (const width of [320, 1280]) for (const hasTouch of [false, true]) for (const density of densityOnly ? [densityOnly] : ['normal','compact','super-compact']) {
            const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
            await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            let release, markRequested;
            const requested = new Promise(done => { markRequested = done; });
            const gate = new Promise(done => { release = done; });
            await context.route(`**/${resource}`, async route => { markRequested(); await gate; await route.continue(); });
            await context.route('**/playgrounds/index.html', async route => {
                const response=await route.fetch();
                await route.fulfill({ response, body:(await response.text()).replace('<cem-gallery-page ', `<cem-gallery-page data-cem-density="${density}" `) });
            });
            const page = await context.newPage(), requests=[];
            page.on('request', request => requests.push(request.url()));
            const row = { engine, width, hasTouch, resource, density };
            try {
                await page.goto(`${origin}/packages/cem-components/playgrounds/index.html`);
                const link = page.locator('main a[href="./cem-accordion.html"]');
                await link.waitFor({ state: 'attached' });
                await page.waitForFunction(() => document.querySelector('cem-gallery-page > [part=content]'));
                if (resource !== 'cem-gallery-nav.xhtml') await new Promise((done, fail) => {
                    const timer = setTimeout(() => fail(new Error(`Expected blocked request for ${resource}`)), 30000);
                    requested.then(() => { clearTimeout(timer); done(); });
                });
                if (resource === 'cem-dropdown.xhtml') await page.locator('header[part=navigation] [part=theme] > [part=menu]').waitFor({ state: 'attached' });
                // Keep the selected resource blocked while other child publications can finish.
                await page.evaluate(async () => { for (let frame = 0; frame < 12; frame++) await new Promise(requestAnimationFrame); });
                row.holdFrames = 12;
                row.resourceRequested = resource !== 'cem-gallery-nav.xhtml';
                row.pending = await link.evaluate(node => {
                    const nav = document.querySelector('cem-gallery-page > header[part=navigation]');
                    const rect = node => node?.getBoundingClientRect().toJSON();
                    const clone = nav?.cloneNode(true); clone?.querySelectorAll('template').forEach(node => node.remove());
                    return { markup: clone?.outerHTML, dropdowns: [...(nav?.querySelectorAll('[part=menu]') ?? [])].map(node => ({ tag:node.localName, open:node.getAttribute('open'), box:rect(node), text:node.textContent, display:getComputedStyle(node).display, popup:!!node.querySelector('[part=popup]') })), visibility: getComputedStyle(node).visibility, link: rect(node),
                        header: rect(nav), title: rect(nav?.querySelector('h1')),
                        controls: [...(nav?.querySelectorAll('[part=index], [part=theme], [part=theme-label]') ?? [])].map(node => ({ tag: node.localName, part: node.getAttribute('part'), box: rect(node) })) };
                });
                assert.equal(row.pending.visibility, 'visible');
                assert.ok(row.pending.title?.height > 0, 'heading must render with content');
                release();
                await link.waitFor({ state: 'visible' });
                await page.locator('header[part=navigation] [part=theme] [part=trigger] button [part=glyph]').waitFor();
                await page.evaluate(async () => {
                    await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                    await document.fonts.ready;
                });
                row.frames = await link.evaluate(async node => {
                    const frames = [];
                    for (let i = 0; i < 12; i++) {
                        await new Promise(requestAnimationFrame);
                        frames.push({ linkY: node.getBoundingClientRect().y,
                            headerHeight: document.querySelector('cem-gallery-page > [part=navigation]').getBoundingClientRect().height });
                    }
                    return frames;
                });
                row.finalControls = await page.locator('header[part=navigation]').evaluate(nav => [...nav.querySelectorAll('[part=index], [part=theme], [part=theme-label], [part=control], [part=glyph]')].map(node => {
                    const style=getComputedStyle(node); return { tag:node.localName,part:node.getAttribute('part'),box:node.getBoundingClientRect().toJSON(),font:style.font,lineHeight:style.lineHeight,padding:style.padding,border:style.borderWidth,display:style.display,iconSize:style.getPropertyValue('--cem-icon-size') };
                }));
                assert.ok(Math.abs(row.pending.link.y - row.frames.at(-1).linkY) < .1, 'control loading must not move content');
                assert.ok(row.frames.every(frame => Math.abs(frame.linkY - row.frames[0].linkY) < .1), 'revealed link stays stable');
                await link[hasTouch ? 'tap' : 'click']();
                await page.waitForURL('**/cem-accordion.html');
                row.navigation = page.url();
                row.navigationDeclarationRequests = requests.filter(url => url.endsWith('/cem-gallery-nav.xhtml')).length;
                assert.equal(row.navigationDeclarationRequests, 0);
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
            console.log(`${engine}: ${resource} ${width}px ${density} ${hasTouch ? 'coarse' : 'fine'} passed`);
        }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
