import { verifySheetDemoForm } from './sheet-demo-form-probe.mjs';
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyCompositionPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, `changed document overflow: ${measured.pageWidth}/${measured.viewport}`);
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    if (name === 'chip') {
        const host = gallery ? demo('Direction and hidden').locator('cem-chip:not([hidden])') : page.locator('main cem-chip');
        const button = host.getByRole('button'), initial = await button.getAttribute('aria-pressed');
        await activate(button);
        await expect(button).toHaveAttribute('aria-pressed', initial === 'true' ? 'false' : 'true');
        await observe('chip toggled');
        await activate(button); await expect(button).toHaveAttribute('aria-pressed', initial);
        checks.push('native chip toggle and restoration');
    } else if (name === 'app-bar') {
        if (gallery) {
            const host = demo('Compact application heading').locator('cem-app-bar');
            const state = await host.evaluate(node => {
                const root = node.querySelector('[part=root]'), title = node.querySelector('[slot=title]');
                const r = root.getBoundingClientRect(), t = title.getBoundingClientRect();
                return { heading: title.localName, text: title.textContent, passive: !node.querySelector('button,input,[tabindex]'),
                    contained: t.left >= r.left - 1 && t.right <= r.right + 1 && t.top >= r.top - 1 && t.bottom <= r.bottom + 1,
                    width: root.clientWidth, scroll: root.scrollWidth };
            });
            assert.equal(state.heading, 'h1'); assert.ok(state.text.includes('content/article.md'));
            assert.ok(state.passive && state.contained && state.scroll <= state.width + 1);
            await observe('passive app-bar heading'); checks.push({ appBarHeading: state });
        } else {
            const choices = page.getByRole('group', { name: 'content', exact: true });
            await activate(choices.getByRole('radio', { name: 'projected', exact: true }));
            const host = page.locator('main cem-app-bar'), action = host.getByRole('button', { name: 'Account', exact: true });
            await expect(action).toBeVisible();
            const layout = await host.locator('[part=root]').evaluate(root => {
                const title = root.querySelector('[part=title]'), actions = root.querySelector('[part=actions]');
                const t = title.getBoundingClientRect(), a = actions.getBoundingClientRect();
                const range = document.createRange(); range.selectNodeContents(title);
                const boxes = [...range.getClientRects()].filter(r => r.width && r.height);
                return { contained: boxes.every(r => r.left >= t.left - 1 && r.right <= t.right + 1),
                    overlap: boxes.some(r => r.right > a.left + 1 && r.left < a.right - 1 && r.bottom > a.top + 1 && r.top < a.bottom - 1),
                    width: root.clientWidth, scroll: root.scrollWidth };
            });
            assert.ok(layout.contained && !layout.overlap && layout.scroll <= layout.width + 1, JSON.stringify(layout));
            await activate(action); await observe('projected app-bar action');
            await activate(choices.getByRole('radio', { name: 'fallback', exact: true }));
            await expect(action).toHaveCount(0);
            checks.push('projected app-bar action activation and fallback restoration');
        }
    } else {
        const scope = gallery ? demo('Application-controlled visibility') : page.locator('main cem-element.properties');
        const host = scope.locator('cem-sheet'), field = host.locator('input');
        const closed = scope.getByRole('radio', { name: 'Closed', exact: true }), open = scope.getByRole('radio', { name: 'Open', exact: true });
        if (gallery) {
            await expect(field).toBeHidden(); await activate(open); await expect(field).toBeVisible();
            await observe('sheet opened');
        }
        const original = await field.inputValue();
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Retained pointer draft'); await settle();
        await expect(field).toHaveValue('Retained pointer draft');
        if (gallery) {
            await activate(closed); await expect(field).toBeHidden();
            await activate(open); await expect(field).toHaveValue('Retained pointer draft');
            await observe('sheet reopened with retained edit');
            await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
            await expect(field).toHaveValue(original); await activate(closed); await expect(field).toBeHidden();
            await verifySheetDemoForm(page, demo('Native form ownership'), { focus: activate, activate, settle });
            checks.push('native visibility choices, pointer editing and retained content restoration; native form reset and submit ownership');
        } else {
            await observe('sheet edited');
            await activate(host.getByRole('button', { name: 'Reset', exact: true }));
            await expect(field).toHaveValue(original);
            checks.push('persistent sheet pointer editing and native form reset');
        }
    }
    return { input: gallery && name === 'app-bar' ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
