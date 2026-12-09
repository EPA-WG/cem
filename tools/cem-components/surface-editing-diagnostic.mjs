import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

// Diagnostic observations, not a replacement for the failing acceptance checks.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/surface-editing-diagnostic');
await mkdir(output, { recursive: true });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const body = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});
const option = name => process.argv.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1];
const rows = [];
const settle = page => page.evaluate(async () => {
    for (let round = 0; round < 2; round++) {
        if (window.cemPlaygroundRuntime) await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
            .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
        await new Promise(done => requestAnimationFrame(done));
    }
});
async function trace(page, variant) {
    const input = page.locator('cem-demo-element[legend="Presence and state precedence"] [slot=demo]').getByRole('textbox', { name: 'Filter', exact: true }).first();
    const original = await input.inputValue(), states = [];
    await page.evaluate(() => {
        window.editEvents = [];
        for (const type of ['focusin','focusout','pointerdown','pointerup','click','dblclick','touchstart','touchend','keydown','keyup','beforeinput','input','selectionchange']) {
            document.addEventListener(type, event => {
                const node = event.target;
                const row = { type, key: event.key, data: event.data, pointerType: event.pointerType,
                    tag: node.localName, value: node.value, start: node.selectionStart, end: node.selectionEnd, at: performance.now() };
                window.editEvents.push(row);
                setTimeout(() => { row.cancelled = event.defaultPrevented; row.connected = node.isConnected; row.active = node === document.activeElement; }, 0);
            }, true);
        }
    });
    const sample = async stage => states.push({stage, ...await input.evaluate(node => {
        const selection = getSelection(), active = document.activeElement;
        return { value: node.value, start: node.selectionStart, end: node.selectionEnd, active: active === node,
            activeTag: active?.localName, activeValue: active?.value, connected: node.isConnected,
            selection: { text: selection?.toString(), anchor: selection?.anchorNode?.parentElement?.outerHTML.slice(0, 400),
                anchorOffset: selection?.anchorOffset, focusOffset: selection?.focusOffset },
            rect: node.getBoundingClientRect().toJSON(), scroll: [scrollX,scrollY] };
    })});
    for (const [phase,value] of [['edit','Retained pointer draft'],['restore',original]]) {
        await input.scrollIntoViewIfNeeded();
        if (variant === 'before-tap-delay' && phase === 'restore') await page.waitForTimeout(500);
        if (variant === 'mouse') await input.click();
        else if (variant === 'keyboard') {
            await input.focus(); await page.keyboard.press('Tab'); await settle(page);
            await page.keyboard.press('Shift+Tab');
        } else await input.tap(variant === 'left' ? {position:{x:8,y:8}} : undefined);
        await settle(page);
        if (variant === 'delay' || variant === 'restore-delay' && phase === 'restore') {
            await sample(phase+':before-delay');
            await page.waitForTimeout(500);
        }
        await sample(phase+':activate');
        await page.keyboard.press('Control+a'); await sample(phase+':select-all');
        await page.keyboard.insertText(value); await sample(phase+':insert');
        await page.keyboard.press('Tab'); await settle(page); await sample(phase+':blur');
    }
    return { original, edited: states.find(s=>s.stage==='edit:blur').value === 'Retained pointer draft',
        restored: await input.inputValue() === original, states, events: await page.evaluate(()=>window.editEvents) };
}
try {
    await new Promise(done => server.listen(0,'127.0.0.1',done));
    const origin=`http://127.0.0.1:${server.address().port}`;
    const url=origin+'/packages/cem-components/playgrounds/cem-surface-gallery.html';
    for (const [engineName,engine] of Object.entries({chromium,firefox})) {
        if (option('browser') && option('browser')!==engineName) continue;
        const browser=await engine.launch();
        try {
            for (const width of (option('widths')||'1280,320').split(',').map(Number)) for (const density of (option('densities')||'normal,compact,super-compact').split(',')) {
                const context=await browser.newContext({hasTouch:true,viewport:{width,height:900},reducedMotion:'reduce',colorScheme:'light'});
                await context.route(u=>['http:','https:'].includes(u.protocol)&&u.origin!==origin,route=>route.abort());
                const load = async page => {
                    await withLoadDiagnostics(page,output,{engineName,width,density},async()=>{
                        await page.goto(url); await page.locator('cem-gallery-page > [part=content] a').first().waitFor();
                        await page.waitForLoadState('networkidle');
                        await page.locator('cem-gallery-page').evaluate(async node=>{
                            node.setAttribute('data-cem-density','normal'); await window.cemPlaygroundRuntime.whenRenderSettled(node);
                        });
                        await page.locator('cem-gallery-page > [part=content]').evaluate((node,density)=>{
                            node.setAttribute('data-theme','cem-theme-light');node.setAttribute('data-cem-density',density);
                        },density);
                        await settle(page);await page.evaluate(()=>document.fonts.ready);
                    });
                };
                const source=await context.newPage();await load(source);
                const snapshot=await source.evaluate(url=>{
                    const copy=document.documentElement.cloneNode(true);
                    copy.querySelectorAll('script,template,base').forEach(n=>n.remove());
                    const base=document.createElement('base');base.href=url;copy.querySelector('head').prepend(base);
                    return '<!doctype html>'+copy.outerHTML;
                },url);
                await source.close();
                let baseline;
                for (const mode of (option('modes') || 'live,inert,minimal').split(',')) for (const variant of (option('variants') || 'center,mouse,keyboard,left,delay,before-tap-delay,no-css').split(',')) {
                    if (mode==='live' && !['center','keyboard'].includes(variant)) continue;
                    if (mode==='minimal' && !['center','mouse','keyboard','delay','before-tap-delay','restore-delay'].includes(variant)) continue;
                    const page=await context.newPage();
                    try {
                        if (mode==='live') await load(page);
                        else if (mode==='minimal') await page.setContent('<!doctype html><html lang="en"><title>Native editing calibration</title><body><cem-demo-element legend="Presence and state precedence"><div slot="demo"><label>Filter <input value="Images"></label><label>Filter <input value="Images"></label></div></cem-demo-element></body></html>');
                        else {
                            await page.route(url,route=>route.fulfill({contentType:'text/html',body:snapshot}));
                            await page.goto(url,{waitUntil:'networkidle'});await page.evaluate(()=>document.fonts.ready);
                            assert.equal(await page.evaluate(()=>document.scripts.length===0&&!window.cemPlaygroundRuntime&&!customElements.get('cem-surface')),true);
                        }
                        if (variant==='no-css') await page.evaluate(()=>document.querySelectorAll('style,link[rel=stylesheet]').forEach(n=>n.remove()));
                        const result=await trace(page,variant), rect=result.states[0].rect;
                        if (mode==='live'&&variant==='center') baseline=rect;
                        if (mode==='inert'&&variant==='center') for(const d of ['width','height']) assert.ok(Math.abs(rect[d]-baseline[d])<.1,'inert geometry parity');
                        rows.push({engine:engineName,version:browser.version(),width,density,mode,variant,...result});
                        await writeFile(resolve(output,'observations.json'),JSON.stringify(rows,null,2)+'\n');
                        console.log(`${engineName} ${width} ${density} ${mode}/${variant}: edited=${result.edited} restored=${result.restored}`);
                    } finally {await page.close();}
                }
                await context.close();
            }
        } finally {await browser.close();}
    }
} finally {await new Promise(done=>server.close(done));}
