import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyWorkspacePointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'workspace document overflow');
        openStates.push({ ...measured, state });
    };
    const regions = async (host, layout) => {
        for (const part of ['navigation', 'editor', 'preview', 'tools']) {
            const visible = !((layout === 'browser' && ['preview', 'tools'].includes(part)) || (layout === 'project' && part === 'tools'));
            assert.equal(await host.locator(`:scope > [part=root] > [part~=${part}]`).isVisible(), visible);
        }
        const geometry = await host.evaluate(node => {
            const wrapper = node.closest('.workspace-demo').getBoundingClientRect(), box = node.getBoundingClientRect();
            const regions = [...node.querySelectorAll(':scope > [part=root] > [part~=region]')].filter(n => n.checkVisibility()).map(n => n.getBoundingClientRect());
            return { width: box.width, wrapperWidth: wrapper.width, contained: regions.every(r => r.left >= wrapper.left - 1 && r.right <= wrapper.right + 1 && r.top >= wrapper.top - 1 && r.bottom <= wrapper.bottom + 1) };
        });
        assert.ok(geometry.width > 0 && geometry.width >= geometry.wrapperWidth - 1 && geometry.contained);
        checks.push({ layout, geometry }); await observe(`${layout} regions`);
    };
    const edit = async control => {
        const original = await control.inputValue(), identity = await control.elementHandle();
        try {
            await activate(control); await expect(control).toBeFocused(); await page.keyboard.press('Control+a');
            await page.keyboard.insertText('Workspace pointer draft\nSecond line'); await settle();
            await expect(control).toHaveValue('Workspace pointer draft\nSecond line'); await observe('multiline edit');
            await page.keyboard.press('Control+End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
            const edited = 'Workspace pointer draft\nSecond lin!'; await expect(control).toHaveValue(edited);
            await page.keyboard.press('Control+z'); assert.notEqual(await control.inputValue(), edited);
            await page.keyboard.press('Control+y'); await expect(control).toHaveValue(edited);
            await page.keyboard.press('Shift+Tab'); await settle(); await page.keyboard.press('Tab');
            await expect(control).toBeFocused(); await expect(control).toHaveValue(edited);
            assert.equal(await control.evaluate((node, old) => node === old, identity), true);
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
            await expect(control).toHaveValue(original); await observe('source restored');
            checks.push('native projected textarea editing, undo/redo, traversal, identity and restoration');
        } finally { await identity.dispose(); }
    };
    if (fixture === 'cem-workspace') {
        const properties = page.locator('main .properties'), host = properties.locator('cem-workspace');
        const editor = host.locator('textarea'), identity = await editor.elementHandle();
        try {
            const choose = async (name, value, label) => {
                const control = properties.getByRole('combobox', { name, exact: true });
                await activate(control); await expect(control).toHaveAttribute('aria-expanded', 'true');
                const popup = page.locator(`[id="${await control.getAttribute('aria-controls')}"]`);
                const bounds = await popup.evaluate(node => ({ box: node.getBoundingClientRect().toJSON(), width: innerWidth, height: innerHeight }));
                assert.ok(bounds.box.left >= -1 && bounds.box.top >= -1 && bounds.box.right <= bounds.width + 1 && bounds.box.bottom <= bounds.height + 1, 'workspace choice popup stays in viewport');
                checks.push({ popupBounds: bounds }); await observe(`${name} popup open`);
                await activate(popup.getByRole('option', { name: label, exact: true }));
                await expect(control).toHaveAttribute('value', value); await expect(control).toHaveAttribute('aria-expanded', 'false');
                await expect(host).toHaveAttribute(name, value); await observe(`${name} ${value}`);
            };
            for (const [layout, label] of [['browser', 'Browser'], ['project', 'Project'], ['workbench', 'Workbench']]) {
                await choose('layout', layout, label); await regions(host, layout);
                assert.equal(await editor.evaluate((node, old) => node === old, identity), true); await edit(editor);
            }
            for (const [name, variants] of [['appearance', [['flush', 'Flush'], ['surface', 'Surface']]], ['dir', [['rtl', 'rtl'], ['ltr', 'ltr']]], ['fit', [['fill', 'Fill'], ['content', 'Content']]]])
                for (const [value, label] of variants) await choose(name, value, label);
            for (const name of ['label', 'navigation-label', 'editor-label', 'preview-label', 'tools-label', 'aria-label']) {
                const field = properties.getByRole('textbox', { name, exact: true }), original = await field.inputValue();
                for (const value of ['Pointer workspace label', original]) {
                    await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
                    await page.keyboard.press('Tab'); await settle(); await expect(field).toHaveValue(value); await expect(host).toHaveAttribute(name, value);
                    await observe(`${name} ${value === original ? 'restored' : 'edited'}`);
                }
            }
            const hidden = properties.getByRole('checkbox', { name: 'hidden', exact: true });
            await activate(hidden); await expect(host).toBeHidden(); await observe('workspace hidden');
            await activate(hidden); await expect(host).toBeVisible(); await observe('workspace restored');
            assert.equal(await editor.evaluate((node, old) => node === old, identity), true);
        } finally { await identity.dispose(); }
    } else {
        const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo] cem-workspace`);
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'native']) {
            const host = demo(`${theme} workspace`); await regions(host, 'workbench'); await edit(host.locator('textarea'));
        }
        for (const [legend, layout] of [['Bounded desktop workspace', 'workbench'], ['Independent project preview', 'project']]) {
            const host = demo(legend); await regions(host, layout); await edit(host.locator('textarea'));
        }
        for (const [legend, layout] of [['Folder browser', 'browser'], ['Flush compact workspace', 'project'], ['Accessible headings', 'workbench']]) await regions(demo(legend), layout);
        const action = demo('light workspace').locator('button[title="Open in separate window"]');
        await activate(action); await expect(action).toBeFocused(); await observe('projected preview action');
        checks.push('native projected preview action activation; no application command authored');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
