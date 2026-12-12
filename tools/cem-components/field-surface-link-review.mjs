import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';

// Ownership review of retained evidence only; never modify browser outcomes or UI.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, 'dist/reports');
const output = resolve(root, process.argv[2] ?? 'dist/reports/field-surface-links-review-01');
// The original classification is the repair's baseline. Require a fresh path.
await mkdir(output, { recursive: false });
const hashes = new Map();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
    const bytes = await readFile(path); hashes.set(path, digest(bytes)); return bytes.toString();
};
const families = {
    fields: ['field', 'text-field', 'textarea', 'checkbox', 'radio', 'switch', 'select', 'autocomplete'],
    surfaces: ['dialog', 'dialog-shell', 'tooltip']
};
const pages = names => names.flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width]);
const text = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const sources = {}, labels = new Map();
const sourceCounts = { utility: 0, related: 0, prose: 0 };
for (const fixture of pages(Object.values(families).flat())) {
    const html = await read(resolve(root, `packages/cem-components/playgrounds/${fixture}.html`));
    const paragraphs = [...html.matchAll(/<p\b[^>]*>[\s\S]*?<\/p>/g)].filter(match => /<a\b/.test(match[0]));
    const links = new Map();
    sources[fixture] = [];
    for (const match of paragraphs) {
        const paragraph = match[0];
        const description = paragraph.startsWith('<p class="component-description">');
        const relatedGroup = paragraph.startsWith('<p class="demo-link-group"><span>Related choices:</span>');
        const related = paragraph.match(/Related choices: ([\s\S]+?)\. Use /);
        if (related) {
            assert.ok(/^cem-(checkbox|radio|switch)(-gallery)?$/.test(fixture));
            assert.equal([...related[1].matchAll(/<a\b/g)].length, 2);
            assert.equal(text(related[1].replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, '')).replace(/[\s·]/g, ''), '');
        }
        if (relatedGroup) assert.ok(/^cem-(checkbox|radio|switch)(-gallery)?$/.test(fixture));
        if (!description) assert.equal(text(paragraph.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, '')).replace(/[\s·]/g, ''), relatedGroup ? 'Relatedchoices:' : '', 'navigation row must contain only its label, links and separators');
        const entries = [];
        for (const anchor of paragraph.matchAll(/<a\s+href="([^"]+)">([\s\S]*?)<\/a>/g)) {
            const name = text(anchor[2]);
            assert.ok(!links.has(name), `ambiguous authored link: ${fixture} ${name}`);
            const category = relatedGroup ? 'related' : !description ? 'utility' : related && related[1].includes(anchor[0]) ? 'related' : 'prose';
            const entry = { name, href: anchor[1], category };
            entries.push(entry); links.set(name, entry); sourceCounts[category]++;
        }
        assert.equal(entries.length, [...paragraph.matchAll(/<a\b/g)].length, 'unparsed authored anchor');
        sources[fixture].push({ line: html.slice(0, match.index).split('\n').length, paragraph, links: entries });
    }
    labels.set(fixture, links);
}
assert.deepEqual(sourceCounts, { utility: 45, related: 12, prose: 30 });
const summary = { sourcePages: labels.size, sourceLinks: sourceCounts, families: {}, byComponent: {}, byPage: {} };
const details = [];
for (const [family, names] of Object.entries(families)) {
    const prefix = family === 'fields' ? 'pointer-full' : 'dialog-boundary-final-pointer';
    const expected = new Set();
    for (const browser of ['chromium', 'firefox']) for (const fixture of pages(names))
        for (const width of [1280, 320]) for (const hasTouch of [false, true])
            for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
                for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.endsWith('dark') ? 'dark' : 'light'])
                    for (const density of ['normal', 'compact', 'super-compact'])
                        expected.add(key({ browser, fixture, width, hasTouch, theme, colorScheme, density }));
    const seen = new Set();
    const result = { conditions: 0, outcomes: {}, closedLinks: { utility: 0, related: 0, prose: 0 }, canonicalClosed: 0, canonicalOpen: 0, openStates: 0 };
    for (const browser of ['chromium', 'firefox']) for (const pointer of ['fine', 'coarse']) {
        const path = `${prefix}-${browser}-${pointer}/observations.json`;
        const rows = JSON.parse(await read(resolve(reports, path)));
        for (const row of rows) {
            assert.ok(expected.has(key(row)) && !seen.has(key(row)), `invalid/duplicate condition: ${key(row)}`);
            assert.equal(row.browser, browser); assert.equal(row.hasTouch, pointer === 'coarse');
            seen.add(key(row)); result.conditions++;
            result.outcomes[row.outcome] = (result.outcomes[row.outcome] ?? 0) + 1;
            if (row.outcome === 'failed') {
                assert.equal(family, 'fields'); assert.equal(row.fixture, 'cem-textarea');
                assert.equal(row.browser, 'chromium'); assert.equal(row.hasTouch, true); assert.equal(row.width, 320);
            }
            for (const target of row.targets.filter(target => target.spacingConflicts.length)) {
                if (target.element !== 'a') {
                    assert.equal(family, 'fields'); assert.equal(target.tag, 'cem-select');
                    result.canonicalClosed++; continue;
                }
                assert.equal(row.width, 320);
                const link = labels.get(row.fixture).get(target.name);
                assert.ok(link, `unclassified link candidate: ${row.fixture} ${target.name}`);
                result.closedLinks[link.category]++;
                for (const [map, name] of [[summary.byComponent, row.fixture.replace(/-gallery$/, '')], [summary.byPage, row.fixture]]) {
                    map[name] ??= { utility: 0, related: 0, prose: 0 };
                    map[name][link.category]++;
                }
                details.push({ evidence: path, condition: JSON.parse(key(row)), outcome: row.outcome,
                    link, target, peers: target.spacingConflicts.map(index => {
                        assert.ok(row.targets[index]); return row.targets[index];
                    }) });
            }
            const open = row.interactions?.open;
            if (open) {
                result.openStates++;
                for (const target of open.targets.filter(target => target.spacingConflicts.length)) {
                    assert.equal(family, 'fields'); assert.equal(target.tag, 'cem-select');
                    result.canonicalOpen++;
                }
            }
        }
    }
    assert.deepEqual(seen, expected);
    summary.families[family] = result;
}
assert.deepEqual(summary.families.fields, { conditions: 2688, outcomes: { passed: 2681, failed: 7 },
    closedLinks: { utility: 2016, related: 504, prose: 1008 }, canonicalClosed: 2744, canonicalOpen: 224, openStates: 672 });
assert.deepEqual(summary.families.surfaces, { conditions: 1008, outcomes: { passed: 1008 },
    closedLinks: { utility: 756, related: 0, prose: 0 }, canonicalClosed: 0, canonicalOpen: 0, openStates: 672 });

let failureFiles = 0;
for (const entry of await readdir(reports, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const name of await readdir(resolve(reports, entry.name))) if (/failure.*\.json$/.test(name)) {
        await read(resolve(reports, entry.name, name)); failureFiles++;
    }
}
for (const [path, hash] of hashes) assert.equal(digest(await readFile(path)), hash, `input changed: ${path}`);
summary.retention = { inputs: hashes.size, failureFiles };
await writeFile(resolve(output, 'review.json'), JSON.stringify({ summary, sources, details,
    limits: 'Historical closed-link ownership and retained open canonical findings only. No fresh geometry, browser acceptance, source repair or new canonical exception.' }, null, 2) + '\n');
await writeFile(resolve(output, 'retained-sha256.json'), JSON.stringify(Object.fromEntries([...hashes].map(([path, hash]) => [relative(root, path), hash])), null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
