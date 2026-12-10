import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Compare fresh demo-spacing evidence with retained pre-repair reports.
// Raw prose candidates stay recorded; failed interactions stay failed. This audits evidence,
// not interaction acceptance; failed runs have no completed changed-state evidence.
const pointerOnly = process.argv.includes('--pointer-only');
const root = resolve(process.argv[2]?.startsWith('--') ? 'dist/reports' : process.argv[2] ?? 'dist/reports');
const read = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const key = (row, width) => JSON.stringify([row.browser, row.fixture, width, row.hasTouch, row.theme, row.colorScheme, row.density]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of ['cem-source-editor', 'cem-source-editor-gallery'])
    for (const width of [1280, 320]) for (const hasTouch of [false, true])
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
            for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, fixture, hasTouch, theme, colorScheme, density }, width));
const report = { pointer: { outcomes: {}, failures: [], missingChangedStates: 0, conditions: 0, superCompact: 0, changedStates: 0, initialProseCandidates: 0, changedProseCandidates: 0, dimensionComparisons: 0 },
    keyboard: { conditions: 0, superCompact: 0, changedStates: 0, restoredControls: 0, roundTrips: 0, editableBoundaries: 0, nonEditableBoundaries: 0 } };
const identity = target => [target.tag, target.element, target.part, target.labels, target.legend, target.propertyGroup];
const dimensions = target => [target.rect, target.box, ...target.areas].map(({ width, height }) => ({ width, height }));
function compareState(before, after, changed) {
    assert.equal(after.targets.length, before.targets.length, 'target inventory retained');
    const proseCount = state => state.targets.filter(target => target.name === 'components gallery' && target.spacingConflicts.length).length;
    assert.equal(proseCount(after), proseCount(before), 'prose candidates remain recorded');
    assert.ok(after.pageWidth <= after.viewport + 1, 'no document overflow');
    for (const [index, target] of after.targets.entries()) {
        const old = before.targets[index];
        assert.deepEqual(identity(target), identity(old), 'target order and semantic identity retained');
        assert.equal(target.zone, old.zone); assert.equal(target.guard, old.guard);
        if (['cem-field', 'cem-textarea', 'cem-checkbox', 'cem-radio'].includes(target.tag)) {
            const actual = dimensions(target), baseline = dimensions(old);
            assert.equal(actual.length, baseline.length, 'associated label areas retained');
            for (let i = 0; i < actual.length; i++) for (const dimension of ['width', 'height'])
                assert.ok(Math.abs(actual[i][dimension] - baseline[i][dimension]) <= 0.1,
                    `${target.labels}: ${dimension} changed from ${baseline[i][dimension]} to ${actual[i][dimension]}`);
            report.pointer.dimensionComparisons++;
        }
        if (!target.spacingConflicts.length) continue;
        assert.equal(target.element, 'a'); assert.equal(target.name, 'components gallery');
        assert.equal(target.demoLinkGroup, false, 'prose stays outside utility group');
        for (const neighbor of target.spacingConflicts) assert.equal(after.targets[neighbor].name, 'cem-demo-element playground');
        report.pointer[changed ? 'changedProseCandidates' : 'initialProseCandidates']++;
    }
}
for (const kind of pointerOnly ? ['pointer'] : ['pointer', 'spacing']) {
    const seen = new Set();
    for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
        const name = `editor-gap-${kind}-${browser}-${width}`;
        const rows = await read(`${name}/observations.json`);
        const failed = rows.filter(row => row.outcome === 'failed');
        assert.equal((await readFile(resolve(root, `editor-gap-logs/${name}.exit`), 'utf8')).trim(), failed.length ? '1' : '0', `${name} exit agrees with retained outcomes`);
        const baseline = kind === 'pointer' ? await read(`editor-init-pointer-${browser}-${width}/observations.json`) : null;
        const baselineByKey = new Map(baseline?.map(row => [key(row, width), row]));
        for (const row of rows) {
            assert.equal(row.viewport, width);
            const id = key(row, width);
            assert.ok(expected.has(id) && !seen.has(id), 'exact unique planned configuration'); seen.add(id);
            const result = kind === 'pointer' ? report.pointer : report.keyboard;
            result.conditions++; if (row.density === 'super-compact') result.superCompact++;
            if (kind === 'pointer') {
                assert.ok(['passed', 'failed'].includes(row.outcome));
                result.outcomes[row.outcome] = (result.outcomes[row.outcome] ?? 0) + 1;
                const before = baselineByKey.get(id); assert.ok(before);
                compareState(before, row, false);
                if (row.outcome === 'failed') {
                    assert.ok(row.failure?.error);
                    result.failures.push({ configuration: JSON.parse(id), error: row.failure.error });
                    result.missingChangedStates += before.interactions.openStates.length;
                    continue;
                }
                assert.equal(row.interactions.openStates.length, before.interactions.openStates.length);
                for (const [i, state] of row.interactions.openStates.entries()) {
                    assert.equal(state.state, before.interactions.openStates[i].state);
                    compareState(before.interactions.openStates[i], state, true); result.changedStates++;
                }
            } else {
                assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
                result.restoredControls += row.restoration.controls; result.changedStates += row.openStates.length;
                for (const { traversal } of row.interactions.filter(check => check?.traversal)) {
                    result.roundTrips++; assert.ok(traversal.nativeEditAfterReturn && traversal.boundary.leftOriginal && traversal.returned.ownsSelection);
                    assert.equal(traversal.returned.start, traversal.returned.end);
                    if (traversal.boundary.editable) {
                        result.editableBoundaries++; assert.ok(traversal.boundary.destinationOwnsSelection && !traversal.boundary.originalOwnsSelection);
                        assert.ok(traversal.returned.start >= 0 && traversal.returned.end <= traversal.sourceLength);
                    } else {
                        result.nonEditableBoundaries++; assert.ok(traversal.boundary.originalOwnsSelection);
                        assert.equal(traversal.returned.end, traversal.sourceLength);
                    }
                }
            }
        }
    }
    assert.equal(seen.size, expected.size);
}
assert.equal(report.pointer.changedStates + report.pointer.missingChangedStates, 5712);
assert.equal(report.pointer.initialProseCandidates, 168);
if (!pointerOnly) assert.equal(report.keyboard.roundTrips, 1680);
else delete report.keyboard;
await writeFile(resolve(root, pointerOnly ? 'editor-demo-spacing-pointer-verification.json' : 'editor-demo-spacing-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
