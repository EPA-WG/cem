import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyCommandPropertyPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const properties = page.locator('main .properties');
    const preview = page.locator(`main .preview ${fixture}`).first();
    const control = () => preview.locator('button,a').first();
    const field = properties.getByRole('textbox', { name: fixture === 'cem-action' ? 'Label' : 'label', exact: true });
    const original = await field.inputValue(), openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'command property state document overflow');
        assert.deepEqual(measured.targets.filter(target => target.spacingConflicts.length), [], 'command property demo targets need clear spacing in changed states');
        openStates.push({ ...measured, state });
    };
    const edit = async value => {
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
        await page.keyboard.press('Tab'); await settle();
        await expect(field).toHaveValue(value); await expect(preview).toHaveAttribute('label', value);
    };
    const countActivation = async disabled => {
        const target = control();
        await target.evaluate(node => {
            window.commandPropertyClicks = [];
            window.commandPropertyListener = e => window.commandPropertyClicks.push({ trusted: e.isTrusted, detail: e.detail });
            node.addEventListener('click', window.commandPropertyListener);
        });
        try {
            if (disabled) {
                await expect(target).toBeDisabled();
                await target.scrollIntoViewIfNeeded();
                const point = await target.evaluate(node => {
                    const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
                    const hit = document.elementFromPoint(x, y);
                    return { x, y, hit: hit === node || node.contains(hit) };
                });
                assert.ok(point.hit, 'disabled control must be hit-tested before native coordinate input');
                await page[hasTouch ? 'touchscreen' : 'mouse'][hasTouch ? 'tap' : 'click'](point.x, point.y);
                await settle();
            } else await activate(target);
            assert.deepEqual(await page.evaluate(() => window.commandPropertyClicks), disabled ? [] : [{ trusted: true, detail: 1 }]);
        } finally {
            await target.evaluate(node => node.removeEventListener('click', window.commandPropertyListener));
        }
        checks.push(disabled ? 'disabled native activation rejected' : 'one trusted pointer activation');
    };
    await edit('Pointer command'); await observe('label edited'); await countActivation(false);
    for (const group of await properties.locator('fieldset').all()) {
        const radios = group.locator('input[type=radio]');
        const initial = await radios.evaluateAll(nodes => nodes.findIndex(node => node.checked));
        assert.ok(initial === 0 || initial === 1, 'property fixture requires an initial first/second radio');
        const next = initial === 0 ? 1 : 0;
        const legend = (await group.locator('legend').innerText()).toLowerCase();
        await activate(radios.nth(next)); await expect(radios.nth(next)).toBeChecked();
        if (legend === 'disabled') await countActivation(true);
        if (legend === 'hidden') await expect(preview).toBeHidden();
        await observe(`${legend} changed`);
        await activate(radios.nth(initial)); await expect(radios.nth(initial)).toBeChecked();
        await observe(`${legend} restored`);
        checks.push({ property: legend, restored: true });
    }
    await expect(control()).toBeEnabled(); await countActivation(false);
    await edit(original); await observe('authored state restored');
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
