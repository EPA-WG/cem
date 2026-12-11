import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Paired demo-gap audit. Raw pointer failures, prose and popup geometry stay recorded.
const pointerOnly = process.argv.includes('--pointer-only');
const root = resolve(process.argv[2]?.startsWith('--') ? 'dist/reports' : process.argv[2] ?? 'dist/reports');
const read = async name => JSON.parse(await readFile(resolve(root, name), 'utf8'));
const key = (row, width) => JSON.stringify([row.browser, width, row.fixture, row.hasTouch, row.theme, row.colorScheme, row.density]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) for (const fixture of ['cem-workspace', 'cem-workspace-gallery'])
    for (const hasTouch of [false, true]) for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) expected.add(key({ browser, fixture, hasTouch, theme, colorScheme, density }, width));
const inventory = () => ({ candidates: 0, links: 0, nonLinks: 0 });
const report = { pointer: { conditions: 0, superCompact: 0, outcomes: {}, failures: [], changedStates: 0, unreturnedChangedStates: 0, initial: inventory(), changed: inventory() },
    keyboard: { conditions: 0, superCompact: 0, changedStates: 0, restoredControls: 0 }, retainedReports: 0, dimensionsCompared: 0, pairedChangedStates: 0, unpairedChangedStates: 0 };
const utility = ['Full examples and variation matrix', 'Property playground', 'Automated stories'];
const prose = ['cem-tree', 'cem-tabs', 'cem-media-preview'];
const identity = target => [target.tag, target.element, target.part, target.labels, target.legend, target.propertyGroup];
const dimensions = target => [target.rect, target.box, ...target.areas].map(({ width, height }) => ({ width, height }));
const compare = (before, after) => {
    assert.equal(after.targets.length, before.targets.length, 'target inventory retained');
    const proseCount = state => state.targets.filter(t => t.element === 'a' && prose.includes(t.name) && t.spacingConflicts.length).length;
    assert.equal(proseCount(after), proseCount(before), 'paired prose candidates remain recorded');
    for (const [i, target] of after.targets.entries()) {
        const old = before.targets[i];
        assert.deepEqual(identity(target), identity(old), 'semantic target order retained');
        assert.equal(target.zone, old.zone); assert.equal(target.guard, old.guard);
        if (target.element === 'a') continue;
        const a = dimensions(old), b = dimensions(target);
        assert.equal(a.length, b.length, 'associated label areas retained');
        for (let j = 0; j < a.length; j++) for (const d of ['width', 'height'])
            assert.ok(Math.abs(a[j][d] - b[j][d]) <= 0.1, `${target.tag} ${target.labels}: ${d} changed`);
        report.dimensionsCompared++;
    }
};
const measure = (state, totals) => {
    assert.ok(state.pageWidth <= state.viewport + 1);
    const targets = new Map(state.targets.map(t => [t.index, t]));
    const pairs = new Set();
    for (const target of state.targets) {
        if (target.element === 'a' && utility.includes(target.name)) {
            assert.equal(target.demoLinkGroup, true); assert.equal(target.spacingConflicts.length, 0, 'utility links have clear spacing');
        }
        if (!target.spacingConflicts.length) continue;
        for (const index of target.spacingConflicts) {
            const neighbor = targets.get(index); assert.ok(neighbor);
            if (target.element === 'a') {
                assert.ok(prose.includes(target.name) && prose.includes(neighbor.name));
                assert.equal(target.demoLinkGroup, false, 'prose stays prose');
            } else {
                assert.ok(/^(layout|appearance|dir|fit) popup open$/.test(state.state), 'no closed-state control conflicts');
                const option = t => t.tag === 'cem-select' && t.element === 'div';
                assert.ok(option(target) || option(neighbor), 'demo sibling gaps clear; remaining pairs involve popup options');
                const group = option(target) && option(neighbor) ? 'popupRowEdges' : 'popupBackgroundEdges';
                totals[group] = (totals[group] ?? 0) + 1;
                const pair = [target.index, index].sort((a, b) => a - b).join('/');
                if (!pairs.has(pair)) {
                    pairs.add(pair);
                    const name = group.replace('Edges', 'Pairs'); totals[name] = (totals[name] ?? 0) + 1;
                }
            }
        }
        totals.candidates++; totals[target.element === 'a' ? 'links' : 'nonLinks']++;
    }
};
for (const kind of pointerOnly ? ['pointer'] : ['pointer', 'spacing']) {
    const seen = new Set();
    for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
        const name = `workspace-gap-${kind}-${browser}-${width}`, rows = await read(`${name}/observations.json`);
        const failures = rows.filter(row => row.outcome === 'failed');
        const baseline = kind === 'pointer' ? await read(`workspace-pointer-${browser}-${width}/observations.json`) : [];
        const baselineByKey = new Map(baseline.map(row => [key(row, width), row]));
        assert.equal((await readFile(resolve(root, `workspace-gap-logs/${name}.exit`), 'utf8')).trim(), failures.length ? '1' : '0');
        for (const row of rows) {
            const id = key(row, width); assert.ok(expected.has(id) && !seen.has(id), `unexpected or duplicate configuration: ${id}`); seen.add(id);
            assert.equal(row.viewport, width); assert.equal(row.touchCadence, undefined, 'workspace pointer evidence keeps raw timing');
            const totals = kind === 'pointer' ? report.pointer : report.keyboard;
            totals.conditions++; if (row.density === 'super-compact') totals.superCompact++;
            if (kind === 'pointer') {
                assert.ok(['passed', 'failed'].includes(row.outcome));
                totals.outcomes[row.outcome] = (totals.outcomes[row.outcome] ?? 0) + 1;
                const before = baselineByKey.get(id); assert.ok(before); compare(before, row);
                measure(row, totals.initial);
                const expectedStates = row.fixture === 'cem-workspace' ? 41 : 25;
                if (row.outcome === 'failed') {
                    assert.ok(row.failure?.error && row.failure.events?.length, 'failed pointer condition retains original assertion and event trace');
                    totals.failures.push({ configuration: JSON.parse(id), error: row.failure.error });
                    totals.unreturnedChangedStates += expectedStates;
                } else {
                    assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
                    assert.equal(row.interactions.openStates.length, expectedStates);
                    for (const [i, state] of row.interactions.openStates.entries()) {
                        measure(state, totals.changed); totals.changedStates++;
                        const old = before.interactions?.openStates?.[i];
                        if (old) { assert.equal(state.state, old.state); compare(old, state); report.pairedChangedStates++; }
                        else report.unpairedChangedStates++;
                    }
                }
            } else {
                assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
                assert.equal(row.openStates.length, row.fixture === 'cem-workspace' ? 35 : 25);
                totals.restoredControls += row.restoration.controls; totals.changedStates += row.openStates.length;
                for (const state of [row, ...row.openStates]) {
                    assert.ok(state.pageWidth <= state.viewport + 1);
                    assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
                    assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
                }
            }
        }
    }
    assert.equal(seen.size, expected.size, 'every planned condition has evidence');
}
assert.equal(report.pointer.changedStates + report.pointer.unreturnedChangedStates, 11088);
if (!pointerOnly) assert.equal(report.keyboard.changedStates, 10080);
else delete report.keyboard;
const { sourceGroups } = await read('workspace-spacing-ownership.json');
for (const [fixture, groups] of Object.entries(sourceGroups)) {
    const html = await readFile(resolve(import.meta.dirname, '../../packages/cem-components/playgrounds', `${fixture}.html`), 'utf8');
    const paragraphs = [...html.matchAll(/<p\b([^>]*)>(.*?)<\/p>/gs)];
    for (const [kind, expected] of Object.entries(groups)) {
        const matches = paragraphs.filter(([, , body]) => JSON.stringify([...body.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)].map(m => ({ href: m[1], text: m[2] }))) === JSON.stringify(expected));
        assert.equal(matches.length, 1, 'link text, destination and order retained');
        assert.equal(matches[0][1].includes('demo-link-group'), kind === 'utility');
        if (kind === 'utility') assert.equal(matches[0][2].replace(/<a\b[^>]*>.*?<\/a>/g, '').trim(), '');
    }
    if (fixture === 'cem-workspace') assert.ok(html.includes('class="properties property-fields-host"'));
}
for (const [path, expectedHash] of Object.entries(await read('workspace-gap-logs/retained-sha256.json'))) {
    const hash = createHash('sha256'); for await (const chunk of createReadStream(path)) hash.update(chunk);
    assert.equal(hash.digest('hex'), expectedHash, `retained report unchanged: ${path}`); report.retainedReports++;
}
await writeFile(resolve(root, pointerOnly ? 'workspace-demo-spacing-pointer-verification.json' : 'workspace-demo-spacing-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
