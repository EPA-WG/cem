import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, 'dist/reports');
const output = resolve(reports, 'field-surface-links-01');
const json = async name => JSON.parse(await readFile(resolve(reports, name), 'utf8'));
const { sources } = await json('field-surface-links-review-01/review.json');
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const normalize = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const anchors = html => [...html.matchAll(/<a\s+href="([^"]+)">([\s\S]*?)<\/a>/g)].map(([, href, text]) => [href, normalize(text)]);
const grouped = new Map();
let sourceLinks = 0, groups = 0;
for (const [fixture, paragraphs] of Object.entries(sources)) {
    const html = await readFile(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`), 'utf8');
    assert.deepEqual(anchors(html), paragraphs.flatMap(row => row.links.map(link => [link.href, link.name])), `${fixture}: all authored anchors retain destinations, labels and order`);
    grouped.set(fixture, new Set(paragraphs.flatMap(row => row.links.filter(link => link.category !== 'prose').map(link => link.name))));
    for (const row of paragraphs) {
        let expected = row.paragraph;
        if (row.links.every(link => link.category === 'utility')) {
            expected = expected.replace('<p>', '<p class="demo-link-group">').replaceAll(' · ', ' '); groups++;
        } else if (row.links.some(link => link.category === 'related')) {
            const match = expected.match(/^<p class="component-description">(.*?) Related choices: (.*?)\. (Use .*?)<\/p>$/s);
            assert.ok(match);
            expected = `<p class="component-description">${match[1]}</p>\n<p class="demo-link-group"><span>Related choices:</span> ${match[2].replaceAll(' · ', ' ')}</p>\n<p class="component-description">${match[3]}</p>`;
            groups++;
        }
        assert.ok(html.includes(expected), `${fixture}: approved grouping and prose preserved`);
        sourceLinks += row.links.length;
    }
}
assert.equal(sourceLinks, 87); assert.equal(groups, 29);
const baseline = new Map();
for (const prefix of ['pointer-full', 'dialog-boundary-final-pointer']) for (const browser of ['chromium', 'firefox']) for (const pointer of ['fine', 'coarse']) {
    for (const row of await json(`${prefix}-${browser}-${pointer}/observations.json`)) {
        assert.ok(!baseline.has(key(row))); baseline.set(key(row), row);
    }
}
assert.equal(baseline.size, 3696);
const exit = async name => Number((await readFile(resolve(output, `${name}.exit`), 'utf8')).trim());
// Source edits regenerate anonymous declaration tags. Public component tags and
// native element/name/label/part/order/density remain exact identity checks.
const stableTag = target => /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag)
    ? 'anonymous-declaration' : target.tag;
const identity = target => [stableTag(target), target.element, target.part, target.name, target.labels, target.legend, target.densityBoundary, target.zone, target.guard];
const report = { sourceLinks, groups, geometry: { conditions: 0, clearedGroupedCandidates: 0, proseCandidates: 0, canonicalCandidates: 0, nativeDimensions: 0, anonymousOwnerTagChanges: 0 },
    pointer: { conditions: 0, outcomes: {}, restoredLinkStates: 0, openStates: 0, openCanonicalCandidates: 0, openNativeDimensions: 0 }, spacing: { conditions: 0, byWidth: {}, restoredControls: 0 }, retainedFiles: 0 };
const compare = (prior, row, fixture, count = false) => {
    assert.ok(row.pageWidth <= row.viewport + 1);
    assert.equal(row.rootFontSize, prior.rootFontSize, `${fixture}: root sizing retained`);
    assert.equal(row.targets.length, prior.targets.length, `${fixture}: target count`);
    assert.equal(row.targets.filter(t => t.demoLinkGroup).length, grouped.get(fixture).size);
    for (const [index, target] of row.targets.entries()) {
        const before = prior.targets[index]; assert.deepEqual(identity(target), identity(before), `${fixture}: target order/identity/floors`);
        if (count && target.tag !== before.tag) report.geometry.anonymousOwnerTagChanges++;
        if (target.element === 'a' && grouped.get(fixture).has(target.name)) {
            assert.equal(target.demoLinkGroup, true); assert.deepEqual(target.spacingConflicts, []);
            if (count && before.spacingConflicts.length) report.geometry.clearedGroupedCandidates++;
        } else if (target.element === 'a') {
            assert.ok(target.spacingConflicts.every(peer => before.spacingConflicts.includes(peer)), `${fixture}: no new prose candidates`);
            if (count && target.spacingConflicts.length) report.geometry.proseCandidates++;
        } else {
            assert.deepEqual(target.spacingConflicts, before.spacingConflicts, `${fixture}: canonical findings preserved`);
            if (count && target.spacingConflicts.length) report.geometry.canonicalCandidates++;
            const oldAreas = [before.rect, before.box, ...before.areas], areas = [target.rect, target.box, ...target.areas];
            assert.equal(areas.length, oldAreas.length);
            for (const [i, area] of areas.entries()) for (const dimension of ['width', 'height'])
                assert.ok(Math.abs(area[dimension] - oldAreas[i][dimension]) <= 0.1, `${fixture} ${target.name}: native ${dimension} changed`);
            if (count) report.geometry.nativeDimensions++;
        }
    }
};
for (const mode of ['geometry', 'pointer']) {
    const seen = new Set();
    const expected = new Set([...baseline.values()].filter(row => mode === 'geometry' || row.theme === 'light').map(key));
    for (const family of ['field', 'surface']) for (const browser of ['chromium', 'firefox']) {
        const name = `${family}-links-${mode}-${browser}-01`, rows = await json(`${name}/observations.json`);
        const failures = rows.filter(row => row.outcome === 'failed');
        assert.equal(await exit(name), failures.length ? 1 : 0, 'saved outcomes must match process exit');
        for (const row of rows) {
            const id = key(row); assert.ok(expected.has(id) && !seen.has(id)); seen.add(id);
            assert.equal(row.geometryOnly, mode === 'geometry');
            const prior = baseline.get(id); compare(prior, row, row.fixture, mode === 'geometry');
            report[mode].conditions++;
            if (mode === 'geometry') assert.equal(row.outcome, 'passed');
            else {
                report.pointer.outcomes[row.outcome] = (report.pointer.outcomes[row.outcome] ?? 0) + 1;
                if (row.outcome === 'failed') { assert.ok(row.failure.error); continue; }
                assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
                compare(row, row.postInteraction, row.fixture); report.pointer.restoredLinkStates++;
                if (row.interactions.open) {
                    assert.ok(row.interactions.open.pageWidth <= row.interactions.open.viewport + 1);
                    assert.deepEqual(row.interactions.open.targets.map(t => [identity(t), t.spacingConflicts]), prior.interactions.open.targets.map(t => [identity(t), t.spacingConflicts]));
                    for (const [index, target] of row.interactions.open.targets.entries()) {
                        if (target.spacingConflicts.length) report.pointer.openCanonicalCandidates++;
                        const before = prior.interactions.open.targets[index];
                        const oldAreas = [before.rect, before.box, ...before.areas], areas = [target.rect, target.box, ...target.areas];
                        assert.equal(areas.length, oldAreas.length);
                        for (const [i, area] of areas.entries()) for (const dimension of ['width', 'height'])
                            assert.ok(Math.abs(area[dimension] - oldAreas[i][dimension]) <= 0.1, `${row.fixture}: popup native ${dimension} changed`);
                        report.pointer.openNativeDimensions++;
                    }
                    report.pointer.openStates++;
                }
            }
        }
    }
    assert.deepEqual(seen, expected);
}
assert.equal(report.geometry.clearedGroupedCandidates, 3276);
assert.equal(report.geometry.canonicalCandidates, 2744);
const spacingExpected = new Set([...baseline.values()].filter(row => row.theme === 'light' && (row.width === 1280 || /^cem-(dialog|tooltip)/.test(row.fixture))).map(key));
const spacingSeen = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) for (const pointer of ['fine', 'coarse']) {
    const name = `field-surface-links-spacing-${browser}-${width}-${pointer}-01`;
    assert.equal(await exit(name), 0);
    for (const row of await json(`${name}/observations.json`)) {
        const id = key(row); assert.ok(spacingExpected.has(id) && !spacingSeen.has(id)); spacingSeen.add(id);
        assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
        report.spacing.restoredControls += row.restoration.controls; report.spacing.conditions++;
        report.spacing.byWidth[width] = (report.spacing.byWidth[width] ?? 0) + 1;
        for (const state of [row, ...row.openStates]) {
            assert.ok(state.pageWidth <= state.viewport + 1);
            assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
            assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
        }
    }
}
assert.deepEqual(spacingSeen, spacingExpected);
for (const [path, hash] of Object.entries(await json('field-surface-links-review-01/retained-sha256.json'))) {
    if (path.startsWith('packages/cem-components/playgrounds/')) continue; // Intentionally edited demo sources.
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `retained evidence changed: ${path}`);
    report.retainedFiles++;
}
assert.equal(await exit('architecture'), 0);
assert.equal(await exit('ownership-overwrite-guard'), 1);
assert.match(await readFile(resolve(output, 'ownership-overwrite-guard.log'), 'utf8'), /EEXIST/);
await writeFile(resolve(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
