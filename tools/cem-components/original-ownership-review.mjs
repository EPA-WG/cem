import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { originalSpacingFixtures as pages } from './text-spacing-interactions.mjs';

// Ownership classification of retained evidence, not a target-size exemption.
const root = resolve(import.meta.dirname, '../..'), reports = resolve(root, 'dist/reports');
const output = resolve(root, process.argv[2] ?? 'dist/reports/original-ownership-01');
const hashes = new Map(), digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => { const bytes = await readFile(path); hashes.set(path, digest(bytes)); return bytes.toString(); };
const json = async path => JSON.parse(await read(resolve(reports, path)));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const expected = new Set();
for (const browser of ['chromium', 'firefox']) for (const fixture of pages)
    for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light'])
            for (const density of ['normal', 'compact', 'super-compact']) for (const hasTouch of [false, true])
                for (const width of [320, 1280]) expected.add(key({ browser, fixture, theme, colorScheme, density, hasTouch, width }));
const rows = new Map(), spacing = new Set(), sources = {}, linkOwners = new Map();
const candidateLabels = {
    'cem-bundle': ['Action properties', 'Select properties'],
    'cem-action-gallery': ['cem-menu-item'],
    'cem-icon-button-gallery': ['Automated stories'],
    'cem-menu-item-gallery': ['cem-action', 'cem-icon-button', 'Automated stories'],
};
for (const fixture of pages) {
    const html = await read(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`));
    const paragraphs = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(match => match[0]);
    sources[fixture] = [];
    for (const label of candidateLabels[fixture]) {
        const matches = paragraphs.flatMap(paragraph => [...paragraph.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)]
            .filter(match => match[2].replace(/<[^>]*>/g, '') === label).map(match => ({ paragraph, href: match[1] })));
        assert.equal(matches.length, 1, `${fixture}: ambiguous source link ${label}`);
        const { paragraph, href } = matches[0];
        const category = paragraph.startsWith('<p class="component-description">') ? 'sentence links' : 'utility links';
        if (category === 'utility links') assert.equal(paragraph.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, '').replace(/<[^>]*>|[\s·]/g, ''), '');
        const owner = { label, href, category, paragraph };
        linkOwners.set(`${fixture}:${label}`, owner); sources[fixture].push(owner);
    }
    if (fixture === 'cem-action-gallery') {
        const form = html.match(/<form id="gallery-form"[\s\S]*?<\/form>/)?.[0];
        assert.ok(form?.includes('<label>Example title <input name="title"'));
        assert.ok(form.includes('<cem-action type="reset">Reset</cem-action>'));
        assert.ok(form.includes('<cem-action type="button">Non-submitting command</cem-action>'));
        assert.ok(!form.includes('class='), 'review changed native form composition');
        sources.nativeForm = form;
    }
}
for (const file of ['packages/cem-components/demo.css', 'packages/cem-components/demo-links.css',
    'packages/cem-components/src/components/cem-action/cem-action.xhtml',
    'packages/cem-components/src/components/cem-menu-item/cem-menu-item.xhtml',
    ...['index', 'cem-dimension', 'cem-coupling'].map(name => `packages/cem-theme/src/lib/tokens/${name}.md`)]) await read(resolve(root, file));
for (const browser of ['chromium', 'firefox']) {
    for (const row of await json(`pointer-original-final-${browser}-01/observations.json`)) {
        assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, false);
        assert.ok(expected.has(key(row)) && !rows.has(key(row))); rows.set(key(row), row);
    }
    for (const pointer of ['fine', 'coarse']) for (const width of [320, 1280])
        for (const row of await json(`spacing-original-final-${browser}-${pointer}-${width}-01/observations.json`)) {
            assert.ok(expected.has(key(row)) && !spacing.has(key(row))); spacing.add(key(row));
            assert.equal(row.restoration.changed, 0); assert.deepEqual(row.restoration.differences, []);
        }
}
assert.deepEqual(new Set(rows.keys()), expected); assert.deepEqual(spacing, expected);
const summary = { pointerConditions: rows.size, spacingConditions: spacing.size, changedStates: 0,
    closed: {}, changed: {}, byPage: {}, nestedMenuStates: 0, freshGeometryConditions: 0,
    unchangedNativeDimensions: 0, historicalReports: 0 };
const details = [], formGeometry = [];
const add = (counts, name) => { counts[name] = (counts[name] ?? 0) + 1; };
for (const row of rows.values()) {
    summary.changedStates += row.interactions.openStates.length;
    for (const [phase, state] of [['closed', row], ...row.interactions.openStates.map(state => ['changed', state])]) {
        if (row.fixture === 'cem-menu-item-gallery' && ['first submenu', 'nested submenu'].includes(state.state)) {
            const menu = state.targets.filter(target => target.legend === 'Open submenu selection');
            assert.ok(menu.some(target => target.name === (state.state === 'first submenu' ? 'More' : 'Deep command')));
            assert.ok(menu.every(target => target.spacingConflicts.length === 0)); summary.nestedMenuStates++;
        }
        for (const target of state.targets) {
            if (!target.spacingConflicts.length) continue;
            assert.equal(row.width, 320);
            const peers = target.spacingConflicts.map(index => state.targets[index]);
            let category;
            if (target.element === 'a') {
                const owner = linkOwners.get(`${row.fixture}:${target.name}`);
                assert.ok(owner, `unknown link: ${row.fixture}/${target.name}`); category = owner.category;
                assert.ok(peers.every(peer => peer.element === 'a' && !peer.legend));
                const sourceNames = [...owner.paragraph.matchAll(/<a href="[^"]+">([\s\S]*?)<\/a>/g)]
                    .map(match => match[1].replace(/<[^>]*>/g, ''));
                assert.ok(peers.every(peer => sourceNames.includes(peer.name)), 'link peer must share the reviewed source paragraph');
            } else {
                category = 'demo native-form adjacency';
                assert.equal(row.fixture, 'cem-action-gallery'); assert.equal(target.legend, 'Native forms');
                assert.equal(target.tag, 'cem-action'); assert.equal(target.element, 'button');
                assert.ok(['Reset', 'Non-submitting command'].includes(target.name));
                assert.equal(target.densityBoundary, 'super-compact');
                assert.equal(target.zone, '0px'); assert.equal(target.guard, '0px');
                assert.equal(peers.length, 1); assert.equal(peers[0].element, 'input');
                assert.equal(peers[0].name, 'title'); assert.equal(peers[0].legend, 'Native forms');
                assert.deepEqual(peers[0].labels, ['Example title']);
                if (phase === 'closed') formGeometry.push({ height: target.rect.height, clearance: target.spacingClearance,
                    inputGap: target.rect.y - peers[0].rect.y - peers[0].rect.height });
            }
            add(summary[phase], category);
            if (phase === 'closed') add(summary.byPage, `${row.fixture}: ${category}`);
            details.push({ condition: JSON.parse(key(row)), phase, state: state.state, category, target, peers });
        }
    }
}
assert.deepEqual(summary.closed, { 'utility links': 336, 'sentence links': 210, 'demo native-form adjacency': 56 });
assert.deepEqual(summary.changed, { 'utility links': 1008, 'sentence links': 630, 'demo native-form adjacency': 168 });
assert.equal(summary.changedStates, 1848); assert.equal(summary.nestedMenuStates, 336);
summary.formGeometry = Object.fromEntries(['height', 'clearance', 'inputGap'].map(name => [name,
    [Math.min(...formGeometry.map(row => row[name])), Math.max(...formGeometry.map(row => row[name]))]]));
// Fresh Light geometry checks identities and candidates. No new interaction pass.
const stable = target => /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag)
    && target.element === 'a' && /^(Open )?Canonical XHTML$/i.test(target.name) ? 'anonymous-source-declaration' : target.tag;
const identity = target => [stable(target), target.element, target.name, target.legend, target.labels,
    target.densityBoundary, target.zone, target.guard, target.spacingConflicts];
const freshSeen = new Set();
for (const browser of ['chromium', 'firefox']) {
    assert.equal((await read(resolve(output, `geometry-${browser}.exit`))).trim(), '0');
    const batch = await json(`original-ownership-geometry-${browser}-01/observations.json`);
    assert.equal(batch.length, 48);
    for (const row of batch) {
        assert.equal(row.outcome, 'passed'); assert.equal(row.geometryOnly, true); assert.equal(row.theme, 'light');
        assert.ok(!freshSeen.has(key(row))); freshSeen.add(key(row));
        const baseline = rows.get(key(row)); assert.ok(baseline);
        assert.deepEqual(row.targets.map(identity), baseline.targets.map(identity));
        assert.ok(row.pageWidth <= row.viewport + 1);
        for (const [index, target] of row.targets.entries()) if (target.element !== 'a' && target.densityBoundary === 'super-compact') {
            const previous = baseline.targets[index]; assert.equal(target.areas.length, previous.areas.length);
            for (const dimension of ['width', 'height']) {
                assert.ok(Math.abs(target.rect[dimension] - previous.rect[dimension]) <= .1);
                target.areas.forEach((area, i) => assert.ok(Math.abs(area[dimension] - previous.areas[i][dimension]) <= .1));
            }
            summary.unchangedNativeDimensions++;
        }
        summary.freshGeometryConditions++;
    }
}
assert.deepEqual(freshSeen, new Set([...rows.values()].filter(row => row.theme === 'light').map(key)));
for (const [path, hash] of Object.entries(JSON.parse(await read(resolve(output, 'historical-sha256.json'))))) {
    assert.equal(digest(await readFile(resolve(root, path))), hash, `historical report changed: ${path}`); summary.historicalReports++;
}
for (const [path, hash] of hashes) assert.equal(digest(await readFile(path)), hash, `input changed during review: ${path}`);
await writeFile(resolve(output, 'review.json'), JSON.stringify({ summary, sources, details,
    limits: 'Retained interaction classification plus current closed Light geometry. No new interaction run, target exception, canonical change, physical-input acceptance or exhaustive popup hit test.' }, null, 2) + '\n', { flag: 'wx' });
await writeFile(resolve(output, 'inputs-sha256.json'), JSON.stringify(Object.fromEntries([...hashes].map(([path, hash]) => [relative(root, path), hash])), null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(summary, null, 2));
