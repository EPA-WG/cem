import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Authored demo controls only; no production behavior or test-only markup.
export async function verifySurfacePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    let open, tooltip;
    if (name !== 'tooltip') {
        const scope = gallery ? demo('Native form validation and result') : page.locator(`main cem-${name}`).first();
        const trigger = scope.getByRole('button', { name: gallery ? 'Confirm details' : 'Open task', exact: true });
        const dialog = scope.locator('dialog');
        await activate(trigger); await expect(dialog).toBeVisible();
        assert.equal(await dialog.evaluate(node => node.open), true);
        assert.equal(await dialog.evaluate(node => node.matches(':modal')), gallery);
        const popupId = await dialog.getAttribute('id'); assert.ok(popupId);
        open = await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId });
        assert.ok(open.targets.length > 0); assert.ok(open.pageWidth <= open.viewport + 1);
        const closeTarget = open.targets.find(target => target.part?.split(' ').includes('close'));
        assert.ok(closeTarget && !closeTarget.spacingConflicts.length, 'canonical close control clears adjacent targets');
        open.boundary = await dialog.evaluate(node => {
            const close = node.querySelector('[part~=close]');
            const input = node.querySelector('input:not([type=hidden]),textarea');
            const body = node.querySelector('[part~=body]');
            return { bodyWrapper: Boolean(body), relatedGap: getComputedStyle(node).getPropertyValue('--cem-gap-related').trim(),
                bodyMargin: body ? getComputedStyle(body).marginBlockEnd : null,
                closeMargin: close ? getComputedStyle(close).marginBlockStart : null,
                inputToClose: close && input ? close.getBoundingClientRect().top - input.getBoundingClientRect().bottom : null,
                children: [...node.children].filter(child => !child.matches('template,style,script')).map(child => ({
                    tag: child.localName, part: child.getAttribute('part'), slot: child.getAttribute('slot'),
                    display: getComputedStyle(child).display, marginEnd: getComputedStyle(child).marginBlockEnd
                })) };
        });
        const field = dialog.getByRole('textbox');
        const initial = await field.inputValue();
        if (gallery) {
            await expect(field).toBeFocused();
            await activate(dialog.getByRole('button', { name: 'Save', exact: true }));
            assert.equal(await dialog.evaluate(node => node.open), true);
            assert.equal(await field.evaluate(node => node.validity.valueMissing), true);
        }
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Pointer draft'); await settle();
        await expect(field).toHaveValue('Pointer draft');
        if (!gallery) {
            await page.keyboard.press('Control+a'); await page.keyboard.type(initial); await settle();
            await expect(field).toHaveValue(initial);
        }
        await activate(dialog.getByRole('button', { name: gallery ? 'Save' : 'Done', exact: true }));
        await expect(dialog).not.toBeVisible(); await expect(trigger).toBeFocused();
        if (gallery) {
            assert.equal(await dialog.evaluate(node => node.returnValue), 'saved');
            await activate(trigger); await activate(field);
            await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace'); await settle();
            await expect(field).toHaveValue(initial);
            await activate(dialog.getByRole('button', { name: 'Cancel', exact: true }));
            await expect(dialog).not.toBeVisible(); await expect(trigger).toBeFocused();
        }
        await activate(trigger); await page.keyboard.press('Escape'); await settle();
        await expect(dialog).not.toBeVisible(); await expect(trigger).toBeFocused();
        checks.push(gallery ? 'modal tap/click, required validation, typing, submit/result, cancel, Escape and focus return'
            : 'nonmodal tap/click, typing/restoration, close, Escape and focus return');
    } else {
        const scope = gallery ? demo('Native editor and stable description') : page.locator('main');
        const trigger = gallery ? scope.getByRole('textbox', { name: 'Account name', exact: true }) : scope.getByRole('button', { name: 'External tooltip launcher', exact: true });
        const tip = scope.locator('cem-tooltip [role=tooltip]');
        const description = await trigger.getAttribute('aria-describedby');
        await activate(page.getByRole('heading', { level: 1 }).first());
        await activate(trigger); await expect(trigger).toBeFocused();
        if (hasTouch) {
            await expect(tip).not.toBeVisible();
            checks.push('native tap keeps trigger focus without opening supplemental tooltip');
            // Keyboard modality after touch is a separate, explicit route.
            await page.keyboard.press('Shift');
        } else {
            await trigger.hover();
        }
        await expect(tip).toBeVisible(); await settle();
        tooltip = await tip.evaluate(node => ({ text: node.textContent, bounds: node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        const { bounds: r, viewport: v } = tooltip;
        assert.ok(r.left >= -1 && r.top >= -1 && r.right <= v[0] + 1 && r.bottom <= v[1] + 1, JSON.stringify(tooltip));
        assert.equal(await trigger.getAttribute('aria-describedby'), description);
        if (!hasTouch) { await tip.hover(); await expect(tip).toBeVisible(); }
        await page.keyboard.press('Escape'); await settle();
        await expect(tip).not.toBeVisible(); await expect(trigger).toBeFocused();
        assert.equal(await trigger.getAttribute('aria-describedby'), description);
        await activate(page.getByRole('heading', { level: 1 }).first());
        await page.mouse.move(0, 0); await settle();
        checks.push('supplemental tooltip bounds, stable description, Escape preserves trigger focus');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open, tooltip };
}
