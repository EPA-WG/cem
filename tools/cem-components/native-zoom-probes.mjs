import { indexFixtures } from './enlarged-index-probes.mjs';
import { workspaceFixtures } from './enlarged-workspace-probes.mjs';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer as createPortServer } from 'node:net';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, extname, join, dirname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { measureReset, openNarrowPriceGallery } from './slider-reset-typography.mjs';
import { measureGalleryInsets } from './slider-gallery-insets.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { verifyEnlargedInteractions } from './enlarged-interaction-probes.mjs';
import { familyFixtures } from './enlarged-family-probes.mjs';
import { actionComparison, installActionSamples, measureActions } from './action-typography.mjs';
import { loadIconFonts } from './icon-font-probes.mjs';
import { menuFixtures } from './enlarged-menu-probes.mjs';
import { editorFixtures } from './enlarged-editor-probes.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/native-zoom');
const mode = process.argv[3] ?? 'chromium-page';
assert.ok(['chromium-page', 'firefox-page', 'firefox-text'].includes(mode));
const defaults = ['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery', 'cem-menu-item-gallery-open'];
const available = [...defaults, ...familyFixtures, 'cem-action', 'cem-icon-button', 'cem-menu-item', ...menuFixtures, ...editorFixtures, ...workspaceFixtures, ...indexFixtures];
const fixtures = process.argv.includes('--calibration-only') ? [] : process.argv[4] === 'family' ? familyFixtures : process.argv[4]?.split(',') ?? defaults;
assert.ok(fixtures.every(value => available.includes(value)));
const interactions = process.argv.includes('--interactions');
const priceReset = process.argv.includes('--price-reset');
const actionType = process.argv.includes('--action-typography');
const sliderInsets = process.argv.includes('--slider-insets');
const demoDensity = process.argv.includes('--demo-density');
assert.ok(!demoDensity || sliderInsets, '--demo-density requires --slider-insets');
const comparison = actionComparison(process.argv);
assert.ok(!comparison || actionType, 'Action layout comparisons require --action-typography');
assert.ok([priceReset, actionType, sliderInsets].filter(Boolean).length <= 1);
if (priceReset || actionType || sliderInsets) {
    assert.deepEqual(fixtures, ['cem-slider-gallery']);
    assert.ok(!interactions, 'The slider probe includes its own keyboard check');
}
assert.ok(!interactions || !fixtures.includes('cem-menu-item-gallery-open'), 'interaction checks open menus through the keyboard; use cem-menu-item-gallery');
const representative = process.argv.includes('--representative');
const assertReflow = process.argv.includes('--assert-reflow');
const allThemes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const requestedThemes = process.argv.find(value => value.startsWith('--themes='))?.slice('--themes='.length).split(',');
assert.ok(!requestedThemes || !representative, 'choose --themes or --representative');
const themes = requestedThemes ?? (representative ? ['light'] : allThemes);
assert.ok(themes.length && themes.every(theme => allThemes.includes(theme)) && new Set(themes).size === themes.length, 'invalid or duplicate themes');
const textOnly = mode === 'firefox-text';
const engine = mode.startsWith('chromium') ? chromium : firefox;
const helper = resolve(import.meta.dirname, 'native-window-input.py');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file)); }
    catch { response.writeHead(404).end(); }
});
const reports = [], calibrations = [], interactionFailures = [];
let xvfb, browser;
const directory = await mkdtemp(join(tmpdir(), 'cem-native-zoom-'));
try {
    if (priceReset || actionType) await mkdir(dirname(output), { recursive: true });
    await mkdir(output, { recursive: !priceReset && !actionType });
    // Separate X server: native shortcuts cannot reach the user's desktop.
    const reservation = createPortServer();
    await new Promise(done => reservation.listen(0, '127.0.0.1', done));
    const displayNumber = reservation.address().port - 6000;
    assert.ok(displayNumber > 0);
    await new Promise(done => reservation.close(done));
    const display = `127.0.0.1:${displayNumber}`, auth = join(directory, 'Xauthority');
    await writeFile(auth, '', { mode: 0o600 });
    execFileSync('xauth', ['-f', auth, 'add', display, '.', randomBytes(16).toString('hex')]);
    const env = { ...process.env, DISPLAY: display, XAUTHORITY: auth, MOZ_ENABLE_WAYLAND: '0', GDK_BACKEND: 'x11', WAYLAND_DISPLAY: '' };
    xvfb = spawn('Xvfb', [`:${displayNumber}`, '-screen', '0', '1920x1200x24', '-nolisten', 'unix', '-listen', 'tcp', '-auth', auth], { stdio: 'ignore' });
    const input = (...args) => execFileSync('python3', [helper, ...args], { env, timeout: 5000, stdio: ['ignore', 'pipe', 'pipe'] }).toString();
    for (let attempt = 0; ; attempt++) {
        try { input('ping'); break; }
        catch (error) { if (attempt === 49) throw error; await new Promise(done => setTimeout(done, 100)); }
    }
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    browser = await engine.launch({ headless: false, env, args: mode.startsWith('chromium') ? ['--ozone-platform=x11'] : [], firefoxUserPrefs: { 'browser.zoom.full': !textOnly } });
    const context = await browser.newContext({ viewport: null });
    await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => {
        const url = new URL(route.request().url());
        return url.protocol === 'https:' && ['fonts.googleapis.com', 'fonts.gstatic.com', 'use.fontawesome.com'].includes(url.hostname) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const settle = async () => { await page.waitForTimeout(100); await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); };
    const nativeMetrics = () => page.evaluate(() => ({ innerWidth, innerHeight, outerWidth, dpr: devicePixelRatio, visualScale: visualViewport.scale,
        rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize), cssZoom: getComputedStyle(document.documentElement).zoom }));
    const readyWindow = async () => {
        for (let attempt = 0; ; attempt++) {
            try { input('geometry'); return; }
            catch (error) { if (attempt === 49) throw error; await page.waitForTimeout(100); }
        }
    };
    const reset = async () => { input('key', '0'); await settle(); };
    const resize = async width => { const bounds = JSON.parse(input('resize', String(width), '1000')); await settle(); assert.equal(bounds.width, width); return bounds; };
    const advance = async (target, baseline) => {
        for (let step = 0; step < 12; step++) {
            const metrics = await nativeMetrics();
            const factor = textOnly ? metrics.rootFont / baseline.rootFont : metrics.dpr / baseline.dpr;
            if (Math.abs(factor - target) < .015) return metrics;
            assert.ok(factor < target + .015, `native zoom overshot ${target}: ${factor}`);
            input('key', 'equal'); await settle();
        }
        throw new Error(`Native shortcut failed to reach ${target}`);
    };
    await page.setContent('<title>CEM native zoom probe</title><span style="font:16px monospace">Zoom calibration</span><div style="width:100px;height:100px"></div>');
    await settle(); await readyWindow(); await resize(1280); await reset();
    const calibration = () => page.evaluate(() => { const node = document.querySelector('span'), range = document.createRange(); range.selectNodeContents(node);
        return { font: parseFloat(getComputedStyle(node).fontSize), textWidth: range.getBoundingClientRect().width, boxWidth: document.querySelector('div').getBoundingClientRect().width }; });
    const original = { ...await nativeMetrics(), ...await calibration() };
    await advance(2, original);
    const enlarged = { ...await nativeMetrics(), ...await calibration(), window: JSON.parse(input('geometry')) };
    assert.equal(enlarged.window.width, 1280); assert.equal(enlarged.boxWidth, 100); assert.equal(enlarged.visualScale, 1);
    if (textOnly) {
        assert.equal(enlarged.innerWidth, original.innerWidth); assert.equal(enlarged.dpr, original.dpr);
        assert.equal(enlarged.font, original.font * 2); assert.ok(Math.abs(enlarged.textWidth / original.textWidth - 2) < .02);
    } else {
        assert.equal(enlarged.innerWidth, 640); assert.equal(enlarged.dpr, original.dpr * 2); assert.equal(enlarged.font, original.font);
    }
    await reset();
    const restored = { ...await nativeMetrics(), ...await calibration() };
    assert.equal(restored.innerWidth, original.innerWidth); assert.equal(restored.font, original.font); assert.equal(restored.dpr, original.dpr);
    calibrations.push({ mode, original, enlarged, restored });
    await writeFile(join(output, 'calibration.json'), JSON.stringify(calibrations, null, 2) + '\n');
    console.error(`${mode}: native shortcut calibration passed`);
    if (actionType) await installActionSamples(page);
    const priceOptions = priceReset && { page, mode, themes, reset, resize, advance, nativeMetrics, settle, output };
    if (priceReset) {
        await page.setContent('<!doctype html><html lang="en"><title>CEM native zoom probe</title><button type="reset">Reset</button></html>');
        await measureReset(priceOptions, null);
    }
    for (const fixture of fixtures) {
        const standalone = fixture.startsWith('cem-menu-keynav');
        const fixtureRoot = standalone ? 'body' : 'cem-gallery-page > [part=content]';
        const errors = [], onError = error => errors.push(error.message); page.on('pageerror', onError);
        await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/${fixture.replace(/-open$/, '')}.html`);
        if (fixture === 'cem-menu-keynav-rtl') await page.waitForURL('**/cem-menu-keynav.html#rtl');
        await page.evaluate(() => { document.title = 'CEM native zoom probe'; });
        try { await page.locator(['cem-table-gallery', 'cem-app-bar-gallery', 'cem-badge-gallery', 'cem-alert-gallery', 'cem-progress-gallery', 'cem-progress-spinner-gallery', 'cem-skeleton-gallery', 'cem-toast-gallery', 'cem-stack-gallery', 'cem-grid-gallery', 'cem-divider-gallery', 'cem-text-gallery', 'cem-avatar-gallery', 'cem-icon-gallery', 'cem-media-preview-gallery', 'cem-data-view-gallery', 'cem-option-gallery', 'cem-option-group-gallery'].includes(fixture)
            ? `cem-gallery-page > [part=content] ${fixture.replace(/-gallery$/, '')} :is([part~=root],[part~=content]):visible`
            : fixture === 'index' ? `${fixtureRoot} main a[href]`
            : `${fixtureRoot} :is(button,input:not([type=hidden]),select,textarea,summary,[contenteditable]):visible`).first().waitFor(); }
        catch (error) {
            await writeFile(join(output, `${fixture}-startup.html`), await page.content());
            await writeFile(join(output, `${fixture}-startup.json`), JSON.stringify({ errors, message: error.message }, null, 2) + '\n');
            throw error;
        }
        if (standalone) {
            // Raw search fields exist before independent menu declarations finish.
            // Wait for each top-level owner, not the first raw native input.
            for (const menu of await page.locator('main > section[dir] > section > cem-menu').all()) {
                await menu.locator(':scope > [part~=composite] > cem-menu-item > button').first().waitFor();
            }
            for (const dropdown of await page.locator('main > section[dir] cem-dropdown').all()) {
                await dropdown.locator('[part=base] button').waitFor();
            }
        }
        await page.waitForLoadState('networkidle');
        await page.evaluate(async preserveHeader => {
            const host = document.querySelector('cem-gallery-page') ?? document.body;
            if (!preserveHeader) host.dataset.cemDensity = 'normal';
            await window.cemPlaygroundRuntime.whenRenderSettled(host);
            for (let round = 0; round < 3; round++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => setTimeout(done, 100));
            }
            await document.fonts.ready;
        }, sliderInsets);
        const fontDelivery = ['cem-icon-button', 'cem-icon-button-gallery', 'cem-icon', 'cem-icon-gallery'].includes(fixture) ? await page.evaluate(loadIconFonts) : null;
        await readyWindow(); await resize(1280); await reset();
        if (priceReset) {
            await measureReset(priceOptions, reports);
            if (textOnly) await measureReset(priceOptions, [], await openNarrowPriceGallery(page));
            assert.deepEqual(errors, []);
            page.off('pageerror', onError);
            continue;
        }
        if (actionType || sliderInsets) {
            for (const narrow of comparison || sliderInsets ? [true] : [false, true]) {
                const target = narrow && textOnly ? await openNarrowPriceGallery(page, sliderInsets) : page;
                if (narrow && !textOnly) await resize(640);
                const baseline = await nativeMetrics();
                const metrics = await advance(2, baseline);
                const kind = mode + (narrow ? '-narrow' : '-wide');
                const rows = sliderInsets
                    ? await measureGalleryInsets({ page, target, themes, kind, output, demoDensity })
                    : await measureActions({ page, target, themes, kind, touch: false, output, comparison });
                reports.push(...rows.map(row => ({ ...row, baselineMetrics: baseline, metrics })));
                await reset();
                const restored = await nativeMetrics();
                assert.equal(restored.dpr, baseline.dpr);
                assert.equal(restored.rootFont, baseline.rootFont);
            }
            assert.deepEqual(errors, []);
            page.off('pageerror', onError);
            continue;
        }
        if (interactions && fixture === 'cem-dropdown-gallery') {
            // Opening the tested menu dismisses authored auto popovers. Establish the
            // closed native baseline before measuring controls for zoom-reset checks.
            for (let attempt = 0; await page.locator(':popover-open').count(); attempt++) {
                assert.ok(attempt < 20, 'initial dropdown popovers must dismiss');
                await page.keyboard.press('Escape'); await settle();
            }
        }
        if (fixture.endsWith('-open')) {
            const demo = page.locator('cem-demo-element[legend="Open submenu selection"] [slot=demo]');
            await demo.getByRole('menuitem', { name: 'File', exact: true }).click();
            await demo.getByRole('menuitem', { name: 'More', exact: true }).click();
            await demo.getByRole('menuitem', { name: 'Deep command', exact: true }).waitFor();
        }
        for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
            await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
            for (const density of ['normal', 'compact', 'super-compact']) {
                await page.locator(fixtureRoot).evaluate((node, values) => { if (node === document.body) node.classList.remove('cem-theme-light'); node.dataset.theme = `cem-theme-${values.theme}`; node.dataset.cemDensity = values.density; }, { theme, density });
                await reset(); const baseline = await nativeMetrics();
                const heights = await page.locator(fixtureRoot).evaluate(node => [...node.querySelectorAll('button,a[href],input:not([type=hidden]),textarea,select,[contenteditable]')].filter(n => n.checkVisibility({ checkVisibilityCSS: true })).map(n => { const r = n.getBoundingClientRect(); return [r.width, r.height]; }));
                assert.ok(heights.length > 0, `${fixture}: baseline requires rendered controls`);
                const factors = interactions ? (textOnly ? [2] : [2, 4]) : textOnly ? [1, 1.2, 1.5, 2] : [1, mode.startsWith('chromium') ? 1.25 : 1.2, 1.5, 2, 4];
                const record = async (factor, kind, metrics) => {
                    await page.evaluate(() => scrollTo(0, 0)); await settle();
                    const nativeWindow = JSON.parse(input('geometry'));
                    assert.equal(nativeWindow.width, kind === 'window-resize-640' ? 640 : 1280);
                    const observed = await page.evaluate(measureTextReflow, { mode: 'native', fixture });
                    if (assertReflow) assert.ok(observed.pageWidth <= observed.viewport + 1, `${fixture}: document width ${observed.pageWidth} exceeds viewport ${observed.viewport}`);
                    const zone = await page.locator(fixtureRoot).evaluate(node => getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim());
                    assert.ok(observed.visibleControls > 0 && observed.media.fine);
                    if (density === 'super-compact') assert.equal(zone, '0px');
                    reports.push({ browser: mode.split('-')[0], version: browser.version(), mode, fixture, theme, colorScheme, density, kind, factor, zone, metrics, nativeWindow, fontDelivery, ...observed });
                    if (representative && density === 'super-compact' && factor >= 2) input('screenshot', join(output, `${fixture}-${kind}-${factor}.png`));
                };
                for (const factor of factors) {
                    const metrics = await advance(factor, baseline);
                    assert.equal(metrics.visualScale, 1);
                    if (textOnly) { assert.equal(metrics.innerWidth, baseline.innerWidth); assert.equal(metrics.dpr, baseline.dpr); }
                    else assert.ok(Math.abs(metrics.innerWidth - baseline.innerWidth / factor) <= 1);
                    if (interactions) {
                        let checks;
                        try { checks = await verifyEnlargedInteractions(page, fixture, mode.startsWith('chromium') ? async (x, y, delta = 0) => {
                                const metrics = await nativeMetrics(), window = JSON.parse(input('geometry'));
                                const scale = metrics.dpr;
                                const chromeHeight = window.height - metrics.innerHeight * scale;
                                input('pointer', String(Math.round(x * scale)), String(Math.round(chromeHeight + y * scale)), String(Math.sign(delta) * Math.min(50, Math.ceil(Math.abs(delta) / 40))));
                            } : undefined, () => input('key', 'Return')); }
                        catch (error) {
                            await page.waitForTimeout(500);
                            const delayed = await page.evaluate(() => ({ active: document.activeElement?.outerHTML, bounds: document.activeElement?.getBoundingClientRect().toJSON(), popovers: [...document.querySelectorAll(':popover-open')].map(n => ({ tag: n.tagName, style: n.getAttribute('style'), bounds: n.getBoundingClientRect().toJSON() })) }));
                            interactionFailures.push({ delayed, mode, fixture, theme, colorScheme, density, factor, message: error.message });
                            await writeFile(join(output, 'interaction-failures.json'), JSON.stringify(interactionFailures, null, 2));
                            if (interactionFailures.length === 1) input('screenshot', join(output, 'interaction-failure.png'));
                            checks = { failure: error.message };
                            await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Tab'); await settle();
                        }
                        await writeFile(join(output, 'interactions.partial.json'), JSON.stringify([...reports.filter(row => row.interactions).map(row => ({ fixture: row.fixture, theme: row.theme, colorScheme: row.colorScheme, density: row.density, factor: row.factor, checks: row.interactions })), { fixture, theme, colorScheme, density, factor, checks }], null, 2));
                        await record(factor, textOnly ? 'text-zoom' : 'page-zoom', metrics);
                        reports.at(-1).interactions = checks;
                    } else await record(factor, textOnly ? 'text-zoom' : 'page-zoom', metrics);
                }
                await reset();
                if (!textOnly && !interactions) { await resize(640); const metrics = await nativeMetrics(); assert.equal(metrics.innerWidth, 640); await record(1, 'window-resize-640', metrics); await resize(1280); }
                const restored = await nativeMetrics(); assert.equal(restored.innerWidth, baseline.innerWidth); assert.equal(restored.dpr, baseline.dpr); assert.equal(restored.rootFont, baseline.rootFont);
                const after = await page.locator(fixtureRoot).evaluate(node => [...node.querySelectorAll('button,a[href],input:not([type=hidden]),textarea,select,[contenteditable]')].filter(n => n.checkVisibility({ checkVisibilityCSS: true })).map(n => { const r = n.getBoundingClientRect(); return [r.width, r.height]; }));
                assert.equal(after.length, heights.length);
                if (density === 'super-compact') assert.ok(after.every((r, i) => r.every((n, j) => Math.abs(n - heights[i][j]) < .1)), 'native zoom reset must restore super-compact baseline geometry');
            }
        }
        assert.deepEqual(errors, []); page.off('pageerror', onError);
        await writeFile(join(output, 'observations.partial.json'), JSON.stringify(reports, null, 2) + '\n');
        console.error(`${mode} ${fixture}: measured`);
    }
    await writeFile(join(output, 'observations.json'), JSON.stringify(reports, null, 2) + '\n');
    if (interactionFailures.length) { console.error(`${interactionFailures.length} interaction conditions failed`); process.exitCode = 1; }
    console.log(`Measured ${reports.length} native conditions; evidence: ${output}`);
} finally {
    await browser?.close();
    if (xvfb && xvfb.exitCode === null && xvfb.signalCode === null) {
        const stopped = new Promise(done => xvfb.once('exit', done));
        xvfb.kill(); await stopped;
    }
    if (server.listening) await new Promise(done => server.close(done));
    await rm(directory, { recursive: true, force: true });
}
