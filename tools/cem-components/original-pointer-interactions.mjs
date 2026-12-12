import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { assertOriginalDemoCandidates } from './original-demo-layout-probe.mjs';

// Representative native input routes for the original geometric samples.
// Other bundle controls remain geometry-only; no synthetic events or caret fixes.
export async function verifyOriginalPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const openStates = [];
    const observe = async state => {
        const measurement = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measurement.pageWidth <= measurement.viewport + 1);
        assertOriginalDemoCandidates(measurement);
        openStates.push({ state, ...measurement });
    };
    const trusted = async control => {
        const target = await control.elementHandle();
        await target.evaluate(node => {
            window.originalPointerClicks = [];
            window.originalPointerListener = event => window.originalPointerClicks.push({ trusted: event.isTrusted, detail: event.detail });
            node.addEventListener('click', window.originalPointerListener);
        });
        try {
            await activate(control);
            const clicks = await page.evaluate(() => window.originalPointerClicks);
            assert.equal(clicks.length, 1, 'one activation must dispatch exactly one click');
            assert.equal(clicks[0].trusted, true);
            // detail is the browser's consecutive click count, not an event count.
            // Nearby rapid native taps may legitimately produce 2 or more.
            assert.ok(Number.isInteger(clicks[0].detail) && clicks[0].detail > 0);
            checks.push({ trustedPointerClick: clicks[0] });
        } finally {
            await target.evaluate(node => node.removeEventListener('click', window.originalPointerListener));
            await target.dispose();
        }
        checks.push('one trusted native pointer activation');
    };
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    if (fixture === 'cem-bundle') {
        for (const name of ['Bundled field', 'Bundled notes', 'Bundled text field']) {
            const control = page.getByRole('textbox', { name, exact: true });
            const original = await control.inputValue();
            await activate(control); await expect(control).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.type('Pointer draft');
            if (name === 'Bundled notes') { await page.keyboard.press('Enter'); await page.keyboard.type('Second line'); }
            const expected = name === 'Bundled notes' ? 'Pointer draft\nSecond line' : 'Pointer draft';
            await expect(control).toHaveValue(expected); await observe(`${name}: edited`);
            await activate(page.getByRole('heading', { level: 1 }).first());
            await expect(control).toHaveValue(expected);
            await activate(control); await expect(control).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.type(original); await settle();
            await expect(control).toHaveValue(original);
            checks.push(`${name}: native pointer focus, keyboard edit, blur persistence and restore`);
        }
        const checkbox = page.getByRole('checkbox', { name: 'Bundled cem-checkbox', exact: true });
        const original = await checkbox.isChecked();
        await activate(checkbox); assert.equal(await checkbox.isChecked(), !original);
        await activate(checkbox); assert.equal(await checkbox.isChecked(), original);
        await trusted(page.getByRole('button', { name: 'Bundled action', exact: true }));
        const header = page.locator('cem-table[label="Sortable records"]').getByRole('columnheader').first();
        assert.equal(await header.getAttribute('aria-sort'), null);
        for (const direction of ['ascending', 'descending', null]) {
            await activate(header.getByRole('button')); assert.equal(await header.getAttribute('aria-sort'), direction);
        }
        checks.push('checkbox toggles and table sort cycle restore');
        await observe('bundle restored');
    } else if (fixture === 'cem-action-gallery') {
        const matrix = demo('Intent and bend').locator('.matrix');
        const controls = matrix.getByRole('button');
        assert.equal(await controls.count(), 15);
        for (const control of await controls.all()) await trusted(control);
        await observe('all matrix actions activated');
        const group = demo('Controlled selection').getByRole('group', { name: 'Layout choice' });
        const compact = group.getByRole('button', { name: 'Compact', exact: true });
        const comfortable = group.getByRole('button', { name: 'Comfortable', exact: true });
        await trusted(comfortable); await expect(comfortable).toHaveAttribute('aria-pressed', 'true');
        await expect(compact).toHaveAttribute('aria-pressed', 'false'); await observe('comfortable selected');
        await trusted(compact); await expect(compact).toHaveAttribute('aria-pressed', 'true');
        await expect(comfortable).toHaveAttribute('aria-pressed', 'false'); await observe('selection restored');
    } else if (fixture === 'cem-icon-button-gallery') {
        const scope = demo('Command activation');
        await trusted(scope.getByRole('button', { name: 'Run command', exact: true }));
        await expect(scope.getByRole('status')).toHaveText('Last activation: click');
        await observe('command status');
    } else {
        assert.equal(fixture, 'cem-menu-item-gallery');
        const scope = demo('Open submenu selection');
        const item = name => scope.getByRole('menuitem', { name, exact: true });
        await activate(item('File')); await expect(item('New')).toBeVisible(); await observe('first submenu');
        await activate(item('More')); await expect(item('Deep command')).toBeVisible(); await observe('nested submenu');
        await trusted(item('Deep command')); await expect(item('File')).toBeFocused();
        assert.equal(await scope.locator(':popover-open').count(), 0);
        await activate(item('File')); await activate(item('More'));
        await activate(scope.getByRole('button', { name: 'Outside the menu', exact: true }));
        assert.equal(await scope.locator(':popover-open').count(), 0);
        await observe('outside dismissal');
        checks.push('nested leaf activation restores focus; outside pointer closes both panels');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, openStates };
}
