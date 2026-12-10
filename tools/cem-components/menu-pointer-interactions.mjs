import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyMenuPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls, observeLayers }) {
    const openStates = [];
    const observe = async state => {
        const measurement = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measurement.pageWidth <= measurement.viewport + 1, 'menu state document overflow');
        const panels = await page.locator(':popover-open').evaluateAll(nodes => nodes.map(node => {
            const r = node.getBoundingClientRect();
            return { tag: node.localName, bounds: r.toJSON(), inViewport: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 };
        }));
        openStates.push({ ...measurement, state, panels });
        if (observeLayers) await observeLayers({ state, measurement, panels });
        assert.ok(panels.every(panel => panel.inViewport), `menu panels must fit viewport: ${JSON.stringify(panels)}`);
    };
    const trusted = async control => {
        const target = await control.elementHandle();
        assert.ok(target);
        await target.evaluate(node => {
            window.menuPointerClicks = [];
            window.menuPointerListener = event => window.menuPointerClicks.push({ trusted: event.isTrusted, detail: event.detail });
            node.addEventListener('click', window.menuPointerListener);
        });
        try {
            await activate(control);
            assert.deepEqual(await page.evaluate(() => window.menuPointerClicks), [{ trusted: true, detail: 1 }]);
        } finally {
            await target.evaluate(node => node.removeEventListener('click', window.menuPointerListener));
            await target.dispose();
        }
        checks.push('one trusted pointer command activation');
    };
    const disabled = async control => {
        await expect(control).toBeDisabled();
        await control.scrollIntoViewIfNeeded();
        const point = await control.evaluate(node => {
            window.menuDisabledClicks = 0;
            window.menuDisabledListener = () => window.menuDisabledClicks++;
            node.addEventListener('click', window.menuDisabledListener);
            const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
            const hit = document.elementFromPoint(x, y);
            return { x, y, hit: hit === node || node.contains(hit) };
        });
        assert.ok(point.hit, 'disabled command must be hit-tested');
        try {
            await page[hasTouch ? 'touchscreen' : 'mouse'][hasTouch ? 'tap' : 'click'](point.x, point.y);
            await settle(); assert.equal(await page.evaluate(() => window.menuDisabledClicks), 0);
        } finally { await control.evaluate(node => node.removeEventListener('click', window.menuDisabledListener)); }
        checks.push('disabled command rejects native coordinate input');
    };
    const nested = async menu => {
        const file = menu.locator(':scope > [part~=composite] > cem-menu-item > button').first();
        const submenu = menu.locator(':scope > [part~=composite] > cem-menu-item').first().locator('cem-menu').first();
        const children = submenu.locator(':scope > [part~=composite] > cem-menu-item > button');
        const exportItem = children.nth(1);
        const deep = submenu.locator('cem-menu').first().locator(':scope > [part~=composite] > cem-menu-item > button').first();
        await activate(file); await expect(children.first()).toBeVisible(); await observe('first submenu open');
        const unavailable = children.filter({ hasText: /Unavailable|לא זמין/ });
        if (await unavailable.count()) await disabled(unavailable.first());
        await activate(exportItem); await expect(deep).toBeVisible(); await observe('nested submenu open');
        await trusted(deep); await expect(file).toBeFocused();
        assert.equal(await menu.locator(':popover-open').count(), 0);
        await activate(file); await activate(exportItem);
        await activate(page.locator('h1').first());
        assert.equal(await menu.locator(':popover-open').count(), 0);
        await observe('outside dismissal');
        checks.push('nested command dismisses and restores focus; outside pointer dismisses');
    };
    if (fixture === 'cem-menu') {
        const owner = page.locator('main > cem-element').first(), menu = owner.locator('cem-menu').first();
        for (const name of ['aria-label', 'class']) {
            const field = owner.getByRole('textbox', { name, exact: true }), original = await field.inputValue();
            for (const value of ['Pointer commands', original]) {
                await activate(field); await expect(field).toBeFocused();
                await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
                await page.keyboard.press('Tab'); await settle();
                await expect(field).toHaveValue(value); await expect(menu).toHaveAttribute(name, value);
                await observe(`${name} edited/restored`);
            }
        }
        for (const group of await owner.locator('fieldset').all()) {
            const name = (await group.locator('legend').innerText()).trim(), radios = group.locator('input[type=radio]');
            const original = await menu.getAttribute(name);
            await activate(radios.nth(1)); await expect(radios.nth(1)).toBeChecked();
            await expect(menu).toHaveAttribute(name, name === 'hidden' ? 'true' : await radios.nth(1).inputValue());
            await observe(`${name} changed`);
            if (name === 'keynav') {
                const command = menu.getByRole('menuitem', { name: 'Commands', exact: true });
                await activate(command); await observe('property submenu open');
                await disabled(menu.getByRole('menuitem', { name: 'Disabled', exact: true }));
                await trusted(menu.getByRole('menuitem', { name: 'Run', exact: true }));
                await expect(command).toBeFocused();
            }
            await activate(radios.first()); await expect(radios.first()).toBeChecked();
            assert.equal(await menu.getAttribute(name), original); await observe(`${name} restored`);
        }
        checks.push('property edits, radio changes and exact authored restoration');
    } else if (fixture === 'cem-menu-gallery') {
        for (const legend of ['Nested and multilevel submenus', 'RTL keyboard navigation'])
            await nested(page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-menu`).first());
        const mixed = page.locator('cem-demo-element[legend="Controls and content"] [slot=demo]');
        await disabled(mixed.getByRole('button', { name: 'Disabled command', exact: true }));
        await trusted(mixed.getByRole('button', { name: 'Native command', exact: true }));
    } else {
        const rtl = fixture.endsWith('-rtl');
        if (rtl) assert.ok(page.url().endsWith('/cem-menu-keynav.html#rtl'));
        const sample = page.locator(`main > section[dir="${rtl ? 'rtl' : 'ltr'}"]`);
        const log = page.getByRole('log').locator('li'), initial = await log.count();
        for (const menu of await sample.locator(':scope > section > cem-menu').all()) await nested(menu);
        assert.equal(await log.count(), initial + 2);
        const search = sample.getByRole('searchbox'), original = await search.inputValue();
        await activate(search); await expect(search).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.insertText('Pointer query'); await settle();
        await expect(search).toHaveValue('Pointer query');
        await trusted(sample.locator('form button[type=submit]'));
        assert.equal(await log.count(), initial + 3);
        assert.ok((await log.last().innerText()).includes('menu.search'));
        assert.ok((await log.last().innerText()).includes('Pointer query'));
        await activate(search); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace');
        if (original) await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settle(); await expect(search).toHaveValue(original);
        const dropdown = sample.locator('cem-dropdown'), trigger = dropdown.locator('[part=base] button');
        await activate(trigger); await observe('standalone menu open');
        await trusted(dropdown.locator('cem-menu > [part~=composite] > cem-menu-item > button').first());
        await expect(trigger).toBeFocused(); assert.equal(await log.count(), initial + 4);
        while (await log.count() > initial) await log.last().evaluate(node => node.remove());
        checks.push('two logged nested commands, native search submit and standalone command; authored search/log restored');
    }
    await observe('authored state restored');
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, openStates, open: openStates.at(-1) };
}
