import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyEditorPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'editor state document overflow');
        assert.ok(measured.targets.some(target => target.tag === 'cem-source-editor' && target.part === 'control'), 'editable/readonly surfaces are measured');
        openStates.push({ ...measured, state });
    };
    const value = host => host.evaluate(node => node.value);
    const edit = async (host, mirror) => {
        const control = host.locator('[part=control]'), original = await value(host);
        const identity = await control.elementHandle();
        try {
            await activate(control); await expect(control).toBeFocused();
            await page.keyboard.press('Control+a');
            const draft = 'long_source_'.repeat(30) + '\n<b>Literal pointer source</b>';
            await page.keyboard.insertText(draft); await settle();
            assert.equal(await value(host), draft);
            if (mirror) await expect(mirror).toHaveValue(draft);
            assert.equal(await control.locator('b').count(), 0);
            assert.equal(await control.evaluate((node, old) => node === old, identity), true);
            await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace');
            await page.keyboard.type('!'); await settle();
            const edited = draft.slice(0, -1) + '!'; assert.equal(await value(host), edited);
            await observe('pointer focused, literal multiline edit');
            await page.keyboard.press('Control+z'); await settle(); assert.notEqual(await value(host), edited);
            await page.keyboard.press('Control+y'); await settle(); assert.equal(await value(host), edited);
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
            assert.equal(await value(host), original);
            if (mirror) await expect(mirror).toHaveValue(original);
            await page.keyboard.press('Control+Home'); await settle();
            await observe('source restored');
            checks.push('native pointer focus, literal multiline edit, retained surface, undo/redo and restore');
        } finally { await identity.dispose(); }
    };
    if (fixture === 'cem-source-editor') {
        const properties = page.locator('main .properties'), host = properties.locator('cem-source-editor');
        const source = properties.getByRole('textbox', { name: 'value', exact: true });
        const original = await source.inputValue();
        await activate(source); await expect(source).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Bound pointer source');
        await page.keyboard.press('Tab'); await settle();
        await expect(source).toHaveValue('Bound pointer source'); assert.equal(await value(host), 'Bound pointer source');
        await edit(host, source);
        await activate(source); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settle(); assert.equal(await value(host), original);
        for (const name of ['readonly', 'disabled', 'hidden']) {
            const toggle = properties.getByRole('checkbox', { name, exact: true });
            await activate(toggle); await expect(toggle).toBeChecked();
            const control = host.locator('[part=control]');
            if (name === 'hidden') await expect(host).toBeHidden();
            else {
                await expect(control).toHaveAttribute(`aria-${name}`, 'true');
                await expect(control).toHaveAttribute('contenteditable', 'false');
                if (name === 'readonly') {
                    await activate(control); await expect(control).toBeFocused();
                    await page.keyboard.type('X'); await settle(); assert.equal(await value(host), original);
                } else await expect(control).toHaveAttribute('tabindex', '-1');
            }
            // Hidden/disabled editors are intentionally absent from target inventory.
            await activate(toggle); await expect(toggle).not.toBeChecked();
            await observe(`${name} restored`);
        }
        await expect(host.locator('[part=control]')).toHaveAttribute('contenteditable', 'plaintext-only');
    } else {
        const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-source-editor`);
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'native']) {
            await edit(demo(`${theme} editable source`));
            const readonly = demo(`${theme} readonly source`), before = await value(readonly);
            await activate(readonly.locator('[part=control]')); await expect(readonly.locator('[part=control]')).toBeFocused();
            await page.keyboard.type('X'); await settle(); assert.equal(await value(readonly), before);
            await expect(readonly.locator('[part=control]')).toHaveAttribute('contenteditable', 'false');
            const disabled = demo(`${theme} disabled source`).locator('[part=control]');
            await expect(disabled).toHaveAttribute('tabindex', '-1'); await expect(disabled).toHaveAttribute('aria-disabled', 'true');
            await observe(`${theme} readonly/disabled inventory`);
        }
        for (const legend of ['Projected label', 'Bounded editor and source range', 'HTML with nested CSS', 'Incomplete CSS', 'CSS selector query', 'Coloring disabled', 'Unsupported language']) await edit(demo(legend));
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
