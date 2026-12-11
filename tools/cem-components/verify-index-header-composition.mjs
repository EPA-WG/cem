import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const base=resolve(process.argv[2] ?? 'dist/reports');
const read=async name=>JSON.parse(await readFile(resolve(base,name),'utf8'));
const key=row=>JSON.stringify([row.width,row.hasTouch,row.theme,row.colorScheme,row.density]);
const summary={conditions:0,states:0,matchedTargets:0,headerControlsCompared:0,navigations:0,initialDelayedPasses:0,initialDelayedFailures:0,retainedFiles:0};
for (const engine of ['chromium','firefox']) {
    const before=new Map((await read(`index-review-fragments-matched-${engine}/observations.json`)).map(row=>[key(row),row]));
    const headerBefore=engine==='chromium' ? new Map((await read('index-review-fragments-stable-header-chromium/observations.json')).map(row=>[key(row),row])) : null;
    const current=await read(`index-review-fragments-composed-${engine==='firefox' ? 'native-firefox' : engine}/observations.json`);
    assert.equal(current.length,84); const seen=new Set();
    for (const row of current) {
        const id=key(row); assert.ok(!seen.has(id)); seen.add(id);
        const original=before.get(id); assert.ok(original);
        if (engine==='firefox') assert.equal(row.headerThemeInput,'native-pointer');
        assert.deepEqual(row.states.map(state=>state.spacing),[false,true]);
        for (let i=0;i<2;i++) {
            const state=row.states[i], previous=original.states[i];
            assert.equal(state.chrome.visibility,'visible'); assert.equal(state.chrome.controls.length,2);
            assert.ok(state.chrome.controls.every(c=>c.hit && c.box.x>=0 && c.box.right<=row.width+.1));
            assert.equal(state.measured.targets.length,previous.measured.targets.length);
            for (let j=0;j<state.measured.targets.length;j++) {
                const a=state.measured.targets[j], b=previous.measured.targets[j];
                assert.equal(a.name,b.name); assert.equal(a.zone,b.zone); assert.deepEqual(a.spacingConflicts,b.spacingConflicts);
                for (const field of ['width','height']) assert.ok(Math.abs(a.box[field]-b.box[field])<.15);
                if (!i) summary.matchedTargets++;
            }
            if (headerBefore) for (let j=0;j<2;j++) {
                for (const field of ['width','height']) assert.ok(Math.abs(state.chrome.controls[j].box[field]-headerBefore.get(id).states[i].chrome.controls[j].box[field])<.15,'native header control dimension');
                summary.headerControlsCompared++;
            }
            assert.ok(state.fragments.links.every(link=>link.hits.every(hit=>hit.href===link.href)));
            summary.states++;
        }
        summary.conditions++;
    }
    const nav=await read(`index-review-navigation-composed-${engine}/observations.json`); assert.equal(nav.length,12);
    for (const [i,row] of nav.entries()) {
        assert.equal(row.trial,i+1); assert.equal(row.outcome,'navigated');
        const events=['pointerdown','pointerup','click'].map(type=>row.trace.find(event=>event.type===type && event.phase==='capture'));
        assert.ok(events.every(event=>event.trusted && !event.defaultPrevented && event.target.href==='./cem-accordion.html'));
        assert.equal(events[0].geometry.link.rect.y,events[1].geometry.link.rect.y); summary.navigations++;
    }
    const delayed=await read(`index-header-composition-supercompact-${engine}/observations.json`);
    assert.equal(delayed.length,engine==='chromium'?17:20);
    for (const row of delayed) {
        assert.equal(row.pending.visibility,'visible'); assert.ok(row.pending.title.height>0);
        if (row.outcome==='passed') { assert.equal(row.navigationDeclarationRequests,0); summary.initialDelayedPasses++; }
        else { assert.match(row.error,/control loading must not move content/); summary.initialDelayedFailures++; }
    }
}
const delayedFailure=(await read('index-header-composition-supercompact-chromium/observations.json')).at(-1);
assert.equal(delayedFailure.resource,'cem-dropdown.xhtml');
assert.equal(delayedFailure.pending.link.y-delayedFailure.frames.at(-1).linkY,53);
const captured=(await read('index-header-composition-pending-capture-chromium/observations.json')).at(-1);
assert.equal(captured.outcome,'failed'); assert.equal(captured.resourceRequested,true); assert.equal(captured.holdFrames,12);
assert.equal(captured.pending.link.y-captured.frames.at(-1).linkY,190);
assert.equal(captured.pending.dropdowns[0].open,'false'); assert.equal(captured.pending.dropdowns[0].popup,false);
assert.equal(captured.pending.dropdowns[0].box.height,186); assert.match(captured.pending.dropdowns[0].text,/Contrast light/);
summary.closedPopupStartupShift=190;
const narrow=(await read('index-header-composition-normal-current/observations.json'))[0];
assert.equal(narrow.outcome,'failed'); assert.equal(narrow.frames.at(-1).linkY-narrow.pending.link.y,64);
const storage=await read('index-review-fragments-composed-storage-capture-firefox/failure.json');
assert.match(storage.error,/Timeout/); assert.equal(storage.state.storedTheme,'cem-theme-dark');
assert.equal(storage.state.pageTheme,'cem-theme-light'); assert.equal(storage.state.switchValue,'cem-theme-light');
const source=await readFile('packages/cem-components/playgrounds/cem-gallery-page.xhtml','utf8');
assert.ok(source.includes('{header @part=navigation')); assert.ok(!source.includes('cem-gallery-nav'));
assert.ok(!source.includes('visibility: hidden'));
const retained=await read('index-header-retained-sha256.json');
for (const entry of retained) {
    assert.equal(createHash('sha256').update(await readFile(entry.path)).digest('hex'),entry.sha256,entry.path); summary.retainedFiles++;
}
summary.startupStabilityAccepted=false;
await writeFile(resolve(base,'index-header-composition-verification.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary);
