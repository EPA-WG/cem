import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { installTextSpacing } from './text-spacing-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
assert.ok(process.argv[2], 'Supply a fresh evidence directory');
const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(browserName));
await mkdir(output, { recursive: false });
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { let bytes = await readFile(file);
        if (file.endsWith('/prototypes/selection-chooser.html')) bytes = bytes.toString().replace(/\{main \|[\s\S]*?(?=<\/template>)/, fixture); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes); }
    catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[browserName].launch(), observations = [];
const fixture = `{main |
 {h1 | Choice paint regression}
 {form @aria-label="Choice form" |
 ${['super-compact','normal'].map(density => `{section @data-cem-density=${density} |
  {cem-select @label="${density} rich choices" @name=${density} @size=4 @value=rich |
   {cem-option @value=rich @selected=true | {strong | Ada}{span | Lovelace}}
   {cem-option @value=colored | {span @style="color:red;background-color:yellow" | Grace}{em | Hopper}}
   {cem-option @value=blocked @disabled=true | {strong @style="color:red" | Unavailable}{span | person}}
  }
 }`).join('\n')}
 {label @for=paint-time | Meeting time}
 {cem-timepicker @data-cem-density=${process.argv.includes('--dense-time')?'super-compact':'normal'} |
  {input @id=paint-time @slot=input @name=meeting @type=text @value="09:00"}
  {button @slot=toggle @type=button @aria-label="Show meeting times" | Choose}
  {cem-option @value="09:00" @label="09:00"}
  {cem-option @value="09:30" @label="09:30"}
  {cem-option @value="10:00" @label="Unavailable time" @disabled=true}
 }
 }
}`;
try {
    const forcedColors=process.argv.includes('--ordinary')?'none':'active';
    const colorScheme=process.argv.includes('--dark')?'dark':'light';
    const context = await browser.newContext({viewport:{width:600,height:1000},forcedColors,colorScheme});
    const page=await context.newPage();
    page.on('console',m=>console.log(m.type(),m.text()));
    page.on('pageerror',e=>console.error(e));
    await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/prototypes/selection-chooser.html`);
    await expect(page.getByRole('button',{name:'Show meeting times'})).toBeVisible({timeout:60000});
    await page.evaluate(scheme=>document.body.dataset.theme='cem-theme-'+scheme,colorScheme);
    await page.evaluate(installTextSpacing);
    const settle = async () => {
      await page.evaluate(async()=>{for(const island of document.querySelectorAll('template[data-cem-island=instance]')) await window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement)});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    };
    await settle();
    const inspect = async label => {
        await settle();
        const state=await page.evaluate(()=>[...document.querySelectorAll('[role=option]')].filter(n=>n.checkVisibility()).map(n=>{
            const measure=node=>{const s=getComputedStyle(node);return {tag:node.localName,text:node.textContent,color:s.color,background:s.backgroundColor,backgroundImage:s.backgroundImage,fontWeight:s.fontWeight,fontStyle:s.fontStyle,adjust:s.forcedColorAdjust,rect:node.getBoundingClientRect().toJSON()};};
            return { ...measure(n),id:n.id,active:n.dataset.active,selected:n.getAttribute('aria-selected'),disabled:n.getAttribute('aria-disabled'),descendants:[...n.querySelectorAll('*')].map(measure)};
        }));observations.push({label,state});
        await writeFile(resolve(output,'observations.json'),JSON.stringify(observations,null,2));
        await page.screenshot({path:resolve(output,label+'.png'),fullPage:true});
        return state;
    };
    if (process.argv.includes('--select-candidate')) await page.addStyleTag({content:`@media(forced-colors:active){cem-select [part~=option][data-active=true]:not([aria-disabled=true]) {background-color:var(--cem-select-option-forced-active-background);color:var(--cem-select-option-forced-active-text);forced-color-adjust:none}}`});
    const initial=await inspect('rich-active');
    await writeFile(resolve(output,'styles.json'),JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('style')].map(n=>n.textContent)),null,2));
    await page.evaluate(()=>{
        window.paintInput=document.querySelector('#paint-time');
        window.paintInput.setSelectionRange(1,3);
    });
    const richChecks = state => {
        if(forcedColors!=='active'||!process.argv.includes('--verify-rich')) return;
        for(const option of state.filter(n=>n.active==='true'&&n.disabled==='false')) {
            assert.equal(option.adjust,'none');
            for(const child of option.descendants) {
                assert.equal(child.color,option.color,'rich label must use canonical foreground');
                assert.equal(child.background,'rgba(0, 0, 0, 0)','rich decorative background must be transparent');
                assert.equal(child.backgroundImage,'none');
            }
        }
    };
    richChecks(initial);
    assert.ok(initial.filter(n=>n.text==='AdaLovelace').every(n=>Number(n.descendants[0].fontWeight)>=600),'rich bold formatting lost');
    const rich=page.locator('cem-select[label="normal rich choices"]');
    await rich.getByRole('listbox').focus();await page.keyboard.press('ArrowDown');
    await expect(rich.getByRole('option',{name:/Grace/})).toHaveAttribute('aria-selected','true');
    const colored=await inspect('colored-active');
    richChecks(colored);
    assert.ok(colored.filter(n=>n.text==='GraceHopper').every(n=>n.descendants[1].fontStyle==='italic'),'rich italic formatting lost');
    const nativeBefore=await page.locator('#paint-time').evaluate(n=>({value:n.value,start:n.selectionStart,end:n.selectionEnd}));
    await rich.getByRole('option',{name:/Unavailable/}).hover();
    const disabled=await inspect('disabled-hover');
    assert.ok(disabled.filter(n=>n.disabled==='true').every(n=>n.adjust==='auto'&&n.active!=='true'&&n.selected!=='true'),'disabled rich row escaped adjustment or became active');
    assert.deepEqual(await page.locator('#paint-time').evaluate(n=>({value:n.value,start:n.selectionStart,end:n.selectionEnd})),nativeBefore,'select paint changed native text selection');
    await page.getByRole('button',{name:'Show meeting times'}).click();
    await expect(page.locator('cem-timepicker [role=option]')).toHaveCount(3);
    const inputRect=await page.locator('#paint-time').boundingBox();
    const popupRect=await page.locator('cem-timepicker [part~=popup]').boundingBox();
    assert.ok(popupRect.y>=inputRect.y+inputRect.height,'live popup overlaps input');
    const timeActive=await inspect('time-active');
    const timeRow=(state,label)=>state.find(n=>n.text===label);
    const active=timeRow(timeActive,'09:00');
    if(forcedColors==='active') assert.equal(active.adjust,'none');
    await page.locator('cem-timepicker [role=option]').filter({hasText:'09:30'}).hover();
    const timeHover=await inspect('time-hover');
    const hovered=timeRow(timeHover,'09:30');
    if(forcedColors==='active') {
        assert.equal(hovered.adjust,'none');
        assert.equal(hovered.color,active.color);
        assert.equal(hovered.background,active.background);
    }
    for(const key of ['width','height']) assert.equal(hovered.rect[key],timeRow(timeActive,'09:30').rect[key],'hover changed option size');
    assert.equal(hovered.selected,'false');
    await expect(page.locator('#paint-time')).toHaveValue('09:00');
    await page.locator('cem-timepicker [role=option]').filter({hasText:'Unavailable'}).hover();
    const timeDisabled=await inspect('time-disabled');
    assert.equal(timeRow(timeDisabled,'Unavailable time').adjust,'auto');
    assert.equal(timeRow(timeDisabled,'Unavailable time').selected,'false');
    await expect(page.locator('#paint-time')).toHaveValue('09:00');
    assert.ok(await page.locator('#paint-time').evaluate(n=>n===window.paintInput),'native input replaced');
    await page.locator('cem-timepicker [role=option]').filter({hasText:'09:30'}).click();
    await expect(page.locator('#paint-time')).toHaveValue('09:30');
    assert.equal(await page.locator('form').evaluate(n=>new FormData(n).get('meeting')),'09:30');
    const environment=await page.evaluate(()=>{const n=document.createElement('span');n.style.cssText='background-color:Canvas;color:CanvasText;forced-color-adjust:none';document.body.append(n);const s=getComputedStyle(n);const result={forced:matchMedia('(forced-colors:active)').matches,prefersDark:matchMedia('(prefers-color-scheme:dark)').matches,scheme:getComputedStyle(document.body).colorScheme,canvas:s.backgroundColor,text:s.color};n.remove();return result;});
    await writeFile(resolve(output,'result.json'),JSON.stringify({environment,browserName,forcedColors,colorScheme,density:process.argv.includes('--dense-time')?'super-compact':'normal',passed:true,richPolicyVerified:process.argv.includes('--verify-rich')},null,2));
    await context.close();
} catch(error) {
    await writeFile(resolve(output,'failure.json'),JSON.stringify({error:String(error.stack),observations},null,2));throw error;
} finally { await browser.close(); await new Promise(done=>server.close(done)); }
