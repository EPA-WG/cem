import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = resolve(process.argv[2] ?? 'dist/reports');
const read = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const key = row => JSON.stringify([row.browser, row.width, row.hasTouch, row.theme, row.colorScheme, row.density]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) for (const hasTouch of [false, true])
    for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, width, hasTouch, theme, colorScheme, density }));
const identity = t => JSON.stringify([t.tag, t.element, t.labels?.length ? t.labels : t.name]);
const pairs = state => {
    const targets = new Map(state.targets.map(t => [t.index, t])), result = new Map();
    const option = t => t.tag === 'cem-select' && t.element === 'div';
    for (const t of state.targets) for (const index of t.spacingConflicts) {
        const other = targets.get(index); assert.ok(other);
        if (!option(t) && !option(other)) continue;
        const kind = option(t) && option(other) ? 'canonical-rows' : 'popup-background';
        result.set(JSON.stringify([identity(t), identity(other)].sort()), kind);
    }
    return result;
};
const comparison = () => ({ states: 0, samePairSets: 0, before: { 'canonical-rows': 0, 'popup-background': 0 }, after: { 'canonical-rows': 0, 'popup-background': 0 } });
const compare = (before, after, totals) => {
    assert.equal(before.state, after.state); totals.states++;
    const a = pairs(before), b = pairs(after);
    if (JSON.stringify([...a.keys()].sort()) === JSON.stringify([...b.keys()].sort())) totals.samePairSets++;
    for (const kind of a.values()) totals.before[kind]++;
    for (const kind of b.values()) totals.after[kind]++;
};
const report = { conditions: 0, superCompact: 0, popupStates: 0, optionCenters: 0, overlapPoints: 0,
    pairs: {}, geometry: {}, activations: {}, escapes: 0, outsideDismissals: 0, unchangedEditors: 0,
    preGapToGap: comparison(), gapToDiagnostic: comparison(), retainedReports: 0 };
const inc = (obj, name) => { obj[name] = (obj[name] ?? 0) + 1; };
const validate = check => {
    assert.ok(check.selection && check.escape && check.outsideDismissal);
    assert.ok(check.options.length >= 2 && check.options.every(o => o.ownCenter && o.point.insideViewport), 'option owns visible center');
    assert.ok(check.clicks.some(e => e.trusted && e.option?.toLowerCase() === check.value), 'trusted input reaches intended option');
    assert.ok(['background overlap', 'option center'].includes(check.activationPoint.source));
    for (const pair of check.pairs) {
        assert.ok(['canonical-rows', 'popup-background'].includes(pair.kind));
        assert.equal(pair.geometry, pair.intersections.length ? 'area-overlap' : 'proximity-only');
        for (const point of pair.intersections) assert.ok(point.insideViewport && point.popupOwns, 'popup owns overlap point');
    }
};
const seen = new Set(); let calibration;
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const name = `workspace-popup-hit-${browser}-${width}`;
    assert.equal((await readFile(resolve(root, `workspace-popup-hit-logs/${name}.exit`), 'utf8')).trim(), '0');
    const previous = new Map((await read(`workspace-pointer-${browser}-${width}/observations.json`)).filter(r => r.fixture === 'cem-workspace').map(r => [key(r), r]));
    const gap = new Map((await read(`workspace-gap-pointer-${browser}-${width}/observations.json`)).filter(r => r.fixture === 'cem-workspace').map(r => [key(r), r]));
    for (const row of await read(`${name}/observations.json`)) {
        assert.equal(row.fixture, 'cem-workspace'); assert.equal(row.outcome, 'passed');
        assert.equal(row.touchCadence, undefined); assert.ok(expected.has(key(row)) && !seen.has(key(row))); seen.add(key(row));
        report.conditions++; if (row.density === 'super-compact') report.superCompact++;
        assert.equal(row.interactions.diagnostic, 'workspace-popup-hit-testing');
        assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
        assert.ok(row.interactions.editorUnchanged); report.unchangedEditors++;
        assert.equal(row.interactions.checks.length, 9); assert.equal(row.interactions.openStates.length, 9);
        const gapStates = gap.get(key(row)).interactions.openStates.filter(s => s.state.endsWith('popup open'));
        const oldStates = previous.get(key(row)).interactions?.openStates.filter(s => s.state.endsWith('popup open'));
        for (const [i, check] of row.interactions.checks.entries()) {
            validate(check); calibration ??= check;
            report.popupStates++; report.optionCenters += check.options.length; report.escapes++; report.outsideDismissals++;
            inc(report.activations, check.activationPoint.source);
            for (const pair of check.pairs) { inc(report.pairs, pair.kind); inc(report.geometry, `${pair.kind}/${pair.geometry}`); report.overlapPoints += pair.intersections.length; }
            const state = row.interactions.openStates[i];
            assert.equal(check.pairs.length, pairs(state).size, 'every raw popup pair sampled');
            compare(gapStates[i], state, report.gapToDiagnostic);
            if (oldStates) compare(oldStates[i], gapStates[i], report.preGapToGap);
        }
    }
}
assert.equal(seen.size, expected.size); assert.equal(report.popupStates, 1512);
assert.equal(report.gapToDiagnostic.samePairSets, report.gapToDiagnostic.states, 'diagnostic reproduces every retained post-gap popup pair set');
const badCenter = structuredClone(calibration); badCenter.options[0].ownCenter = false;
assert.throws(() => validate(badCenter), /option owns visible center/);
const badOverlap = structuredClone(calibration); badOverlap.pairs.push({ kind: 'popup-background', geometry: 'area-overlap', intersections: [{ insideViewport: true, popupOwns: false }] });
assert.throws(() => validate(badOverlap), /popup owns overlap point/);
const untrusted = structuredClone(calibration); untrusted.clicks.forEach(e => { e.trusted = false; });
assert.throws(() => validate(untrusted), /trusted input reaches intended option/);
report.negativeCalibration = { wrongCenterRejected: true, backgroundHitRejected: true, untrustedClickRejected: true };
for (const [path, expectedHash] of Object.entries(await read('workspace-popup-hit-logs/retained-sha256.json'))) {
    const hash = createHash('sha256'); for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(hash.digest('hex'), expectedHash, `retained evidence unchanged: ${path}`); report.retainedReports++;
}
await writeFile(resolve(root, 'workspace-popup-hit-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
