import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { narrowToolbarCandidate } from './narrow-toolbar-candidate.mjs';
import { execFileSync } from 'node:child_process';

const base = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(base, name), 'utf8'));
const summary = { conditions:0, narrow:0, superCompact:0, controlComparisons:0, candidateAdopted:false };
for (const engine of ['chromium','firefox']) for (const mode of ['rows','spacing']) {
    const rows = await read(`narrow-toolbar-${mode}-${engine}/observations.json`);
    assert.equal(rows.length, 12);
    const seen = new Set();
    for (const row of rows) {
        const key = JSON.stringify([row.width,row.hasTouch,row.density]);
        assert.ok(!seen.has(key)); seen.add(key);
        assert.equal(row.engine, engine); assert.equal(row.toolbarRows, true);
        assert.equal(row.textSpacing, mode === 'spacing');
        assert.equal(row.resource, 'cem-icon-button.xhtml');
        assert.equal(row.resourceRequested, true); assert.equal(row.holdFrames, 12);
        assert.equal(row.outcome, 'passed'); assert.equal(row.assertInertPopup, true);
        assert.equal(row.themeAfter, 'cem-theme-dark'); assert.equal(row.triggerFocused, true);
        assert.match(row.navigation, /\/cem-accordion\.html$/);
        assert.equal(row.navigationDeclarationRequests, 0);
        assert.ok(Math.abs(row.pending.link.y-row.frames.at(-1).linkY)<.1);
        assert.equal(row.candidateControls.length, 2); assert.equal(row.originalControls.length, 2);
        for (let i=0;i<2;i++) {
            const actual=row.candidateControls[i], original=row.originalControls[i];
            assert.equal(actual.name, original.name);
            assert.ok(actual.hit && actual.x>=0 && actual.right<=row.width);
            for (const dimension of ['width','height']) assert.ok(Math.abs(actual[dimension]-original[dimension])<.15);
            summary.controlComparisons++;
        }
        summary.conditions++;
        if (row.width === 320) summary.narrow++;
        if (row.density === 'super-compact') summary.superCompact++;
    }
}
const current = await read('narrow-toolbar-current-chromium/observations.json');
assert.equal(current.length, 1);
assert.equal(current[0].outcome, 'failed');
assert.match(current[0].error, /control loading must not move content/);
summary.retainedCurrentShift = current[0].frames.at(-1).linkY-current[0].pending.link.y;
assert.equal(summary.retainedCurrentShift, 64);
// This audit describes the retained pre-adoption pilot, not today's shipped CSS.
const source = execFileSync('git', ['show', '5afd7285:packages/cem-components/playgrounds/cem-gallery-page.xhtml'], { encoding:'utf8' });
assert.ok(!source.includes('grid-template-areas'), 'review revision must predate adoption');
assert.ok(narrowToolbarCandidate(source).includes("'title title' 'index index' 'label theme'"));
assert.throws(() => narrowToolbarCandidate(''), /reservation/);
await writeFile(resolve(base, 'narrow-toolbar-review.json'), JSON.stringify(summary,null,2)+'\n');
console.log(summary);
