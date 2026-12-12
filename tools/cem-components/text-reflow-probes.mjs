import { writeProbeReport } from './write-probe-report.mjs';
import { withLoadDiagnostics } from './load-diagnostics.mjs';
import { originalSpacingFixtures, workspaceSpacingFixtures, editorSpacingFixtures, menuSpacingFixtures, commandPropertySpacingFixtures, choiceThemeSpacingFixtures, payloadSpacingFixtures, previewSpacingFixtures, identitySpacingFixtures, layoutSpacingFixtures, feedbackSpacingFixtures, progressSpacingFixtures, contentSpacingFixtures, compositionSpacingFixtures, tableSpacingFixtures, disclosureSpacingFixtures, navigationSpacingFixtures, pickerSpacingFixtures, collectionSpacingFixtures, surfaceSpacingFixtures, spacingFixtures, installTextSpacing, spacingSamples, assertSpacing, verifyTextSpacingInteractions } from './text-spacing-interactions.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { loadIconFonts, measureIconFonts } from './icon-font-probes.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';

// Evaluation evidence, not a conformance gate. Text-only enlargement is an explicit
// computed-font stress test, not OS scaling, native browser zoom or deviceScaleFactor.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/text-reflow');
const spacingInteractions = process.argv.includes('--spacing-interactions');
const available = spacingInteractions ? ['index', ...originalSpacingFixtures, ...workspaceSpacingFixtures, ...editorSpacingFixtures, ...menuSpacingFixtures, ...commandPropertySpacingFixtures, ...choiceThemeSpacingFixtures, ...payloadSpacingFixtures, ...previewSpacingFixtures, ...spacingFixtures, ...surfaceSpacingFixtures, ...collectionSpacingFixtures, ...pickerSpacingFixtures, ...navigationSpacingFixtures, ...disclosureSpacingFixtures, ...tableSpacingFixtures, ...compositionSpacingFixtures, ...contentSpacingFixtures, ...progressSpacingFixtures, ...feedbackSpacingFixtures, ...layoutSpacingFixtures, ...identitySpacingFixtures] : ['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery', 'cem-menu-item-gallery-open'];
const browserFilter = process.argv.find(value => value.startsWith('--browser='))?.split('=')[1];
const pointerFilter = process.argv.find(value => value.startsWith('--pointer='))?.split('=')[1];
assert.ok(!browserFilter || ['chromium', 'firefox'].includes(browserFilter));
assert.ok(!pointerFilter || ['fine', 'coarse'].includes(pointerFilter));
const loadedFonts = process.argv.includes('--fonts=loaded');
const calibrationOnly = process.argv.includes('--calibration-only');
const fixtures = calibrationOnly ? [] : process.argv[3] === 'fields-choices' ? spacingFixtures : process.argv[3]?.split(',') ?? available;
assert.ok(fixtures.every(value => available.includes(value)));
assert.ok(!loadedFonts || fixtures.every(value => value === 'cem-icon-button-gallery'), 'loaded-font checks currently cover the icon-button gallery');
const spacingWidth = Number(process.argv.find(value => value.startsWith('--width='))?.split('=')[1] ?? 1280);
assert.ok([1280, 320].includes(spacingWidth));
const representative = process.argv.includes('--representative');
const themes = representative ? ['light'] : ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const data = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(data); }
    catch { response.writeHead(404).end(); }
});
const reports = [];
await mkdir(output, { recursive: true });
await rm(resolve(output, 'startup-failure.json'), { force: true });
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [engineName, engine] of Object.entries({ chromium, firefox })) {
        if (browserFilter && browserFilter !== engineName) continue;
        const browser = await engine.launch();
        try {
            for (const hasTouch of pointerFilter ? [pointerFilter === 'coarse'] : representative ? [false] : [false, true]) {
                if (pointerFilter && pointerFilter !== (hasTouch ? 'coarse' : 'fine')) continue;
                const context = await browser.newContext({ hasTouch, viewport: { width: 1280, height: 900 } });
                await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => {
                    const url = new URL(route.request().url());
                    return loadedFonts && url.protocol === 'https:' && ['fonts.googleapis.com', 'fonts.gstatic.com', 'use.fontawesome.com'].includes(url.hostname)
                        ? route.continue() : route.abort();
                });
                const page = await context.newPage();
                await page.setViewportSize({ width: 320, height: 900 });
                await page.setContent('<!doctype html><style>body{margin:0}</style><cem-gallery-page><div part="content"><div style="width:400px;text-align:right">Wide</div><div style="width:40px;height:12px;white-space:nowrap;overflow:hidden">Clipped words need space</div><div style="width:50px;overflow:auto"><span style="display:block;width:120px">Scrollable</span></div><button>Control</button></div></cem-gallery-page>');
                const deliberate = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.ok(deliberate.pageWidth > deliberate.viewport);
                assert.ok(deliberate.edgeOwnerCount > 0 && deliberate.clippedTextCount > 0 && deliberate.textEdgeCount > 0);
                assert.equal(deliberate.scrollRegions.length, 1);
                await page.evaluate(() => {
                    const button = document.createElement('button'); button.textContent = 'Control';
                    document.querySelector('[part=content]').replaceChildren(button);
                });
                const clean = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.equal(clean.pageWidth, clean.viewport); assert.equal(clean.clippedTextCount, 0); assert.equal(clean.edgeOwnerCount, 0);
                assert.equal(clean.visibleControls, 1); assert.equal(clean.textEdgeCount, 0);
                await page.setContent('<!doctype html><div style="width:1px;height:1px;overflow:hidden"><dialog><p>Top layer text</p><div style="width:12px;overflow:hidden;white-space:nowrap">Internally clipped text</div></dialog></div>');
                await page.locator('dialog').evaluate(node => node.showModal());
                const topLayer = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.ok(!topLayer.clippedText.some(row => row.text === 'Top layer text'), 'top layer escapes ancestor clipping');
                assert.ok(topLayer.clippedText.some(row => row.text === 'Internally clipped text'), 'top-layer internal clipping remains detectable');
                await page.setContent('<!doctype html><div style="width:100px;height:60px;overflow:hidden"><div style="height:40px;overflow:auto"><p style="margin-top:100px">Scroll reachable text</p></div><div style="height:10px;overflow:hidden;white-space:nowrap">Permanently clipped text</div></div>');
                const scrollClip = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.ok(!scrollClip.clippedText.some(row => row.text === 'Scroll reachable text'), 'scroll-reachable content is not ancestor-clipped');
                assert.ok(scrollClip.clippedText.some(row => row.text === 'Permanently clipped text'), 'permanent clipping remains detectable');

                await page.setContent('<!doctype html><style>body{margin:0}</style><div style="width:100px;overflow:auto"><span style="display:block;width:600px;text-align:right">Reachable horizontal text</span></div><div style="width:400px;overflow:auto;text-align:right">Overwide scrollport</div><div style="width:100px;overflow:hidden;white-space:nowrap"><span style="margin-left:400px">Clipped horizontal text</span></div>');
                const horizontalScroll = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.ok(horizontalScroll.scrollReachableText.some(row => row.text === 'Reachable horizontal text'));
                assert.ok(!horizontalScroll.textEdges.some(row => row.text === 'Reachable horizontal text'));
                assert.ok(horizontalScroll.textEdges.some(row => row.text === 'Overwide scrollport'));
                assert.ok(horizontalScroll.pageWidth > horizontalScroll.viewport, 'overwide scrollport still expands the page');
                assert.ok(horizontalScroll.clippedText.some(row => row.text === 'Clipped horizontal text'));
                assert.ok(horizontalScroll.textEdges.some(row => row.text === 'Clipped horizontal text'));

                await page.setContent('<!doctype html><style>.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}</style><div class="sr" role="status"><span>Hidden announcement</span></div><div role="status" style="width:1px;height:1px;overflow:hidden;white-space:nowrap">Clipped visible status</div><div style="position:absolute;width:1px;height:1px;overflow:hidden;white-space:nowrap">Small clipped text</div>');
                const hiddenText = await page.evaluate(measureTextReflow, { mode: 'baseline', fixture: 'cem-bundle' });
                assert.equal(hiddenText.visuallyHiddenTextCount, 1);
                assert.equal(hiddenText.visuallyHiddenText[0].text, 'Hidden announcement');
                assert.ok(!hiddenText.clippedText.some(row => row.text === 'Hidden announcement'));
                assert.ok(!hiddenText.textEdges.some(row => row.text === 'Hidden announcement'));
                assert.ok(hiddenText.clippedText.some(row => row.text === 'Clipped visible status'));
                assert.ok(hiddenText.clippedText.some(row => row.text === 'Small clipped text'));

                await page.setContent('<!doctype html><p style="font-size:20px;line-height:1;letter-spacing:0;word-spacing:0;margin-block-end:3px">Calibration text</p><button>Control</button>');
                const authored = await page.content();
                assert.throws(() => assertSpacing([]));
                const unmodified = await page.evaluate(spacingSamples);
                assert.throws(() => assertSpacing(unmodified));
                await page.evaluate(installTextSpacing); assertSpacing(await page.evaluate(spacingSamples));
                await page.evaluate(() => { window.reflowProbeRestore(); delete window.reflowProbeRestore; });
                assert.equal(await page.content(), authored);
                assert.deepEqual(await page.evaluate(spacingSamples), unmodified);
                if (loadedFonts) await assert.rejects(page.evaluate(loadIconFonts), /Required font did not load/, 'missing faces must not count as successful font delivery');
                await page.setViewportSize({ width: spacingInteractions ? spacingWidth : 1280, height: 900 });
                console.error(`${engineName} ${hasTouch ? 'coarse' : 'fine'}: measurement calibration passed`);
                for (const fixture of fixtures) {
                    const standalone = fixture.startsWith('cem-menu-keynav');
                    const fixtureRoot = standalone ? 'body' : 'cem-gallery-page > [part=content]';
                    const errors = [], onError = error => errors.push(error.message);
                    page.on('pageerror', onError);
                    await withLoadDiagnostics(page, output, { browser: engineName, fixture, hasTouch, width: page.viewportSize().width }, async () => {
                        await page.goto(`${origin}/packages/cem-components/playgrounds/${fixture.replace(/-open$/, '')}.html`);
                        await page.locator(`${fixtureRoot} :is(button,input:not([type=hidden]),textarea,select,a[href])`).first().waitFor();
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
                            for (let round = 0; round < 3; round++) {
                                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                                await new Promise(done => setTimeout(done, 100));
                            }
                            await document.fonts.ready;
                        });
                    });
                    const fontDelivery = loadedFonts ? await page.evaluate(loadIconFonts) : null;
                    if (fixture.endsWith('-open')) {
                        const demo = page.locator('cem-demo-element[legend="Open submenu selection"] [slot=demo]');
                        await demo.getByRole('menuitem', { name: 'File', exact: true }).click();
                        await demo.getByRole('menuitem', { name: 'More', exact: true }).click();
                        await demo.getByRole('menuitem', { name: 'Deep command', exact: true }).waitFor();
                    }
                    for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
                        for (const density of ['normal', 'compact', 'super-compact']) {
                            await page.locator(fixtureRoot).evaluate((node, values) => {
                                if (node === document.body) node.classList.remove('cem-theme-light');
                                node.setAttribute('data-theme', `cem-theme-${values.theme}`); node.dataset.cemDensity = values.density;
                            }, { theme, density });
                            if (spacingInteractions) {
                                let observation;
                                try { observation = await verifyTextSpacingInteractions(page, fixture, density); }
                                catch (error) {
                                    await writeProbeReport(resolve(output, 'interaction-failure.json'), JSON.stringify({ browser: engineName, fixture, theme, colorScheme, density, hasTouch, message: error.message }, null, 2) + '\n');
                                    throw error;
                                }
                                assert.equal(observation.media[hasTouch ? 'coarse' : 'fine'], true);
                                reports.push({ browser: engineName, version: browser.version(), fixture, theme, colorScheme, density, hasTouch, ...observation });
                                await writeProbeReport(resolve(output, 'observations.partial.json'), JSON.stringify(reports, null, 2) + '\n');
                                continue;
                            }
                            for (const mode of ['baseline', 'spacing', 'text200', 'reflow320']) {
                                await page.setViewportSize({ width: mode === 'reflow320' ? 320 : 1280, height: 900 });
                                await page.evaluate(() => { window.scrollTo(0, 0); });
                                await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                                if (mode === 'spacing') await page.evaluate(installTextSpacing);
                                await page.evaluate(mode => {
                                    if (mode === 'text200') {
                                        // Snapshot all sizes before mutation, avoiding compounded inheritance.
                                        const entries = [...document.body.querySelectorAll('*')].filter(node => node instanceof HTMLElement && node.checkVisibility({ checkVisibilityCSS: true }))
                                            .map(node => ({ node, style: node.getAttribute('style'), font: parseFloat(getComputedStyle(node).fontSize) }));
                                        for (const { node, font } of entries) node.style.setProperty('font-size', `${font * 2}px`, 'important');
                                        window.reflowProbeFonts = entries;
                                        window.reflowProbeRestore = () => {
                                            for (const { node, style } of entries) { if (style === null) node.removeAttribute('style'); else node.setAttribute('style', style); }
                                            delete window.reflowProbeFonts;
                                        };
                                    }
                                }, mode);
                                await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                                if (fixture === 'cem-icon-button-gallery' && density === 'super-compact' && mode === 'baseline') {
                                    const comparison = await page.evaluate(() => {
                                        const controls = [...document.querySelectorAll('cem-gallery-page > [part=content] :is(button,a[href],input:not([type=hidden]),textarea,select)')].filter(node => node.checkVisibility({ checkVisibilityCSS: true }));
                                        const geometry = () => controls.map(node => { const r = node.getBoundingClientRect(); return [r.width, r.height]; });
                                        const current = geometry(), style = document.createElement('style');
                                        style.textContent = 'cem-icon > [part~=content] { flex-wrap: nowrap !important; justify-content: normal !important; }';
                                        document.head.append(style);
                                        const previous = geometry(); style.remove();
                                        return { count: controls.length, changed: current.filter((r, i) => r.some((n, j) => Math.abs(n - previous[i][j]) > .05)).length };
                                    });
                                    assert.ok(comparison.count > 0);
                                    assert.equal(comparison.changed, 0, 'super-compact baseline dimensions must match the previous nonwrapping layout');
                                }
                                const observed = await page.evaluate(measureTextReflow, { mode, fixture });
                                assert.equal(observed.viewport, mode === 'reflow320' ? 320 : 1280);
                                assert.equal(observed.media[hasTouch ? 'coarse' : 'fine'], true);
                                assert.ok(observed.visibleControls > 0);
                                if (fixture === 'cem-icon-button-gallery') assert.ok(observed.pageWidth <= observed.viewport, 'icon-button gallery must not widen the document');
                                if (mode === 'text200') { assert.ok(observed.fontChecks > 0); assert.equal(observed.fontMismatches, 0, 'every snapshotted font must double'); }
                                if (mode === 'spacing') {
                                    const s = observed.spacingSample;
                                    assert.ok(s.lineHeight >= s.fontSize * 1.5 - .05 && s.letterSpacing >= s.fontSize * .12 - .05 && s.wordSpacing >= s.fontSize * .16 - .05 && s.paragraphAfter >= s.fontSize * 2 - .05);
                                }
                                const fontRendering = loadedFonts ? await page.evaluate(measureIconFonts) : null;
                                if (fontRendering) {
                                    assert.ok(fontRendering.materialCount > 0 && fontRendering.awesomeCount > 0, 'both provider glyph paths must be visible');
                                    assert.equal(fontRendering.materialUnshaped.length, 0, 'Material icon names must shape into single glyphs');
                                    assert.ok(fontRendering.awesome.every(row => row.family.includes('Font Awesome 5 Free') && row.weight === '900' && row.content.includes('\uf382')), 'Font Awesome upload glyph must retain its provider font and content');
                                    assert.ok(fontRendering.awesome.every(row => Math.abs(row.width - (row.size * 1.25 + row.letterSpacing)) < .1), 'Font Awesome 5.15.4 cloud-upload-alt must have its expected glyph advance');
                                }
                                reports.push({ fontMode: loadedFonts ? 'loaded' : 'blocked', fontDelivery, fontRendering, browser: engineName, version: browser.version(), fixture, theme, colorScheme, density, hasTouch, mode, ...observed });
                                if (loadedFonts && representative && density === 'normal' && mode === 'baseline') {
                                    await page.locator('cem-demo-element[legend="Icon links"] > [slot=demo]').screenshot({ path: resolve(output, `${engineName}-${fixture}-loaded-icons.png`) });
                                }
                                if (theme === 'light' && !hasTouch && density === 'super-compact' && mode !== 'baseline') {
                                    await page.screenshot({ path: resolve(output, `${engineName}-${fixture}-${mode}.png`) });
                                }
                                if (representative && mode === 'reflow320') {
                                    for (const legend of new Set(observed.clippedText.filter(row => row.category !== 'source/code').map(row => row.legend).filter(Boolean))) {
                                        await page.locator(`cem-demo-element[legend=${JSON.stringify(legend)}]`).scrollIntoViewIfNeeded();
                                        await page.screenshot({ path: resolve(output, `${engineName}-${fixture}-${density}-${legend.replaceAll(' ', '-')}.png`) });
                                    }
                                }
                                await page.evaluate(() => { window.reflowProbeRestore?.(); delete window.reflowProbeRestore; });
                            }
                        }
                    }
                    assert.deepEqual(errors, [], `${fixture}: page errors`);
                    page.off('pageerror', onError);
                    await writeProbeReport(resolve(output, 'observations.partial.json'), JSON.stringify(reports, null, 2) + '\n');
                    console.error(`${engineName} ${hasTouch ? 'coarse' : 'fine'} ${fixture}: measured`);
                }
                await context.close();
            }
        } finally { await browser.close(); }
    }
    await writeProbeReport(resolve(output, 'observations.json'), JSON.stringify(reports, null, 2) + '\n');
    const summary = reports.map(({ edgeOwners, textEdges, clippedText, scrollRegions, ...row }) => ({ ...row, scrollRegionCount: scrollRegions.length }));
    await writeProbeReport(resolve(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(`Measured ${reports.length} conditions; evidence: ${output}`);
} finally { await new Promise(done => server.close(done)); }
