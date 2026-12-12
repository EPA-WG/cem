import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Compare the approved demo-only link repair with retained, separately owned evidence.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(reports, name), 'utf8'));
for (const name of ['collection-pointer', 'picker-pointer', 'spacing-1280', 'spacing-320'])
    assert.equal((await readFile(resolve(reports, `collection-picker-links-01/${name}.exit`), 'utf8')).trim(), '0',
        `${name}: require successful runner completion, not only saved observations`);
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const families = { collection: ['fieldset', 'list', 'suggestions'], picker: ['datepicker', 'timepicker', 'slider'] };
const stableTag = target => target.element === 'a' && ['Open canonical XHTML', 'Canonical XHTML'].includes(target.name)
    && /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag) ? 'anonymous-source-declaration' : target.tag;
const identity = target => [stableTag(target), target.element, target.part, target.name, target.labels, target.legend];
const dimensions = target => [target.rect, target.box, ...target.areas].map(({ width, height }) => ({ width, height }));
const { sources } = await read('collection-picker-ownership-01/review.json');
const utilityNames = new Map();
const links = paragraph => [...paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(([, href, name]) => ({ href, name }));
for (const [fixture, paragraphs] of Object.entries(sources)) {
    const html = await readFile(resolve(root, 'packages/cem-components/playgrounds', `${fixture}.html`), 'utf8');
    const current = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(match => match[0]).filter(p => p.includes('<a '));
    assert.equal(current.length, paragraphs.length);
    for (const [index, paragraph] of paragraphs.entries()) {
        const utility = paragraph.includes('Full examples and variation matrix') || paragraph.includes('Suggestions property playground and source');
        assert.deepEqual(links(current[index]), links(paragraph), `${fixture}: link text, destinations and order retained`);
        if (utility) {
            assert.ok(current[index].startsWith('<p class="demo-link-group">'));
            assert.equal(current[index].replace(/<a\b[^>]*>.*?<\/a>/g, '').replace(/<[^>]*>|\s/g, ''), '', 'decorative separators removed');
            utilityNames.set(fixture, new Set(links(paragraph).map(link => link.name)));
        } else assert.equal(current[index], paragraph, `${fixture}: prose preserved byte-for-byte`);
    }
}

const report = { pointerConditions: 0, spacingConditions: 0, utilityCandidatesCleared: 0, retainedProseCandidates: 0,
    retainedCanonicalRowCandidates: 0, closedNativeDimensionsCompared: 0, openNativeDimensionsCompared: 0,
    trustedThumbHits: 0, pointerOpenStates: 0, spacingOpenStates: 0, restoredControls: 0, retainedFiles: 0 };
const expectedAll = new Set();
const compare = (before, after, density, phase) => {
    assert.equal(after.targets.length, before.targets.length, 'target inventory retained');
    for (const [index, target] of after.targets.entries()) {
        const prior = before.targets[index];
        assert.deepEqual(identity(target), identity(prior), 'target identity and order retained');
        assert.equal(target.zone, prior.zone); assert.equal(target.guard, prior.guard);
        if (density !== 'super-compact' || target.element === 'a') continue;
        const oldDimensions = dimensions(prior), newDimensions = dimensions(target);
        assert.equal(newDimensions.length, oldDimensions.length, 'associated label areas retained');
        for (const [area, size] of newDimensions.entries()) for (const dimension of ['width', 'height'])
            assert.ok(Math.abs(size[dimension] - oldDimensions[area][dimension]) <= 0.1,
                `${target.tag} ${target.name}: ${phase} ${dimension} changed`);
        report[`${phase}NativeDimensionsCompared`]++;
    }
};
for (const [family, names] of Object.entries(families)) {
    const baseline = new Map();
    for (const browser of ['chromium', 'firefox']) {
        const files = family === 'collection'
            ? [`collection-wrap-pointer-${browser}/observations.json`, ...[1280, 320].map(width => `collection-wrap-pointer-${browser}-coarse-${width}/observations.json`), `choice-geometry-pointer-${browser}/observations.json`]
            : [`picker-pointer-${browser}/observations.json`, `picker-gap-pointer-${browser}/observations.json`];
        for (const file of files) for (const row of await read(file)) {
            assert.equal(row.outcome, 'passed'); baseline.set(key(row), row);
        }
    }
    const expected = new Set();
    for (const browser of ['chromium', 'firefox']) for (const name of names) for (const suffix of ['', '-gallery'])
        for (const width of [1280, 320]) for (const hasTouch of [false, true])
            for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
                for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
                    for (const density of ['normal', 'compact', 'super-compact'])
                        expected.add(key({ browser, fixture: `cem-${name}${suffix}`, width, hasTouch, theme, colorScheme, density }));
    assert.deepEqual(new Set(baseline.keys()), expected);
    for (const id of expected) expectedAll.add(id);
    const rows = await read(`${family}-links-pointer-01/observations.json`);
    assert.equal(rows.length, expected.size); assert.deepEqual(new Set(rows.map(key)), expected);
    for (const row of rows) {
        assert.equal(row.outcome, 'passed', 'raw pointer assertions must pass, not be replaced by keyboard evidence');
        assert.equal(row.geometryOnly, false);
        assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
        const before = baseline.get(key(row));
        compare(before, row, row.density, 'closed');
        assert.ok(row.pageWidth <= row.viewport + 1);
        const utility = target => target.element === 'a' && utilityNames.get(row.fixture).has(target.name);
        const candidates = state => state.targets.filter(target => target.spacingConflicts.length);
        for (const target of row.targets.filter(utility)) {
            assert.equal(target.demoLinkGroup, true);
            assert.equal(target.spacingConflicts.length, 0, 'utility links have clear spacing');
        }
        report.utilityCandidatesCleared += candidates(before).filter(utility).length;
        const prose = state => candidates(state).filter(target => !utility(target));
        assert.ok(prose(row).every(target => target.element === 'a'), 'no closed non-link conflicts');
        assert.deepEqual(prose(row).map(identity), prose(before).map(identity), 'prose findings preserved separately');
        report.retainedProseCandidates += prose(row).length;
        assert.equal(row.interactions.openStates.length, before.interactions.openStates.length);
        for (const [index, state] of row.interactions.openStates.entries()) {
            const prior = before.interactions.openStates[index];
            assert.equal(state.state, prior.state);
            compare(prior, state, row.density, 'open');
            assert.ok(state.pageWidth <= state.viewport + 1);
            assert.deepEqual(candidates(state).map(identity), candidates(prior).map(identity), 'canonical row findings retained');
            report.retainedCanonicalRowCandidates += candidates(state).length;
            report.pointerOpenStates++;
        }
        const thumbs = checks => checks.filter(check => check.rangeThumb);
        const oldThumbs = thumbs(before.interactions.checks), newThumbs = thumbs(row.interactions.checks);
        assert.equal(newThumbs.length, oldThumbs.length);
        for (const [index, thumb] of newThumbs.entries()) {
            assert.equal(thumb.received.trusted, true);
            assert.equal(thumb.rangeThumb.size, oldThumbs[index].rangeThumb.size);
            report.trustedThumbHits++;
        }
        report.pointerConditions++;
    }
}
const seen = new Set();
for (const width of [1280, 320]) for (const row of await read(`collection-picker-links-spacing-${width}-01/observations.json`)) {
    const id = key(row); assert.ok(expectedAll.has(id) && !seen.has(id), `unexpected or duplicate spacing condition: ${id}`); seen.add(id);
    assert.equal(row.viewport, width);
    assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
    report.restoredControls += row.restoration.controls;
    report.spacingOpenStates += row.openStates.length;
    for (const state of [row, ...row.openStates]) {
        assert.ok(state.pageWidth <= state.viewport + 1);
        assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
        assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
    }
    report.spacingConditions++;
}
assert.deepEqual(seen, expectedAll);
assert.equal(report.pointerConditions, 2016); assert.equal(report.spacingConditions, 2016);
assert.equal(report.utilityCandidatesCleared, 2856);
assert.equal(report.retainedProseCandidates, 1512);
assert.equal(report.retainedCanonicalRowCandidates, 784);
assert.equal(report.trustedThumbHits, 504);
for (const [path, hash] of Object.entries(await read('collection-picker-links-01/retained-sha256.json'))) {
    assert.equal(createHash('sha256').update(await readFile(resolve(root, path))).digest('hex'), hash, `raw evidence unchanged: ${path}`);
    report.retainedFiles++;
}
await writeFile(resolve(reports, 'collection-picker-links-01/verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
