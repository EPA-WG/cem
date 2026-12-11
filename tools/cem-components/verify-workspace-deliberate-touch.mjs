import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { deliberateTouchProfile } from './deliberate-editor-pointer-interactions.mjs';

const root = resolve(process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const expected = new Set(), seen = new Set();
const key = row => JSON.stringify([row.browser, row.width, row.fixture, row.theme, row.colorScheme, row.density]);
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320])
    for (const fixture of ['cem-workspace', 'cem-workspace-gallery'])
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
            for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, width, fixture, theme, colorScheme, density }));
const report = { touchCadence: deliberateTouchProfile, conditions: 0, superCompact: 0, changedStates: 0,
    activations: 0, minimumElapsedBeforeTapMs: Infinity, initialProseCandidates: 0, changedProseCandidates: 0,
    nativeDimensionComparisons: 0, retainedEvidenceFiles: 0 };
const inspect = (state, changed) => {
    assert.ok(state.pageWidth <= state.viewport + 1);
    const targets = new Map(state.targets.map(t => [t.index, t]));
    for (const target of state.targets) if (target.spacingConflicts.length) {
        if (target.element === 'a') {
            assert.ok(['cem-tree', 'cem-tabs', 'cem-media-preview'].includes(target.name));
            assert.equal(target.demoLinkGroup, false);
            report[changed ? 'changedProseCandidates' : 'initialProseCandidates']++;
        } else {
            assert.ok(state.state?.endsWith('popup open'));
            for (const i of target.spacingConflicts) {
                const other = targets.get(i); assert.ok(other);
                assert.ok([target, other].some(t => t.tag === 'cem-select' && t.element === 'div'));
            }
            report.popupCandidates = (report.popupCandidates ?? 0) + 1;
        }
    }
};
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const name = `workspace-deliberate-touch-${browser}-${width}`;
    assert.equal((await readFile(resolve(root, `workspace-deliberate-touch-logs/${name}.exit`), 'utf8')).trim(), '0');
    const baseline = new Map((await read(`workspace-gap-pointer-${browser}-${width}/observations.json`)).filter(row => row.hasTouch).map(row => [key(row), row]));
    for (const row of await read(`${name}/observations.json`)) {
        const id = key(row); assert.ok(expected.has(id) && !seen.has(id)); seen.add(id);
        assert.equal(row.touchCadence, deliberateTouchProfile); assert.equal(row.hasTouch, true);
        assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, false); assert.equal(row.viewport, width);
        assert.equal(row.interactions.touchCadence, deliberateTouchProfile);
        assert.equal(row.interactions.input, 'native emulated deliberate tap (600ms before each tap)');
        report.conditions++; if (row.density === 'super-compact') report.superCompact++;
        const old = baseline.get(id); assert.ok(old); assert.equal(row.targets.length, old.targets.length);
        for (const [i, target] of row.targets.entries()) {
            const prior = old.targets[i];
            assert.deepEqual([target.tag, target.element, target.labels, target.legend], [prior.tag, prior.element, prior.labels, prior.legend]);
            assert.equal(target.zone, prior.zone); assert.equal(target.guard, prior.guard);
            if (target.element === 'a') continue;
            const before = [prior.rect, prior.box, ...prior.areas], after = [target.rect, target.box, ...target.areas];
            assert.equal(before.length, after.length);
            before.forEach((box, j) => { for (const dim of ['width', 'height']) assert.ok(Math.abs(box[dim] - after[j][dim]) <= 0.1); });
            report.nativeDimensionComparisons++;
        }
        inspect(row, false);
        assert.equal(row.interactions.scrolls.length, row.fixture === 'cem-workspace' ? 35 : 8);
        assert.equal(row.interactions.openStates.length, row.fixture === 'cem-workspace' ? 41 : 25);
        for (const activation of row.interactions.scrolls) {
            assert.equal(activation.requestedBeforeTapMs, 600);
            assert.ok(activation.elapsedBeforeTapMs >= 590, 'requested delay observed within 10ms timer tolerance');
            report.minimumElapsedBeforeTapMs = Math.min(report.minimumElapsedBeforeTapMs, activation.elapsedBeforeTapMs);
            report.activations++;
        }
        for (const state of row.interactions.openStates) { inspect(state, true); report.changedStates++; }
    }
}
assert.equal(seen.size, expected.size); assert.equal(report.changedStates, 5544);
assert.equal(report.initialProseCandidates, 252); assert.equal(report.changedProseCandidates, 8316);
const rawControl = await read('workspace-edit-diagnostic-raw-control/observations.json');
assert.equal(rawControl.length, 3);
assert.deepEqual(rawControl.map(row => row.density).sort(), ['compact', 'normal', 'super-compact']);
for (const row of rawControl) {
    assert.equal(row.outcome, 'passed'); assert.equal(row.hasTouch, false);
    assert.equal(row.touchCadence, undefined); assert.equal(row.interactions.touchCadence, undefined);
    assert.equal(row.interactions.input, 'native click');
    assert.ok(row.interactions.scrolls.every(activation => activation.requestedBeforeTapMs === undefined));
}
report.rawControlConditions = rawControl.length;
const manifest = await read('workspace-deliberate-touch-logs/retained-sha256.json');
assert.ok(Object.keys(manifest).length > 0);
for (const [path, expectedHash] of Object.entries(manifest)) {
    const hash = createHash('sha256'); for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(hash.digest('hex'), expectedHash, `retained evidence unchanged: ${path}`); report.retainedEvidenceFiles++;
}
await writeFile(resolve(root, 'workspace-deliberate-touch-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
