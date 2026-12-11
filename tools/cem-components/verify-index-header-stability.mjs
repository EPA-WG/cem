import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { firefox } from 'playwright';
const base = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const key = r => JSON.stringify([r.width, r.hasTouch, r.theme, r.colorScheme, r.density]);
const summary = { candidateAccepted: false, chromiumDelayed: 0, chromiumConfigurations: 0, matchedTargets: 0, chromiumNavigations: 0, retainedFiles: 0 };
const delayed = await read('index-header-sibling-chromium/observations.json');
assert.equal(delayed.length,16);
const cases = new Set();
for (const row of delayed) {
    const id = JSON.stringify([row.resource,row.width,row.hasTouch]); assert.ok(!cases.has(id)); cases.add(id);
    assert.equal(row.outcome,'passed'); assert.equal(row.pending.visibility,'hidden');
    assert.ok(row.frames.every(frame => Math.abs(frame.linkY - row.frames[0].linkY) < .1));
    assert.ok(row.navigation.endsWith('/cem-accordion.html')); summary.chromiumDelayed++;
}
const baseline = new Map((await read('index-review-fragments-matched-chromium/observations.json')).map(row => [key(row),row]));
const rows = await read('index-review-fragments-stable-header-chromium/observations.json');
assert.equal(rows.length,84); const seen = new Set();
for (const row of rows) {
    const id=key(row); assert.ok(!seen.has(id)); seen.add(id);
    const original=baseline.get(id); assert.ok(original);
    assert.deepEqual(row.states.map(state=>state.spacing),[false,true]);
    for (let i=0;i<2;i++) {
        const state=row.states[i],before=original.states[i];
        assert.equal(state.chrome.visibility,'visible'); assert.equal(state.chrome.controls.length,2);
        assert.ok(state.chrome.controls.every(control=>control.hit && control.box.x>=0 && control.box.right<=row.width+.1));
        assert.equal(state.measured.targets.length,before.measured.targets.length);
        for (let j=0;j<state.measured.targets.length;j++) {
            const a=state.measured.targets[j],b=before.measured.targets[j];
            assert.equal(a.name,b.name); assert.equal(a.zone,b.zone);
            assert.deepEqual(a.spacingConflicts,b.spacingConflicts);
            for (const field of ['width','height']) assert.ok(Math.abs(a.box[field]-b.box[field])<.15);
            if (!i) summary.matchedTargets++;
        }
    }
    summary.chromiumConfigurations++;
}
const navigation=await read('index-review-navigation-stable-chromium/observations.json');
assert.equal(navigation.length,12);
for (const row of navigation) {
    assert.equal(row.readiness,'visible'); assert.equal(row.outcome,'navigated');
    const events=['pointerdown','pointerup','click'].map(type=>row.trace.find(event=>event.type===type && event.phase==='capture'));
    assert.ok(events.every(event=>event.trusted && event.target.href==='./cem-accordion.html' && !event.defaultPrevented));
    assert.equal(events[0].geometry.link.rect.y,events[1].geometry.link.rect.y);
    summary.chromiumNavigations++;
}
const failure=(await read('index-header-css-live-firefox/observations.json')).at(-1);
assert.equal(failure.outcome,'failed'); assert.equal(failure.resource,'cem-icon-button.xhtml');
assert.match(failure.error,/waiting for locator.*to be visible/s);
assert.equal(failure.failureState.visibility,'hidden'); assert.equal(failure.failureState.parentVisibility,'hidden');
assert.equal(failure.failureState.matches.length,1); assert.equal(failure.failureState.matches[0].matches,0);
const positive=(await read('index-header-positive-firefox/observations.json')).at(-1);
assert.equal(positive.outcome,'failed'); assert.equal(positive.failureState.visibility,'hidden');
const negative=(await read('index-header-css-negative-final/observations.json'))[0];
assert.equal(negative.withoutGate,true); assert.equal(negative.outcome,'failed');
assert.match(negative.error,/pending index must not expose moving links/);
const demoCss=await readFile('packages/cem-components/demo.css','utf8');
assert.ok(!demoCss.includes('Do not expose links'),'rejected candidate must not ship');
// Static replay is separate evidence; it does not replace the live failure.
const candidate=await readFile(new URL('./index-header-stability-candidate.css',import.meta.url),'utf8');
const browser=await firefox.launch();
try {
    const page=await browser.newPage();
    await page.setContent(`<style>${demoCss}\n${candidate}</style><cem-gallery-page>${failure.failureState.nav}<div part="content"><a href="#test">Test</a></div></cem-gallery-page>`);
    summary.staticReplay=await page.evaluate(async()=>{
        const link=document.querySelector('div[part=content] a');
        const visibility=()=>getComputedStyle(link).visibility;
        const glyphs=[...document.querySelector('cem-gallery-nav').querySelectorAll('[part=glyph]')];
        const parents=glyphs.map(node=>node.parentNode),states=[visibility()];
        glyphs.forEach(node=>node.remove()); await new Promise(requestAnimationFrame); states.push(visibility());
        glyphs.forEach((node,i)=>parents[i].append(node)); await new Promise(requestAnimationFrame); states.push(visibility());
        return states;
    });
    assert.deepEqual(summary.staticReplay,['visible','hidden','visible']);
} finally { await browser.close(); }
const retained=await read('index-header-retained-sha256.json');
for (const entry of retained) {
    assert.equal(createHash('sha256').update(await readFile(entry.path)).digest('hex'),entry.sha256,entry.path);
    summary.retainedFiles++;
}
await writeFile(resolve(base,'index-header-stability-verification.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary);
