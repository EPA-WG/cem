import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyDisclosurePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, `open document overflow: ${measured.pageWidth}/${measured.viewport}`);
        assert.equal(measured.targets.filter(target => target.demoLinkGroup && target.spacingConflicts.length).length, 0, 'expanded demo link groups need clear spacing');
        openStates.push({ ...measured, state });
    };
    if (name === 'dropdown') {
        const host = gallery ? demo('Menu in dropdown').locator('cem-dropdown') : page.locator('main cem-dropdown');
        const trigger = host.locator(':scope > [part=base] button'), popup = host.locator(':scope > aside');
        const isOpen = () => popup.evaluate(node => node.matches(':popover-open'));
        const initial = await isOpen();
        if (initial) { await trigger.focus(); await page.keyboard.press('Escape'); await settle(); }
        await activate(trigger); assert.equal(await isOpen(), true);
        const bounds = await popup.evaluate(node => ({ ...node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        assert.ok(bounds.width > 0 && bounds.height > 0 && bounds.left >= -1 && bounds.top >= -1 && bounds.right <= bounds.viewport[0] + 1 && bounds.bottom <= bounds.viewport[1] + 1, JSON.stringify(bounds));
        checks.push({ popupBounds: bounds });
        await observe('dropdown open');
        if (!gallery) {
            const more = host.getByRole('menuitem', { name: 'More', exact: true });
            await activate(more);
            await expect(host.getByRole('menuitem', { name: 'Nested', exact: true })).toBeVisible();
            await observe('nested menu open');
            await page.keyboard.press('Escape'); await settle();
            await expect(more).toBeFocused(); assert.equal(await isOpen(), true);
        }
        await page.keyboard.press('Escape'); await settle();
        assert.equal(await isOpen(), false); await expect(trigger).toBeFocused();
        await activate(trigger);
        await activate(host.getByRole('menuitem', { name: gallery ? 'First link' : 'Run', exact: true }));
        assert.equal(await isOpen(), false);
        if (gallery) assert.equal(new URL(page.url()).hash, '#one');
        if (initial) await activate(trigger);
        assert.equal(await isOpen(), initial);
        checks.push('native dropdown toggle, nested-menu access, Escape/focus return, leaf activation and restore');
    } else {
        const accordion = name === 'accordion';
        const host = gallery ? demo(accordion ? 'Direction and accessible name' : 'Direction and hidden').locator(`cem-${name}:not([hidden])`) : page.locator(`main cem-${name}`);
        const sections = accordion ? host.locator('cem-expansion') : host;
        const first = sections.first(), trigger = first.locator('[part=header]'), panel = first.locator('[part=panel]');
        const initial = await trigger.getAttribute('aria-expanded');
        if (initial === 'true') await activate(trigger);
        await expect(panel).toBeHidden();
        await activate(trigger); await expect(panel).toBeVisible();
        await observe('disclosure expanded');
        const field = first.locator('input');
        if (await field.count()) {
            const original = await field.inputValue();
            await activate(field); await expect(field).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.type('Retained pointer draft'); await settle();
            await expect(field).toHaveValue('Retained pointer draft');
            await activate(trigger); await expect(panel).toBeHidden();
            await expect(field).toHaveValue('Retained pointer draft');
            await activate(trigger); await expect(panel).toBeVisible();
            await expect(field).toHaveValue('Retained pointer draft');
            await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.type(original); await settle();
            await expect(field).toHaveValue(original);
            checks.push('native editor focus/edit, retained draft across collapse/reopen and restoration');
        }
        if (accordion) {
            const second = sections.nth(1).locator('[part=header]');
            const secondInitial = await second.getAttribute('aria-expanded');
            await activate(second);
            await expect(second).toHaveAttribute('aria-expanded', secondInitial === 'true' ? 'false' : 'true');
            await expect(trigger).toHaveAttribute('aria-expanded', 'true');
            await activate(second); await expect(second).toHaveAttribute('aria-expanded', secondInitial);
            checks.push('independent accordion sections and second-section restoration');
        }
        if (initial === 'false') await activate(trigger);
        await expect(trigger).toHaveAttribute('aria-expanded', initial);
        checks.push('native disclosure activation and authored state restoration');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
