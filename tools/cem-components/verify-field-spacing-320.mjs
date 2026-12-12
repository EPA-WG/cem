import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spacingFixtures } from './text-spacing-interactions.mjs';
import { assertFieldSpacingTheme } from './field-spacing-theme-probe.mjs';

// Audit the new narrow matrix separately from accepted wide evidence and raw
// pointer failures. Use a fresh report prefix for every browser run.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, 'dist/reports');
const run = process.argv[2] ?? '01';
assert.match(run, /^[a-zA-Z0-9-]+$/);
const output = resolve(reports, `spacing-fields-320-${run}`);
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const densities = ['normal', 'compact', 'super-compact'];
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.viewport]);
const expected = new Set(), seen = new Set();
const result = { conditions: 0, byProfile: {}, versions: {}, focusChecks: 0, openStates: 0,
    restoredControls: 0, superCompactConditions: 0, themeChecks: 0, demoGapGroups: 0, retainedFiles: 0 };
for (const browser of ['chromium', 'firefox']) for (const pointer of ['fine', 'coarse']) {
    const profile = `${browser}-${pointer}`;
    assert.equal((await readFile(resolve(output, `${profile}.exit`), 'utf8')).trim(), '0', `${profile}: successful process required`);
    for (const fixture of spacingFixtures) for (const theme of themes)
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of densities)
                expected.add(key({ browser, fixture, theme, colorScheme, density, hasTouch: pointer === 'coarse', viewport: 320 }));
    const rows = await json(resolve(reports, `spacing-fields-320-${profile}-${run}/observations.json`));
    assert.equal(rows.length, 336);
    result.byProfile[profile] = rows.length;
    for (const row of rows) {
        const id = key(row);
        assert.equal(row.browser, browser); assert.equal(row.hasTouch, pointer === 'coarse');
        assert.ok(expected.has(id) && !seen.has(id), `unexpected or repeated configuration: ${id}`); seen.add(id);
        assert.ok(row.media[pointer]);
        assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
        assert.ok(row.restoration.controls > 0 && row.spacingSamples > 0 && row.interactions.length > 0);
        if (result.versions[browser]) assert.equal(row.version, result.versions[browser]);
        result.versions[browser] = row.version;
        assert.equal(row.fieldTheme.theme, `cem-theme-${row.theme}`);
        assertFieldSpacingTheme(row.fieldTheme, row.density);
        result.themeChecks++; result.demoGapGroups += row.fieldTheme.groups.length;
        for (const state of [row, ...row.openStates]) {
            assert.equal(state.viewport, 320);
            assert.ok(state.pageWidth <= state.viewport + 1);
            assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
            assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
        }
        for (const { focus } of row.interactions) if (focus) {
            assert.ok(focus.active && focus.focusVisible && focus.fullyVisible); result.focusChecks++;
        }
        result.conditions++; result.openStates += row.openStates.length;
        result.restoredControls += row.restoration.controls;
        if (row.density === 'super-compact') result.superCompactConditions++;
    }
}
assert.deepEqual(seen, expected); assert.equal(result.conditions, 1344);
assert.equal(result.superCompactConditions, 448); assert.ok(result.focusChecks > 0);
for (const [path, hash] of Object.entries(await json(resolve(output, 'retained-sha256.json')))) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `retained evidence changed: ${path}`);
    result.retainedFiles++;
}
assert.ok(result.retainedFiles > 0);
result.limits = 'Keyboard family interactions at 320px under emulated fine/coarse media. Not native pointer, physical touch, OS text scaling, forced colors or exhaustive variant acceptance; canonical findings remain open.';
await writeFile(resolve(output, 'verification.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result, null, 2));
