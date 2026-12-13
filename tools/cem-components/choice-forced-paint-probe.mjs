import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { installTextSpacing } from './text-spacing-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
const richCandidate = process.argv.includes('--rich-candidate');
const compiledRich = process.argv.includes('--compiled-rich');
assert.ok(!(compiledRich && (richCandidate || process.argv.includes('--select-candidate'))), 'Compiled verification must not inject a candidate');
const richFixture = richCandidate || compiledRich;
const verifyRich = richFixture || process.argv.includes('--verify-rich');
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
   {cem-option @value=colored | {span @style="color:red;background-color:yellow${richFixture ? ";background-image:linear-gradient(red,yellow)" : ""}" | Grace}{em | Hopper}}
   ${richFixture ? '{cem-option @value=explicit | {span @style="color:red!important;background-color:yellow!important" | Explicit}{em | override}}' : ''}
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
    if (richCandidate) {
        await page.evaluate(()=>{
            window.paintInput=document.querySelector('#paint-time');
            window.paintInput.setSelectionRange(1,3);
            window.paintOptions=[...document.querySelectorAll('cem-select [role=option]')];
        });
        const before=await inspect('candidate-before');
        const candidate=await readFile(resolve(import.meta.dirname,'fixtures/forced-rich-label-candidate.css'),'utf8');
        await writeFile(resolve(output,'candidate.css'),candidate);
        const candidateStyle=await page.addStyleTag({content:candidate});
        // CEM installs body-owned styles. Preserve candidate source order there.
        await candidateStyle.evaluate(n=>document.body.append(n));
        const after=await inspect('candidate-after');
        if(forcedColors==='active') {
            const pair=await page.locator('cem-select').first().evaluate(host=>{
                const n=document.createElement('span');
                n.style.cssText='forced-color-adjust:none;color:var(--cem-select-option-forced-active-text);background-color:var(--cem-select-option-forced-active-background)';
                host.append(n);const s=getComputedStyle(n),pair={color:s.color,background:s.backgroundColor};n.remove();return pair;
            });
            for(const row of after.filter(n=>n.active==='true')) {
                assert.equal(row.color,pair.color,'candidate foreground lost to existing source order');
                assert.equal(row.background,pair.background,'candidate background lost to existing source order');
                assert.ok(row.descendants.every(n=>n.adjust==='none'),'descendant adjustment differs from active owner');
            }
        }
        assert.deepEqual(after.map(n=>n.rect),before.map(n=>n.rect),'candidate changed dense/normal geometry');
        assert.deepEqual(after.map(n=>[n.id,n.active,n.selected,n.disabled]),before.map(n=>[n.id,n.active,n.selected,n.disabled]),'candidate changed option state');
        assert.ok(await page.evaluate(()=>window.paintOptions.every((n,i)=>n===document.querySelectorAll('cem-select [role=option]')[i])),'candidate replaced native projected options');
        assert.deepEqual(await page.locator('#paint-time').evaluate(n=>[n===window.paintInput,n.value,n.selectionStart,n.selectionEnd]),[true,'09:00',1,3]);
        if(forcedColors==='none') assert.deepEqual(after,before,'candidate changed ordinary paint');
        const protectedRows=state=>state.filter(n=>n.active!=='true'||n.disabled==='true');
        assert.deepEqual(protectedRows(after),protectedRows(before),'candidate changed inactive or disabled rows');
    }
    if (process.argv.includes('--select-candidate')) await page.addStyleTag({content:`@media(forced-colors:active){cem-select [part~=option][data-active=true]:not([aria-disabled=true]) {background-color:var(--cem-select-option-forced-active-background);color:var(--cem-select-option-forced-active-text);forced-color-adjust:none}}`});
    const initial=await inspect('rich-active');
    await writeFile(resolve(output,'styles.json'),JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('style')].map(n=>n.textContent)),null,2));
    if (compiledRich) {
        const styles=await page.evaluate(()=>[...document.querySelectorAll('style')].map(n=>n.textContent));
        const selectStyle=styles.find(s=>s.startsWith('@scope (cem-select)'));
        assert.ok(selectStyle,'compiled select scope missing');
        assert.equal((selectStyle.match(/!important/g)??[]).length,3,'compiled reset bundle missing or broadened');
        assert.ok(selectStyle.includes('color:inherit !important;'));
        assert.ok(selectStyle.includes('background-color:transparent !important;'));
        assert.ok(selectStyle.includes('background-image:none !important;'));
        const baselineArg=process.argv.find(s=>s.startsWith('--geometry-baseline='));
        assert.ok(baselineArg,'Compiled verification requires retained geometry evidence');
        const baseline=JSON.parse(await readFile(resolve(baselineArg.slice('--geometry-baseline='.length)),'utf8')).find(s=>s.label==='candidate-before').state;
        assert.deepEqual(initial.map(n=>n.rect),baseline.map(n=>n.rect),'compiled repair changed retained dense/normal geometry');
        assert.deepEqual(initial.map(n=>[n.text,n.active,n.selected,n.disabled]),baseline.map(n=>[n.text,n.active,n.selected,n.disabled]));
        if(forcedColors==='active') {
            const pair=await page.locator('cem-select').first().evaluate(host=>{
                const n=document.createElement('span');n.style.cssText='forced-color-adjust:none;color:var(--cem-select-option-forced-active-text);background-color:var(--cem-select-option-forced-active-background)';
                host.append(n);const s=getComputedStyle(n),pair={color:s.color,background:s.backgroundColor};n.remove();return pair;
            });
            for(const row of initial.filter(n=>n.active==='true')) {
                assert.equal(row.color,pair.color);assert.equal(row.background,pair.background);
                assert.ok(row.descendants.every(n=>n.adjust==='none'));
            }
            const overridden=await page.locator('cem-select').first().evaluate(host=>{
                const shell=host.closest('section'),saved=shell.getAttribute('style');
                const row=host.querySelector('[role=option][data-active=true]');
                const before=row.getBoundingClientRect().toJSON();
                shell.style.setProperty('--cem-select-option-forced-active-background','CanvasText');
                shell.style.setProperty('--cem-select-option-forced-active-text','Canvas');
                const probe=document.createElement('span');probe.style.cssText='forced-color-adjust:none;color:Canvas;background-color:CanvasText';host.append(probe);
                const expected=getComputedStyle(probe),actual=getComputedStyle(row);
                const result={color:actual.color,background:actual.backgroundColor,expectedColor:expected.color,expectedBackground:expected.backgroundColor,before,after:row.getBoundingClientRect().toJSON(),children:[...row.children].map(n=>getComputedStyle(n).color)};
                probe.remove();if(saved===null)shell.removeAttribute('style');else shell.setAttribute('style',saved);return result;
            });
            assert.equal(overridden.color,overridden.expectedColor);assert.equal(overridden.background,overridden.expectedBackground);
            assert.ok(overridden.children.every(color=>color===overridden.color));
            assert.deepEqual(overridden.before,overridden.after,'inherited paint override changed geometry');
            await writeFile(resolve(output,'inherited-override.json'),JSON.stringify(overridden,null,2));
        } else {
            assert.deepEqual(initial.map(({id,...n})=>n),baseline.map(({id,...n})=>n),'compiled repair changed ordinary paint');
        }
    }

    await page.evaluate(()=>{
        window.paintInput=document.querySelector('#paint-time');
        window.paintInput.setSelectionRange(1,3);
    });
    const richChecks = state => {
        if(forcedColors!=='active'||!verifyRich) return;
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
    if(richFixture) {
        const dense=page.locator('cem-select[label="super-compact rich choices"]');
        await dense.getByRole('listbox').focus();await page.keyboard.press('ArrowDown');
        await expect(dense.getByRole('option',{name:/Grace/})).toHaveAttribute('aria-selected','true');
        richChecks(await inspect('dense-colored-active'));
        assert.deepEqual(await page.locator('form').evaluate(n=>{
            const values=new FormData(n);return [values.get('normal'),values.get('super-compact')];
        }),['colored','colored'],'both density choices retain native form participation');
    }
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
    if (richFixture) {
        await rich.getByRole('option',{name:/Explicit/}).click();
        await expect(rich.getByRole('option',{name:/Explicit/})).toHaveAttribute('aria-selected','true');
        const explicit=await inspect('explicit-important-boundary');
        if(forcedColors==='active') {
            const row=explicit.find(n=>n.text==='Explicitoverride'&&n.active==='true');
            assert.equal(row.descendants[0].color,'rgb(255, 0, 0)','explicit inline importance remains consumer-owned');
            assert.equal(row.descendants[0].background,'rgb(255, 255, 0)');
        }
    }
    await writeFile(resolve(output,'result.json'),JSON.stringify({environment,browserName,forcedColors,colorScheme,density:process.argv.includes('--dense-time')?'super-compact':'normal',passed:true,richPolicyVerified:verifyRich,richCandidate,productionRichRepair:compiledRich},null,2));
    await context.close();
} catch(error) {
    await writeFile(resolve(output,'failure.json'),JSON.stringify({error:String(error.stack),observations},null,2));throw error;
} finally { await browser.close(); await new Promise(done=>server.close(done)); }
