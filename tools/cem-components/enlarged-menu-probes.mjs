import assert from 'node:assert/strict';

export const menuFixtures = ['cem-menu', 'cem-menu-gallery', 'cem-menu-keynav', 'cem-menu-keynav-rtl'];

export async function verifyMenuInteractions(page, fixture, observeState = async () => {}) {
    const checks = [];
    const settle = async () => page.evaluate(async () => {
        for (let round = 0; round < 2; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        }
    });
    const focus = async control => {
        await settle();
        const state = await control.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { active: document.activeElement === node, visible: node.matches(':focus-visible'),
                bounds: r.toJSON(), text: node.getAttribute('aria-label') || node.textContent,
                fullyVisible: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 };
        });
        checks.push({ focus: state });
        assert.ok(state.active && state.visible && state.fullyVisible, `menu focus unavailable: ${JSON.stringify(state)}`);
        await observeState();
    };
    const keyTo = async (key, control) => { await page.keyboard.press(key); await focus(control); };
    const tabTo = async control => {
        await control.focus(); await settle(); await page.keyboard.press('Tab'); await settle();
        await keyTo('Shift+Tab', control);
    };
    const activate = async control => {
        await control.evaluate(node => {
            window.cemMenuProbeClicks = [];
            window.cemMenuProbeClick = event => window.cemMenuProbeClicks.push({ trusted: event.isTrusted, detail: event.detail });
            node.addEventListener('click', window.cemMenuProbeClick);
        });
        await page.keyboard.press('Enter'); await settle();
        await control.evaluate(node => node.removeEventListener('click', window.cemMenuProbeClick));
        assert.deepEqual(await page.evaluate(() => window.cemMenuProbeClicks), [{ trusted: true, detail: 0 }]);
        checks.push('native Enter command activation');
    };
    const nested = async (menu, rtl = false, column = false) => {
        const roots = menu.locator(':scope > [part~=composite] > cem-menu-item > button');
        const file = roots.first();
        const submenu = menu.locator(':scope > [part~=composite] > cem-menu-item').first().locator('cem-menu').first();
        const children = submenu.locator(':scope > [part~=composite] > cem-menu-item > button');
        const exportItem = children.nth(1);
        const deep = submenu.locator('cem-menu').first().locator(':scope > [part~=composite] > cem-menu-item > button').first();
        await file.focus();
        await keyTo(column ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown', children.first());
        await keyTo('ArrowDown', exportItem);
        await keyTo(rtl ? 'ArrowLeft' : 'ArrowRight', deep);
        await activate(deep); await focus(file);
        await keyTo(column ? (rtl ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown', children.first());
        await keyTo('ArrowDown', exportItem);
        await keyTo(rtl ? 'ArrowLeft' : 'ArrowRight', deep);
        await keyTo('Escape', exportItem);
        await keyTo('Escape', file);
        await page.keyboard.press('Tab'); await settle();
        assert.equal(await menu.locator(':popover-open').count(), 0);
        await keyTo('Shift+Tab', file);
        checks.push({ nested: { rtl, column, escapeRestoresFocus: true, tabDismisses: true } });
    };
    if (fixture === 'cem-menu') {
        const owner = page.locator('main > cem-element').first();
        const menu = owner.locator('cem-menu').first();
        const field = owner.getByRole('textbox', { name: 'aria-label', exact: true });
        const original = await field.inputValue();
        await tabTo(field); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged commands');
        await page.keyboard.press('Tab'); await settle();
        assert.equal(await field.inputValue(), 'Enlarged commands');
        assert.equal(await menu.getAttribute('aria-label'), 'Enlarged commands');
        await keyTo('Shift+Tab', field);
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settle();
        for (const group of await owner.locator('fieldset').all()) {
            const radios = group.locator('input[type=radio]');
            await tabTo(radios.first()); await keyTo('ArrowDown', radios.nth(1));
            assert.equal(await radios.nth(1).isChecked(), true);
            const name = (await group.locator('legend').innerText()).trim();
            assert.equal(await menu.getAttribute(name), name === 'hidden' ? 'true' : await radios.nth(1).inputValue());
            if (name === 'keynav') {
                const command = menu.getByRole('menuitem', { name: 'Commands', exact: true });
                await command.focus(); await keyTo('ArrowDown', menu.getByRole('menuitem', { name: 'Run', exact: true }));
                await keyTo('Escape', command);
                await radios.nth(1).focus();
            }
            await keyTo('ArrowUp', radios.first());
            assert.equal(await radios.first().isChecked(), true);
            await observeState();
            checks.push({ property: name, restored: true });
        }
        assert.equal(await menu.isVisible(), true);
        assert.equal(await menu.getAttribute('aria-label'), original);
    } else if (fixture === 'cem-menu-gallery') {
        for (const legend of ['Nested and multilevel submenus', 'RTL keyboard navigation']) {
            const demo = page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
            await nested(demo.locator('cem-menu').first(), legend.startsWith('RTL'));
        }
        const links = page.locator('cem-demo-element[legend="Default"] [slot=demo]').getByRole('link');
        await tabTo(links.first()); await keyTo('Tab', links.nth(1)); await keyTo('Shift+Tab', links.first());
    } else {
        const rtl = fixture.endsWith('-rtl'), direction = rtl ? 'rtl' : 'ltr';
        if (rtl) assert.ok(page.url().endsWith('/cem-menu-keynav.html#rtl'), 'RTL alias resolves to the shared RTL section');
        const sample = page.locator(`main > section[dir="${direction}"]`);
        const log = page.getByRole('log').locator('li');
        const initialEntries = await log.count();
        const menus = sample.locator(':scope > section > cem-menu');
        await nested(menus.nth(0), rtl);
        await nested(menus.nth(1), rtl, true);
        const search = sample.getByRole('searchbox');
        const original = await search.inputValue();
        await tabTo(search); await page.keyboard.press('Control+a'); await page.keyboard.type('Enlarged query');
        await page.keyboard.press('Home'); await page.keyboard.press('Shift+End');
        assert.deepEqual(await search.evaluate(node => [node.selectionStart, node.selectionEnd]), [0, 'Enlarged query'.length]);
        await page.keyboard.press('End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
        assert.equal(await search.inputValue(), 'Enlarged quer!');
        assert.equal(await log.count(), initialEntries + 2);
        const before = await log.count();
        await page.keyboard.press('Enter'); await settle();
        assert.equal(await log.count(), before + 1);
        assert.ok((await log.last().innerText()).includes('menu.search'));
        assert.ok((await log.last().innerText()).includes('Enlarged quer!'));
        await focus(search);
        await page.keyboard.press('Control+a'); await page.keyboard.press('Backspace');
        if (original) await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settle();
        assert.equal(await search.inputValue(), original);
        // Restore only the output added by this probe so later zoom baselines match.
        while (await log.count() > initialEntries) await log.last().evaluate(node => node.remove());
        const dropdown = sample.locator('cem-dropdown');
        const trigger = dropdown.locator('[part=base] button');
        await trigger.focus();
        const first = dropdown.locator('cem-menu > [part~=composite] > cem-menu-item > button').first();
        await keyTo('ArrowDown', first); await keyTo('Escape', trigger);
        checks.push('native search caret editing, command submission, restore and standalone menu');
    }
    return checks;
}
