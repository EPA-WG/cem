import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { wideToolbarCandidate } from './wide-toolbar-candidate.mjs';

const base=resolve(process.argv[2] ?? 'dist/reports');
const read=async name=>JSON.parse(await readFile(resolve(base,name),'utf8'));
const summary={startup:0,boundary:0,spacing:0,rem:0,nativeControlComparisons:0,configurations:0,states:0,baselineTargets:0,headerControlComparisons:0,retainedFiles:0,initialLoadTimeouts:0};
const resources=['cem-icon-button','cem-theme-switch','cem-icon','cem-dropdown'];
for (const engine of ['chromium','firefox']) {
    const batches=resources.map(resource=>({name:`startup-${engine}-${resource}`,kind:'startup',count:6,widths:[641],resource:`${resource}.xhtml`}));
    const initial=await read(`wide-adopted-boundary-${engine}/observations.json`);
    assert.equal(initial.length,engine==='chromium'?3:2);
    assert.ok(initial.slice(0,-1).every(row=>row.outcome==='passed'));
    const failed=initial.at(-1);
    assert.equal(failed.outcome,'failed'); assert.match(failed.error,/Timeout.*locator.waitFor|locator.waitFor.*Timeout/s);
    assert.equal(failed.pending,undefined); assert.equal(failed.frames,undefined);
    summary.initialLoadTimeouts++;
    batches.push(...[['boundary',12,[640,1280]],['spacing',12,[641,1280]],['rem',6,[1280]]].map(([kind,count,widths])=>({name:`${kind==='boundary'?'boundary-repeat':kind}-${engine}`,kind,count,widths,resource:'cem-icon-button.xhtml'})));
    for (const {name,kind,count,widths,resource} of batches) {
        const rows=await read(`wide-adopted-${name}/observations.json`);
        assert.equal(rows.length,count);
        const seen=new Set();
        for (const row of rows) {
            const key=JSON.stringify([row.width,row.hasTouch,row.density]);
            assert.ok(!seen.has(key)); seen.add(key);
            assert.equal(row.engine,engine); assert.ok(widths.includes(row.width));
            assert.equal(row.resource,resource); assert.equal(row.resourceRequested,true);
            assert.equal(row.verifyWideToolbar,true); assert.equal(row.wideToolbarRows,false);
            assert.equal(row.toolbarRows,false); assert.equal(row.eagerPopup,false);
            assert.equal(row.textSpacing,kind==='spacing');
            assert.equal(row.rootFontSize,kind==='rem'?20:16);
            assert.equal(row.outcome,'passed'); assert.equal(row.assertInertPopup,true);
            assert.equal(row.keyboardOrder,'index-theme-index');
            assert.equal(row.themeAfter,'cem-theme-dark'); assert.equal(row.triggerFocused,true);
            assert.match(row.navigation,/\/cem-accordion\.html$/);
            assert.equal(row.toolbarLayout.display,'grid');
            assert.equal(row.toolbarLayout.narrow,row.width<=640);
            assert.ok(Math.abs(row.pending.link.y-row.frames.at(-1).linkY)<.1);
            assert.ok(Math.abs(row.pendingSizing.title.width-row.settledSizing.title.width)<.15);
            assert.equal(row.pendingSizing.titleLines,row.settledSizing.titleLines);
            assert.deepEqual(row.pendingSizing.tokens,row.settledSizing.tokens);
            assert.equal(row.candidateControls.length,2);
            for (const [i,control] of row.candidateControls.entries()) {
                assert.ok(control.hit && control.x>=0 && control.right<=row.width);
                for (const dimension of ['width','height']) assert.ok(Math.abs(control[dimension]-row.originalControls[i][dimension])<.15);
                if (row.density==='normal' && kind!=='spacing') assert.equal(control.height/row.rootFontSize,3.5);
                summary.nativeControlComparisons++;
            }
            summary[kind]++;
        }
    }
    const key=row=>JSON.stringify([row.width,row.hasTouch,row.theme,row.colorScheme,row.density]);
    const before=new Map((await read(`index-review-fragments-toolbar-${engine}/observations.json`)).map(row=>[key(row),row]));
    const after=await read(`index-review-fragments-wide-${engine}/observations.json`);
    assert.equal(after.length,84); const seen=new Set();
    for (const row of after) {
        const id=key(row), previous=before.get(id);
        assert.ok(previous); assert.ok(!seen.has(id)); seen.add(id);
        assert.equal(row.headerThemeInput,'native-pointer');
        assert.deepEqual(row.states.map(state=>state.spacing),[false,true]);
        for (const [i,state] of row.states.entries()) {
            const old=previous.states[i];
            assert.equal(state.chrome.visibility,'visible'); assert.equal(state.chrome.controls.length,2);
            for (const [j,control] of state.chrome.controls.entries()) {
                assert.ok(control.hit);
                for (const dimension of ['width','height']) assert.ok(Math.abs(control.box[dimension]-old.chrome.controls[j].box[dimension])<.15);
                summary.headerControlComparisons++;
            }
            assert.equal(state.measured.targets.length,old.measured.targets.length);
            for (const [j,target] of state.measured.targets.entries()) {
                const original=old.measured.targets[j];
                assert.equal(target.name,original.name); assert.equal(target.zone,original.zone);
                assert.deepEqual(target.spacingConflicts,original.spacingConflicts);
                for (const dimension of ['width','height']) assert.ok(Math.abs(target.box[dimension]-original.box[dimension])<.15);
                if (!i) summary.baselineTargets++;
            }
            assert.ok(state.fragments.links.every(link=>link.hits.every(hit=>hit.href===link.href)));
            summary.states++;
        }
        summary.configurations++;
    }
}
const path='packages/cem-components/playgrounds/cem-gallery-page.xhtml';
const old=execFileSync('git',['show',`f51991a9:${path}`],{encoding:'utf8'});
assert.equal(await readFile(path,'utf8'),wideToolbarCandidate(old), 'ship exactly the approved REM layout');
const retained=await read('wide-adopted-retained-sha256.json');
assert.equal(retained.length,181);
const boundaryFailures=await read('wide-adopted-boundary-failures-sha256.json');
assert.equal(boundaryFailures.length,2); retained.push(...boundaryFailures);
for (const entry of retained) {
    assert.equal(createHash('sha256').update(await readFile(entry.path)).digest('hex'),entry.sha256,entry.path);
    summary.retainedFiles++;
}
summary.finalBatchesPassed=true;
summary.universalStartupAcceptance=false;
await writeFile(resolve(base,'wide-toolbar-adoption-verification.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary);
