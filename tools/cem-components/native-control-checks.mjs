import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

export async function verifyNativeControls(browser, baseUrl) {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto(new URL('cem-expansion.html', baseUrl).href);
        const expansion = page.locator('.properties cem-expansion').last();
        const header = expansion.locator('[part=header]'), panel = expansion.locator('[part=panel]');
        await header.waitFor();
        await expansion.evaluate(node => window.cemPlaygroundRuntime.whenRenderSettled(node));
        await header.click(); await expect(panel).toBeVisible();
        await expansion.locator('input').fill('Retained draft'); await header.focus();
        const original = await header.elementHandle();
        for (const level of ['1', '2', '6', 'invalid']) {
            await expansion.evaluate(async (node, value) => {
                node.setAttribute('heading-level', value); await window.cemPlaygroundRuntime.whenRenderSettled(node);
            }, level);
            await expect(expansion.getByRole('heading', { level: level === 'invalid' ? 3 : Number(level) })).toHaveCount(1);
            assert.equal(await original.evaluate(node => node.isConnected && node === document.activeElement), true);
            await expect(expansion.locator('input')).toHaveValue('Retained draft');
        }
        await header.press('Space'); await expect(panel).not.toBeVisible();
        await header.press('Enter'); await expect(panel).toBeVisible();

        await page.goto(new URL('cem-progress-spinner.html', baseUrl).href);
        const spinner = page.locator('.properties cem-progress-spinner').last();
        const progress = spinner.getByRole('progressbar');
        await spinner.locator('progress').waitFor({ state: 'attached' });
        await spinner.evaluate(node => window.cemPlaygroundRuntime.whenRenderSettled(node));
        const semantic = await progress.elementHandle(), svg = await spinner.locator('svg').elementHandle();
        for (const [value, max, expectedValue, expectedMax] of [['', '0', 0, 100], ['bad', '0', 0, 100],
            ['5', '0', 5, 100], ['120', '80', 80, 80], ['3', '12', 3, 12], [null, '12', 0, 12]]) {
            await spinner.evaluate(async (node, values) => {
                const [value, max] = values;
                if (value === null) node.removeAttribute('value'); else node.setAttribute('value', value);
                node.setAttribute('max', max); node.setAttribute('label', 'Task progress');
                await window.cemPlaygroundRuntime.whenRenderSettled(node);
            }, [value, max]);
            await expect(progress).toHaveCount(1); await expect(progress).toHaveAccessibleName('Task progress');
            assert.deepEqual(await progress.evaluate(node => [node.value, node.max, node.position]),
                [expectedValue, expectedMax, value === null ? -1 : expectedValue / expectedMax]);
            assert.equal(await semantic.evaluate(node => node.isConnected), true);
            assert.equal(await svg.evaluate(node => node.isConnected), true);
            await expect(spinner.locator('[role=progressbar],[aria-valuenow]')).toHaveCount(0);
        }
        for (const reducedMotion of ['no-preference', 'reduce']) {
            await page.emulateMedia({ forcedColors: 'active', reducedMotion });
            const state = await spinner.evaluate(node => {
                const indicator = node.querySelector('[part=indicator]'), track = node.querySelector('[part=track]');
                const progress = node.querySelector('progress');
                const color = value => {
                    const probe = document.createElement('span'); probe.style.color = value; document.body.append(probe);
                    const result = getComputedStyle(probe).color; probe.remove(); return result;
                };
                return { indicator: getComputedStyle(indicator).stroke, track: getComputedStyle(track).stroke,
                    highlight: color('Highlight'), gray: color('GrayText'), animation: getComputedStyle(indicator).animationName,
                    adjustment: getComputedStyle(node.querySelector('[part=root]')).forcedColorAdjust,
                    display: getComputedStyle(progress).display, hidden: progress.hidden || progress.getAttribute('aria-hidden') === 'true' };
            });
            assert.equal(state.indicator, state.highlight); assert.equal(state.track, state.gray);
            assert.equal(state.adjustment, 'auto'); assert.equal(state.hidden, false); assert.notEqual(state.display, 'none');
            if (reducedMotion === 'reduce') assert.equal(state.animation, 'none'); else assert.notEqual(state.animation, 'none');
        }
        assert.deepEqual(errors, []);
        console.log(`Native heading/progress retention, normalized ranges and forced colors passed: ${baseUrl}`);
    } finally { await page.close(); }
}
