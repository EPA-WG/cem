import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Keep all-theme geometry, representative interactions and historical failures distinct.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(reports, name), 'utf8'));
for (const name of ['geometry', 'pointer', ...[1280, 320].flatMap(width => ['fine', 'coarse'].map(pointer => `spacing-${width}-${pointer}`))])
    assert.equal((await readFile(resolve(reports, `navigation-links-01/${name}.exit`), 'utf8')).trim(), '0',
        `${name}: require successful runner completion, not just saved rows`);
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const stableTag = target => target.element === 'a' && ['Open canonical XHTML', 'Canonical XHTML'].includes(target.name)
    && /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag) ? 'anonymous-source-declaration' : target.tag;
const identity = target => [stableTag(target), target.element, target.part, target.name, target.labels, target.legend,
    target.densityBoundary, target.zone, target.guard];
const { sources } = await read('navigation-ownership-01/review.json');
const utilities = new Map();
const sourceLinks = paragraph => [...paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(([, href, name]) => ({ href, name }));
let utilitySourceLinks = 0;
for (const [fixture, paragraphs] of Object.entries(sources)) {
    const html = await readFile(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`), 'utf8');
    const current = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(match => match[0]).filter(p => p.includes('<a '));
    assert.equal(current.length, paragraphs.length);
    for (const [index, paragraph] of paragraphs.entries()) {
        assert.deepEqual(sourceLinks(current[index]), sourceLinks(paragraph), `${fixture}: link destinations, labels and order`);
        if (paragraph.includes('Full examples and variation matrix')) {
            assert.equal(current[index], paragraph.replace('<p>', '<p class="demo-link-group">').replaceAll(' · ', ' '));
            utilities.set(fixture, new Set(sourceLinks(paragraph).map(link => link.name)));
            utilitySourceLinks += sourceLinks(paragraph).length;
        } else assert.equal(current[index], paragraph, `${fixture}: sentence prose unchanged`);
    }
}
assert.equal(utilitySourceLinks, 26);

const baseline = new Map();
for (const replacement of [false, true]) for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const batch = await read(`navigation-${replacement ? 'gap-' : ''}pointer-${browser}-${width}/observations.json`);
    assert.equal(batch.length, replacement ? 168 : 336);
    assert.equal(new Set(batch.map(key)).size, batch.length);
    for (const row of batch) {
        assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, false);
        assert.equal(baseline.has(key(row)), replacement);
        if (replacement) assert.ok(!row.fixture.endsWith('-gallery'));
        baseline.set(key(row), row);
    }
}
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of Object.keys(sources))
    for (const width of [1280, 320]) for (const hasTouch of [false, true])
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
            for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.endsWith('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact'])
                    expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));
assert.equal(expected.size, 1344); assert.deepEqual(new Set(baseline.keys()), expected);
const light = new Set([...baseline.values()].filter(row => row.theme === 'light').map(key));
const counts = () => ({ states: 0, utilityCandidatesCleared: 0, retainedProseCandidates: 0, retainedCanonicalCandidates: 0, unchangedNativeDimensions: 0 });
const report = { utilitySourceLinks, geometry: counts(), pointerClosed: counts(), pointerChanged: counts(),
    spacingConditions: 0, spacingChangedStates: 0, restoredControls: 0, retainedFiles: 0 };
const compare = (before, after, fixture, bucket) => {
    assert.ok(after.pageWidth <= after.viewport + 1);
    assert.equal(after.targets.length, before.targets.length);
    const utility = target => target.element === 'a' && utilities.get(fixture).has(target.name);
    assert.equal(after.targets.filter(utility).length, utilities.get(fixture).size, `${fixture}: all utility links measured`);
    for (const [index, target] of after.targets.entries()) {
        const prior = before.targets[index];
        assert.deepEqual(identity(target), identity(prior), `${fixture}: identity/order/density/coupling retained`);
        if (utility(target)) {
            assert.equal(target.demoLinkGroup, true);
            assert.deepEqual(target.spacingConflicts, [], `${fixture}: utility spacing clear`);
            if (prior.spacingConflicts.length) bucket.utilityCandidatesCleared++;
        } else {
            assert.deepEqual(target.spacingConflicts, prior.spacingConflicts, `${fixture}: separate findings retained`);
            if (target.spacingConflicts.length) {
                if (target.element === 'a') bucket.retainedProseCandidates++;
                else {
                    assert.equal(target.densityBoundary, 'super-compact');
                    assert.ok(['cem-tabs', 'cem-tree'].includes(target.tag));
                    bucket.retainedCanonicalCandidates++;
                }
            }
        }
        if (target.element === 'a' || target.densityBoundary !== 'super-compact') continue;
        const oldAreas = [prior.rect, prior.box, ...prior.areas], newAreas = [target.rect, target.box, ...target.areas];
        assert.equal(newAreas.length, oldAreas.length);
        for (const [area, rect] of newAreas.entries()) for (const dimension of ['width', 'height'])
            assert.ok(Math.abs(rect[dimension] - oldAreas[area][dimension]) <= 0.1, `${fixture}: super-compact ${dimension} retained`);
        bucket.unchangedNativeDimensions++;
    }
    bucket.states++;
};
for (const mode of ['geometry', 'pointer']) {
    const rows = await read(`navigation-links-${mode}-01/observations.json`);
    const membership = mode === 'geometry' ? expected : light;
    assert.equal(rows.length, membership.size); assert.deepEqual(new Set(rows.map(key)), membership);
    for (const row of rows) {
        assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, mode === 'geometry');
        const prior = baseline.get(key(row));
        compare(prior, row, row.fixture, mode === 'geometry' ? report.geometry : report.pointerClosed);
        if (mode === 'pointer') {
            assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
            assert.equal(row.interactions.openStates.length, 1);
            assert.equal(prior.interactions.openStates.length, 1);
            assert.equal(row.interactions.openStates[0].state, prior.interactions.openStates[0].state);
            compare(prior.interactions.openStates[0], row.interactions.openStates[0], row.fixture, report.pointerChanged);
        }
    }
}
assert.equal(report.geometry.utilityCandidatesCleared, 2184);
assert.equal(report.geometry.retainedProseCandidates, 336);
assert.equal(report.geometry.retainedCanonicalCandidates, 3584);
for (const bucket of [report.pointerClosed, report.pointerChanged]) {
    assert.equal(bucket.states, 192); assert.equal(bucket.utilityCandidatesCleared, 312);
    assert.equal(bucket.retainedProseCandidates, 48); assert.equal(bucket.retainedCanonicalCandidates, 512);
}
const seen = new Set();
for (const width of [1280, 320]) for (const pointer of ['fine', 'coarse']) {
    const rows = await read(`navigation-links-spacing-${width}-${pointer}-01/observations.json`);
    assert.equal(rows.length, 48);
    for (const row of rows) {
        const id = key(row); assert.ok(light.has(id) && !seen.has(id)); seen.add(id);
        assert.equal(row.viewport, width); assert.equal(row.hasTouch, pointer === 'coarse');
        assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
        report.restoredControls += row.restoration.controls;
        assert.equal(row.openStates.length, 1); report.spacingChangedStates++;
        for (const state of [row, ...row.openStates]) {
            assert.ok(state.pageWidth <= state.viewport + 1);
            assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
            assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
        }
        report.spacingConditions++;
    }
}
assert.deepEqual(seen, light);
for (const [path, hash] of Object.entries(await read('navigation-links-01/retained-sha256.json'))) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `retained evidence unchanged: ${path}`);
    report.retainedFiles++;
}
await writeFile(resolve(reports, 'navigation-links-01/verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
