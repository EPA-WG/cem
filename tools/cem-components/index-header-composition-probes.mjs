import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, dirname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { narrowToolbarCandidate, originalToolbarLayout } from './narrow-toolbar-candidate.mjs';
import { wideToolbarCandidate, originalWideToolbarLayout, measureHeaderSizing } from './wide-toolbar-candidate.mjs';

const output = resolve(process.argv[2]);
const assertInertPopup = process.argv.includes('--assert-inert-popup');
const eagerPopup = process.argv.includes('--eager-popup');
const toolbarRows = process.argv.includes('--toolbar-rows');
const wideToolbarRows = process.argv.includes('--wide-toolbar-rows');
const verifyWideToolbar = process.argv.includes('--verify-wide-toolbar');
assert.ok(!verifyWideToolbar || (!wideToolbarRows && !toolbarRows), 'shipped-wide verification must not transform the response');
const wideLayout = wideToolbarRows || verifyWideToolbar;
assert.ok(!(wideToolbarRows && toolbarRows));
const verifyToolbar = process.argv.includes('--verify-toolbar') || toolbarRows || wideLayout;
const rootFontSize = Number(process.argv.find(arg=>arg.startsWith('--root-font-size='))?.split('=')[1] ?? 16);
assert.ok([16,20,32].includes(rootFontSize));
const textSpacing = process.argv.includes('--text-spacing');
const widths = (process.argv.find(arg => arg.startsWith('--widths='))?.slice('--widths='.length) ?? '320,1280').split(',').map(Number);
assert.ok(widths.length && widths.every(width => Number.isInteger(width) && width >= 320 && width <= 1920));
assert.equal(new Set(widths).size, widths.length);
assert.ok(!eagerPopup || assertInertPopup);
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
        if (toolbarRows && path.endsWith('/playgrounds/cem-gallery-page.xhtml'))
            body = Buffer.from(narrowToolbarCandidate(body.toString()));
        if (wideToolbarRows && path.endsWith('/playgrounds/cem-gallery-page.xhtml'))
            body = Buffer.from(wideToolbarCandidate(body.toString()));
        if (eagerPopup && path.endsWith('/cem-theme-switch/cem-theme-switch.xhtml'))
            body = Buffer.from(body.toString().replace('      {template |\n', '').replace('      }\n    }\n    {slot}', '    }\n    {slot}'));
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
        for (const width of widths) for (const hasTouch of [false, true]) for (const density of densityOnly ? [densityOnly] : ['normal','compact','super-compact']) {
            const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
            await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            let release, markRequested;
            const requested = new Promise(done => { markRequested = done; });
            const gate = new Promise(done => { release = done; });
            await context.route(`**/${resource}`, async route => { markRequested(); await gate; await route.continue(); });
            await context.route('**/playgrounds/index.html', async route => {
                const response=await route.fetch();
                let body = (await response.text()).replace('<cem-gallery-page ', `<cem-gallery-page data-cem-density="${density}" `);
                if (textSpacing) body = body.replace('</head>', '<style>* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-block-end: 2em !important; }</style></head>');
                if (rootFontSize!==16) body = body.replace('</head>', `<style>html { font-size: ${rootFontSize}px; }</style></head>`);
                await route.fulfill({ response, body });
            });
            const page = await context.newPage(), requests=[], resourceErrors=[];
            page.on('request', request => requests.push(request.url()));
            page.on('pageerror', error => resourceErrors.push({type:'pageerror',message:error.message}));
            page.on('requestfailed', request => {
                if (request.url().startsWith(origin)) resourceErrors.push({type:'requestfailed',url:request.url(),error:request.failure()});
            });
            page.on('response', response => {
                if (response.url().startsWith(origin) && response.status()>=400) resourceErrors.push({type:'response',url:response.url(),status:response.status()});
            });
            const row = { engine, width, hasTouch, resource, density, assertInertPopup, eagerPopup, toolbarRows, wideToolbarRows, verifyWideToolbar, rootFontSize, verifyToolbar, textSpacing };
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
                row.pendingSizing = await page.evaluate(measureHeaderSizing);
                row.resourceRequested = resource !== 'cem-gallery-nav.xhtml';
                row.pending = await link.evaluate(node => {
                    const nav = document.querySelector('cem-gallery-page > header[part=navigation]');
                    const rect = node => node?.getBoundingClientRect().toJSON();
                    const clone = nav?.cloneNode(true); clone?.querySelectorAll('template').forEach(node => node.remove());
                    return { markup: clone?.outerHTML, dropdowns: [...(nav?.querySelectorAll('[part=menu]') ?? [])].map(node => ({ tag:node.localName, open:node.getAttribute('open'), box:rect(node), text:node.textContent, display:getComputedStyle(node).display, popup:!!node.querySelector('[part=popup]'), liveMenus:node.querySelectorAll('cem-menu').length, inertChoices:[...node.querySelectorAll(':scope > template')].reduce((count,template)=>count+template.content.querySelectorAll('cem-icon-button').length,0) })), visibility: getComputedStyle(node).visibility, link: rect(node),
                        header: rect(nav), title: rect(nav?.querySelector('h1')),
                        controls: [...(nav?.querySelectorAll('[part=index], [part=theme], [part=theme-label]') ?? [])].map(node => ({ tag: node.localName, part: node.getAttribute('part'), box: rect(node) })) };
                });
                assert.equal(row.pending.visibility, 'visible');
                assert.ok(row.pending.title?.height > 0, 'heading must render with content');
                if (assertInertPopup && resource === 'cem-dropdown.xhtml') {
                    assert.equal(row.pending.dropdowns.length, 1);
                    assert.equal(row.pending.dropdowns[0].liveMenus, 0, 'pending menu must stay outside the live DOM');
                    assert.equal(row.pending.dropdowns[0].inertChoices, 6, 'all six choices retained in inert payload');
                    assert.equal(row.pending.dropdowns[0].popup, false);
                }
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
                row.settledSizing = await page.evaluate(measureHeaderSizing);
                if (verifyToolbar) {
                    row.toolbarLayout = await page.locator('header[part=navigation] > nav').evaluate(nav => ({ display:getComputedStyle(nav).display, narrow:matchMedia('(max-width: 40rem)').matches }));
                    assert.equal(row.toolbarLayout.display, row.toolbarLayout.narrow || wideLayout ? 'grid' : 'flex');
                    const measure = () => page.locator('header[part=navigation]').evaluate(nav => {
                        const controls = [...nav.querySelectorAll('[part=index] > a, [part=trigger] > button')];
                        return controls.map(node => { const rect = node.getBoundingClientRect(); return { name:node.getAttribute('aria-label'), width:rect.width, height:rect.height, x:rect.x, right:rect.right, y:rect.y, hit:node.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)) }; });
                    });
                    row.candidateControls = await measure();
                    assert.equal(row.candidateControls.length, 2);
                    assert.ok(row.candidateControls.every(control => control.hit && control.x >= 0 && control.right <= width), 'candidate controls fit and own their centers');
                    await page.screenshot({ path:resolve(output, `${resource}-${width}-${hasTouch}-${density}.png`) });
                    const baseline = await page.addStyleTag({ content:wideLayout ? originalWideToolbarLayout : originalToolbarLayout });
                    assert.equal(await page.locator('header[part=navigation] > nav').evaluate(nav => getComputedStyle(nav).display), wideLayout && row.toolbarLayout.narrow ? 'grid' : 'flex');
                    row.originalControls = await measure();
                    for (let i=0;i<2;i++) for (const dimension of ['width','height'])
                        assert.ok(Math.abs(row.candidateControls[i][dimension]-row.originalControls[i][dimension]) < .15, `unchanged native ${dimension}`);
                    await baseline.evaluate(node => node.remove());
                    const indexControl = page.locator('header[part=navigation] [part=index] > a');
                    await indexControl.focus();
                    await page.keyboard.press('Tab');
                    assert.equal(await page.locator('header[part=navigation] [part=trigger] > button').evaluate(node => document.activeElement === node), true, 'forward keyboard order');
                    await page.keyboard.press('Shift+Tab');
                    assert.equal(await indexControl.evaluate(node => document.activeElement === node), true, 'reverse keyboard order');
                    row.keyboardOrder = 'index-theme-index';
                }
                assert.ok(Math.abs(row.pending.link.y - row.frames.at(-1).linkY) < .1, 'control loading must not move content');
                assert.ok(row.frames.every(frame => Math.abs(frame.linkY - row.frames[0].linkY) < .1), 'revealed link stays stable');
                if (assertInertPopup) {
                    const popup = page.locator('header[part=navigation] [part=menu] > [part=popup]');
                    await page.waitForFunction(() => document.querySelectorAll('header[part=navigation] cem-menu button').length === 6);
                    assert.equal(await popup.isVisible(), false, 'initialized popup starts closed');
                    await page.locator('header[part=navigation] [part=trigger] > button')[hasTouch ? 'tap' : 'click']();
                    await page.getByRole('menu', { name:'Theme', exact:true }).waitFor();
                    await page.locator('header[part=navigation] [value=cem-theme-dark] > button')[hasTouch ? 'tap' : 'click']();
                    await page.waitForFunction(() => document.querySelector('cem-gallery-page').getAttribute('data-theme') === 'cem-theme-dark');
                    await popup.waitFor({ state:'hidden' });
                    row.themeAfter = await page.locator('cem-gallery-page').getAttribute('data-theme');
                    row.triggerFocused = await page.locator('header[part=navigation] [part=trigger] > button').evaluate(node => node === document.activeElement);
                    assert.equal(row.triggerFocused, true);
                }
                await link[hasTouch ? 'tap' : 'click']();
                await page.waitForURL('**/cem-accordion.html');
                row.navigation = page.url();
                row.navigationDeclarationRequests = requests.filter(url => url.endsWith('/cem-gallery-nav.xhtml')).length;
                assert.equal(row.navigationDeclarationRequests, 0);
                row.outcome = 'passed';
            } catch (error) { row.outcome = 'failed'; row.error = String(error);
                row.resourceErrors = resourceErrors;
                row.loadState = await page.evaluate(() => ({ readyState:document.readyState, runtime:!!window.cemPlaygroundRuntime, body:document.body?.innerHTML.slice(0,4000) })).catch(()=>null);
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
