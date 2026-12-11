import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Evidence audit: pointer failures stay failed; geometry findings stay recorded.
const root = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const key = (row, width) => JSON.stringify([row.browser, width, row.fixture, row.hasTouch, row.theme, row.colorScheme, row.density]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) for (const fixture of ['cem-workspace', 'cem-workspace-gallery'])
    for (const hasTouch of [false, true]) for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, fixture, hasTouch, theme, colorScheme, density }, width));
const inventory = () => ({ candidates: 0, links: 0, nonLinks: 0 });
const report = { pointer: { conditions: 0, superCompact: 0, outcomes: {}, failures: [], changedStates: 0, unreturnedChangedStates: 0, initial: inventory(), changed: inventory() },
    keyboard: { conditions: 0, superCompact: 0, changedStates: 0, restoredControls: 0 }, retainedEditorReports: 0 };
const measure = (state, totals) => {
    assert.ok(state.pageWidth <= state.viewport + 1);
    for (const target of state.targets) if (target.spacingConflicts.length) {
        totals.candidates++; totals[target.element === 'a' ? 'links' : 'nonLinks']++;
    }
};
for (const kind of ['pointer', 'spacing']) {
    const seen = new Set();
    for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
        const name = `workspace-${kind}-${browser}-${width}`, rows = await read(`${name}/observations.json`);
        const failures = rows.filter(row => row.outcome === 'failed');
        assert.equal((await readFile(resolve(root, `workspace-spacing-logs/${name}.exit`), 'utf8')).trim(), failures.length ? '1' : '0');
        for (const row of rows) {
            const id = key(row, width); assert.ok(expected.has(id) && !seen.has(id), `unexpected or duplicate configuration: ${id}`); seen.add(id);
            assert.equal(row.viewport, width); assert.equal(row.touchCadence, undefined, 'workspace pointer evidence keeps raw timing');
            const totals = kind === 'pointer' ? report.pointer : report.keyboard;
            totals.conditions++; if (row.density === 'super-compact') totals.superCompact++;
            if (kind === 'pointer') {
                assert.ok(['passed', 'failed'].includes(row.outcome));
                totals.outcomes[row.outcome] = (totals.outcomes[row.outcome] ?? 0) + 1;
                measure(row, totals.initial);
                const expectedStates = row.fixture === 'cem-workspace' ? 41 : 25;
                if (row.outcome === 'failed') {
                    assert.ok(row.failure?.error, 'failed pointer condition retains original assertion');
                    totals.failures.push({ configuration: JSON.parse(id), error: row.failure.error });
                    totals.unreturnedChangedStates += expectedStates;
                } else {
                    assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
                    assert.equal(row.interactions.openStates.length, expectedStates);
                    for (const state of row.interactions.openStates) { measure(state, totals.changed); totals.changedStates++; }
                }
            } else {
                assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
                assert.equal(row.openStates.length, row.fixture === 'cem-workspace' ? 35 : 25);
                totals.restoredControls += row.restoration.controls; totals.changedStates += row.openStates.length;
                for (const state of [row, ...row.openStates]) {
                    assert.ok(state.pageWidth <= state.viewport + 1);
                    assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
                    assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
                }
            }
        }
    }
    assert.equal(seen.size, expected.size, 'every planned condition has evidence');
}
assert.equal(report.pointer.changedStates + report.pointer.unreturnedChangedStates, 11088);
assert.equal(report.keyboard.changedStates, 10080);
for (const [path, expectedHash] of Object.entries(await read('workspace-spacing-logs/retained-editor-sha256.json'))) {
    const hash = createHash('sha256'); for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(hash.digest('hex'), expectedHash, `earlier editor report unchanged: ${path}`); report.retainedEditorReports++;
}
await writeFile(resolve(root, 'workspace-spacing-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
