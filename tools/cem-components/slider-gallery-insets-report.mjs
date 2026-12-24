// Verify that both layouts were observed for every requested profile. The
// collector keeps per-row failures even when later interactions succeed.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const [headless, chromiumPage, firefoxPage, firefoxText] = process.argv.slice(2);
const demoDensity = process.argv.includes('--demo-density');
const profiles = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'].flatMap(theme =>
    (theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']).flatMap(scheme =>
        ['normal', 'compact', 'super-compact'].map(density => ({ theme, scheme, density }))));
const counts = () => ({ observations: 0, linkPieces: 0, activations: 0, focus: 0, menus: 0, priceSequences: 0,
    minLabelGap: Infinity, minResetGap: Infinity });
const summary = { original: counts(), reduced: counts(), shorterTitle: 0, tallerTitle: 0,
    added: 0, retained: 0, originalOnly: 0, failures: [] };
const read = async (directory, file) => JSON.parse(await readFile(join(directory, file + '.json'), 'utf8'));

function verifyBoundary(row) {
    const { boundary, density, root, kind } = row;
    assert.deepEqual(boundary.densities, ['super-compact', 'normal', density], kind);
    assert.deepEqual(boundary.header, ['0px', '0px'], kind);
    assert.deepEqual(boundary.content, ['3rem', '0.5rem'], kind);
    assert.equal(boundary.coarse, row.pointer === 'touch', kind);
    assert.equal(boundary.precise, row.pointer !== 'touch', kind);
    const zone = density === 'super-compact' ? 0 : density === 'compact' && boundary.precise ? 1.5 : 3;
    const expected = zone ? [zone + 'rem', '0.5rem'] : ['0px', '0px'];
    assert.deepEqual(boundary.targets, Array(4).fill(expected), kind);
    // The native checkbox uses its label for the full target. Include both
    // shared-track range envelopes and the split tracks after activation.
    const boxes = [row.label, ...row.controls.slice(1).map(c => c.box), ...(row.split?.controls ?? [])];
    assert.ok(boxes.every(box => Math.min(box.width, box.height) + .1 >= zone * root), kind + ' ' + density);
}

function audit(rows, kind, width, pointer) {
    assert.equal(rows.length, profiles.length * 2, kind);
    const root = kind.endsWith('double') || kind === 'firefox-text-narrow' ? 32 : 16;
    for (const [i, profile] of profiles.entries()) {
        const [before, after] = rows.slice(2 * i, 2 * i + 2);
        for (const [reduced, row] of [[false, before], [true, after]]) {
            const { theme, scheme, density } = row;
            assert.deepEqual({ theme, scheme, density }, profile);
            assert.equal(row.reduced, reduced);
            assert.equal(row.pointer, pointer);
            assert.equal(row.kind, kind);
            assert.equal(row.width, width);
            assert.equal(row.root, root);
            assert.equal(Boolean(row.boundary), demoDensity, 'Use --demo-density for the nested demo evidence only');
            const counts = reduced ? summary.reduced : summary.original;
            if (demoDensity) {
                verifyBoundary(row);
                const sizes = counts.densityChecks ??= {};
                const key = density === 'compact' ? (row.boundary.precise ? 'compactFine' : 'compactTouch') : density;
                sizes[key] = (sizes[key] ?? 0) + 1;
            }
            counts.observations++;
            counts.linkPieces += row.links.reduce((sum, link) => sum + link.pieces.length, 0);
            counts.activations += row.clicks?.length ?? 0;
            counts.focus += row.focus?.length ?? 0;
            if (row.menu) counts.menus++;
            if (row.shared) counts.priceSequences++;
            if (row.issues.length) {
                summary.failures.push({ kind, ...profile, reduced, issues: row.issues });
                // Keep density and startup findings distinct from interaction results.
                if (row.issues.some(issue => !['density floor', 'header'].includes(issue))) continue;
            }
            const [toggle, start, end, reset] = row.controls;
            assert.deepEqual([toggle.type, start.type, end.type, reset.type], ['checkbox', 'range', 'range', 'reset']);
            if (density === 'super-compact') {
                assert.equal(row.zone, '0px');
                assert.equal(reset.metrics[0], '0px', 'Confirm density on Reset, including on coarse input');
            }
            counts.minLabelGap = Math.min(counts.minLabelGap, start.box.top - row.label.bottom);
            counts.minResetGap = Math.min(counts.minResetGap, reset.box.top - end.box.bottom);
            assert.ok(counts.minLabelGap >= 0 && counts.minResetGap >= 0, kind);
            if (theme === 'light') {
                assert.equal(row.focus.length, density === 'normal' ? 14 : 5);
                assert.ok(row.shared.retained);
                assert.deepEqual(row.split.captions.map(([name]) => name), ['Minimum price', 'Maximum price']);
                if (density === 'normal') {
                    assert.equal(row.clicks.length, pointer ? 12 : 6);
                    assert.ok(row.menu.box.width > 0 && row.menu.box.height > 0);
                }
            }
        }
        for (const issue of new Set([...before.issues, ...after.issues])) {
            summary[!before.issues.includes(issue) ? 'added' : after.issues.includes(issue) ? 'retained' : 'originalOnly']++;
        }
        if ([...before.issues, ...after.issues].some(issue => !['density floor', 'header'].includes(issue))) continue;
        assert.equal(after.page.width, before.page.width);
        assert.equal(after.form.width - before.form.width, 2 * root);
        assert.deepEqual(after.links.map(link => link.href), before.links.map(link => link.href));
        const difference = after.header[0].height - before.header[0].height;
        if (difference > .1) summary.tallerTitle++;
        if (difference < -.1) summary.shorterTitle++;
        for (const [j, control] of after.controls.entries()) {
            assert.equal(control.type, before.controls[j].type);
            assert.ok(Math.abs(control.box.height - before.controls[j].box.height) < .1, kind + ' ' + control.type);
        }
    }
}

for (const engine of ['chromium', 'firefox']) for (const pointer of ['mouse', 'touch']) {
    for (const width of [320, 390]) for (const override of ['default', 'spacing', 'double']) {
        const kind = [engine, pointer, width, override].join('-');
        audit(await read(headless, kind), kind, width, pointer);
    }
}
for (const [directory, mode] of [[chromiumPage, 'chromium-page'], [firefoxPage, 'firefox-page'], [firefoxText, 'firefox-text']]) {
    const rows = await read(directory, 'observations');
    for (const { metrics, baselineMetrics } of rows) {
        assert.equal(metrics.dpr, baselineMetrics.dpr * (mode === 'firefox-text' ? 1 : 2));
        assert.equal(metrics.rootFont, baselineMetrics.rootFont * (mode === 'firefox-text' ? 2 : 1));
    }
    audit(rows, mode + '-narrow', 320);
}
console.log(JSON.stringify(summary, null, 2));
if (summary.failures.length) process.exitCode = 1;
