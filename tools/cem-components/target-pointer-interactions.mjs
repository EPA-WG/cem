import { verifyIndexSpacingInteractions } from './index-spacing-interactions.mjs';
import { verifyOriginalPointerInteractions } from './original-pointer-interactions.mjs';
import { verifyWorkspacePointerInteractions } from './workspace-pointer-interactions.mjs';
import { verifyEditorPointerInteractions } from './editor-pointer-interactions.mjs';
import { menuFixtures } from './enlarged-menu-probes.mjs';
import { verifyMenuPointerInteractions } from './menu-pointer-interactions.mjs';
import { verifyCommandPropertyPointerInteractions } from './command-property-pointer-interactions.mjs';
import { verifyThemeSwitchPointerInteractions } from './theme-switch-pointer-interactions.mjs';
import { verifyPayloadPointerInteractions } from './payload-pointer-interactions.mjs';
import { verifyPreviewPointerInteractions } from './preview-pointer-interactions.mjs';
import { verifyIdentityPointerInteractions } from './identity-pointer-interactions.mjs';
import { verifyLayoutPointerInteractions } from './layout-pointer-interactions.mjs';
import { verifyFeedbackPointerInteractions } from './feedback-pointer-interactions.mjs';
import { verifyProgressPointerInteractions } from './progress-pointer-interactions.mjs';
import { verifyContentPointerInteractions } from './content-pointer-interactions.mjs';
import { verifyCompositionPointerInteractions } from './composition-pointer-interactions.mjs';
import { verifyTablePointerInteractions } from './table-pointer-interactions.mjs';
import { verifyDisclosurePointerInteractions } from './disclosure-pointer-interactions.mjs';
import { verifyNavigationPointerInteractions } from './navigation-pointer-interactions.mjs';
import { verifyPickerPointerInteractions } from './picker-pointer-interactions.mjs';
import { verifyCollectionPointerInteractions } from './collection-pointer-interactions.mjs';
import assert from 'node:assert/strict';
import { verifySurfacePointerInteractions } from './surface-pointer-interactions.mjs';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Native browser input only. Scrolling into view is explicit and recorded;
// emulated touch does not claim physical-device gesture or keyboard coverage.
export async function verifyPointerInteractions(page, fixture, hasTouch) {
    const checks = [], scrolls = [];
    const settle = () => page.evaluate(async () => {
        for (let round = 0; round < 2; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        }
    });
    const activate = async (locator, options) => {
        await locator.scrollIntoViewIfNeeded();
        scrolls.push(await locator.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { name: (node.getAttribute('aria-label') || node.textContent || node.localName).trim().slice(0, 80),
                x: r.x, y: r.y, width: r.width, height: r.height, scrollY };
        }));
        await locator[hasTouch ? 'tap' : 'click'](options);
        await settle();
    };
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const gallery = fixture.endsWith('-gallery');
    if (['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery'].includes(fixture))
        return verifyOriginalPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (fixture === 'index') return verifyIndexSpacingInteractions(page, { hasTouch, activate, checks, scrolls });
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    if (name === 'workspace')
        return verifyWorkspacePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (name === 'source-editor')
        return verifyEditorPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (menuFixtures.includes(fixture))
        return verifyMenuPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (!gallery && ['action', 'icon-button', 'menu-item'].includes(name))
        return verifyCommandPropertyPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (name === 'theme-switch')
        return verifyThemeSwitchPointerInteractions(page, fixture, hasTouch, { checks, scrolls });
    if (['tab', 'step', 'tree-item', 'option', 'option-group'].includes(name))
        return verifyPayloadPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['surface', 'media-preview', 'data-view'].includes(name))
        return verifyPreviewPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['text', 'icon', 'avatar'].includes(name))
        return verifyIdentityPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['stack', 'grid', 'divider'].includes(name))
        return verifyLayoutPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['skeleton', 'recovery-status', 'toast'].includes(name))
        return verifyFeedbackPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['progress', 'progress-spinner'].includes(name))
        return verifyProgressPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['card', 'badge', 'alert'].includes(name))
        return verifyContentPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['chip', 'app-bar', 'sheet'].includes(name))
        return verifyCompositionPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['table', 'sort-header', 'paginator'].includes(name))
        return verifyTablePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['accordion', 'expansion', 'dropdown'].includes(name))
        return verifyDisclosurePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['nav', 'tabs', 'stepper', 'tree'].includes(name))
        return verifyNavigationPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['datepicker', 'timepicker', 'slider'].includes(name))
        return verifyPickerPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['fieldset', 'list', 'suggestions'].includes(name))
        return verifyCollectionPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    if (['dialog', 'dialog-shell', 'tooltip'].includes(name))
        return verifySurfacePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls });
    // Exercise an authored property control without leaving a persistent change.
    if (!gallery) {
        const control = page.locator('main input[type=text]:not(:disabled):not([readonly])').first();
        const original = await control.inputValue();
        await activate(control); await expect(control).toBeFocused();
        await page.keyboard.press('End'); await page.keyboard.type('x'); await settle();
        await expect(control).toHaveValue(original + 'x');
        await page.keyboard.press('Backspace'); await settle(); await expect(control).toHaveValue(original);
        checks.push('property field pointer focus, edit and restore');
    }
    let open;
    if (['field', 'text-field', 'textarea'].includes(name)) {
        const scope = gallery ? demo(name === 'text-field' ? 'Label and help slots' : name === 'textarea' ? 'Text selection requests' : 'Indicator appearances') : page.getByRole('region', { name: 'Field preview' });
        const control = scope.getByRole('textbox').first();
        const original = await control.inputValue();
        await activate(control); await expect(control).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Pointer edit'); await settle();
        await expect(control).toHaveValue('Pointer edit');
        await page.keyboard.press('Control+a'); await page.keyboard.type(original); await settle();
        await expect(control).toHaveValue(original); checks.push('field pointer focus, edit and restore');
    } else if (['checkbox', 'radio', 'switch'].includes(name)) {
        const scope = gallery ? demo(name === 'radio' ? 'Native radio groups' : 'Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = gallery && name === 'radio' ? scope.getByRole('radio', { name: 'Pro', exact: true }) : scope.locator(`cem-${name} input`).first();
        const initial = await control.isChecked();
        const label = control.locator('xpath=..');
        assert.equal(await label.evaluate(node => node.localName), 'label');
        // Pick label space outside the input; prove the native label forwards input.
        const position = await label.evaluate(node => {
            const r = node.getBoundingClientRect(), input = node.querySelector('input').getBoundingClientRect();
            const x = r.width - 3, y = r.height / 2;
            if (r.x + x >= input.left && r.x + x <= input.right && r.y + y >= input.top && r.y + y <= input.bottom) throw new Error('No label-only hit point');
            return { x, y };
        });
        await activate(label, { position });
        assert.equal(await control.isChecked(), name === 'radio' ? true : !initial);
        await activate(scope.getByRole('button', { name: gallery ? name === 'radio' ? 'Reset plan' : 'Reset choices' : 'Reset choice', exact: true }));
        assert.equal(await control.isChecked(), initial); checks.push('label-only activation and native form reset');
    } else {
        const scope = name === 'select' ? gallery ? demo('Grouped rich choices').locator('cem-select[label=Reviewer]:not([size])') : page.getByRole('region', { name: 'Select preview' }).locator('cem-select')
            : gallery ? demo('Native forms and reset') : page.locator('main cem-element.properties form').last();
        const control = scope.getByRole('combobox');
        const original = await control.evaluate(node => node.value);
        await activate(control);
        if (name === 'autocomplete') { await page.keyboard.press('Control+a'); await page.keyboard.type('Grace'); await settle(); }
        await expect(control).toHaveAttribute('aria-expanded', 'true');
        const popupId = await control.getAttribute('aria-controls');
        assert.ok(popupId, 'expanded control identifies its popup');
        open = await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId });
        assert.ok(open.targets.length, 'open choices have measurable targets');
        const selected = scope.locator('[role=option][aria-selected=true]').first();
        const originalIndex = await selected.count() ? await selected.getAttribute('data-option-index') : null;
        const option = scope.getByRole('option').filter({ hasText: 'Grace' }).last();
        await activate(option);
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        assert.equal(await control.evaluate(node => node.value), name === 'select' ? 'grace' : 'Grace Hopper');
        if (name === 'select') {
            await activate(control);
            assert.notEqual(originalIndex, null);
            await activate(scope.locator(`[role=option][data-option-index="${originalIndex}"]`));
        } else await activate(scope.getByRole('button', { name: 'Reset person', exact: true }));
        assert.equal(await control.evaluate(node => node.value), original);
        await activate(control);
        if (name === 'autocomplete') { await page.keyboard.type('G'); await settle(); }
        await expect(control).toHaveAttribute('aria-expanded', 'true');
        // An authored heading is a neutral outside target; avoid activating another control.
        await activate(page.getByRole('heading', { level: 1 }).first());
        await expect(control).toHaveAttribute('aria-expanded', 'false');
        if (name === 'autocomplete') await activate(scope.getByRole('button', { name: 'Reset person', exact: true }));
        assert.equal(await control.evaluate(node => node.value), original);
        checks.push('open choice geometry, pointer commit, restore and outside dismissal');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open };
}
