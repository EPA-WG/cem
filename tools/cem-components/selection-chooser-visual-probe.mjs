import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
assert.ok(process.argv[2], 'Supply a fresh evidence directory');
const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(browserName));
await mkdir(output, { recursive: false });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const bytes = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes); }
    catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[browserName].launch();
const colorScheme = process.argv.includes('--dark') ? 'dark' : 'light';
const colorSource = await readFile(resolve(root,'packages/cem-theme/src/lib/tokens/cem-colors.md'),'utf8');
const nativeValue = token => colorSource.split('\n').find(line=>line.startsWith('| `'+token+'` ')).split('|')[5].trim();
const nativeTrust = nativeValue('--cem-palette-trust'), nativeTrustText = nativeValue('--cem-palette-trust-text');
const activeOptions = 'cem-select [part~=option][data-active=true]:not([aria-disabled=true]),cem-timepicker [part~=option]:not([aria-disabled=true]):is([data-active=true],:hover)';

try {
    const context = await browser.newContext({ viewport: { width: 320, height: 900 }, forcedColors: 'active', colorScheme });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/prototypes/selection-chooser.html`);
    await expect(page.getByRole('button', { name: 'Choose time with larger controls', exact: true })).toBeVisible({ timeout: 60000 });
    const environment = await page.evaluate(() => ({forcedColors:matchMedia('(forced-colors: active)').matches, prefersDark:matchMedia('(prefers-color-scheme: dark)').matches, rootBackground:getComputedStyle(document.documentElement).backgroundColor, rootScheme:getComputedStyle(document.documentElement).colorScheme}));
    assert.equal(environment.forcedColors,true);
    await writeFile(resolve(output,'configuration.json'),JSON.stringify({browser:browserName,version:browser.version(),requestedColorScheme:colorScheme,environment,nativeTrust,nativeTrustText},null,2));
    await page.evaluate(installTextSpacing);
    await page.getByRole('button', { name: 'Choose time with larger controls', exact: true }).click();
    await page.getByRole('button', { name: 'Show larger times', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Larger time chooser' }).getByRole('option')).toHaveCount(3);
    const inspect = () => page.evaluate(() => [...document.querySelectorAll('[role=option]')].filter(n => n.checkVisibility()).map(n => {
        const style = getComputedStyle(n);const range = document.createRange();range.selectNodeContents(n);
        return { id:n.id, text:n.textContent, selected:n.getAttribute('aria-selected'), active:n.getAttribute('data-active'), html:n.outerHTML,
            styles:Object.fromEntries(['color','background-color','background-image','forced-color-adjust','-webkit-text-fill-color','text-shadow','outline','opacity'].map(k=>[k,style.getPropertyValue(k)])),
            rect:n.getBoundingClientRect().toJSON(), textRect:range.getBoundingClientRect().toJSON() };
    }));
    const nativeState = () => page.locator('input').evaluateAll(nodes=>nodes.map(n=>({id:n.id,value:n.value,start:n.selectionStart,end:n.selectionEnd,direction:n.selectionDirection})));
    const initialNativeState = await nativeState();
    const baseline = await inspect();
    const shapes = rows => rows.map(({id,text,selected,active,rect,textRect})=>({id,text,selected,active,rect,textRect}));
    for (const [name, css] of [
        ['baseline', ''],
        ['system-pair', '@media(forced-colors:active){[role=option][data-active=true]{background:Highlight!important;color:HighlightText!important}}'],
        ['no-outline', '[role=option]{outline:none!important}'],
        ['selected-item-pair', '@media(forced-colors:active){[role=option][data-active=true]{background:SelectedItem!important;color:SelectedItemText!important}}'],
        ['scoped-adjust-none', '@media(forced-colors:active){cem-select [part~=option][data-active=true]:not([aria-disabled=true]),cem-timepicker [part~=option]:not([aria-disabled=true]):is([data-active=true],:hover){forced-color-adjust:none}}'],
        ['native-pair-adjust-none', `@media(forced-colors:active){${activeOptions}{background-color:${nativeTrust}!important;color:${nativeTrustText}!important;forced-color-adjust:none}}`],
        ['canvas-pair', '@media(forced-colors:active){[role=option][data-active=true]{background:Canvas!important;color:CanvasText!important}}'],
    ]) {
        const sheet = css ? await page.addStyleTag({content:css}) : null;
        const rows=await inspect();
        assert.deepEqual(await nativeState(),initialNativeState,`${name}: native values/selection unchanged`);
        assert.deepEqual(shapes(rows),shapes(baseline),`${name}: geometry unchanged`);
        if(name==='scoped-adjust-none') for(const row of rows) {
            assert.equal(row.styles['forced-color-adjust'],row.active==='true'?'none':'auto');
            const before=baseline.find(n=>n.id===row.id);
            for(const property of ['color','background-color','outline']) assert.equal(row.styles[property],before.styles[property]);
        }
        await writeFile(resolve(output,`${name}.json`), JSON.stringify(rows,null,2));
        await page.screenshot({path:resolve(output,`${name}.png`),fullPage:true});
        if(sheet) await sheet.evaluate(n=>n.remove());
    }
    assertSpacing(await page.evaluate(spacingSamples));
    const raw = await context.newPage();
    await raw.setContent('<!doctype html><style>body{font:1rem/1.5 sans-serif} [role=option]{background:Highlight;color:HighlightText;padding:1rem;margin:1rem;outline:2px solid SelectedItem}</style><div role=option aria-selected=true>Native text ABC 123</div>');
    await raw.screenshot({path:resolve(output,'raw-auto.png')});
    await raw.addStyleTag({content:'[role=option]{forced-color-adjust:none}'});
    await raw.screenshot({path:resolve(output,'raw-none.png')});
    await context.close();
    console.log(`${browserName}/${colorScheme}: seven paint variants preserve option geometry/state and native input selection; raw HTML screenshots retained`);
} catch(error) {
    await writeFile(resolve(output,'failure.json'),JSON.stringify({error:String(error.stack)},null,2));
    throw error;
} finally { await browser.close(); await new Promise(done=>server.close(done)); }
