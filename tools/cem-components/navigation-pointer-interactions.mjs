import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyNavigationPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const openStates = [];
    if (!gallery) {
        const host = page.locator(`main cem-${name}`);
        const direction = page.getByRole('group', { name: 'dir', exact: true });
        for (const value of ['rtl', 'ltr']) {
            await activate(direction.getByRole('radio', { name: value, exact: true }));
            await expect(host).toHaveAttribute('dir', value);
        }
        checks.push('native direction radio round trip through the fieldset change handler');
        if (name === 'tree') {
            const kind = page.getByRole('group', { name: 'kind', exact: true });
            const branch = host.locator('[data-tree-value=files]');
            const original = await branch.getAttribute('data-kind');
            for (const value of ['folder', original]) {
                await activate(kind.getByRole('radio', { name: value, exact: true }));
                await expect(branch).toHaveAttribute('data-kind', value);
            }
            checks.push('native tree kind radio round trip and projection');
        }
    }
    // These are in-flow disclosure/panel states, not viewport-bounded popups.
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, `expanded document overflow: ${measured.pageWidth}/${measured.viewport}`);
        openStates.push({ ...measured, state });
    };
    if (name === 'nav') {
        const host = gallery ? demo('Presence and collapsed content').locator('cem-nav').first() : page.locator('main cem-nav');
        const trigger = host.getByRole('button', { name: 'Workspace navigation', exact: true });
        const initial = await trigger.getAttribute('aria-expanded');
        if (initial === 'true') await activate(trigger);
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect(host.getByRole('link', { name: 'Overview', exact: true })).toHaveCount(0);
        await activate(trigger); await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await observe('expanded navigation');
        await activate(host.getByRole('link', { name: 'Overview', exact: true }));
        assert.equal(new URL(page.url()).hash, '#overview');
        const current = host.getByRole('link', { name: 'Current page', exact: true });
        await expect(current).toHaveAttribute('aria-current', 'page');
        await activate(current); assert.equal(new URL(page.url()).hash, '#current');
        if (initial === 'false') await activate(trigger);
        await expect(trigger).toHaveAttribute('aria-expanded', initial);
        checks.push('native disclosure toggle, link activation/current-page semantics and restore');
    } else if (name === 'tabs' || name === 'stepper') {
        const tabs = name === 'tabs';
        const host = gallery ? demo('Persistent panels and vertical navigation').locator(`cem-${name}`) : page.locator(`main cem-${name}`);
        const headers = host.locator(tabs ? '[part=tab]' : '[part=header]');
        const selected = () => headers.evaluateAll((nodes, tabs) => nodes.findIndex(node => node.getAttribute(tabs ? 'aria-selected' : 'aria-current') === (tabs ? 'true' : 'step')), tabs);
        assert.equal(await selected(), 0);
        const field = host.getByRole('textbox'), original = await field.inputValue();
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Pointer retained draft'); await settle();
        await expect(field).toHaveValue('Pointer retained draft');
        await activate(headers.nth(1)); assert.equal(await selected(), 1);
        await expect(field).toHaveCount(0);
        await observe('second panel selected');
        if (tabs) await expect(headers.nth(2)).toBeDisabled();
        else { await activate(headers.nth(2)); assert.equal(await selected(), 2); }
        await activate(headers.first()); assert.equal(await selected(), 0);
        await expect(field).toHaveValue('Pointer retained draft');
        await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.type(original); await settle();
        await expect(field).toHaveValue(original);
        checks.push(`native panel selection, retained editor draft, ${tabs ? 'disabled-tab ownership' : 'third-step activation'} and restore`);
    } else {
        const host = gallery ? demo('Direction and hidden').locator('cem-tree:not([hidden])') : page.locator('main cem-tree');
        const branch = host.getByRole('treeitem', { name: 'Files', exact: true });
        const child = host.getByRole('treeitem', { name: 'README', exact: true });
        const selection = await host.getAttribute('selected-values');
        const initial = await branch.getAttribute('aria-expanded');
        if (initial === 'true') await activate(branch);
        await expect(branch).toHaveAttribute('aria-expanded', 'false'); await expect(child).toHaveCount(0);
        await activate(branch); await expect(branch).toHaveAttribute('aria-expanded', 'true');
        await observe('expanded tree branch');
        await host.evaluate(node => {
            window.pointerTreeActivations = [];
            window.pointerTreeObserver = event => window.pointerTreeActivations.push(event.detail);
            node.addEventListener('cem-tree-activate', window.pointerTreeObserver);
        });
        try {
            await activate(child);
            assert.deepEqual(await page.evaluate(() => window.pointerTreeActivations), [{ value: 'readme' }]);
        } finally {
            await host.evaluate(node => {
                node.removeEventListener('cem-tree-activate', window.pointerTreeObserver);
                delete window.pointerTreeObserver; delete window.pointerTreeActivations;
            });
        }
        assert.equal(await host.getAttribute('selected-values'), selection);
        if (initial === 'false') await activate(branch);
        await expect(branch).toHaveAttribute('aria-expanded', initial);
        checks.push('native tree branch toggle, one leaf activation, application selection preserved and restore');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
