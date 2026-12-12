import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { wideToolbarCandidate } from './wide-toolbar-candidate.mjs';

const base=resolve(process.argv[2] ?? 'dist/reports');
const read=async name=>JSON.parse(await readFile(resolve(base,name),'utf8'));
const summary={conditions:0,controlComparisons:0,remScaling:0,narrowUnchanged:0,causes:[],candidateAdopted:false};
for (const engine of ['chromium','firefox']) {
    const failure=(await read(`wide-toolbar-current-${engine}/observations.json`));
    assert.equal(failure.length,1);
    const row=failure[0], a=row.pendingSizing, b=row.settledSizing;
    assert.equal(row.outcome,'failed'); assert.match(row.error,/control loading must not move content/);
    assert.equal(row.width,641); assert.equal(row.wideToolbarRows,false);
    assert.equal(a.rootFont,16); assert.equal(b.rootFont,16);
    assert.deepEqual(a.tokens,b.tokens); assert.equal(a.titleFont,b.titleFont);
    assert.equal(a.row.width,b.row.width); assert.equal(a.titleLines,2); assert.equal(b.titleLines,3);
    const growth=b.controls.reduce((sum,c,i)=>sum+c.box.width-a.controls[i].box.width,0);
    assert.ok(Math.abs(a.title.width-b.title.width-growth)<.15, 'control growth explains lost heading width');
    const shift=row.frames.at(-1).linkY-row.pending.link.y;
    assert.equal(shift,engine==='chromium'?40:41);
    assert.equal(b.title.height-a.title.height,shift);
    summary.causes.push({engine,lostTitleRem:growth/16,titleLines:[a.titleLines,b.titleLines],shiftRem:shift/16});
    for (const [batch,count,font] of [['rows',12,16],['spacing',12,16],['rem',6,20],['narrow',2,16]]) {
        const rows=await read(`wide-toolbar-${batch}-${engine}/observations.json`);
        assert.equal(rows.length,count);
        const seen=new Set();
        for (const current of rows) {
            const key=JSON.stringify([current.width,current.hasTouch,current.density]);
            assert.ok(!seen.has(key)); seen.add(key);
            assert.equal(current.outcome,'passed'); assert.equal(current.wideToolbarRows,true);
            assert.equal(current.toolbarRows,false); assert.equal(current.textSpacing,batch==='spacing');
            assert.equal(current.rootFontSize,font); assert.equal(current.settledSizing.rootFont,font);
            assert.equal(current.themeAfter,'cem-theme-dark'); assert.equal(current.triggerFocused,true);
            assert.equal(current.keyboardOrder,'index-theme-index');
            assert.match(current.navigation,/\/cem-accordion\.html$/);
            assert.equal(current.toolbarLayout.display,'grid');
            assert.ok(Math.abs(current.pending.link.y-current.frames.at(-1).linkY)<.1);
            const pending=current.pendingSizing, settled=current.settledSizing;
            assert.equal(pending.titleLines,settled.titleLines);
            assert.ok(Math.abs(pending.title.width-settled.title.width)<.15);
            assert.deepEqual(pending.tokens,settled.tokens);
            assert.equal(current.candidateControls.length,2);
            for (const [i,c] of current.candidateControls.entries()) {
                assert.ok(c.hit && c.x>=0 && c.right<=current.width);
                for (const dimension of ['width','height']) assert.ok(Math.abs(c[dimension]-current.originalControls[i][dimension])<.15);
                if (current.density==='normal' && !current.textSpacing) assert.equal(c.height/font,3.5);
                summary.controlComparisons++;
            }
            if (batch==='rem') { assert.equal(current.width,1280); summary.remScaling++; }
            if (batch==='narrow') { assert.equal(current.width,640); assert.equal(current.density,'super-compact'); summary.narrowUnchanged++; }
            summary.conditions++;
        }
    }
}
const path='packages/cem-components/playgrounds/cem-gallery-page.xhtml';
// Audit the historical review revision; current adoption has separate evidence.
const source=execFileSync('git',['show',`f51991a9:${path}`],{encoding:'utf8'});
assert.equal(source,execFileSync('git',['show',`7e0fcc6e:${path}`],{encoding:'utf8'}), 'review preceded adoption');
assert.ok(wideToolbarCandidate(source).includes('@media (width > 40rem)'));
assert.throws(()=>wideToolbarCandidate(''),/canonical row metrics/);
await writeFile(resolve(base,'wide-toolbar-review.json'),JSON.stringify(summary,null,2)+'\n');
console.log(summary);
