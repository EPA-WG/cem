import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import * as spacing from './text-spacing-interactions.mjs';
import { familyFixtures } from './enlarged-family-probes.mjs';
import { indexFixtures } from './enlarged-index-probes.mjs';
import { menuFixtures } from './enlarged-menu-probes.mjs';
import { editorFixtures } from './enlarged-editor-probes.mjs';
import { workspaceFixtures } from './enlarged-workspace-probes.mjs';

// Read-only reconciliation: registration and retained evidence are not current UI passes.
const root = resolve(import.meta.dirname, '../..');
const reports = resolve(root, 'dist/reports');
const output = resolve(root, process.argv[2] ?? 'dist/reports/mw10-ledger-01');
const hashes = new Map();
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => {
    const bytes = await readFile(path); hashes.set(path, digest(bytes)); return bytes.toString();
};
const json = async name => JSON.parse(await read(resolve(reports, name)));
const key = row => JSON.stringify([row.browser, row.fixture, row.theme, row.colorScheme, row.density, row.hasTouch, row.width ?? row.viewport]);
const groups = Object.fromEntries(Object.entries(spacing).filter(([, value]) => Array.isArray(value)));
const pointerSource = await read(resolve(root, 'tools/cem-components/target-spacing-probes.mjs'));
const spacingSource = await read(resolve(root, 'tools/cem-components/text-reflow-probes.mjs'));
const nativeSource = await read(resolve(root, 'tools/cem-components/native-zoom-probes.mjs'));
for (const name of ['text-spacing-interactions', 'enlarged-family-probes', 'enlarged-index-probes',
    'enlarged-menu-probes', 'enlarged-editor-probes', 'enlarged-workspace-probes']) {
    await read(resolve(root, `tools/cem-components/${name}.mjs`));
}
// Parse only the runners' literal fixture lists; fail if registration syntax changes.
const expand = (source, bindings) => source.split(',').flatMap(part => {
    const token = part.trim();
    if (/^'[^']+'$/.test(token)) return token.slice(1, -1);
    assert.ok(token.startsWith('...') && Array.isArray(bindings[token.slice(3)]), `unknown fixture token: ${token}`);
    return bindings[token.slice(3)];
});
const sampleStates = [...pointerSource.match(/const samplePages = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
const page = fixture => fixture.replace(/-open$/, '');
const samples = [...new Set(sampleStates.map(page))];
const dedicated = ['index', ...Object.values(groups).flat()];
const html = (await readdir(resolve(root, 'packages/cem-components/playgrounds'))).filter(name => name.endsWith('.html')).map(name => name.slice(0, -5));
for (const name of Object.keys(groups)) {
    assert.ok(pointerSource.match(/const availablePages = ([^;]+);/)[1].includes(name));
}
assert.deepEqual(new Set(expand(spacingSource.match(/const available = spacingInteractions \? \[([^\]]+)\]/)[1], groups)), new Set(dedicated));
assert.equal(new Set(dedicated).size, dedicated.length);
assert.equal(dedicated.length, 122); assert.equal(samples.length, 4); assert.equal(sampleStates.length, 5);
assert.deepEqual(new Set(groups.originalSpacingFixtures), new Set(samples), 'original samples now have dedicated routes; their historical geometry remains separate');
assert.deepEqual(new Set([...dedicated, ...samples]), new Set(html));
const defaults = expand(nativeSource.match(/const defaults = \[([^\]]+)\]/)[1], {});
const native = expand(nativeSource.match(/const available = \[([^\]]+)\]/)[1],
    { defaults, familyFixtures, menuFixtures, editorFixtures, workspaceFixtures, indexFixtures }).map(page);
assert.deepEqual(new Set(native), new Set(html)); assert.equal(html.length, 122);
const result = { inventory: { htmlPages: html.length, nativeRegisteredPages: new Set(native).size,
    dedicatedInteractionPages: dedicated.length, originalSamplePages: samples, originalSampleStates: sampleStates,
    groups, missingPages: [], extraPages: [] }, fieldChoice: {}, dialogTooltip: {}, recordedOutcomes: {} };

// Preserve historical wide evidence and audit the separately completed narrow
// scope; neither is inferred from fixture registration or pointer passes.
const fields = [], narrowFields = [], fieldPointer = [], dialogs = [];
for (const browser of ['chromium', 'firefox']) for (const pointer of ['fine', 'coarse']) {
    fields.push(...await json(`spacing-fields-final-${browser}-${pointer}/observations.json`));
    narrowFields.push(...await json(`spacing-fields-320-${browser}-${pointer}-01/observations.json`));
    fieldPointer.push(...await json(`pointer-full-${browser}-${pointer}/observations.json`));
    dialogs.push(...await json(`dialog-boundary-final-pointer-${browser}-${pointer}/observations.json`));
}
assert.equal(fields.length, 1344); assert.equal(new Set(fields.map(key)).size, 1344);
assert.deepEqual([...new Set(fields.map(row => row.viewport))], [1280]);
assert.deepEqual(new Set(fields.map(row => row.fixture)), new Set(groups.spacingFixtures));
assert.ok(fields.every(row => row.restoration.changed === 0));
const narrowVerification = await json('spacing-fields-320-01/verification.json');
assert.equal(narrowVerification.conditions, 1344); assert.equal(narrowVerification.themeChecks, 1344);
assert.equal(narrowFields.length, 1344);
assert.ok(narrowFields.every(row => row.viewport === 320 && row.restoration.changed === 0 && row.fieldTheme));
assert.deepEqual(new Set(narrowFields.map(key)), new Set(fields.map(row => key({ ...row, viewport: 320 }))));
assert.equal(fieldPointer.length, 2688); assert.equal(new Set(fieldPointer.map(key)).size, 2688);
assert.equal(dialogs.length, 1008); assert.equal(new Set(dialogs.map(key)).size, 1008);
const outcomes = rows => rows.reduce((counts, row) => ({ ...counts, [row.outcome]: (counts[row.outcome] ?? 0) + 1 }), {});
assert.deepEqual(outcomes(fieldPointer), { passed: 2681, failed: 7 });
assert.deepEqual(outcomes(dialogs), { passed: 1008 });
const candidates = rows => {
    const counts = { links: 0, canonicalSelectRows: 0 };
    for (const row of rows) for (const target of row.targets) if (target.spacingConflicts.length) {
        if (target.element === 'a') counts.links++;
        else { assert.equal(target.tag, 'cem-select'); counts.canonicalSelectRows++; }
    }
    return counts;
};
result.fieldChoice = { spacingConditions: fields.length + narrowFields.length, spacingWidths: [1280, 320],
    spacingByWidth: { 1280: fields.length, 320: narrowFields.length },
    narrowVerification: 'spacing-fields-320-01/verification.json',
    pointerConditions: fieldPointer.length, pointerOutcomes: outcomes(fieldPointer), closedCandidates: candidates(fieldPointer) };
result.dialogTooltip = { pointerConditions: dialogs.length, pointerOutcomes: outcomes(dialogs), closedCandidates: candidates(dialogs) };
assert.deepEqual(result.fieldChoice.closedCandidates, { links: 3528, canonicalSelectRows: 2744 });
assert.deepEqual(result.dialogTooltip.closedCandidates, { links: 756, canonicalSelectRows: 0 });

const originalVerification = await json('ancestor-focus-01/verification.json');
assert.equal(originalVerification.spacing.conditions, 672);
assert.equal(originalVerification.pointer.conditions, 672);
assert.equal(originalVerification.spacing.superCompactConditions, 224);
assert.equal(originalVerification.pointer.superCompactConditions, 224);
result.originalSamples = { evidence: 'ancestor-focus-01/verification.json',
    spacing: originalVerification.spacing, pointer: originalVerification.pointer,
    limits: originalVerification.limits };
const originalOwnership = await json('original-ownership-01/review.json');
assert.deepEqual(originalOwnership.summary.closed,
    { 'utility links': 336, 'sentence links': 210, 'demo native-form adjacency': 56 });
assert.equal(originalOwnership.summary.freshGeometryConditions, 96);
assert.equal(originalOwnership.summary.nestedMenuStates, 336);
result.originalSamples.ownership = { evidence: 'original-ownership-01/review.json', ...originalOwnership.summary };
const originalRepair = await json('original-repair-01/repair-audit.json');
assert.equal(originalRepair.spacingConditions, 672);
assert.deepEqual(originalRepair.pointer, { passed: 672 });
assert.equal(originalRepair.formConditions, 168);
assert.deepEqual(originalRepair.formOutcomes, { passed: 168 });
assert.equal(originalRepair.remainingProseObservations, 210);
result.originalSamples.repair = { evidence: 'original-repair-01/repair-audit.json', ...originalRepair };

// These are recorded verification artifacts, not a rerun of their browser matrices.
for (const [name, file, expected] of [
    ['commands', 'command-settled-full-verification.json', { passed: 484, failed: 20 }],
    ['menus', 'menu-gap-verification.json', { passed: 672 }],
    ['editors', 'editor-demo-spacing-verification.json', { passed: 321, failed: 15 }],
    ['workspaces', 'workspace-demo-spacing-verification.json', { passed: 319, failed: 17 }]
]) {
    const report = await json(file); assert.deepEqual(report.pointer.outcomes, expected);
    result.recordedOutcomes[name] = { evidence: file, pointer: expected,
        spacingConditions: (report.spacing ?? report.keyboard).conditions };
}
for (const [name, expected] of [['collection-picker-links-01/verification.json', 2016], ['navigation-links-01/verification.json', 1344]]) {
    const report = await json(name);
    assert.equal(report.pointerConditions ?? report.geometry.states, expected);
    result.recordedOutcomes[name] = report;
}

let failureFiles = 0;
for (const entry of await readdir(reports, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    for (const name of await readdir(resolve(reports, entry.name))) if (/failure.*\.json$/.test(name)) {
        await read(resolve(reports, entry.name, name)); failureFiles++;
    }
}
for (const [path, hash] of hashes) assert.equal(digest(await readFile(path)), hash, `evidence changed during reconciliation: ${path}`);
result.retention = { failureFiles, totalInputs: hashes.size };
result.limits = 'Source registration and selected retained-report checks only. No browser reruns, no current-tree acceptance, no cleared native failures or canonical target exceptions.';
await mkdir(output, { recursive: true });
await writeFile(resolve(output, 'ledger.json'), JSON.stringify(result, null, 2) + '\n');
await writeFile(resolve(output, 'retained-sha256.json'), JSON.stringify(Object.fromEntries([...hashes].map(([path, hash]) => [relative(root, path), hash])), null, 2) + '\n');
console.log(JSON.stringify({ ...result, inventory: { ...result.inventory, groups: Object.fromEntries(Object.entries(groups).map(([name, pages]) => [name, pages.length])) } }, null, 2));
