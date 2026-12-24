import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { runSliderBrowsers } from './slider-browser-runs.mjs';
import { actionComparison, installActionSamples, measureOverrides } from './action-typography.mjs';
import { withLoadDiagnostics } from './load-diagnostics.mjs';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
const comparison = actionComparison(process.argv);
await mkdir(output);
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
await runSliderBrowsers({ chromium, firefox }, async (engine, browser, touch) => {
    const id = engine + '-' + (touch ? 'touch' : 'mouse');
    const context = await browser.newContext({ hasTouch: touch });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        const path = resolve(root, '.' + url.pathname);
        if (url.origin !== 'http://127.0.0.1' || !path.startsWith(root + '/')) return route.abort();
        return route.fulfill({ path }).catch(() => route.abort());
    });
    await installActionSamples(page);
    await withLoadDiagnostics(page, resolve(output, id), { engine, touch }, async () => {
        await page.goto('http://127.0.0.1/packages/cem-components/playgrounds/cem-slider-gallery.html');
        await page.waitForLoadState('networkidle');
        await page.locator('cem-gallery-page').evaluate(async node => {
            node.dataset.cemDensity = 'normal';
            await window.cemPlaygroundRuntime.whenRenderSettled(node);
        });
        await measureOverrides(page, { id, touch, output, themes, comparison });
        assert.deepEqual(errors, []);
    });
    await context.close();
});
