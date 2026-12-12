import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { originalSpacingFixtures } from './text-spacing-interactions.mjs';

// Audit complete runs, keeping failed pointer conditions and historical evidence
// separate from keyboard passes. Never substitute pilots for missing conditions.
const root = resolve(import.meta.dirname, '../..');
const run = process.argv[2] ?? '01';
assert.match(run, /^[a-zA-Z0-9-]+$/);
const repair = process.argv.includes('--demo-repair');
const prefix = repair ? 'original-repair' : 'original-final';
const reports = resolve(root, 'dist/reports');
const output = resolve(reports, `${repair ? 'original-repair' : 'ancestor-focus'}-${run}`);
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme,
    row.density, row.hasTouch, row.width ?? row.viewport]);
const expected = new Set(), spacingSeen = new Set(), pointerSeen = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of originalSpacingFixtures)
    for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact'])
                for (const hasTouch of [false, true]) for (const width of [320, 1280])
                    expected.add(key({ browser, fixture, theme, colorScheme, density, hasTouch, width }));
assert.equal(expected.size, 672);
const result = { versions: {}, spacing: { conditions: 0, focusChecks: 0, restoredControls: 0,
    openStates: 0, specimenRegions: 0, superCompactConditions: 0 },
pointer: { conditions: 0, outcomes: {}, trustedClicks: 0, clickDetails: {}, openStates: 0,
    superCompactConditions: 0, canonicalFloorChecks: 0, closedCandidates: {}, failures: [] }, retainedFiles: 0 };
const register = (row, browser, seen) => {
    assert.equal(row.browser, browser);
    const id = key(row); assert.ok(expected.has(id) && !seen.has(id), `unexpected or duplicate condition: ${id}`);
    seen.add(id);
    if (result.versions[browser]) assert.equal(row.version, result.versions[browser]);
    result.versions[browser] = row.version;
};
for (const browser of ['chromium', 'firefox']) {
    for (const pointer of ['fine', 'coarse']) for (const width of [320, 1280]) {
        const profile = `${browser}-${pointer}-${width}`;
        assert.equal((await readFile(resolve(output, `spacing-${profile}.exit`), 'utf8')).trim(), '0');
        const rows = await json(resolve(reports, `spacing-${prefix}-${profile}-${run}/observations.json`));
        assert.equal(rows.length, 84);
        for (const row of rows) {
            register(row, browser, spacingSeen);
            assert.equal(row.hasTouch, pointer === 'coarse'); assert.equal(row.viewport, width);
            assert.ok(row.media[pointer] && row.spacingSamples > 0 && row.interactions.length > 0);
            assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
            assert.ok(row.restoration.controls > 0);
            for (const state of [row, ...row.openStates]) {
                assert.equal(state.viewport, width); assert.ok(state.pageWidth <= width + 1);
                assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
                assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
            }
            for (const { focus, specimenScrollChecks } of row.interactions) {
                if (focus) { assert.ok(focus.active && focus.visible && focus.fullyVisible); result.spacing.focusChecks++; }
                for (const region of specimenScrollChecks ?? []) {
                    assert.ok(region.name); assert.equal(region.role, 'region'); assert.equal(region.tabIndex, 0);
                    result.spacing.specimenRegions++;
                }
            }
            if (row.density === 'super-compact') result.spacing.superCompactConditions++;
            result.spacing.conditions++; result.spacing.restoredControls += row.restoration.controls;
            result.spacing.openStates += row.openStates.length;
        }
    }
    const rows = await json(resolve(reports, `pointer-${prefix}-${browser}-${run}/observations.json`));
    assert.equal(rows.length, 336);
    const failures = rows.filter(row => row.outcome === 'failed');
    assert.equal((await readFile(resolve(output, `pointer-${browser}.exit`), 'utf8')).trim(), failures.length ? '1' : '0');
    for (const row of rows) {
        register(row, browser, pointerSeen);
        assert.equal(row.geometryOnly, false); assert.ok(row.targets.length > 0);
        assert.ok(row.media[row.hasTouch ? 'pointer: coarse' : 'pointer: fine']);
        assert.equal(row.media['hover: hover'], !row.hasTouch);
        assert.equal(row.media['any-pointer: coarse'], row.hasTouch);
        assert.ok(row.pageWidth <= row.viewport + 1);
        for (const target of row.targets) {
            const boundary = target.densityBoundary ?? row.density;
            assert.ok(['normal', 'compact', 'super-compact'].includes(boundary));
            assert.equal(target.zone, boundary === 'super-compact' ? '0px' : boundary === 'compact' && !row.hasTouch ? '1.5rem' : '3rem');
            assert.equal(target.guard, boundary === 'super-compact' ? '0px' : '0.5rem');
            result.pointer.canonicalFloorChecks++;
            if (target.spacingConflicts.length) {
                const owner = target.element === 'a' ? 'links' : target.tag;
                result.pointer.closedCandidates[owner] = (result.pointer.closedCandidates[owner] ?? 0) + 1;
            }
        }
        assert.ok(['passed', 'failed'].includes(row.outcome));
        result.pointer.outcomes[row.outcome] = (result.pointer.outcomes[row.outcome] ?? 0) + 1;
        if (row.outcome === 'failed') {
            assert.ok(row.failure.error && Array.isArray(row.failure.events));
            result.pointer.failures.push({ condition: JSON.parse(key(row)), error: row.failure.error });
        } else {
            assert.ok(row.interactions.checks.length > 0);
            const clicks = row.interactions.checks.filter(check => check.trustedPointerClick).map(check => check.trustedPointerClick);
            assert.equal(clicks.length, row.fixture === 'cem-action-gallery' ? 17 : 1);
            for (const click of clicks) {
                assert.equal(click.trusted, true); assert.ok(Number.isInteger(click.detail) && click.detail > 0);
                result.pointer.trustedClicks++;
                result.pointer.clickDetails[click.detail] = (result.pointer.clickDetails[click.detail] ?? 0) + 1;
            }
            for (const state of row.interactions.openStates) assert.ok(state.pageWidth <= state.viewport + 1);
            result.pointer.openStates += row.interactions.openStates.length;
        }
        if (row.density === 'super-compact') result.pointer.superCompactConditions++;
        result.pointer.conditions++;
    }
}
assert.deepEqual(spacingSeen, expected); assert.deepEqual(pointerSeen, expected);
assert.equal(result.spacing.superCompactConditions, 224); assert.equal(result.pointer.superCompactConditions, 224);
assert.equal(result.spacing.specimenRegions, 504); assert.ok(result.spacing.focusChecks > 0);
for (const [path, hash] of Object.entries(await json(resolve(output, repair ? 'historical-sha256.json' : 'retained-sha256.json')))) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `retained evidence changed: ${path}`);
    result.retainedFiles++;
}
assert.ok(result.retainedFiles > 0);
result.limits = `Representative keyboard and native click/emulated-tap routes with remote fonts blocked. ${repair ? 'Remaining closed candidates retain their sentence-link classification.' : 'Closed proximity candidates remain unclassified.'} No physical touch, forced-colors, OS text-scale or exhaustive variation acceptance; canonical findings and raw failures remain open.`;
await writeFile(resolve(output, 'verification.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result, null, 2));
