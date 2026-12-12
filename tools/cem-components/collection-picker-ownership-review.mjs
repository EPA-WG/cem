import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

// Classify retained evidence without altering measurements or interaction outcomes.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, process.argv[2] ?? 'dist/reports');
const output = resolve(root, process.argv[3] ?? 'dist/reports/collection-picker-ownership-01');
const retained = new Map();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
    const bytes = await readFile(path);
    retained.set(path, digest(bytes));
    return bytes.toString();
};
const json = async name => JSON.parse(await read(resolve(reports, name)));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
// Anonymous source-view declarations receive a fresh generated tag on each load.
const stableTag = target => target.element === 'a' && ['Open canonical XHTML', 'Canonical XHTML'].includes(target.name)
    && /^cem-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(target.tag) ? 'anonymous-source-declaration' : target.tag;
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const families = { collection: ['fieldset', 'list', 'suggestions'], picker: ['datepicker', 'timepicker', 'slider'] };
const summary = {}, details = [], sources = {};

// Keep even failed/partial historical attempts separate from the accepted inventory.
for (const directory of await readdir(reports, { withFileTypes: true })) {
    if (!directory.isDirectory() || !/^(collection-|picker-|choice-geometry-)/.test(directory.name)) continue;
    for (const name of await readdir(resolve(reports, directory.name))) {
        if (/failure.*\.json$/.test(name)) await read(resolve(reports, directory.name, name));
    }
}

for (const [family, names] of Object.entries(families)) {
    const pages = names.flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);
    const rows = new Map(), origins = new Map();
    const load = async (path, replacement = false) => {
        const batch = await json(path);
        assert.equal(new Set(batch.map(key)).size, batch.length, `${path}: duplicate conditions`);
        for (const row of batch) {
            assert.equal(row.outcome, 'passed', `${path}: only accepted outcomes enter this inventory`);
            assert.ok(!row.geometryOnly);
            assert.ok(pages.includes(row.fixture));
            assert.equal(rows.has(key(row)), replacement, `${path}: unexpected duplicate or missing baseline`);
            rows.set(key(row), row);
            origins.set(key(row), path);
        }
    };
    for (const browser of ['chromium', 'firefox']) {
        if (family === 'collection') {
            const checkpoint = await json(`collection-wrap-pointer-${browser}/fine-checkpoint.json`);
            assert.equal(checkpoint.conditions, 252);
            assert.equal(checkpoint.allPassed, true);
            await load(`collection-wrap-pointer-${browser}/observations.json`);
            for (const width of [1280, 320]) await load(`collection-wrap-pointer-${browser}-coarse-${width}/observations.json`);
            await load(`choice-geometry-pointer-${browser}/observations.json`, true);
        } else {
            await load(`picker-pointer-${browser}/observations.json`);
            await load(`picker-gap-pointer-${browser}/observations.json`, true);
        }
    }
    // Require the exact planned membership, not just an aggregate count.
    const expected = new Set();
    for (const browser of ['chromium', 'firefox']) for (const fixture of pages)
        for (const width of [1280, 320]) for (const hasTouch of [false, true])
            for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.endsWith('dark') ? 'dark' : 'light'])
                for (const density of ['normal', 'compact', 'super-compact'])
                    expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));
    assert.deepEqual(new Set(rows.keys()), expected);
    assert.equal(rows.size, 1008);

    const labels = new Map();
    for (const fixture of pages) {
        const source = await read(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`));
        const paragraphs = [...source.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].map(match => match[0]).filter(p => p.includes('<a '));
        assert.equal(paragraphs.length, 2, `${fixture}: review changed link composition`);
        const prose = paragraphs.find(p => p.includes('class="component-description"') || p.startsWith('<p>Suggestions attach to'));
        assert.ok(prose, `${fixture}: manually reviewed explanatory prose`);
        const links = new Map();
        sources[fixture] = paragraphs;
        for (const paragraph of paragraphs) for (const [, href, name] of paragraph.matchAll(/<a href="([^"]+)">([^<]+)<\/a>/g)) {
            assert.ok(!links.has(name), `${fixture}: ambiguous link label`);
            links.set(name, { href, category: paragraph === prose ? 'sentence links' : 'utility links' });
        }
        const utility = paragraphs.find(p => p !== prose);
        assert.equal(utility.replace(/<a\b[^>]*>.*?<\/a>/g, '').replace(/<[^>]*>|[\s·]/g, ''), '',
            `${fixture}: utility row must not be silently reclassified from prose`);
        labels.set(fixture, links);
    }

    const counts = {}, openRows = [], thumbs = [];
    for (const row of rows.values()) {
        const states = [['closed', row], ...(row.interactions.openStates ?? []).map(state => ['open', state])];
        for (const [phase, state] of states) for (const target of state.targets) {
            if (!target.spacingConflicts.length) continue;
            let category;
            if (target.element === 'a') {
                assert.equal(phase, 'closed');
                assert.equal(row.width, 320);
                const link = labels.get(row.fixture).get(target.name);
                assert.ok(link, `${row.fixture}: unclassified link ${target.name}`);
                category = link.category;
            } else {
                assert.equal(phase, 'open', 'closed demo controls must remain clear');
                assert.equal(row.density, 'super-compact');
                assert.equal(target.tag, family === 'collection' ? 'cem-select' : 'cem-timepicker');
                category = 'canonical option rows';
                openRows.push({ height: target.rect.height, clearance: target.spacingClearance });
            }
            const bucket = `${row.fixture}: ${category}`;
            counts[bucket] = (counts[bucket] ?? 0) + 1;
            details.push({ family, evidence: origins.get(key(row)), condition: JSON.parse(key(row)), phase, category, target,
                peers: target.spacingConflicts.map(index => ({ name: state.targets[index].name, rect: state.targets[index].rect })) });
        }
        for (const check of row.interactions.checks ?? []) if (check.rangeThumb) {
            assert.equal(check.received.trusted, true);
            thumbs.push({ condition: JSON.parse(key(row)), density: row.density, ...check });
        }
    }

    const fresh = await json(`${family}-ownership-geometry-01/observations.json`);
    const light = [...rows.values()].filter(row => row.theme === 'light');
    assert.deepEqual(new Set(fresh.map(key)), new Set(light.map(key)));
    assert.equal(fresh.length, 144);
    let unchangedNativeDimensions = 0;
    for (const row of fresh) {
        assert.equal(row.geometryOnly, true);
        assert.equal(row.outcome, 'passed');
        assert.ok(row.pageWidth <= row.viewport + 1);
        const baseline = rows.get(key(row));
        assert.equal(row.targets.length, baseline.targets.length, `${row.fixture}: target inventory changed`);
        for (const [index, target] of row.targets.entries()) {
            const prior = baseline.targets[index];
            assert.deepEqual([stableTag(target), target.name, target.labels, target.spacingConflicts],
                [stableTag(prior), prior.name, prior.labels, prior.spacingConflicts], `${row.fixture}: target identity or candidates changed`);
            if (row.density !== 'super-compact' || target.element === 'a') continue;
            assert.ok(Math.abs(target.rect.width - prior.rect.width) <= 0.1, `${row.fixture}: changed native width`);
            assert.ok(Math.abs(target.rect.height - prior.rect.height) <= 0.1, `${row.fixture}: changed native height`);
            unchangedNativeDimensions++;
        }
    }
    const sum = category => Object.entries(counts).filter(([bucket]) => bucket.endsWith(category)).reduce((total, [, count]) => total + count, 0);
    assert.equal(sum('sentence links'), family === 'collection' ? 672 : 840);
    assert.equal(sum('utility links'), family === 'collection' ? 1344 : 1512);
    assert.equal(openRows.length, family === 'collection' ? 224 : 560);
    assert.equal(thumbs.length, family === 'collection' ? 0 : 504);
    summary[family] = { acceptedConditions: rows.size, freshGeometryConditions: fresh.length, unchangedNativeDimensions, counts,
        canonicalRows: { count: openRows.length, height: [Math.min(...openRows.map(r => r.height)), Math.max(...openRows.map(r => r.height))],
            clearance: [Math.min(...openRows.map(r => r.clearance)), Math.max(...openRows.map(r => r.clearance))] },
        thumbHits: thumbs.length, thumbSizesByDensity: Object.fromEntries(['normal', 'compact', 'super-compact'].map(density =>
            [density, [...new Set(thumbs.filter(t => t.density === density).map(t => t.rangeThumb.size))]])) };
}

for (const [path, hash] of retained) assert.equal(digest(await readFile(path)), hash, `Retained evidence changed: ${path}`);
await mkdir(output, { recursive: true });
await writeFile(resolve(output, 'review.json'), JSON.stringify({ summary, sources, details,
    limits: 'Classification of retained accepted matrices plus current closed Light geometry; no new interaction acceptance. Raw failures, keyboard and deliberate-touch evidence remain separate. Native thumbs require separate adjacency and physical-drag acceptance.' }, null, 2) + '\n');
await writeFile(resolve(output, 'retained-sha256.json'), JSON.stringify(Object.fromEntries([...retained].map(([path, hash]) => [relative(root, path), hash])), null, 2) + '\n');
console.log(JSON.stringify({ summary, retainedFiles: retained.size, output }, null, 2));
