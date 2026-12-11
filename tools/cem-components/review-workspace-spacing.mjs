import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Offline ownership inventory. Never removes candidates or reclassifies outcomes.
const directory = resolve(process.argv[2] ?? 'dist/reports');
const root = resolve(import.meta.dirname, '../..');
const pages = ['cem-workspace', 'cem-workspace-gallery'];
const utility = ['Full examples and variation matrix', 'Property playground', 'Automated stories'];
const prose = ['cem-tree', 'cem-tabs', 'cem-media-preview'];
const fields = ['label', 'navigation-label', 'editor-label', 'preview-label', 'tools-label', 'aria-label', 'class'];
const options = { layout: ['Workbench', 'Browser', 'Project'], appearance: ['Surface', 'Flush'], dir: ['ltr', 'rtl'], fit: ['Content', 'Fill'] };
const sourceGroups = {};
for (const fixture of pages) {
    const html = await readFile(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`), 'utf8');
    const paragraphs = [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs)].map(match => match[1]);
    const anchors = paragraph => [...paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(match => ({ href: match[1], text: match[2] }));
    const find = names => paragraphs.filter(p => JSON.stringify(anchors(p).map(a => a.text)) === JSON.stringify(names));
    assert.equal(find(utility).length, 1); assert.equal(find(prose).length, 1);
    assert.equal(find(utility)[0].replace(/<a\b[^>]*>.*?<\/a>/g, '').replace(/[·\s]/g, ''), '');
    assert.ok(find(prose)[0].includes('Compose ') && find(prose)[0].endsWith(' inside its named regions.'));
    sourceGroups[fixture] = { utility: anchors(find(utility)[0]), prose: anchors(find(prose)[0]) };
}
const classify = (row, state, target) => {
    if (target.tag === 'cem-gallery-page' && target.element === 'a') {
        assert.equal(row.width, 320);
        if (utility.includes(target.name)) return `${row.fixture}-utility`;
        if (prose.includes(target.name)) return `${row.fixture}-prose`;
    }
    if (row.fixture === 'cem-workspace' && target.legend === undefined && target.propertyGroup === undefined) {
        assert.equal(row.density, 'super-compact');
        if (target.tag === 'cem-field' && target.element === 'input' && target.labels?.length === 1 && fields.includes(target.labels[0])) return 'property-fields';
        const popup = state.state?.match(/^(layout|appearance|dir|fit) popup open$/)?.[1];
        if (popup) {
            if (target.tag === 'cem-select' && target.element === 'div' && options[popup].includes(target.name)) return 'popup-options';
            if (target.tag === 'cem-select' && target.element === 'button' && ['Surface▾', 'Content▾'].includes(target.name)) return 'property-select-trigger';
            if (target.tag === 'cem-checkbox' && target.element === 'input' && target.labels?.[0] === 'hidden') return 'property-hidden';
            if (target.tag === 'cem-workspace' && target.element === 'textarea' && target.labels?.[0] === 'Current file Original source') return 'projected-textarea';
        }
    }
    assert.fail(`Unknown candidate owner: ${JSON.stringify({ fixture: row.fixture, state: state.state, target })}`);
};
const relation = (a, b) => {
    if (a === b) return a;
    if ([a, b].includes('popup-options') && [a, b].some(g => ['property-fields', 'property-select-trigger', 'property-hidden', 'projected-textarea'].includes(g))) return 'popup-background-geometry';
    assert.fail(`Unknown cross-owner pair: ${a} / ${b}`);
};
const inventory = () => ({ targets: 0, directedEdges: 0, pairs: 0, owners: {}, relationships: {}, namedPairs: {}, configurations: {} });
const inc = (o, k) => { o[k] = (o[k] ?? 0) + 1; };
const report = { conditions: 0, changedStates: 0, unreturnedStates: 0, outcomes: {}, initial: inventory(), changed: inventory(), sourceGroups, hashes: {} };
const inspect = (row, state, total) => {
    const targets = new Map(state.targets.map(t => [t.index, t])); assert.equal(targets.size, state.targets.length);
    const seen = new Set();
    for (const t of state.targets) {
        if (!t.spacingConflicts.length) continue;
        const owner = classify(row, state, t); total.targets++; inc(total.owners, owner);
        inc(total.configurations, [owner, row.browser, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/'));
        assert.equal(new Set(t.spacingConflicts).size, t.spacingConflicts.length);
        for (const i of t.spacingConflicts) {
            const neighbor = targets.get(i); assert.ok(neighbor && neighbor !== t);
            const group = relation(owner, classify(row, state, neighbor)); total.directedEdges++;
            const pair = [t.index, i].sort((a, b) => a - b).join('/');
            if (!seen.has(pair)) {
                seen.add(pair); total.pairs++; inc(total.relationships, group);
                const identity = t => t.labels?.length ? t.labels.join(' / ') : t.name;
                inc(total.namedPairs, `${group}: ${[identity(t), identity(neighbor)].sort().join(' / ')}`);
            }
        }
    }
};
const key = r => [r.browser, r.fixture, r.width, r.hasTouch, r.theme, r.colorScheme, r.density].join('/');
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of pages) for (const width of [1280, 320]) for (const hasTouch of [false, true])
    for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));
const seen = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const path = resolve(directory, `workspace-pointer-${browser}-${width}/observations.json`), bytes = await readFile(path);
    const hash = data => createHash('sha256').update(data).digest('hex'); report.hashes[path] = hash(bytes);
    for (const row of JSON.parse(bytes)) {
        assert.ok(expected.has(key(row)) && !seen.has(key(row))); seen.add(key(row)); report.conditions++; inc(report.outcomes, row.outcome);
        inspect(row, row, report.initial);
        if (row.outcome === 'failed') { assert.ok(row.failure.error && row.failure.events.length); report.unreturnedStates += row.fixture === 'cem-workspace' ? 41 : 25; }
        else {
            assert.equal(row.outcome, 'passed'); assert.equal(row.interactions.openStates.length, row.fixture === 'cem-workspace' ? 41 : 25);
            for (const state of row.interactions.openStates) { report.changedStates++; inspect(row, state, report.changed); }
        }
    }
    assert.equal(hash(await readFile(path)), report.hashes[path]);
}
assert.equal(seen.size, expected.size); assert.deepEqual(report.outcomes, { passed: 257, failed: 79 });
assert.equal(report.changedStates, 8521); assert.equal(report.unreturnedStates, 2567);
assert.equal(report.initial.targets, 1302); assert.equal(report.changed.targets, 36116);
assert.throws(() => classify({ fixture: pages[0], width: 320, density: 'super-compact' }, {}, { tag: 'cem-gallery-page', element: 'a', name: 'Unknown' }), /Unknown candidate owner/);
assert.throws(() => relation(`${pages[0]}-utility`, `${pages[0]}-prose`), /Unknown cross-owner pair/);
assert.throws(() => relation('popup-options', `${pages[0]}-utility`), /Unknown cross-owner pair/);
report.negativeCalibration = { unknownOwner: true, proseUtilityMerge: true, unknownPopupNeighbor: true };
await writeFile(resolve(directory, 'workspace-spacing-ownership.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, hashes: undefined, sourceGroups: undefined, initial: { ...report.initial, configurations: undefined, namedPairs: undefined }, changed: { ...report.changed, configurations: undefined, namedPairs: undefined } }, null, 2));
