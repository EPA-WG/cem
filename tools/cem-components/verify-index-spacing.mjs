import { createHash } from 'node:crypto';
import * as fixtures from './text-spacing-interactions.mjs';
import assert from 'node:assert/strict';
import { writeFile, readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readProbeReportArray } from './write-probe-report.mjs';

const base = resolve(process.argv[2] ?? 'dist/reports');
const registered = new Set(['index', 'cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery',
    ...Object.entries(fixtures).filter(([name, value]) => name.endsWith('Fixtures') && Array.isArray(value)).flatMap(([, value]) => value)]
    .map(name => name.replace(/-open$/, '')));
const pages = (await readdir(new URL('../../packages/cem-components/playgrounds/', import.meta.url)))
    .filter(name => name.endsWith('.html')).map(name => name.slice(0, -5));
assert.deepEqual([...registered].sort(), pages.sort());
assert.equal(pages.length, 122);
const result = { registeredPages: registered.size };
// Keep interrupted/server/network attempts separate from these complete inputs.
const pointerInputs = {
    chromium: { 1280: ['index-pointer-ready-chromium-1280', 'index-pointer-server-repaired-chromium-1280'], 320: ['index-pointer-network-retry-chromium-320'] },
    firefox: { 1280: ['index-pointer-server-repaired-firefox-1280'], 320: ['index-pointer-server-repaired-firefox-320'] },
};
for (const mode of ['spacing', 'pointer']) {
    const rows = [];
    for (const browser of ['chromium', 'firefox']) for (const width of [1280, 320]) {
        const inputs = mode === 'pointer' ? pointerInputs[browser][width]
            : [`index-spacing-${browser === 'chromium' && width === 1280 ? 'wide-retry-' : ''}${browser}-${width}`];
        const batch = [];
        for (const input of inputs) {
            const captured = await readProbeReportArray(resolve(base, input, 'observations.json'));
            if (input === 'index-pointer-ready-chromium-1280') {
                // Shutdown also saved five completed coarse rows. Keep them as
                // supplemental evidence; the repaired coarse run owns that half.
                const supplemental = captured.filter(row => row.hasTouch);
                assert.equal(supplemental.length, 5);
                assert.ok(supplemental.every(row => row.outcome === 'passed'));
                result.supplementalCoarsePasses = supplemental.length;
                const fine = captured.filter(row => !row.hasTouch);
                assert.equal(fine.length, 21);
                batch.push(...fine);
            } else batch.push(...captured);
        }
        assert.equal(batch.length, 42, inputs.join(', '));
        rows.push(...batch.map(row => ({ ...row, matrixWidth: width })));
    }
    const keys = new Set(); let navigation = 0, focusStops = 0, restoredControls = 0, candidates = 0;
    const failures = [];
    for (const row of rows) {
        assert.equal(row.fixture, 'index');
        assert.ok(['chromium', 'firefox'].includes(row.browser));
        assert.ok(['normal', 'compact', 'super-compact'].includes(row.density));
        const key = JSON.stringify([row.browser, row.matrixWidth, row.hasTouch, row.theme, row.colorScheme, row.density]);
        assert.ok(!keys.has(key), `duplicate condition ${key}`); keys.add(key);
        assert.ok(row.pageWidth <= row.viewport + 1);
        assert.equal(row.viewport, row.matrixWidth);
        if (mode === 'pointer') {
            assert.equal(row.targets.length, 120);
            assert.ok(row.targets.every(target => target.element === 'a'));
            candidates += row.targets.filter(target => target.spacingConflicts.length).length;
            assert.equal(row.touchCadence, undefined);
            if (row.outcome === 'failed') {
                assert.ok(row.failure?.error, 'raw failure needs diagnostic evidence');
                failures.push({ condition: JSON.parse(key), error: row.failure.error });
                continue;
            }
        }
        const checks = mode === 'spacing' ? row.interactions : row.interactions.checks;
        assert.deepEqual(checks[0], { components: 59, localDestinations: 119, externalLinks: 1 });
        const visits = checks.filter(check => check.navigation);
        assert.equal(visits.length, 3);
        assert.deepEqual(visits.map(check => check.navigation.split('/').at(-1)), ['cem-accordion.html', 'cem-accordion-gallery.html', 'cem-bundle.html']);
        assert.ok(visits.every(check => check.input === (mode === 'spacing' ? 'Enter' : row.hasTouch ? 'native emulated tap' : 'native click')));
        navigation += visits.length;
        assert.ok(checks.includes('theme menu activation, Escape dismissal and return focus'));
        if (mode === 'spacing') {
            assert.ok(checks.some(check => check.spacedLinks === 120));
            const traversal = checks.find(check => check.forwardStops);
            assert.deepEqual(traversal, { forwardStops: 120, reverseStops: 119 });
            focusStops += traversal.forwardStops + traversal.reverseStops;
            assert.equal(row.restoration.controls, 120); assert.equal(row.restoration.changed, 0);
            restoredControls += row.restoration.controls;
            assert.equal(row.openStates.length, 2);
            for (const state of [row, ...row.openStates]) {
                assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0);
                assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0);
            }
        } else {
            assert.equal(row.outcome, 'passed');
            assert.equal(row.interactions.openStates.length, 1);
        }
    }
    for (const browser of ['chromium', 'firefox']) for (const width of [1280,320]) for (const touch of [false,true])
        for (const theme of ['light','dark','contrast-light','contrast-dark','projector','native'])
            for (const scheme of theme === 'native' ? ['light','dark'] : [theme.includes('dark') ? 'dark' : 'light'])
                for (const density of ['normal','compact','super-compact']) assert.ok(keys.has(JSON.stringify([browser,width,touch,theme,scheme,density])));
    result[mode] = { conditions: rows.length, passed: rows.length - failures.length, failed: failures.length, failures, superCompact: rows.filter(row => row.density === 'super-compact').length, navigation, focusStops, restoredControls, candidates };
}
const finalHelper = await readProbeReportArray(resolve(base, 'index-spacing-final-helper-firefox-320/observations.json'));
assert.equal(finalHelper.length, 3);
assert.deepEqual(finalHelper.map(row => row.density), ['normal', 'compact', 'super-compact']);
for (const row of finalHelper) {
    assert.equal(row.browser, 'firefox'); assert.equal(row.viewport, 320);
    assert.equal(row.theme, 'light'); assert.equal(row.hasTouch, false);
    assert.equal(row.restoration.changed, 0);
    assert.equal(row.interactions.filter(check => check.navigation).length, 3);
}
result.finalHelperConditions = finalHelper.length;
const guards = JSON.parse(await readFile(resolve(base, 'index-matrix-logs/guard-calibration.json'), 'utf8'));
assert.equal(guards.length, 3);
for (const [index, message] of ['Choose one family', 'Unknown probe fixture', 'deliberate-touch requires editor/workspace interactions'].entries()) {
    assert.notEqual(guards[index].exit, 0); assert.ok(guards[index].stderr.includes(message));
}
result.negativeModeGuards = guards.length;
const retained = JSON.parse(await readFile(resolve(base, 'index-matrix-logs/retained-index-sha256.json'), 'utf8'));
assert.ok(retained.length > 0);
for (const entry of retained) assert.equal(createHash('sha256').update(await readFile(resolve(entry.path))).digest('hex'), entry.sha256, entry.path);
result.retainedIndexEvidenceFiles = retained.length;
await writeFile(resolve(base, 'index-spacing-verification.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
