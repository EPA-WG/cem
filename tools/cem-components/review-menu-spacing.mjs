import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Offline ownership inventory, never an acceptance filter or a geometry repair.
const directory = resolve(process.argv[2] ?? 'dist/reports');
const witnesses = JSON.parse(await readFile(`${directory}/menu-layer-ownership/observations.json`, 'utf8'));
const witnessKey = row => [row.browser, row.fixture, row.width, row.hasTouch].join('/');
const witnessMap = new Map(witnesses.map(row => [witnessKey(row), row]));
assert.equal(witnesses.length, 16); assert.equal(witnessMap.size, 16);
const hitEvidence = { states: 0, directedEdges: 0, popupCentersHitSelf: 0, backgroundCentersCovered: 0 };
for (const row of witnesses) for (const state of row.states) {
    hitEvidence.states++;
    for (const pair of state.pairs) {
        const from = state.owners.find(owner => owner.index === pair.from), to = state.owners.find(owner => owner.index === pair.to);
        assert.ok(from && to && from.popup !== to.popup);
        assert.ok(from.centerInViewport);
        hitEvidence.directedEdges++;
        if (from.popup) { assert.ok(from.centerHitsSelf); hitEvidence.popupCentersHitSelf++; }
        else { assert.ok(!from.centerHitsSelf && from.hitOwner?.popup); hitEvidence.backgroundCentersCovered++; }
    }
}
assert.equal(hitEvidence.states, 128); assert.equal(hitEvidence.directedEdges, 128);
const utilityNames = {
    'cem-menu': ['Full examples and variation matrix', 'English and Hebrew menus with command log', 'Automated stories'],
    'cem-menu-gallery': ['Property playground', 'Automated stories'],
};
const id = target => JSON.stringify([target.tag, target.element, target.name, target.labels ?? []]);
const inventory = () => ({ targets: 0, directedEdges: 0, pairs: 0, groups: {}, configurations: {}, namedPairs: {} });
const report = { conditions: 0, outcomes: {}, changedStates: 0, closed: inventory(), changed: inventory(), layerWitnesses: witnesses.length, hitEvidence };
const increment = (object, key) => { object[key] = (object[key] ?? 0) + 1; };
const inspect = (row, state, result, stateIndex) => {
    const targets = new Map(state.targets.map(target => [target.index, target]));
    assert.equal(targets.size, state.targets.length);
    const pairs = new Set();
    let witness;
    if (row.fixture.startsWith('cem-menu-keynav') && state.targets.some(target => target.spacingConflicts.length)) {
        assert.equal(row.density, 'super-compact');
        assert.ok(stateIndex >= 0, 'navigation candidates require open-state evidence');
        witness = witnessMap.get(witnessKey(row))?.states[stateIndex];
        assert.ok(witness, 'Candidate needs a browser/profile/width/direction witness');
        assert.equal(witness.state, state.state);
        assert.deepEqual(witness.targets.map(id), state.targets.map(id), 'Same measured target identities and order across themes');
        assert.ok(state.panels.length > 0, 'Candidate needs an open popup');
    }
    const classify = target => {
        if (row.fixture === 'cem-menu' && target.tag === 'cem-field' && target.element === 'input'
            && target.labels.length === 1 && ['aria-label', 'class'].includes(target.labels[0])) return 'property-fields';
        if (utilityNames[row.fixture]?.includes(target.name) && target.tag === 'cem-gallery-page' && target.element === 'a')
            return `${row.fixture}-utility-links`;
        if (witness && target.tag === 'cem-menu-item' && target.element === 'button') return 'popup-background';
        assert.fail(`Unclassified candidate ${row.fixture}: ${id(target)}`);
    };
    for (const target of state.targets) {
        if (!target.spacingConflicts.length) continue;
        const group = classify(target);
        result.targets++; increment(result.groups, group);
        increment(result.configurations, [group, row.browser, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/'));
        assert.equal(new Set(target.spacingConflicts).size, target.spacingConflicts.length);
        for (const index of target.spacingConflicts) {
            const neighbor = targets.get(index);
            assert.ok(neighbor && neighbor !== target, 'Valid distinct neighbor');
            assert.equal(classify(neighbor), group, 'Unknown cross-owner relationship');
            result.directedEdges++;
            if (group === 'popup-background') {
                const a = witness.owners.find(owner => owner.index === target.index), b = witness.owners.find(owner => owner.index === index);
                assert.ok(a && b && a.popup !== b.popup, 'Candidate crosses popup/background layers');
                assert.notEqual(a.menuIndex, b.menuIndex, 'Candidate must not be within one menu owner');
            }
            // A large neighbor need not itself be a candidate. Preserve one-way
            // edges; count each unordered pair once rather than demanding symmetry.
            const key = [target.index, index].sort((a, b) => a - b).join('/');
            if (!pairs.has(key)) {
                pairs.add(key); result.pairs++;
                increment(result.namedPairs, `${group}: ${target.labels?.join(',') || target.name} / ${neighbor.labels?.join(',') || neighbor.name}`);
            }
        }
    }
};
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of ['cem-menu', 'cem-menu-gallery', 'cem-menu-keynav', 'cem-menu-keynav-rtl'])
    for (const width of [1280, 320]) for (const hasTouch of [false, true])
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
            for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact'])
                    expected.add([browser, fixture, width, hasTouch, theme, colorScheme, density].join('/'));
const seen = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const rows = JSON.parse(await readFile(`${directory}/menu-pointer-full-${browser}-${width}/observations.json`, 'utf8'));
    assert.equal(rows.length, 168);
    for (const row of rows) {
        const key = [row.browser, row.fixture, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/');
        assert.ok(expected.has(key) && !seen.has(key), 'Unique expected configuration'); seen.add(key); report.conditions++; increment(report.outcomes, row.outcome);
        inspect(row, row, report.closed, -1);
        for (const [index, state] of (row.interactions?.openStates ?? []).entries()) {
            report.changedStates++; inspect(row, state, report.changed, index);
        }
    }
}
assert.equal(seen.size, expected.size); assert.deepEqual(report.outcomes, { passed: 672 });
assert.equal(report.changedStates, 6552); assert.equal(report.conditions, 672); assert.equal(report.closed.targets, 448); assert.equal(report.changed.targets, 7252);
const output = resolve(directory, 'menu-spacing-ownership.json');
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ conditions: report.conditions, outcomes: report.outcomes, changedStates: report.changedStates,
    closed: { ...report.closed, configurations: undefined, namedPairs: undefined },
    changed: { ...report.changed, configurations: undefined, namedPairs: undefined }, output }, null, 2));
