import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyTablePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const legend = name === 'table' ? 'Native asset table in RTL' : 'Direction and hidden';
    const host = gallery
        ? page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-${name}:not([hidden])`).first()
        : page.locator(`main cem-${name}`);
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, `changed document overflow: ${measured.pageWidth}/${measured.viewport}`);
        openStates.push({ ...measured, state });
    };
    if (name === 'table') {
        if (!gallery) {
            const direction = page.getByRole('group', { name: 'dir', exact: true });
            const initial = await host.getAttribute('dir');
            await activate(direction.getByRole('radio', { name: initial === 'rtl' ? 'ltr' : 'rtl', exact: true }));
            await expect(host).toHaveAttribute('dir', initial === 'rtl' ? 'ltr' : 'rtl');
            await observe('table direction changed');
            await activate(direction.getByRole('radio', { name: initial, exact: true }));
            await expect(host).toHaveAttribute('dir', initial);
            checks.push('native direction radio round trip');
        } else await observe('passive native table');
        const state = await host.evaluate(node => ({
            caption: node.querySelector('caption')?.textContent,
            columns: node.querySelectorAll('th[scope=col]').length,
            rows: node.querySelectorAll('th[scope=row]').length,
            cells: node.querySelectorAll('[role=cell]').length,
            passive: !node.querySelector('button,input,select,[tabindex]'),
            overflow: [...node.querySelectorAll('[part~=root]')].map(root => ({ width: root.clientWidth, scroll: root.scrollWidth }))
        }));
        assert.ok(state.passive, 'passive tables do not acquire synthetic activation');
        if (gallery) { assert.ok(state.caption); assert.equal(state.columns, 2); assert.equal(state.rows, 2); }
        else assert.equal(state.cells, 4);
        assert.ok(state.overflow.every(root => root.scroll <= root.width + 1), 'table content needs keyboard-accessible local scrolling');
        checks.push({ table: state });
    } else if (name === 'sort-header') {
        const initial = await host.getAttribute('direction') || 'none';
        if (!gallery) {
            const group = page.getByRole('group', { name: 'direction', exact: true });
            await activate(group.getByRole('radio', { name: 'ascending', exact: true }));
            await expect(host).toHaveAttribute('direction', 'ascending');
            await activate(group.getByRole('radio', { name: initial, exact: true }));
            await expect(host).toHaveAttribute('direction', initial);
            checks.push('native sort-direction radio round trip');
        }
        const directions = ['none', 'ascending', 'descending'], button = host.getByRole('button');
        for (let step = 1; step <= 3; step++) {
            await activate(button);
            const direction = directions[(directions.indexOf(initial) + step) % 3];
            assert.equal(await host.getAttribute('direction') || 'none', direction);
            assert.equal(await host.locator('[role=columnheader]').getAttribute('aria-sort'), direction === 'none' ? null : direction);
            if (step === 1) await observe('sort direction changed');
        }
        checks.push('native sort activation, aria-sort cycle and restoration');
    } else {
        const next = host.locator('[data-page-action=next]'), previous = host.locator('[data-page-action=previous]');
        const initial = Number(await host.getAttribute('page-index') || 0);
        await activate(next); assert.equal(Number(await host.getAttribute('page-index')), initial + 1);
        await observe('next page');
        await activate(previous); assert.equal(Number(await host.getAttribute('page-index')), initial);
        const select = host.locator('select'), original = await select.inputValue();
        await activate(select); await page.keyboard.press('Home'); await page.keyboard.press('Enter'); await settle();
        await expect(select).toHaveValue('10'); await expect(select).toBeFocused();
        await observe('page size changed');
        await activate(select); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await settle();
        await expect(select).toHaveValue(original);
        for (let step = 0; step < initial && Number(await host.getAttribute('page-index') || 0) < initial; step++) await activate(next);
        assert.equal(Number(await host.getAttribute('page-index') || 0), initial);
        checks.push('native page actions, pointer-opened native size selection by keys, state restoration');
    }
    return { input: gallery && name === 'table' ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
