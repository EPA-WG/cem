import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

/** Production declarations and real browser input; no fixture behavior adapter. */
export async function verifySupplementalTooltips(browser, baseUrl) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto(new URL('cem-tooltip-gallery.html', baseUrl).href);
        // Sibling demos can still shift the page while the selected demo is ready.
        // Finish gallery rendering before native focus and pointer interactions.
        await page.waitForFunction(() => {
            const demos = [...document.querySelectorAll('cem-demo-element')];
            return demos.length > 0 && demos.every(demo => demo.getAttribute('data-state') === 'ready');
        });
        await page.evaluate(async () => {
            await Promise.all([...document.querySelectorAll('template[data-cem-island=instance]')]
                .map(island => window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement)));
            await document.fonts.ready;
        });
        const naming = page.locator('cem-demo-element[legend="Supplemental naming"]');
        await page.locator('cem-demo-element[legend="Supplemental naming"][data-state=ready]').waitFor({ state: 'attached' });
        const equal = naming.getByRole('button', { name: 'Save changes', exact: true });
        const equalOwner = naming.locator('cem-tooltip[message="Save changes"] [part=surface]');
        await expect(equal).not.toHaveAttribute('aria-describedby');
        await expect(naming.getByRole('button', { name: 'Bold', exact: true })).not.toHaveAttribute('aria-describedby');
        const authored = naming.getByRole('button', { name: 'Save document', exact: true });
        await expect(authored).toHaveAttribute('aria-description', 'Author-provided help');
        await expect(authored).not.toHaveAttribute('aria-describedby');
        await equal.hover();
        await expect(equalOwner).toBeVisible();
        await equalOwner.hover();
        await expect(equalOwner).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(equalOwner).not.toBeVisible();
        await equal.focus();
        // Moving away ends the Escape-suppressed hover session.
        await authored.hover(); await authored.focus(); await equal.focus();
        await expect(equalOwner).toBeVisible();
        await expect(equal).toBeFocused();
        await expect(equal).not.toHaveAttribute('aria-describedby');
        await page.keyboard.press('Escape');

        // Start the nested-menu case without a separate hover session left by
        // the naming/hover case; the nested example supplies its own pointer hint.
        await page.mouse.move(0, 0);
        await authored.focus(); await page.keyboard.press('Escape');
        await expect(naming.locator('[part=surface]:popover-open')).toHaveCount(0);
        const nested = page.locator('cem-demo-element[legend="Tooltips in nested menus"]');
        await page.locator('cem-demo-element[legend="Tooltips in nested menus"][data-state=ready]').waitFor({ state: 'attached' });
        await nested.evaluate(async root => {
            for (let pass = 0; pass < 4; pass++) await Promise.all([...root.querySelectorAll('cem-menu,cem-menu-item,cem-tooltip')]
                .map(host => window.cemPlaygroundRuntime.whenRenderSettled(host)));
            // Let native popup bindings finish their toggle/focus reconciliation.
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        });
        const panels = nested.locator('cem-menu[slot=submenu]');
        const source = nested.getByRole('menuitem', { name: 'Deep command', exact: true });
        const owner = nested.locator('cem-tooltip[trigger-for] [part=surface]');
        const pointerHint = nested.locator('cem-tooltip[message="Separate pointer help"] [part=surface]');
        await nested.locator('[slot=demo]').evaluate(node => node.scrollIntoView({ block: 'center' }));
        await nested.getByRole('menuitem', { name: 'File', exact: true }).focus();
        await page.keyboard.press('ArrowDown');
        await expect(nested.getByRole('menuitem', { name: 'More', exact: true })).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect(source).toBeFocused(); await expect(owner).toBeVisible();
        for (const panel of await panels.all()) await expect(panel).toBeVisible();
        await expect(source).not.toHaveAttribute('aria-expanded');
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        // Establish a fresh pointer-enter after keyboard entry may scroll the page.
        await page.mouse.move(0, 0);
        await nested.getByRole('button', { name: 'Hover help', exact: true }).hover();
        await expect(pointerHint).toBeVisible(); await expect(owner).toBeVisible();
        await expect(source).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(owner).not.toBeVisible(); await expect(source).toBeFocused();
        for (const panel of await panels.all()) await expect(panel).toBeVisible();
        await expect(pointerHint).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(pointerHint).not.toBeVisible();
        for (const panel of await panels.all()) await expect(panel).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panels.nth(1)).not.toBeVisible();
        await expect(nested.getByRole('menuitem', { name: 'More', exact: true })).toBeFocused();
        await expect(panels.nth(0)).toBeVisible();
        await page.keyboard.press('ArrowRight'); await expect(owner).toBeVisible();
        assert.equal(await source.evaluate(node => node.dispatchEvent(new PointerEvent('pointerdown', {
            pointerType: 'touch', bubbles: true, cancelable: true,
        }))), true, 'Tooltip must not cancel touch input');
        await expect(owner).not.toBeVisible();
        for (const panel of await panels.all()) await expect(panel).toBeVisible();
        await page.keyboard.press('Shift'); await expect(owner).toBeVisible();
        await nested.getByRole('button', { name: 'Outside menus', exact: true }).click();
        await expect(owner).not.toBeVisible();
        for (const panel of await panels.all()) await expect(panel).not.toBeVisible();
        const sourceHandle = await nested.locator('cem-menu-item[interaction-name="deep-help"] > button').elementHandle();
        await nested.locator('cem-tooltip[trigger-for]').evaluate(node => node.remove());
        assert.equal(await sourceHandle.evaluate(node => node.hasAttribute('aria-describedby')), false);
        assert.deepEqual(errors, []);
        console.log(`Supplemental tooltip naming, hover, nested menus, Escape, touch non-interception and cleanup passed: ${baseUrl}`);
    } finally { await page.close(); }
}
