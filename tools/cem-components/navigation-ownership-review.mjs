import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

// Classify retained reports; never rewrite measurements or substitute input outcomes.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, process.argv[2] ?? 'dist/reports');
const output = resolve(root, process.argv[3] ?? 'dist/reports/navigation-ownership-01');
const retained = new Map();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
    const bytes = await readFile(path);
    retained.set(path, digest(bytes));
    return bytes.toString();
};
const json = async path => JSON.parse(await read(resolve(reports, path)));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const pages = ['nav', 'tabs', 'stepper', 'tree'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of pages)
    for (const width of [1280, 320]) for (const hasTouch of [false, true])
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
            for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.endsWith('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact'])
                    expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));

// Preserve failed/partial attempts separately, including superseded pilot diagnostics.
for (const entry of await readdir(reports, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('navigation-')) continue;
    for (const name of await readdir(resolve(reports, entry.name)))
        if (/failure.*\.json$/.test(name)) await read(resolve(reports, entry.name, name));
}
const load = async type => {
    const rows = new Map(), origins = new Map();
    for (const replacement of [false, true]) for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
        const path = `navigation-${replacement ? 'gap-' : ''}${type}-${browser}-${width}/observations.json`;
        const batch = await json(path);
        assert.equal(batch.length, replacement ? 168 : 336);
        assert.equal(new Set(batch.map(key)).size, batch.length);
        for (const row of batch) {
            assert.ok(expected.has(key(row)));
            assert.equal(rows.has(key(row)), replacement, `${path}: replacement must have a baseline`);
            if (replacement) assert.ok(!row.fixture.endsWith('-gallery'));
            if (type === 'pointer') {
                assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, false);
                assert.equal(row.interactions.input, row.hasTouch ? 'native emulated tap' : 'native click');
            }
            rows.set(key(row), row); origins.set(key(row), path);
        }
    }
    assert.deepEqual(new Set(rows.keys()), expected);
    return { rows, origins };
};
const pointer = await load('pointer'), spacing = await load('spacing');
const sources = {}, labels = new Map();
for (const fixture of pages) {
    const html = await read(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`));
    const paragraphs = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(match => match[0]).filter(p => p.includes('<a '));
    assert.equal(paragraphs.length, 2);
    const prose = paragraphs.find(p => p.startsWith('<p class="component-description">'));
    assert.ok(prose);
    const utility = paragraphs.find(p => p !== prose);
    assert.equal(utility.replace(/<a\b[^>]*>.*?<\/a>/g, '').replace(/<[^>]*>|[\s·]/g, ''), '');
    const links = new Map();
    for (const paragraph of paragraphs) for (const [, href, name] of paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)) {
        assert.ok(!links.has(name));
        links.set(name, { href, category: paragraph === prose ? 'sentence links' : 'utility links' });
    }
    sources[fixture] = paragraphs; labels.set(fixture, links);
}
for (const name of ['nav', 'tabs', 'tab', 'stepper', 'tree', 'tree-item'])
    await read(resolve(root, `packages/cem-components/src/components/cem-${name}/cem-${name}.xhtml`));
for (const name of ['index', 'cem-dimension', 'cem-coupling', 'cem-controls', 'cem-stroke'])
    await read(resolve(root, `packages/cem-theme/src/lib/tokens/${name}.md`));
await read(resolve(root, 'packages/cem-components/playgrounds/project-navigation.xhtml'));

const summary = { acceptedPointerConditions: pointer.rows.size, acceptedSpacingConditions: spacing.rows.size,
    closedCandidates: {}, changedCandidates: {}, byPage: {}, canonicalByLegend: {}, canonicalGeometry: {},
    pointerChangedStates: 0, spacingChangedStates: 0, restoredControls: 0, freshGeometryConditions: 0, unchangedNativeDimensions: 0 };
const details = [], dimensions = new Map();
const add = (counts, bucket) => { counts[bucket] = (counts[bucket] ?? 0) + 1; };
for (const row of pointer.rows.values()) {
    assert.equal(row.interactions.openStates.length, 1);
    summary.pointerChangedStates++;
    for (const [phase, state] of [['closed', row], ['changed', row.interactions.openStates[0]]]) {
        assert.ok(state.pageWidth <= state.viewport + 1);
        for (const target of state.targets) {
            if (!target.spacingConflicts.length) continue;
            let category;
            if (target.element === 'a') {
                assert.equal(row.width, 320);
                const link = labels.get(row.fixture).get(target.name);
                assert.ok(link, `unclassified link: ${row.fixture} ${target.name}`);
                category = link.category;
            } else {
                assert.equal(target.densityBoundary, 'super-compact');
                assert.equal(target.zone, '0px'); assert.equal(target.guard, '0px');
                assert.equal(target.element, 'button');
                assert.ok(['cem-tabs-gallery', 'cem-tree-gallery'].includes(row.fixture));
                assert.equal(target.tag, row.fixture.replace('-gallery', ''));
                assert.equal(target.part, target.tag === 'cem-tabs' ? 'tab' : 'node');
                category = target.tag === 'cem-tabs' ? 'canonical vertical tabs' : 'canonical condensed tree rows';
                if (target.tag === 'cem-tabs') for (const index of target.spacingConflicts) {
                    const peer = state.targets[index];
                    assert.equal(peer.tag, 'cem-tabs'); assert.equal(peer.part, 'tab');
                    assert.ok(Math.abs(peer.rect.x - target.rect.x) <= 0.1);
                    const gap = Math.abs(peer.rect.y - target.rect.y) - target.rect.height;
                    assert.ok(Math.abs(gap - parseFloat(row.rootFontSize) / 4) <= 0.1, 'vertical tabs retain the quarter-rem related gap');
                }
                // The raw index continues to identify the actual measured neighboring targets.
                if (phase === 'closed') {
                    add(summary.canonicalByLegend, `${row.fixture}: ${target.legend}`);
                    const values = dimensions.get(category) ?? [];
                    values.push({ height: target.rect.height, clearance: target.spacingClearance });
                    dimensions.set(category, values);
                }
            }
            add(summary[`${phase}Candidates`], category);
            if (phase === 'closed') add(summary.byPage, `${row.fixture}: ${category}`);
            details.push({ evidence: pointer.origins.get(key(row)), condition: JSON.parse(key(row)), phase, category, target,
                peers: target.spacingConflicts.map(index => state.targets[index]) });
        }
    }
}
const expectedCounts = { 'utility links': 2184, 'sentence links': 336, 'canonical vertical tabs': 392, 'canonical condensed tree rows': 3192 };
assert.deepEqual(summary.closedCandidates, expectedCounts);
assert.deepEqual(summary.changedCandidates, expectedCounts);
for (const [category, values] of dimensions) summary.canonicalGeometry[category] = Object.fromEntries(['height', 'clearance'].map(name =>
    [name, [Math.min(...values.map(value => value[name])), Math.max(...values.map(value => value[name]))]]));

for (const row of spacing.rows.values()) {
    assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
    summary.restoredControls += row.restoration.controls;
    assert.equal(row.openStates.length, 1); summary.spacingChangedStates++;
    for (const state of [row, ...row.openStates]) {
        assert.ok(state.pageWidth <= state.viewport + 1);
        assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
        assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
    }
}

assert.equal((await read(resolve(output, 'geometry.exit'))).trim(), '0');
const fresh = await json('navigation-ownership-geometry-01/observations.json');
const light = [...pointer.rows.values()].filter(row => row.theme === 'light');
assert.equal(fresh.length, 192); assert.deepEqual(new Set(fresh.map(key)), new Set(light.map(key)));
const stableTag = target => target.element === 'a' && ['Open canonical XHTML', 'Canonical XHTML'].includes(target.name)
    && /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag) ? 'anonymous-source-declaration' : target.tag;
const identity = target => [stableTag(target), target.element, target.part, target.name, target.labels, target.legend,
    target.densityBoundary, target.zone, target.guard, target.spacingConflicts];
for (const row of fresh) {
    assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, true);
    assert.ok(row.pageWidth <= row.viewport + 1);
    const prior = pointer.rows.get(key(row));
    assert.equal(row.targets.length, prior.targets.length);
    for (const [index, target] of row.targets.entries()) {
        const before = prior.targets[index];
        assert.deepEqual(identity(target), identity(before), `${row.fixture}: target identity/density/candidates changed`);
        if (target.element === 'a' || target.densityBoundary !== 'super-compact') continue;
        const oldAreas = [before.rect, before.box, ...before.areas], newAreas = [target.rect, target.box, ...target.areas];
        assert.equal(newAreas.length, oldAreas.length);
        for (const [area, rect] of newAreas.entries()) for (const dimension of ['width', 'height'])
            assert.ok(Math.abs(rect[dimension] - oldAreas[area][dimension]) <= 0.1, `${row.fixture}: changed super-compact ${dimension}`);
        summary.unchangedNativeDimensions++;
    }
    summary.freshGeometryConditions++;
}
for (const [path, hash] of retained) assert.equal(digest(await readFile(path)), hash, `Retained evidence changed: ${path}`);
await mkdir(output, { recursive: true });
await writeFile(resolve(output, 'review.json'), JSON.stringify({ summary, sources, details,
    limits: 'Retained accepted interaction matrices plus current closed Light geometry. No new all-theme interaction acceptance or canonical target exception. Raw failures and keyboard evidence stay separate.' }, null, 2) + '\n');
await writeFile(resolve(output, 'retained-sha256.json'), JSON.stringify(Object.fromEntries([...retained].map(([path, hash]) => [relative(root, path), hash])), null, 2) + '\n');
console.log(JSON.stringify({ summary, retainedFiles: retained.size, output }, null, 2));
