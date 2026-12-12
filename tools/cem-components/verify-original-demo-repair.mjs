import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { assertOriginalDemoLayout, assertOriginalDemoCandidates } from './original-demo-layout-probe.mjs';

const root = resolve(import.meta.dirname, '../..'), reports = resolve(root, 'dist/reports');
const output = resolve(reports, 'original-repair-01');
const json = async path => JSON.parse(await readFile(resolve(reports, path), 'utf8'));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const verification = await json('original-repair-01/verification.json');
assert.equal(verification.spacing.conditions, 672); assert.equal(verification.pointer.conditions, 672);
assert.deepEqual(verification.pointer.closedCandidates, { links: 210 });
const ownership = await json('original-ownership-01/review.json');
const summary = { spacingConditions: 672, pointer: verification.pointer.outcomes, nativeTargetComparisons: 0,
    approvedExternalWidths: [],
    changedFormLabelAreas: 0, demoGapGroups: 0, sourceUtilityLinks: 0,
    remainingProseObservations: 0, formConditions: 0, formOutcomes: {}, formSequences: 0,
    nativeSubmissions: 0, formFailures: [], historicalReports: verification.retainedFiles, retainedPilotFiles: 0 };
const sourceLinks = {};
for (const [fixture, owners] of Object.entries(ownership.sources)) {
    if (!Array.isArray(owners)) continue;
    const utility = owners.find(owner => owner.category === 'utility links');
    if (!utility) continue;
    sourceLinks[fixture] = [...utility.paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(([, href, name]) => [name, href]);
    summary.sourceUtilityLinks += sourceLinks[fixture].length;
}
assert.equal(summary.sourceUtilityLinks, 6);
const stableTag = target => /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag)
    && target.element === 'a' && /^(Open )?Canonical XHTML$/i.test(target.name) ? 'anonymous-source-declaration' : target.tag;
const identity = target => [stableTag(target), target.element, target.name, target.legend, target.labels, target.densityBoundary, target.zone, target.guard];
const groupCheck = row => {
    assertOriginalDemoLayout(row.demoLayout, row.fixture, row.density);
    for (const group of row.demoLayout) {
        if (group.kind === 'demo-link-group') assert.deepEqual(group.links, sourceLinks[row.fixture]);
        summary.demoGapGroups++;
    }
};
for (const browser of ['chromium', 'firefox']) {
    const baseline = new Map((await json(`pointer-original-final-${browser}-01/observations.json`)).map(row => [key(row), row]));
    const rows = await json(`pointer-original-repair-${browser}-01/observations.json`);
    for (const row of rows) {
        const prior = baseline.get(key(row)); assert.ok(prior); groupCheck(row); assertOriginalDemoCandidates(row);
        assert.deepEqual(row.targets.map(identity), prior.targets.map(identity));
        for (const [index, target] of row.targets.entries()) {
            const before = prior.targets[index];
            if (target.element !== 'a') {
                const external = row.fixture === 'cem-action-gallery' && target.legend === 'Native forms'
                    && target.name === 'Submit without validation' && target.element === 'button';
                for (const dimension of ['width', 'height']) if (Math.abs(target.rect[dimension] - before.rect[dimension]) > .1) {
                    assert.ok(external && row.width === 1280 && dimension === 'width', `${row.fixture}/${target.name}: unapproved native ${dimension} change`);
                    assert.ok(target.rect.width > 0 && target.rect.width < before.rect.width);
                    summary.approvedExternalWidths.push({ condition: JSON.parse(key(row)), before: before.rect.width, after: target.rect.width });
                }
                summary.nativeTargetComparisons++;
                const areasSame = target.areas.length === before.areas.length && target.areas.every((area, i) =>
                    ['width', 'height'].every(dimension => Math.abs(area[dimension] - before.areas[i][dimension]) <= .1));
                if (!areasSame) {
                    assert.equal(row.fixture, 'cem-action-gallery'); assert.equal(target.legend, 'Native forms');
                    if (external) {
                        assert.equal(row.width, 1280); assert.equal(target.areas.length, 1); assert.equal(before.areas.length, 1);
                        assert.ok(Math.abs(target.areas[0].height - before.areas[0].height) <= .1);
                    }
                    else { assert.equal(target.element, 'input'); assert.deepEqual(target.labels, ['Example title']); summary.changedFormLabelAreas++; }
                }
            }
            if (target.spacingConflicts.length) {
                assert.equal(target.element, 'a'); assert.equal(target.demoLinkGroup, false);
                const owner = ownership.sources[row.fixture].find(owner => owner.label === target.name);
                assert.equal(owner?.category, 'sentence links');
                assert.deepEqual(target.spacingConflicts, before.spacingConflicts);
                summary.remainingProseObservations++;
            }
        }
        for (const state of row.interactions?.openStates ?? []) assertOriginalDemoCandidates(state);
    }
    for (const pointer of ['fine', 'coarse']) for (const width of [320, 1280])
        for (const row of await json(`spacing-original-repair-${browser}-${pointer}-${width}-01/observations.json`)) groupCheck(row);

    const forms = await json(`original-native-form-${browser}-01/observations.json`);
    const expected = new Set(rows.filter(row => row.fixture === 'cem-action-gallery').map(key));
    assert.equal(forms.length, 84); assert.deepEqual(new Set(forms.map(key)), expected);
    const failed = forms.filter(row => row.outcome === 'failed');
    assert.equal((await readFile(resolve(output, `form-${browser}.exit`), 'utf8')).trim(), failed.length ? '1' : '0');
    for (const row of forms) {
        summary.formConditions++; summary.formOutcomes[row.outcome] = (summary.formOutcomes[row.outcome] ?? 0) + 1;
        if (row.outcome === 'failed') { assert.ok(row.failure.error); summary.formFailures.push({ condition: JSON.parse(key(row)), error: row.failure.error }); continue; }
        assert.equal(row.outcome, 'passed');
        assert.deepEqual(row.interactions.checks.map(check => check.textSpacing), [false, true]);
        for (const check of row.interactions.checks) {
            assert.equal(check.keyboardOrder, true); assert.equal(check.restoredValue, 'Initial title');
            assert.deepEqual(check.submitted, [{ title: 'Layout & spacing é', intent: 'save', hash: '' }, { title: '', intent: 'external', hash: '#gallery-form' }]);
            assert.ok(check.events.every(event => event.trusted));
            assert.deepEqual(check.events.map(event => event.type), ['reset', 'invalid', 'submit', 'submit', 'reset']);
            summary.formSequences++; summary.nativeSubmissions += check.submitted.length;
        }
        for (const state of row.interactions.openStates) assertOriginalDemoCandidates(state);
    }
}
assert.equal(summary.remainingProseObservations, 210);
for (const [path, hash] of Object.entries(await json('original-repair-01/pilot-failures-sha256.json'))) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `pilot evidence changed: ${path}`);
    summary.retainedPilotFiles++;
}
for (const name of ['package', 'declarative']) assert.equal((await readFile(resolve(output, `${name}.exit`), 'utf8')).trim(), '0');
summary.limits = 'Demo composition repair. Approved wide external-submitter widths are recorded separately; all other native control dimensions are preserved. The form label becomes a grid item, so its associated clickable area may change. Historical and pilot failures stay separate. No canonical target exception, physical input, OS text scaling or exhaustive gallery acceptance.';
await writeFile(resolve(output, 'repair-audit.json'), JSON.stringify(summary, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...summary, approvedExternalWidths: summary.approvedExternalWidths.length }, null, 2));
