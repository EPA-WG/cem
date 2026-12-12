import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { narrowToolbarCandidate } from './narrow-toolbar-candidate.mjs';

const base = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const summary = { startup:0, boundary:0, boundaryFailures:[], boundaryNotRun:10, spacing:0, startupControlComparisons:0, configurations:0, states:0, baselineTargets:0, headerControlComparisons:0, retainedFiles:0 };
for (const engine of ['chromium','firefox']) {
    for (const [batch, count, widths] of [['startup',60,[320,1280]], ['boundary',13,[639,640,641]], ['spacing',12,[320,1280]]]) {
        const rows = await read(`toolbar-adopted-${batch}-${engine}/observations.json`);
        if (batch==='startup' && engine==='firefox') {
            assert.equal(rows.length,30);
            const termination=await read('toolbar-adopted-startup-firefox/termination.json');
            assert.equal(termination.exitCode,143); assert.equal(termination.savedCases,30);
            for (const [suffix, length] of [['theme-remainder',6],['icon',12],['dropdown',12]]) {
                const remaining=await read(`toolbar-adopted-startup-firefox-${suffix}/observations.json`);
                assert.equal(remaining.length,length); rows.push(...remaining);
            }
            summary.firefoxStartupCollection='30 saved cases plus 30 bounded continuation cases; initial process exited 143';
        }
        assert.equal(rows.length, count);
        const seen = new Set();
        for (const row of rows) {
            const id = JSON.stringify([row.resource,row.width,row.hasTouch,row.density]);
            assert.ok(!seen.has(id)); seen.add(id);
            assert.equal(row.engine,engine); assert.ok(widths.includes(row.width));
            assert.ok(['normal','compact','super-compact'].includes(row.density));
            assert.equal(row.toolbarRows,false, 'must exercise shipped source, not candidate transform');
            assert.equal(row.verifyToolbar,true); assert.equal(row.eagerPopup,false);
            assert.equal(row.textSpacing,batch==='spacing');
            if (batch!=='startup') assert.equal(row.resource,'cem-icon-button.xhtml');
            assert.equal(row.assertInertPopup,true);
            assert.equal(row.keyboardOrder,'index-theme-index');
            assert.deepEqual(row.toolbarLayout,{ display:row.width<=640?'grid':'flex', narrow:row.width<=640 });
            assert.equal(row.candidateControls.length,2);
            for (const [i,control] of row.candidateControls.entries()) {
                assert.ok(control.hit && control.x>=0 && control.right<=row.width);
                for (const dimension of ['width','height']) assert.ok(Math.abs(control[dimension]-row.originalControls[i][dimension])<.15);
                summary.startupControlComparisons++;
            }
            if (batch==='boundary' && row.width===641) {
                assert.equal(row.density,'normal'); assert.equal(row.hasTouch,false);
                assert.equal(row.outcome,'failed');
                assert.match(row.error,/control loading must not move content/);
                const shift=row.frames.at(-1).linkY-row.pending.link.y;
                assert.equal(shift,engine==='chromium'?40:41);
                summary.boundaryFailures.push({ engine, width:row.width, shift });
                continue; // Audit the retained failure; never turn its raw assertion into a pass.
            }
            assert.equal(row.outcome,'passed');
            assert.equal(row.themeAfter,'cem-theme-dark'); assert.equal(row.triggerFocused,true);
            assert.match(row.navigation,/\/cem-accordion\.html$/);
            assert.equal(row.navigationDeclarationRequests,0);
            assert.ok(Math.abs(row.pending.link.y-row.frames.at(-1).linkY)<.1);
            summary[batch]++;
        }
    }
    const key = row => JSON.stringify([row.width,row.hasTouch,row.theme,row.colorScheme,row.density]);
    const before = new Map((await read(`index-review-fragments-inert-${engine}/observations.json`)).map(row=>[key(row),row]));
    const after = await read(`index-review-fragments-toolbar-${engine}/observations.json`);
    assert.equal(after.length,84);
    const seen = new Set();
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
const sourcePath='packages/cem-components/playgrounds/cem-gallery-page.xhtml';
const original=execFileSync('git',['show',`5afd7285:${sourcePath}`],{encoding:'utf8'});
assert.equal(execFileSync('git',['show',`7e0fcc6e:${sourcePath}`],{encoding:'utf8'}),narrowToolbarCandidate(original), 'historical narrow adoption matches approved layout');
for (const entry of await read('index-header-retained-sha256.json')) {
    assert.equal(createHash('sha256').update(await readFile(entry.path)).digest('hex'),entry.sha256,entry.path);
    summary.retainedFiles++;
}
assert.equal(summary.boundaryFailures.length,2);
summary.sampledStartupCasesAccepted=false;
summary.universalStartupAcceptance=false;
await writeFile(resolve(base,'toolbar-adoption-verification.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary);
