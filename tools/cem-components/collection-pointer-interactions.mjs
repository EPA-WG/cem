import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyCollectionPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    let open;
    const openStates = [];
    const measureOpen = async surface => {
        const bounds = await surface.evaluate(node => ({ ...node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        assert.ok(bounds.width > 0 && bounds.height > 0 && bounds.left >= -1 && bounds.top >= -1 && bounds.right <= bounds.viewport[0] + 1 && bounds.bottom <= bounds.viewport[1] + 1, JSON.stringify(bounds));
        const popupId = await surface.getAttribute('id');
        assert.ok(popupId, 'Owned popup has an accessible identity');
        open = await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId });
        openStates.push(open);
        checks.push({ popupBounds: bounds });
    };
    if (name === 'fieldset') {
        const scope = gallery ? demo('Native form ownership') : page.locator('main');
        const editor = scope.getByRole('textbox', { name: 'Email', exact: true });
        const initial = await editor.inputValue();
        await activate(editor); await expect(editor).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('pointer@example.test'); await settle();
        await expect(editor).toHaveValue('pointer@example.test');
        const channel = scope.getByRole('combobox', { name: 'Channel', exact: true });
        await activate(channel);
        const popup = page.locator(`[id="${await channel.getAttribute('aria-controls')}"]`);
        await measureOpen(popup);
        await activate(popup.getByRole('option', { name: 'Post', exact: true }));
        assert.equal(await channel.evaluate(node => node.value), 'post');
        await activate(channel); await activate(popup.getByRole('option', { name: 'Email', exact: true }));
        assert.equal(await channel.evaluate(node => node.value), 'email');
        if (gallery) {
            await activate(scope.getByRole('button', { name: 'Reset contact', exact: true }));
            await expect(demo('Presence and nested groups').getByRole('textbox')).toBeDisabled();
        } else {
            await activate(editor); await page.keyboard.press('Control+a'); await page.keyboard.type(initial); await settle();
        }
        await expect(editor).toHaveValue(initial);
        checks.push('native pointer editing, choice commit/restore; gallery reset and disabled ownership');
    } else if (name === 'list') {
        const scope = gallery ? demo('Direction and hidden') : page.locator('main');
        const control = scope.locator('cem-list:not([hidden]) select');
        const initial = await control.inputValue();
        await activate(control.locator('option[value=image]')); await expect(control).toHaveValue('image');
        await activate(control.locator('option[value=document]')); await expect(control).toHaveValue('document');
        await expect(control.locator('option[value=archive]')).toBeDisabled();
        await activate(control.locator(`option[value="${initial}"]`)); await expect(control).toHaveValue(initial);
        checks.push('native list option pointer selection, disabled ownership and restore');
    } else {
        const scopes = gallery ? [demo('cem-field form integration'), demo('cem-text-field form integration')] : [page.locator('main form').first()];
        for (const scope of scopes) {
            const host = scope.locator('cem-suggestions'), editor = host.getByRole('combobox');
            const initial = await editor.inputValue();
            if (!gallery) {
                const states = page.getByRole('radiogroup', { name: 'Field state', exact: true });
                const readonly = states.getByRole('radio', { name: 'readonly', exact: true });
                const editable = states.getByRole('radio', { name: 'default', exact: true });
                await activate(readonly); await expect(readonly).toBeChecked();
                // Readonly detaches suggestion semantics; query the native field owner.
                await expect(host.getByLabel('Letter', { exact: true })).toHaveJSProperty('readOnly', true);
                await activate(editable); await expect(editable).toBeChecked();
                await expect(editor).toHaveJSProperty('readOnly', false);
                checks.push('native property-radio activation, readonly propagation and default restoration');
            }
            await activate(editor); await expect(editor).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.type('Be'); await settle();
            await expect(editor).toHaveValue('Be');
            const popup = host.locator('[part=surface]');
            assert.ok(await popup.evaluate(node => node.matches(':popover-open')));
            await measureOpen(popup);
            await activate(popup.getByRole('option', { name: /Beta/ }));
            await expect(editor).toHaveValue('b');
            const form = gallery ? scope.locator('form') : scope;
            assert.deepEqual(await form.evaluate(node => new FormData(node).getAll('letter')), ['b']);
            await activate(scope.getByRole('button', { name: 'Reset', exact: true }));
            await expect(editor).toHaveValue(initial);
            checks.push('native suggestion editor focus, filtering, pointer commit, form value and reset');
        }
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open, openStates };
}
