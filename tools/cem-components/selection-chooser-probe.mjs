import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { verifyPairedChooser } from './selection-chooser-paired.mjs';

const root = resolve(import.meta.dirname, '../..');
assert.ok(process.argv[2], 'Supply a fresh evidence directory');
const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(browserName));
const matrix = process.argv.includes('--matrix'), layoutOnly = process.argv.includes('--layout-only');
const paired = process.argv.includes('--paired');
const requireCumulative = process.argv.includes('--require-cumulative');
assert.ok(!requireCumulative || paired);
assert.ok(!(paired && layoutOnly));
assert.ok(!(matrix && layoutOnly), 'Keep layout evidence separate from interaction runs');
await mkdir(output, { recursive: false });
if (paired) {
    for (const path of ['tools/cem-components/selection-chooser-probe.mjs', 'tools/cem-components/selection-chooser-paired.mjs',
        'packages/cem-components/prototypes/selection-chooser.html'])
        await writeFile(resolve(output, path.split('/').at(-1)), await readFile(resolve(root, path)));
}
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { const bytes = await readFile(file); response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes); }
    catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[browserName].launch(), observations = [];
const configurations = [];
for (const theme of matrix || layoutOnly ? ['light', 'dark', 'contrast-light'] : ['light'])
    for (const width of matrix ? [320, 1280] : layoutOnly ? [320] : [1280]) for (const hasTouch of matrix ? [false, true] : [false])
        configurations.push({ theme, width, hasTouch, forcedColors: 'none' });
if (matrix || layoutOnly) configurations.push({ theme: 'light', width: 320, hasTouch: false, forcedColors: 'active' });
if (matrix && paired) configurations.push({ theme: 'dark', width: 320, hasTouch: false, forcedColors: 'active' });
try {
    for (const configuration of configurations) for (const textSpacing of [false, true]) {
        const context = await browser.newContext({ viewport: { width: configuration.width, height: 900 }, hasTouch: configuration.hasTouch,
            colorScheme: configuration.theme === 'dark' ? 'dark' : 'light', forcedColors: configuration.forcedColors });
        const page = await context.newPage(), errors = [], steps = [], geometry = [];
        page.on('pageerror', error => errors.push(String(error)));
        const settle = async () => {
            await page.evaluate(async () => { for (const island of document.querySelectorAll('template[data-cem-island=instance]')) await window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement); });
            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        };
        const activate = async locator => { await locator.scrollIntoViewIfNeeded(); await locator[configuration.hasTouch ? 'tap' : 'click'](); await settle(); };
        const button = name => page.getByRole('button', { name, exact: true });
        const sample = async dialog => {
            const popupId = dialog ? await dialog.getAttribute('id') : null;
            const measured = await page.evaluate(measureTargetSpacing, { fixture: 'selection-chooser', allContent: true, popupId });
            assert.ok(measured.pageWidth <= configuration.width + 1);
            const targets = measured.targets.filter(target => target.densityBoundary === 'normal');
            assert.ok(targets.length);
            for (const target of targets) { assert.equal(target.zone, '3rem'); assert.equal(target.guard, '0.5rem'); assert.equal(target.sizeCandidate, true, target.name); }
            const state = dialog ? await dialog.getAttribute('aria-labelledby') : 'closed';
            if (layoutOnly) {
                const layout = await page.evaluate(measureTextReflow, { mode: textSpacing ? 'spacing' : 'baseline', fixture: 'selection-chooser' });
                assert.equal(layout.clippedTextCount, 0, JSON.stringify(layout.clippedText));
                assert.equal(layout.textEdgeCount, 0, JSON.stringify(layout.textEdges));
                geometry.push({ state, targets, layout });
            } else geometry.push({ state, targets });
        };
        const denseGeometry = () => page.locator('[data-cem-density=super-compact] [role=option]').evaluateAll(nodes => nodes.map(node => {
            const rect = node.getBoundingClientRect(), style = getComputedStyle(node);
            return { name: node.textContent, width: rect.width, height: rect.height, zone: style.getPropertyValue('--cem-coupling-zone-min').trim(), row: style.getPropertyValue('--cem-list-row-height').trim() };
        }));
        const result = { browser: browserName, version: browser.version(), ...configuration, textSpacing, layoutOnly, paired, requireCumulative, steps, geometry };
        try {
            await context.route('**/selection-chooser.html?*', async route => {
                assert.equal(route.request().method(), 'GET');
                await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Submission receipt</title>' });
            });
            await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/prototypes/selection-chooser.html`);
            await expect(button('Choose person with larger controls')).toBeVisible({ timeout: 60000 });
            await page.evaluate(theme => { document.body.dataset.theme = `cem-theme-${theme}`; }, configuration.theme);
            if (textSpacing) await page.evaluate(installTextSpacing);
            await settle(); if (textSpacing) assertSpacing(await page.evaluate(spacingSamples));
            result.appliedTheme = await page.evaluate(() => { const style = getComputedStyle(document.body); return {
                name: document.body.dataset.theme, scheme: style.colorScheme, background: style.backgroundColor,
                foreground: style.color, comfort: style.getPropertyValue('--cem-palette-comfort').trim(),
                actionOutline: style.getPropertyValue('--cem-action-outline-display').trim(),
                forcedColors: matchMedia('(forced-colors: active)').matches,
            }; });
            assert.equal(result.appliedTheme.name, `cem-theme-${configuration.theme}`);
            assert.equal(result.appliedTheme.forcedColors, configuration.forcedColors === 'active');
            assert.equal(result.appliedTheme.actionOutline, configuration.theme === 'contrast-light' ? 'block' : 'none');
            if (configuration.forcedColors === 'none') {
                assert.equal(result.appliedTheme.scheme, configuration.theme === 'dark' ? 'dark' : 'light');
                const channels = result.appliedTheme.background.match(/[\d.]+/g).map(Number).slice(0, 3);
                assert.equal(channels.every(channel => channel < 128), configuration.theme === 'dark');
            }

            const dense = page.locator('cem-select[label="Dense person"]'), normal = page.locator('cem-select[label="Larger person"]');
            const value = locator => locator.evaluate(node => node.value);
            const baseline = await denseGeometry();
            assert.ok(baseline.filter(row => row.height > 0).every(row => row.zone === '0px' && row.row === '1lh'));
            await sample();
            if (layoutOnly) {
                for (const kind of ['person', 'time']) {
                    await activate(button(`Choose ${kind} with larger controls`));
                    const dialog = page.getByRole('dialog', { name: `Larger ${kind} chooser`, exact: true });
                    await expect(dialog).toBeVisible();
                    if (kind === 'time') await activate(button('Show larger times'));
                    await sample(dialog);
                    await page.screenshot({ path: resolve(output, `${configuration.theme}-${configuration.forcedColors}-${kind}-${textSpacing}.png`), fullPage: true });
                    if (kind === 'time') await page.keyboard.press('Escape');
                    await page.keyboard.press('Escape'); await expect(button(`Choose ${kind} with larger controls`)).toBeFocused();
                }
                observations.push({ ...result, outcome: 'passed' });
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2));
                console.log(`${browserName} ${configuration.theme} spacing=${textSpacing}: layout passed`);
                continue;
            }
            if (paired) {
                await verifyPairedChooser({ page, result, output, settle, activate, sample });
                assert.deepEqual(await denseGeometry(), baseline);
                assert.deepEqual(errors, []);
                observations.push({ ...result, outcome: 'passed' });
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2));
                console.log(`${browserName} ${configuration.theme} ${configuration.width} touch=${configuration.hasTouch} spacing=${textSpacing} forced=${configuration.forcedColors}: paired chooser passed`);
                continue;
            }
            await activate(dense.getByRole('option', { name: 'Grace Hopper', exact: true }));
            await expect.poll(() => value(normal)).toBe('grace'); steps.push('dense select updates alternate');
            await activate(button('Choose person with larger controls'));
            const personDialog = page.getByRole('dialog', { name: 'Larger person chooser', exact: true });
            await expect(personDialog).toBeVisible(); await sample(personDialog);
            await expect(normal.getByRole('option', { name: 'Unavailable person' })).toHaveAttribute('aria-disabled', 'true');
            await activate(normal.getByRole('option', { name: 'Ada Lovelace', exact: true }));
            await expect.poll(() => value(dense)).toBe('ada'); steps.push('alternate select updates dense');
            await page.keyboard.press('Escape'); await expect(button('Choose person with larger controls')).toBeFocused();
            await activate(dense.getByRole('option', { name: 'Grace Hopper', exact: true }));
            await activate(button('Reset person')); await expect.poll(() => value(dense)).toBe('ada');
            await expect.poll(() => value(normal)).toBe('ada'); steps.push('person reset');
            const denseTime = page.getByRole('combobox', { name: 'Dense meeting time', exact: true });
            const normalTime = page.locator('#larger-time');
            await activate(denseTime); await page.keyboard.press('Control+a'); await page.keyboard.type('09:30');
            await expect(normalTime).toHaveValue('09:30'); await settle(); steps.push('native dense time edit updates alternate');
            await page.keyboard.press('Escape'); await page.keyboard.press('Home'); await page.keyboard.press('Shift+ArrowRight');
            const selection = await denseTime.evaluate(node => { window.chooserInput = node; return [node.selectionStart, node.selectionEnd, node.selectionDirection]; });
            await activate(button('Choose time with larger controls'));
            const timeDialog = page.getByRole('dialog', { name: 'Larger time chooser', exact: true });
            await expect(timeDialog).toBeVisible(); await sample(timeDialog);
            await page.keyboard.press('Escape'); await expect(button('Choose time with larger controls')).toBeFocused();
            assert.deepEqual(await denseTime.evaluate(node => [node.selectionStart, node.selectionEnd, node.selectionDirection]), selection);
            assert.equal(await denseTime.evaluate(node => node === window.chooserInput), true);
            await expect(denseTime).toHaveValue('09:30'); steps.push('unchanged chooser preserves native input identity, value and selection');
            // Keyboard return avoids pointer placement changing the retained selection.
            await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await expect(denseTime).toBeFocused();
            await page.keyboard.press('Control+z'); await expect(denseTime).toHaveValue('09:00');
            await expect(normalTime).toHaveValue('09:00'); steps.push('native undo retained across unchanged chooser');
            await page.keyboard.press('Escape');
            await activate(button('Choose time with larger controls'));
            await activate(button('Show larger times'));
            const choices = timeDialog.getByRole('option'); await expect(choices).toHaveCount(3);
            await sample(timeDialog);
            await activate(timeDialog.getByRole('option', { name: '10:00', exact: true }));
            await expect(denseTime).toHaveValue('10:00'); steps.push('alternate time selection updates dense');
            await activate(timeDialog.getByRole('button', { name: 'Done', exact: true }));
            await expect(button('Choose time with larger controls')).toBeFocused();
            for (const [form, field, expected] of [['Person', 'person', 'ada'], ['Time', 'meeting', '10:00']]) {
                assert.deepEqual(await page.getByRole('form', { name: `${form} form`, exact: true }).evaluate(node => [...new FormData(node)]), [[field, expected]]);
                const pending = page.waitForEvent('popup'); await activate(button(`Submit ${form.toLowerCase()}`)); const receipt = await pending;
                await receipt.waitForLoadState('domcontentloaded'); assert.deepEqual([...new URL(receipt.url()).searchParams], [[field, expected]]); await receipt.close();
            }
            steps.push('two native GET submissions without duplicate values');
            await activate(button('Reset time')); await expect(denseTime).toHaveValue('09:00'); await expect(normalTime).toHaveValue('09:00'); steps.push('time reset');
            await settle(); assert.deepEqual(await denseGeometry(), baseline); await sample(); steps.push('dense geometry unchanged');
            assert.deepEqual(errors, []);
            observations.push({ ...result, outcome: 'passed' });
            await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2));
            if (configuration.theme === 'light' && !configuration.hasTouch && !textSpacing) await page.screenshot({ path: resolve(output, `closed-${configuration.width}-${configuration.forcedColors}.png`), fullPage: true });
            console.log(`${browserName} ${configuration.theme} ${configuration.width} touch=${configuration.hasTouch} spacing=${textSpacing}: passed`);
        } catch (error) {
            const failure = { ...result, outcome: 'failed', error: String(error.stack), errors,
                diagnostics: await page.evaluate(() => [...document.querySelectorAll('template[data-cem-island=instance]')].map(node => ({ tag: node.parentElement.localName, errors: window.cemPlaygroundRuntime.diagnosticsFor(node.parentElement) })).filter(row => row.errors.length)), html: await page.content() };
            await writeFile(resolve(output, 'failure.json'), JSON.stringify(failure, null, 2));
            await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }); throw error;
        } finally { await context.close(); }
    }
} finally {
    console.log('Closing browser'); await browser.close();
    console.log('Closing fixture server'); await new Promise(done => server.close(done));
    console.log('Fixture teardown complete');
}
