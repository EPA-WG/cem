import { verifyDeliberateWorkspacePointerInteractions } from './deliberate-workspace-pointer-interactions.mjs';
import { verifyWorkspacePopupHitTesting } from './workspace-popup-hit-testing.mjs';
import { verifyOriginalNativeForm } from './original-native-form-probe.mjs';
import { measureOriginalDemoLayout, assertOriginalDemoLayout, assertOriginalDemoCandidates } from './original-demo-layout-probe.mjs';
import { writeProbeReport, writeProbeReportArray, readProbeReportArray } from './write-probe-report.mjs';
import { withLoadDiagnostics } from './load-diagnostics.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { resolve, extname, basename } from 'node:path';
import { chromium, firefox } from 'playwright';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { originalSpacingFixtures, workspaceSpacingFixtures, editorSpacingFixtures, menuSpacingFixtures, commandPropertySpacingFixtures, choiceThemeSpacingFixtures, payloadSpacingFixtures, previewSpacingFixtures, identitySpacingFixtures, layoutSpacingFixtures, feedbackSpacingFixtures, progressSpacingFixtures, contentSpacingFixtures, compositionSpacingFixtures, tableSpacingFixtures, disclosureSpacingFixtures, navigationSpacingFixtures, pickerSpacingFixtures, collectionSpacingFixtures, surfaceSpacingFixtures, spacingFixtures } from './text-spacing-interactions.mjs';
import { measureCommandPropertySettledGeometry } from './command-property-settled-geometry.mjs';
import { verifyPointerInteractions } from './target-pointer-interactions.mjs';
import { deliberateTouchProfile, verifyDeliberateEditorPointerInteractions } from './deliberate-editor-pointer-interactions.mjs';
import { diagnoseNativeTouchEditing } from './native-touch-editing-diagnostic.mjs';
import { verifyTargetFloors } from './target-floor-checks.mjs';

// Evaluation evidence, not a WCAG conformance gate. No production styles are changed.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/target-spacing');
const samplePages = ['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery', 'cem-menu-item-gallery-open'];
const originals = process.argv.includes('--original-samples');
const originalNativeForm = process.argv.includes('--original-native-form');
const surfaces = process.argv.includes('--surfaces');
const pickers = process.argv.includes('--pickers');
const navigation = process.argv.includes('--navigation');
const tables = process.argv.includes('--tables');
const compositions = process.argv.includes('--compositions');
const editors = process.argv.includes('--editors');
const index = process.argv.includes('--index');
const workspaces = process.argv.includes('--workspaces');
const workspacePopupHits = process.argv.includes('--workspace-popup-hits');
const menus = process.argv.includes('--menus');
const commandProperties = process.argv.includes('--command-properties');
const choiceThemes = process.argv.includes('--choice-themes');
const payloads = process.argv.includes('--payloads');
const previews = process.argv.includes('--previews');
const identities = process.argv.includes('--identities');
const layouts = process.argv.includes('--layouts');
const feedback = process.argv.includes('--feedback');
const progress = process.argv.includes('--progress');
const content = process.argv.includes('--content');
const disclosures = process.argv.includes('--disclosures');
const collections = process.argv.includes('--collections');
assert.ok([originals, index, workspaces, editors, menus, commandProperties, choiceThemes, payloads, previews, identities, layouts, feedback, progress, content, compositions, tables, disclosures, navigation, pickers, surfaces, collections, process.argv.includes('--fields')].filter(Boolean).length <= 1, 'Choose one family');
const family = originals || index || workspaces || editors || menus || process.argv.includes('--fields') || surfaces || collections || pickers || navigation || disclosures || tables || compositions || content || progress || feedback || layouts || identities || previews || payloads || choiceThemes || commandProperties;
const geometryOnly = process.argv.includes('--geometry-only');
const deliberateTouch = process.argv.includes('--deliberate-touch');
const settledCommandGeometry = process.argv.includes('--settled-command-geometry');
assert.ok(!settledCommandGeometry || commandProperties && geometryOnly, 'settled-command-geometry requires command-properties geometry-only mode');
const collectFailures = process.argv.includes('--collect-failures');
assert.ok(!collectFailures || family && !geometryOnly, 'collect-failures requires family interaction mode');
assert.ok(!geometryOnly || family, 'geometry-only is a field/choice family mode');
assert.ok(!process.argv.includes('--diagnose-native-editing') || geometryOnly, 'native snapshot diagnosis is isolated from interaction acceptance; use --geometry-only');
const option = name => process.argv.find(arg => arg.startsWith(`--${name}=`))?.split('=')[1];
const demoGap = option('demo-gap');
const commandDemoGapOption = option('command-demo-gap');
const commandDemoGap = Number(commandDemoGapOption ?? 0);
assert.ok(commandDemoGapOption === undefined || commandProperties && geometryOnly && [16, 24].includes(commandDemoGap), 'command-demo-gap is a geometry-only 16px/24px diagnostic');
assert.ok(!demoGap || surfaces && Number(demoGap) > 0 && Number(demoGap) <= 100, 'demo-gap is a bounded surface-demo override');
const availablePages = originals ? originalSpacingFixtures : index ? ['index'] : workspaces ? workspaceSpacingFixtures : editors ? editorSpacingFixtures : menus ? menuSpacingFixtures : commandProperties ? commandPropertySpacingFixtures : choiceThemes ? choiceThemeSpacingFixtures : payloads ? payloadSpacingFixtures : previews ? previewSpacingFixtures : identities ? identitySpacingFixtures : layouts ? layoutSpacingFixtures : feedback ? feedbackSpacingFixtures : progress ? progressSpacingFixtures : content ? contentSpacingFixtures : compositions ? compositionSpacingFixtures : tables ? tableSpacingFixtures : disclosures ? disclosureSpacingFixtures : navigation ? navigationSpacingFixtures : pickers ? pickerSpacingFixtures : collections ? collectionSpacingFixtures : surfaces ? surfaceSpacingFixtures : family ? spacingFixtures : samplePages;
const positionalPages = process.argv[3]?.startsWith('--') ? undefined : process.argv[3];
const pages = option('pages')?.split(',') ?? (family ? availablePages : positionalPages?.split(',') ?? availablePages);
const widths = option('widths')?.split(',').map(Number) ?? (family ? [1280, 320] : [1280]);
assert.ok(widths.length && widths.every(width => [1280, 320].includes(width)), 'Unknown viewport width');
assert.ok(pages.every(page => availablePages.includes(page)), 'Unknown probe fixture');
assert.ok(!originalNativeForm || originals && !geometryOnly && pages.length === 1 && pages[0] === 'cem-action-gallery', 'native form mode requires the original action gallery');
assert.equal(basename(output).startsWith('original-native-form-'), originalNativeForm, 'native form evidence needs a separate output directory');
assert.ok(!workspacePopupHits || workspaces && !geometryOnly && pages.length === 1 && pages[0] === 'cem-workspace', 'popup hit-testing requires the workspace property interaction fixture');
assert.equal(basename(output).includes('workspace-popup-hit'), workspacePopupHits, 'popup hit evidence requires a separate workspace-popup-hit output path');
const availableThemes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const themes = option('themes')?.split(',') ?? availableThemes;
assert.ok(themes.every(theme => availableThemes.includes(theme)), 'Unknown theme');
assert.ok(!option('browser') || ['chromium', 'firefox'].includes(option('browser')), 'Unknown browser');
assert.ok(!option('pointer') || ['fine', 'coarse'].includes(option('pointer')), 'Unknown pointer');
assert.ok(!deliberateTouch || (editors || workspaces) && !geometryOnly && !workspacePopupHits && option('pointer') === 'coarse', 'deliberate-touch requires editor/workspace interactions and explicit coarse pointer');
assert.equal(basename(output).startsWith('workspace-deliberate-touch-'), deliberateTouch && workspaces, 'workspace deliberate evidence needs its own workspace-deliberate-touch path');
assert.equal(basename(output).includes('deliberate-touch'), deliberateTouch, 'deliberate-touch evidence requires a distinct deliberate-touch output directory');
const fixtureHtml = option('fixture-html');
assert.ok(!fixtureHtml || process.argv.includes('--theme-selection-diagnostics') && pages.length === 1 && pages[0] === 'cem-theme-switch-gallery', 'fixture-html is only a theme-selection diagnostic baseline');
const fixtureBody = fixtureHtml ? await readFile(resolve(fixtureHtml)) : null;
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const body = fixtureBody && file === resolve(root, 'packages/cem-components/playgrounds/cem-theme-switch-gallery.html') ? fixtureBody : await readFile(file);
        response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body);
    }
    catch { response.writeHead(404).end(); }
});
const resumeGeometry = option('resume-settled-geometry');
assert.ok(!resumeGeometry || settledCommandGeometry, 'resume-settled-geometry requires settled geometry mode');
const reports = resumeGeometry ? await readProbeReportArray(resolve(resumeGeometry)) : [];
const conditionKey = row => JSON.stringify([row.browser, row.fixture, row.width, row.hasTouch, row.theme, row.colorScheme, row.density]);
const resumed = new Set(reports.map(conditionKey));
assert.equal(resumed.size, reports.length, 'resumed conditions must be unique');
assert.ok(reports.every(row => row.geometryOnly && row.settledGeometry?.states.length && row.outcome === 'passed'), 'resume only completed settled geometry conditions');
const saveObservations = () => settledCommandGeometry
    ? writeProbeReportArray(resolve(output, 'observations.json'), reports)
    : writeProbeReport(resolve(output, 'observations.json'), JSON.stringify(reports, null, 2) + '\n');
await mkdir(output, { recursive: true });
await Promise.all(['summary.json', 'failure.json', 'failures.json', 'native-editing-diagnostic.json', 'startup-failure.json'].map(name => rm(resolve(output, name), { force: true })));
await saveObservations();
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    if (index) {
        const missing = await fetch(`${origin}/__cem_index_missing_resource__.html`);
        assert.equal(missing.status, 404, 'missing resources must return 404 without terminating the fixture server');
        await missing.arrayBuffer();
    }
    for (const [engineName, engine] of Object.entries({ chromium, firefox })) {
        if (option('browser') && option('browser') !== engineName) continue;
        const browser = await engine.launch();
        try {
            for (const hasTouch of [false, true]) for (const width of widths) {
                if (option('pointer') && option('pointer') !== (hasTouch ? 'coarse' : 'fine')) continue;
                const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
                // Keep evidence independent of remote icon-font services; fallback text is recorded.
                await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                const page = await context.newPage();
                for (const fixture of pages) {
                    const standalone = fixture.startsWith('cem-menu-keynav');
                    const fixtureRoot = standalone ? 'body' : 'cem-gallery-page > [part=content]';
                    const errors = [];
                    const onError = error => errors.push(error.message);
                    page.on('pageerror', onError);
                    const loadFixture = () => withLoadDiagnostics(page, output, { touchCadence: deliberateTouch ? deliberateTouchProfile : undefined, browser: engineName, fixture, hasTouch, width }, async () => {
                        await page.goto(`${origin}/packages/cem-components/playgrounds/${fixture.replace(/-open$/, '')}.html`);
                        await page.locator(`${fixtureRoot} :is(button,select,a[href])`).first().waitFor();
                        if (fixture === 'cem-menu-keynav-rtl') await page.waitForURL('**/cem-menu-keynav.html#rtl');
                        if (standalone) {
                            for (const menu of await page.locator('main > section[dir] > section > cem-menu').all())
                                await menu.locator(':scope > [part~=composite] > cem-menu-item > button').first().waitFor();
                            for (const dropdown of await page.locator('main > section[dir] cem-dropdown').all())
                                await dropdown.locator('[part=base] button').waitFor();
                        }
                        await page.waitForLoadState('networkidle');
                        await page.locator(standalone ? 'body' : 'cem-gallery-page').evaluate(async node => {
                            node.setAttribute('data-cem-density', 'normal');
                            await window.cemPlaygroundRuntime.whenRenderSettled(node);
                        });
                        await page.evaluate(async () => {
                            const runtime = window.cemPlaygroundRuntime;
                            for (let round = 0; round < 3; round++) {
                                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => runtime.whenRenderSettled(node.parentElement)));
                                await new Promise(done => setTimeout(done, 100));
                            }
                            await document.fonts.ready;
                        });
                    });
                    await loadFixture();
                    if (commandDemoGap) await page.addStyleTag({ content: `
                        .dimension-examples .demo-control-group,
                        cem-demo-element[legend="Content alignment"] [slot="demo"] div[style*="display:grid"] {
                            gap: max(var(--cem-gap-group), ${commandDemoGap}px) !important;
                        }
                    ` });
                    let needsReload = false;
                    if (fixture === 'cem-bundle' && !originals) await verifyTargetFloors(page);
                    if (fixture.endsWith('-open')) {
                        const menu = page.locator('cem-demo-element[legend="Open submenu selection"] [slot=demo]');
                        await menu.getByRole('menuitem', { name: 'File', exact: true }).click();
                        await menu.getByRole('menuitem', { name: 'More', exact: true }).click();
                        await menu.getByRole('menuitem', { name: 'Deep command', exact: true }).waitFor();
                    }
                    for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
                        for (const density of ['normal', 'compact', 'super-compact']) {
                            if (settledCommandGeometry && resumed.has(conditionKey({ browser: engineName, fixture, width, hasTouch, theme, colorScheme, density }))) continue;
                            const reloadedAfterFailure = needsReload;
                            if (needsReload) { await loadFixture(); needsReload = false; }
                            await page.locator(fixtureRoot).evaluate((node, { theme, density, demoGap }) => {
                                if (node === document.body) node.classList.remove('cem-theme-light');
                                node.setAttribute('data-theme', `cem-theme-${theme}`);
                                node.setAttribute('data-cem-density', density);
                                if (demoGap) node.style.setProperty('--cem-gap-group', `${demoGap}px`);
                            }, { theme, density, demoGap });
                            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                            const observation = await page.evaluate(measureTargetSpacing, { fixture, allContent: family });
                            if (originals) {
                                observation.demoLayout = await page.evaluate(measureOriginalDemoLayout);
                                assertOriginalDemoLayout(observation.demoLayout, fixture, density);
                                assertOriginalDemoCandidates(observation);
                            }
                            if (surfaces) {
                                observation.demoLayouts = await page.locator('cem-gallery-page > [part=content]').evaluate(root =>
                                    [...root.querySelectorAll('.property-fields-host > :not(template,style,script),.demo-form-actions,.demo-control-group')]
                                        .map(node => ({ display: getComputedStyle(node).display, gap: getComputedStyle(node).gap,
                                            expected: getComputedStyle(node).getPropertyValue('--cem-gap-group').trim() })));
                                for (const layout of observation.demoLayouts) {
                                    assert.ok(['grid', 'flex'].includes(layout.display));
                                    if (demoGap) assert.equal(layout.gap, `${demoGap}px`);
                                }
                            }
                            if (fixture === 'cem-bundle') {
                                const columns = await page.locator('cem-table[label="Sortable records"]').evaluate(table => {
                                    const headers = [...table.querySelectorAll('cem-sort-header button')].map(node => node.getBoundingClientRect());
                                    const cells = [...table.querySelectorAll('[role=cell]')].map(node => node.getBoundingClientRect());
                                    return { sameRow: Math.abs(headers[0].top - headers[1].top) < 0.05,
                                        separate: headers[0].right <= headers[1].left,
                                        aligned: headers.every((header, index) => Math.abs(header.left - cells[index].left) < 0.05) };
                                });
                                assert.deepEqual(columns, { sameRow: true, separate: true, aligned: true }, 'authored table columns align independently of inherited density');
                                const sortTargets = observation.targets.filter(target => target.tag === 'cem-sort-header');
                                assert.equal(sortTargets.length, 2);
                                assert.ok(sortTargets.every(target => !target.spacingConflicts.length), 'sort headers have clear spacing');
                            }
                            if (family) assert.ok(observation.pageWidth <= observation.viewport + 1, `document overflow: ${observation.pageWidth}/${observation.viewport}`);
                            if (commandProperties || choiceThemes || payloads || previews || identities || layouts || feedback || progress || content || compositions || pickers || (collections || navigation || disclosures) && !fixture.endsWith('-gallery')) {
                                const conflicts = observation.targets.filter(target => target.element !== 'a' && target.spacingConflicts.length);
                                assert.equal(conflicts.length, 0, `demo controls need separate hit areas: ${JSON.stringify(conflicts)}`);
                            }
                            if (tables && !fixture.endsWith('-gallery')) {
                                const conflicts = observation.targets.filter(target => ['cem-field', 'cem-radio'].includes(target.tag) && target.spacingConflicts.length);
                                assert.equal(conflicts.length, 0, `table demo fields and radios need separate hit areas: ${JSON.stringify(conflicts)}`);
                            }
                            if (fixture === 'cem-sort-header-gallery') {
                                const conflicts = observation.targets.filter(target => target.tag === 'cem-sort-header' && target.spacingConflicts.length);
                                assert.equal(conflicts.length, 0, 'authored sort-header columns need clear spacing');
                            }
                            if (process.argv.includes('--fields') || surfaces || (commandProperties && fixture !== 'cem-action') || choiceThemes || payloads || previews || identities || layouts || feedback || progress || content || disclosures || tables || compositions || collections || pickers || navigation) {
                                const links = observation.targets.filter(target => target.demoLinkGroup);
                                assert.ok(links.length >= 2, 'demo utility links remain measured');
                                assert.equal(links.filter(target => target.spacingConflicts.length).length, 0, 'demo link groups need clear spacing');
                            }
                            assert.ok(observation.targets.length, `${fixture} must render targets`);
                            // Explicit nested density examples retain their own canonical boundary.
                            const floorMismatches = observation.targets.filter(target => {
                                const boundary = target.densityBoundary ?? density;
                                assert.ok(['normal', 'compact', 'super-compact'].includes(boundary), `unknown density boundary: ${boundary}`);
                                const expected = boundary === 'super-compact' ? '0px' : boundary === 'compact' && !hasTouch ? '1.5rem' : '3rem';
                                return target.zone !== expected;
                            });
                            assert.deepEqual(floorMismatches, [], `canonical coupling floor (${fixture}, ${theme}, ${density}): ${JSON.stringify(floorMismatches)}`);
                            assert.equal(observation.media[hasTouch ? 'pointer: coarse' : 'pointer: fine'], true, 'requested pointer media must be active');
                            if (process.argv.includes('--diagnose-native-editing') && engineName === 'chromium' && hasTouch && fixture === 'cem-textarea' && width === 320 && density === 'compact') {
                                await writeProbeReport(resolve(output, 'native-editing-diagnostic.json'), JSON.stringify(await diagnoseNativeTouchEditing(page), null, 2) + '\n');
                            }
                            const settledGeometry = settledCommandGeometry ? await measureCommandPropertySettledGeometry(page, fixture, density, states =>
                                writeProbeReport(resolve(output, 'settled-current.json'), JSON.stringify({ browser: engineName, fixture, width, hasTouch, theme, colorScheme, density, states }, null, 2) + '\n')) : undefined;
                            let interactions, failure, postInteraction;
                            if (family && !geometryOnly) await page.evaluate(() => {
                                window.targetProbeEvents = [];
                                window.targetProbeListener = event => {
                                    const node = event.target;
                                    const row = { type: event.type, key: event.key, data: event.data, ctrl: event.ctrlKey, alt: event.altKey, shift: event.shiftKey, meta: event.metaKey, readonly: node.readOnly, disabled: node.disabled,
                                        tag: node.localName, id: node.id, value: node.value,
                                        at: performance.now(), active: document.activeElement?.id };
                                    window.targetProbeEvents.push(row);
                                    setTimeout(() => { row.defaultPrevented = event.defaultPrevented; row.connected = node.isConnected; row.stillActive = node === document.activeElement; }, 0);
                                    if (window.targetProbeEvents.length > 100) window.targetProbeEvents.shift();
                                };
                                for (const type of ['focusin', 'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionend']) document.addEventListener(type, window.targetProbeListener, true);
                            });
                            try { interactions = family && !geometryOnly ? await (originalNativeForm ? verifyOriginalNativeForm : workspacePopupHits ? verifyWorkspacePopupHitTesting : deliberateTouch ? (workspaces ? verifyDeliberateWorkspacePointerInteractions : verifyDeliberateEditorPointerInteractions) : verifyPointerInteractions)(page, fixture, hasTouch) : undefined; }
                            catch (error) {
                                await mkdir(output, { recursive: true });
                                await saveObservations();
                                failure = { touchCadence: deliberateTouch ? deliberateTouchProfile : undefined, error: error.stack, popupHitEvidence: error.popupHitEvidence, events: await page.evaluate(() => window.targetProbeEvents) };
                                await writeProbeReport(resolve(output, 'failure.json'), JSON.stringify({ browser: engineName, fixture, width, hasTouch, theme, colorScheme, density, ...failure, observation }, null, 2));
                                if (!collectFailures) throw error;
                                needsReload = true;
                                console.error(`${engineName} ${fixture} ${width}px ${theme}/${colorScheme} ${density}: FAILED (retained; next condition reloads)`);
                            } finally {
                                if (family && !geometryOnly) await page.evaluate(() => {
                                    for (const type of ['focusin', 'keydown', 'keypress', 'keyup', 'beforeinput', 'input', 'compositionstart', 'compositionend']) document.removeEventListener(type, window.targetProbeListener, true);
                                    delete window.targetProbeListener; delete window.targetProbeEvents;
                                });
                            }
                            // Measure after the original native sequence; do not change its timing or replace failures.
                            if (!failure && !geometryOnly && (process.argv.includes('--fields') || surfaces)) {
                                postInteraction = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
                                const links = postInteraction.targets.filter(target => target.demoLinkGroup);
                                assert.ok(links.length >= 2, 'restored demo utility links remain measured');
                                assert.equal(links.filter(target => target.spacingConflicts.length).length, 0, 'restored demo link groups need clear spacing');
                            }
                            reports.push({ touchCadence: deliberateTouch ? deliberateTouchProfile : undefined, fixtureSource: fixtureHtml, diagnosticCommandGap: commandDemoGap || undefined, width, geometryOnly, settledGeometry, reloadedAfterFailure, outcome: failure ? 'failed' : 'passed', failure, interactions, postInteraction, browser: engineName, version: browser.version(), fixture, theme, colorScheme, density, hasTouch, ...observation });
                        }
                    }
                    if (fixture === 'cem-bundle' && !originals) {
                        const table = page.locator('cem-table[label="Sortable records"]');
                        const header = table.getByRole('columnheader').first();
                        const button = header.getByRole('button');
                        await button.click(); await expect(header).toHaveAttribute('aria-sort', 'ascending');
                        await button.press('Enter'); await expect(header).toHaveAttribute('aria-sort', 'descending');
                        await button.press('Space'); await expect(header).not.toHaveAttribute('aria-sort');
                        await expect(button).toBeFocused();
                    }
                    await mkdir(output, { recursive: true });
                    await saveObservations();
                    assert.deepEqual(errors, [], `${fixture} page errors`);
                    page.off('pageerror', onError);
                    console.error(`${engineName} ${hasTouch ? 'coarse' : 'fine'} ${fixture} ${width}px: measured`);
                }
                await context.close();
            }
        } finally { await browser.close(); }
    }
    await mkdir(output, { recursive: true });
    await saveObservations();
    const summary = reports.map(({ targets, interactions, settledGeometry, ...entry }) => ({ ...entry, settledGeometry: settledGeometry && { evidence: settledGeometry.evidence, states: settledGeometry.states.length }, targets: targets.length,
        interactions: interactions && { input: interactions.input, diagnostic: interactions.diagnostic, checks: interactions.checks, tooltip: interactions.tooltip,
            activations: interactions.diagnostic === 'workspace-popup-hit-testing' ? undefined : interactions.scrolls.length,
            popupSelections: interactions.diagnostic === 'workspace-popup-hit-testing' ? interactions.checks.filter(check => check.selection).length : undefined,
            openObservations: interactions.openStates?.length ?? (interactions.open ? 1 : 0),
            openTargets: interactions.openStates?.reduce((sum, state) => sum + state.targets.length, 0) ?? interactions.open?.targets.length ?? 0,
            openSpacingConflictCandidates: interactions.openStates?.reduce((sum, state) => sum + state.targets.filter(t => t.spacingConflicts.length).length, 0) ?? interactions.open?.targets.filter(t => t.spacingConflicts.length).length ?? 0 },
        undersizedBoxes: targets.filter(t => !t.sizeCandidate).length,
        spacingConflictCandidates: targets.filter(t => !t.sizeCandidate && t.spacingConflicts.length).length }));
    await writeProbeReport(resolve(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    const expected = (option('browser') ? 1 : 2) * (option('pointer') ? 1 : 2) * widths.length * pages.length * themes.reduce((sum, theme) => sum + (theme === 'native' ? 2 : 1), 0) * 3;
    assert.equal(reports.length, expected, 'every planned condition has an outcome');
    const failures = reports.filter(row => row.outcome === 'failed');
    await writeProbeReport(resolve(output, 'failures.json'), JSON.stringify(failures, null, 2) + '\n');
    if (failures.length) process.exitCode = 1;
    console.log(`Measured ${reports.length} conditions; ${failures.length} interaction failures; evidence: ${output}`);
} finally { await new Promise(done => server.close(done)); }
