import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Offline source ownership review, not a repair, acceptance filter or new matrix.
const directory = resolve(process.argv[2] ?? 'dist/reports');
const root = resolve(import.meta.dirname, '../..');
const pages = ['cem-source-editor', 'cem-source-editor-gallery'];
const utility = ['Full examples and variation matrix', 'Property playground', 'Automated stories'];
const prose = ['cem-demo-element playground', 'components gallery'];
const controls = new Map([
    ...['label', 'aria-label', 'label slot', 'class', 'describedby', 'selection-start', 'selection-end', 'selection-request', 'Source content type', 'Source identity'].map(label => [label, ['cem-field', 'input']]),
    ['value', ['cem-textarea', 'textarea']],
    ...['readonly', 'disabled', 'hidden', 'selection-focus'].map(label => [label, ['cem-checkbox', 'input']]),
    ...['Color automatically', 'Plain source'].map(label => [label, ['cem-radio', 'input']]),
]);
const sourceGroups = {};
for (const fixture of pages) {
    const html = await readFile(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`), 'utf8');
    const paragraphs = [...html.matchAll(/<p\b[^>]*>(.*?)<\/p>/gs)].map(match => match[1]);
    const anchors = paragraph => [...paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(match => ({ href: match[1], text: match[2] }));
    const find = names => paragraphs.filter(paragraph => JSON.stringify(anchors(paragraph).map(a => a.text)) === JSON.stringify(names));
    assert.equal(find(utility).length, 1); assert.equal(find(prose).length, 1);
    const utilityText = find(utility)[0].replace(/<a\b[^>]*>.*?<\/a>/g, '').trim();
    assert.equal(utilityText.replace(/[·\s]/g, ''), '', 'utility paragraph contains only anchors and separators');
    assert.ok(find(prose)[0].startsWith('This shared code editor powers the '));
    assert.ok(find(prose)[0].endsWith(' for related controls.'));
    sourceGroups[fixture] = { utility: anchors(find(utility)[0]), prose: anchors(find(prose)[0]) };
}
const identity = target => target.labels?.length ? target.labels.join(' / ') : target.name;
const classify = (row, target) => {
    if (target.tag === 'cem-gallery-page' && target.element === 'a') {
        assert.equal(row.width, 320, 'retained link candidates are narrow-only');
        if (utility.includes(target.name)) return `${row.fixture}-utility-links`;
        if (prose.includes(target.name)) return `${row.fixture}-prose-links`;
    }
    if (row.fixture === 'cem-source-editor' && target.legend === undefined && target.labels?.length === 1) {
        assert.equal(row.density, 'super-compact');
        if (target.tag === 'cem-radio' && target.element === 'input' && target.propertyGroup === 'selection-direction'
            && target.name === 'selectionDirection' && ['none', 'backward'].includes(target.labels[0])) {
            assert.equal(row.browser, 'firefox'); assert.equal(row.width, 320);
            return 'property-selection-direction';
        }
        const expected = controls.get(target.labels[0]);
        if (expected && target.tag === expected[0] && target.element === expected[1] && target.propertyGroup === undefined)
            return 'property-siblings';
    }
    assert.fail(`Unknown candidate owner: ${row.fixture} ${JSON.stringify(target)}`);
};
const classifyPair = (row, from, to) => {
    const group = classify(row, from);
    assert.equal(classify(row, to), group, 'unknown cross-owner relationship');
    return group;
};
const inventory = () => ({ targets: 0, directedEdges: 0, pairs: 0, groups: {}, configurations: {}, namedPairs: {} });
const increment = (object, key, amount = 1) => { object[key] = (object[key] ?? 0) + amount; };
const report = { conditions: 0, changedStates: 0, outcomes: {}, initial: inventory(), changed: inventory(), sourceGroups };
const inspect = (row, state, result) => {
    const targets = new Map(state.targets.map(target => [target.index, target]));
    assert.equal(targets.size, state.targets.length);
    const pairs = new Set();
    for (const target of state.targets) {
        if (!target.spacingConflicts.length) continue;
        const group = classify(row, target);
        result.targets++;
        result.groups[group] ??= { targets: 0, directedEdges: 0, pairs: 0 };
        result.groups[group].targets++;
        increment(result.configurations, [group, row.browser, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/'));
        assert.equal(new Set(target.spacingConflicts).size, target.spacingConflicts.length);
        for (const index of target.spacingConflicts) {
            const neighbor = targets.get(index);
            assert.ok(neighbor && neighbor !== target);
            classifyPair(row, target, neighbor);
            result.directedEdges++; result.groups[group].directedEdges++;
            // Preserve directed edges to large neighbors that are not candidates.
            const pair = [target.index, index].sort((a, b) => a - b).join('/');
            if (!pairs.has(pair)) {
                pairs.add(pair); result.pairs++; result.groups[group].pairs++;
                increment(result.namedPairs, `${group}: ${[identity(target), identity(neighbor)].sort().join(' / ')}`);
            }
        }
    }
};
const key = row => [row.browser, row.fixture, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/');
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of pages) for (const width of [1280, 320]) for (const hasTouch of [false, true])
    for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));
const seen = new Set();
let calibration;
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const rows = JSON.parse(await readFile(resolve(directory, `editor-init-pointer-${browser}-${width}/observations.json`), 'utf8'));
    assert.equal(rows.length, 84);
    for (const row of rows) {
        assert.ok(expected.has(key(row)) && !seen.has(key(row))); seen.add(key(row)); report.conditions++; increment(report.outcomes, row.outcome);
        inspect(row, row, report.initial);
        for (const state of row.interactions.openStates) { report.changedStates++; inspect(row, state, report.changed); }
        if (!calibration && row.width === 320 && row.fixture === 'cem-source-editor') calibration = row;
    }
}
assert.equal(seen.size, expected.size); assert.deepEqual(report.outcomes, { passed: 336 });
assert.equal(report.changedStates, 5712);
assert.equal(report.initial.targets, 1400); assert.equal(report.changed.targets, 15064);
assert.equal(report.initial.pairs, 1190); assert.equal(report.changed.pairs, 11998);
const proseTarget = calibration.targets.find(target => target.name === 'components gallery');
const utilityTarget = calibration.targets.find(target => target.name === 'Property playground');
assert.throws(() => classify(calibration, { ...utilityTarget, name: 'Unknown link' }), /Unknown candidate owner/);
assert.throws(() => classifyPair(calibration, proseTarget, utilityTarget), /unknown cross-owner relationship/);
report.negativeCalibration = { unknownOwnerRejected: true, proseUtilityMergeRejected: true };
const output = resolve(directory, 'editor-spacing-ownership.json');
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ ...report, sourceGroups: undefined, initial: { ...report.initial, configurations: undefined, namedPairs: undefined },
    changed: { ...report.changed, configurations: undefined, namedPairs: undefined }, output }, null, 2));
