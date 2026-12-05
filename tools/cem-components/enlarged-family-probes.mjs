import assert from 'node:assert/strict';

export const familyComponents = ['field', 'text-field', 'textarea', 'checkbox', 'radio', 'switch', 'select', 'autocomplete', 'dialog', 'dialog-shell', 'tooltip'];
export const familyFixtures = familyComponents.flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export async function verifyFamilyInteractions(page, fixture) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const checks = [];
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const settle = async () => {
        await page.evaluate(async () => {
            for (let round = 0; round < 2; round++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => requestAnimationFrame(done));
            }
        });
    };
    const focus = async control => {
        await settle();
        const state = await control.evaluate(node => { const r = node.getBoundingClientRect(); return {
            name: node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 60), tag: node.tagName,
            active: document.activeElement === node, focusVisible: node.matches(':focus-visible'), bounds: r.toJSON(),
            viewport: [innerWidth, innerHeight], fullyVisible: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1,
            intersects: r.bottom > 0 && r.top < innerHeight && r.left >= -1 && r.right <= innerWidth + 1 }; });
        checks.push({ focus: state });
        let diagnostics;
        if (process.argv.includes('--focus-diagnostics') && !state.fullyVisible) {
            const inspect = () => control.evaluate(node => ({
                control: node.outerHTML, labels: [...(node.labels ?? [])].map(label => label.textContent),
                scroll: [scrollX, scrollY], active: document.activeElement === node,
                bounds: node.getBoundingClientRect().toJSON(),
                ancestors: (() => { const rows = []; for (let parent = node.parentElement; parent; parent = parent.parentElement) {
                    const css = getComputedStyle(parent); rows.push({ tag: parent.localName, part: parent.getAttribute('part'),
                        overflow: [css.overflowX, css.overflowY], scrollBehavior: css.scrollBehavior,
                        scrollTop: parent.scrollTop, bounds: parent.getBoundingClientRect().toJSON() });
                } return rows; })(),
            }));
            const initial = await inspect(); await page.waitForTimeout(100); const after100 = await inspect();
            await page.waitForTimeout(400); const after500 = await inspect();
            diagnostics = { initial, after100, after500 };
            checks.push({ focusDiagnostics: diagnostics });
        }
        assert.ok(state.active && state.focusVisible && state.fullyVisible, `unavailable focus: ${JSON.stringify({ ...state, diagnostics })}`);
    };
    const tabTo = async control => {
        await control.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab'); await focus(control);
    };
    const edit = async (control, multiline = false) => {
        const original = await control.inputValue();
        await tabTo(control); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged draft');
        if (multiline) { await page.keyboard.press('Enter'); await page.keyboard.type('Second line'); }
        const expected = multiline ? 'Enlarged draft\nSecond line' : 'Enlarged draft';
        await page.keyboard.press('Tab'); await settle(); assert.equal(await control.inputValue(), expected);
        await page.keyboard.press('Shift+Tab'); await focus(control);
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
        assert.equal(await control.inputValue(), original); checks.push('keyboard edit, blur persistence, reverse Tab, restore');
    };
    if (['field', 'text-field', 'textarea'].includes(name)) {
        const scope = gallery ? demo(name === 'text-field' ? 'Label and help slots' : name === 'textarea' ? 'Text selection requests' : 'Indicator appearances') : page.getByRole('region', { name: 'Field preview' });
        await edit(scope.getByRole('textbox').first(), name === 'textarea');
    } else if (['checkbox', 'switch', 'radio'].includes(name)) {
        const scope = gallery ? demo(name === 'radio' ? 'Native radio groups' : 'Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = scope.locator(`cem-${name} input`).first();
        const initial = await control.isChecked(); await tabTo(control);
        if (gallery && name === 'radio') {
            await page.keyboard.press('ArrowDown'); await settle();
            const pro = scope.getByRole('radio', { name: 'Pro', exact: true }); await focus(pro); assert.equal(await pro.isChecked(), true);
            assert.equal(await scope.getByRole('radio', { name: 'Unavailable', exact: true }).isChecked(), false);
            await page.keyboard.press('ArrowDown'); await focus(scope.getByRole('radio', { name: 'Native peer', exact: true }));
            checks.push('radio arrows skip disabled and include native peer');
        } else {
            await page.keyboard.press('Space'); await settle(); assert.equal(await control.isChecked(), name === 'radio' ? true : !initial);
            checks.push('Space selection');
        }
        await scope.getByRole('button', { name: gallery ? name === 'radio' ? 'Reset plan' : 'Reset choices' : 'Reset choice', exact: true }).focus();
        await page.keyboard.press('Enter'); await settle(); assert.equal(await control.isChecked(), initial); checks.push('native form reset');
    } else if (name === 'select') {
        const host = gallery ? demo('Grouped rich choices').locator('cem-select') : page.getByRole('region', { name: 'Select preview' }).locator('cem-select');
        const control = host.getByRole('combobox'); await tabTo(control);
        const original = await control.evaluate(node => node.value);
        assert.equal(typeof original, 'string');
        await page.keyboard.press('ArrowDown'); await settle(); assert.equal(await control.getAttribute('aria-expanded'), 'true');
        const originalIndex = await host.locator('[role=option][aria-selected=true]').getAttribute('data-option-index');
        await page.keyboard.press('Escape'); await settle(); assert.equal(await control.getAttribute('aria-expanded'), 'false');
        assert.equal(await control.evaluate(node => node.value), original);
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.evaluate(node => node.value), 'grace'); await focus(control);
        await page.keyboard.press('ArrowDown'); await page.keyboard.press('Home'); await settle();
        const activeIndex = () => control.evaluate(node => node.ownerDocument.getElementById(node.getAttribute('aria-activedescendant'))?.getAttribute('data-option-index'));
        for (let step = 0; step < 10 && await activeIndex() !== originalIndex; step++) { await page.keyboard.press('ArrowDown'); await settle(); }
        assert.equal(await activeIndex(), originalIndex); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.evaluate(node => node.value), original);
        await focus(control); checks.push('select open/cancel, End/Enter commit, keyboard restore');
    } else if (name === 'autocomplete') {
        const scope = gallery ? demo('Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = scope.getByRole('combobox'); const original = await control.inputValue();
        await tabTo(control); await page.keyboard.press('Control+a'); await page.keyboard.type('Grace'); await settle();
        // Editing clears the active option; autocomplete deliberately does not filter.
        await page.keyboard.press('ArrowDown'); await settle();
        await page.keyboard.press('ArrowDown'); await settle();
        await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.inputValue(), 'Grace Hopper');
        await page.keyboard.press('Tab'); await settle(); assert.equal(await control.inputValue(), 'Grace Hopper');
        await scope.getByRole('button', { name: 'Reset person', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
        assert.equal(await control.inputValue(), original); checks.push('autocomplete type, keyboard commit, blur and reset');
    } else if (['dialog', 'dialog-shell'].includes(name)) {
        const scope = gallery ? demo('Native form validation and result') : page.locator(`main cem-${name}`).first();
        const trigger = scope.getByRole('button', { name: gallery ? 'Confirm details' : 'Open task', exact: true });
        await tabTo(trigger); await page.keyboard.press('Enter'); await settle();
        const dialog = scope.locator('dialog'); assert.equal(await dialog.evaluate(node => node.open), true);
        const field = dialog.getByRole('textbox');
        // Nonmodal property pages intentionally retain native opening policy.
        if (!gallery) await field.focus();
        await focus(field);
        if (gallery) {
            const save = dialog.getByRole('button', { name: 'Save', exact: true });
            await save.focus(); await page.keyboard.press('Enter'); await settle(); assert.equal(await dialog.evaluate(node => node.open), true);
            await focus(field); assert.equal(await field.evaluate(node => node.validity.valueMissing), true);
            await page.keyboard.type('Enlarged draft'); await save.focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await dialog.evaluate(node => node.returnValue), 'saved');
        } else {
            await edit(field); await dialog.getByRole('button', { name: 'Done', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
        }
        assert.equal(await dialog.evaluate(node => node.open), false); await focus(trigger);
        // Reset the retained native form for the next matrix condition.
        if (gallery) {
            await page.keyboard.press('Enter'); await settle(); await field.focus(); await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace');
            await dialog.getByRole('button', { name: 'Cancel', exact: true }).focus(); await page.keyboard.press('Enter'); await settle();
            assert.equal(await dialog.evaluate(node => node.open), false); await focus(trigger);
        }
        checks.push(gallery ? 'modal autofocus, required validation, edit/submit, result, cancel and focus return' : 'nonmodal open, edit, close and focus return');
    } else if (name === 'tooltip') {
        const scope = gallery ? demo('Native editor and stable description') : page.locator('main');
        const trigger = gallery ? scope.getByRole('textbox', { name: 'Account name', exact: true }) : scope.getByRole('button', { name: 'External tooltip launcher', exact: true });
        const description = await trigger.getAttribute('aria-describedby');
        await tabTo(trigger); await settle(); await focus(trigger);
        const tip = scope.locator('cem-tooltip [role=tooltip]');
        assert.equal(await tip.evaluate(node => node.matches(':popover-open')), true);
        assert.equal(await trigger.getAttribute('aria-describedby'), description);
        const tooltip = await tip.evaluate(node => ({ text: node.textContent, bounds: node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        checks.push({ tooltip });
        assert.ok(tooltip.bounds.top >= -1 && tooltip.bounds.bottom <= tooltip.viewport[1] + 1 && tooltip.bounds.left >= -1 && tooltip.bounds.right <= tooltip.viewport[0] + 1, `tooltip outside viewport: ${JSON.stringify(tooltip)}`);
        await page.keyboard.press('Escape'); await settle(); assert.equal(await tip.evaluate(node => node.matches(':popover-open')), false);
        await focus(trigger); assert.equal(await trigger.getAttribute('aria-describedby'), description);
        await page.keyboard.press('Tab'); checks.push('supplemental focus tooltip, unchanged description, Escape retains trigger focus');
    } else throw new Error(`Unsupported family ${name}`);
    return checks;
}
