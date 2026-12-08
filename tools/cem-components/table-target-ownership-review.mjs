import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Evidence classification only. Never reclassify a raw interaction failure as a pass.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, process.argv[2] ?? 'dist/reports');
const output = resolve(root, process.argv[3] ?? 'dist/reports/table-target-ownership.json');
const json = async path => JSON.parse(await readFile(resolve(reports, path), 'utf8'));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const closed = new Map();
const accepted = new Map();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
    // Gallery baseline plus the latest property-page repair, in that order.
    for (const prefix of ['table-pointer', 'table-gap-pointer']) {
        for (const row of await json(`${prefix}-${browser}-${width}/observations.json`)) {
            assert.equal(row.outcome, 'passed');
            closed.set(key(row), row);
            accepted.set(key(row), row);
        }
    }
}
for (const width of [1280, 320]) for (const prefix of ['table-pointer-geometry', 'table-gap-geometry']) {
    for (const row of await json(`${prefix}-firefox-${width}/observations.json`)) {
        assert.equal(row.geometryOnly, true);
        closed.set(key(row), row);
    }
}
assert.equal(closed.size, 1008);
assert.equal(accepted.size, 924);

const links = new Map();
for (const name of ['table', 'sort-header', 'paginator']) for (const suffix of ['', '-gallery']) {
    const fixture = `cem-${name}${suffix}`;
    const source = await readFile(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`), 'utf8');
    const related = source.match(/Related:(?:<\/span>)?\s*([\s\S]*?)<\/p>/)?.[1];
    assert.ok(related, `${fixture}: explicit Related list`);
    const labels = [...related.matchAll(/<a href="[^"]+">([^<]+)<\/a>/g)].map(match => match[1]);
    assert.equal(labels.length, 3);
    links.set(fixture, new Set(labels));
}
const counts = { closed: {}, changed: {} };
const details = [];
const classify = (row, state, phase) => {
    for (const target of state.targets) {
        if (!target.spacingConflicts.length) continue;
        let category;
        if (target.element === 'a') {
            assert.equal(state.viewport, 320, 'link candidates are narrow-layout observations');
            category = links.get(row.fixture).has(target.name) ? 'related links' : 'utility links';
            if (category === 'utility links') assert.ok(['Full examples and variation matrix', 'Property playground', 'Automated stories'].includes(target.name));
        } else if (target.tag === 'cem-sort-header') {
            assert.equal(row.fixture, 'cem-sort-header-gallery');
            assert.equal(row.density, 'super-compact');
            category = 'authored sort-header rows';
        } else {
            assert.equal(target.tag, 'cem-paginator', 'demo fields/radios stay clear');
            assert.equal(row.density, 'super-compact');
            category = 'canonical paginator actions';
        }
        const bucket = `${row.fixture}: ${category}`;
        counts[phase][bucket] = (counts[phase][bucket] ?? 0) + 1;
        details.push({ condition: JSON.parse(key(row)), phase, state: state.state ?? 'closed', category,
            target: { name: target.name, legend: target.legend, rect: target.rect, radius: target.radius },
            conflicts: target.spacingConflicts.map(index => ({ name: state.targets[index].name, rect: state.targets[index].rect })) });
    }
};
for (const row of closed.values()) classify(row, row, 'closed');
for (const row of accepted.values()) for (const state of row.interactions.openStates) classify(row, state, 'changed');
const total = (phase, category) => Object.entries(counts[phase]).filter(([name]) => name.endsWith(category)).reduce((sum, [, count]) => sum + count, 0);
assert.equal(total('closed', 'authored sort-header rows'), 1120);
assert.equal(total('closed', 'canonical paginator actions'), 112);
assert.equal(total('closed', 'related links'), 1344);
assert.equal(total('closed', 'utility links'), 1512);
assert.equal(counts.changed['cem-paginator-gallery: canonical paginator actions'], 84);
const failures = [];
for (const width of [1280, 320]) {
    const failure = await json(`table-gap-pointer-firefox-${width}/failure.json`);
    assert.equal(failure.fixture, 'cem-paginator');
    assert.equal(failure.hasTouch, true);
    assert.match(failure.error, /Expected: "10"/);
    assert.match(failure.error, /Received: "25"/);
    failures.push({ width, error: failure.error });
}
const fresh = await json('table-ownership-geometry/observations.json');
assert.equal(fresh.length, 144);
assert.equal(new Set(fresh.map(key)).size, 144);
let unchangedNativeDimensions = 0;
for (const row of fresh) {
    assert.equal(row.geometryOnly, true);
    assert.equal(row.theme, 'light');
    assert.ok(row.pageWidth <= row.viewport + 1);
    const baseline = closed.get(key(row));
    assert.ok(baseline);
    assert.equal(row.targets.length, baseline.targets.length);
    for (const [index, target] of row.targets.entries()) {
        const prior = baseline.targets[index];
        assert.deepEqual([target.tag, target.name, target.labels, target.spacingConflicts],
            [prior.tag, prior.name, prior.labels, prior.spacingConflicts]);
        if (row.density !== 'super-compact' || target.element === 'a') continue;
        assert.ok(Math.abs(target.rect.width - prior.rect.width) <= 0.1);
        assert.ok(Math.abs(target.rect.height - prior.rect.height) <= 0.1);
        unchangedNativeDimensions++;
    }
}
const result = { freshGeometryConditions: fresh.length, unchangedNativeDimensions, closedConditions: closed.size, acceptedConditions: accepted.size, counts,
    limits: 'Geometry candidates, not conformance. Mixed baseline/current reports; no new interaction acceptance. Raw Firefox failures retained; keyboard evidence remains separate.',
    failures, details };
await mkdir(resolve(output, '..'), { recursive: true });
await writeFile(output, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ freshGeometryConditions: fresh.length, unchangedNativeDimensions, closedConditions: closed.size, acceptedConditions: accepted.size, counts, output }, null, 2));
