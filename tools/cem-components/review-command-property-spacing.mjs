import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Offline ownership review of the retained matrix, not an acceptance filter.
const directory = resolve(process.argv[2] ?? 'dist/reports');
const output = resolve(process.argv[3] ?? `${directory}/command-properties-spacing-ownership.json`);
const owners = {
    'action-icon-row': { fixture: 'cem-action', tag: 'cem-action', element: 'button', names: ['Add item', 'Play preview'] },
    'icon-alignment-grid': { fixture: 'cem-icon-button', tag: 'cem-icon-button', element: 'button', names: ['row: start', 'row: center', 'row: end'] },
    'icon-rtl-grid': { fixture: 'cem-icon-button', tag: 'cem-icon-button', element: 'button', names: ['RTL: start', 'RTL: end'] },
    'icon-utility-links': { fixture: 'cem-icon-button', tag: 'cem-gallery-page', element: 'a', names: ['Full examples and variation matrix', 'Automated stories'] },
    'menu-utility-links': { fixture: 'cem-menu-item', tag: 'cem-gallery-page', element: 'a', names: ['Full examples and variation matrix', 'Automated stories'] },
};
const classify = (fixture, target) => {
    const matches = Object.entries(owners).filter(([, owner]) => owner.fixture === fixture
        && owner.tag === target.tag && owner.element === target.element && owner.names.includes(target.name));
    assert.equal(matches.length, 1, `Unclassified/ambiguous candidate: ${fixture} ${target.tag} ${target.name}`);
    return matches[0][0];
};
const inventory = () => ({ targets: 0, pairs: 0, owners: {}, configurations: {}, pairNames: {} });
const report = { conditions: 0, outcomes: {}, changedStates: 0, closed: inventory(), changed: inventory() };
const increment = (object, key) => { object[key] = (object[key] ?? 0) + 1; };
const inspect = (row, state, result) => {
    const targets = new Map(state.targets.map(target => [target.index, target]));
    for (const target of state.targets) {
        if (!target.spacingConflicts.length) continue;
        const owner = classify(row.fixture, target);
        result.targets++;
        increment(result.owners, owner);
        increment(result.configurations, `${owner}/${row.browser}/${row.width}/${row.hasTouch ? 'coarse' : 'fine'}/${row.theme}/${row.colorScheme}/${row.density}`);
        for (const index of target.spacingConflicts) {
            const neighbor = targets.get(index);
            assert.ok(neighbor, 'Conflict must refer to a recorded target');
            assert.equal(classify(row.fixture, neighbor), owner, 'Cross-owner pair requires separate review');
            assert.ok(neighbor.spacingConflicts.includes(target.index), 'Conflict pair must be symmetric');
            if (target.index < index) {
                result.pairs++;
                increment(result.pairNames, `${owner}: ${target.name} / ${neighbor.name}`);
            }
        }
    }
};
const configurations = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    const rows = JSON.parse(await readFile(`${directory}/command-properties-pointer-${browser}-${width}/observations.json`, 'utf8'));
    assert.equal(rows.length, 126, 'Review requires the complete browser/width batch');
    for (const row of rows) {
        const key = [row.browser, row.fixture, row.width, row.hasTouch, row.theme, row.colorScheme, row.density].join('/');
        assert.ok(!configurations.has(key), `Duplicate condition: ${key}`);
        configurations.add(key);
        report.conditions++;
        increment(report.outcomes, row.outcome);
        inspect(row, row, report.closed);
        for (const state of row.interactions?.openStates ?? []) {
            report.changedStates++;
            inspect(row, state, report.changed);
        }
    }
}
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ conditions: report.conditions, outcomes: report.outcomes,
    changedStates: report.changedStates, closed: report.closed.owners, changed: report.changed.owners,
    closedPairs: report.closed.pairs, changedPairs: report.changed.pairs, output }, null, 2));
