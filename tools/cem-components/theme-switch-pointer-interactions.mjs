import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyThemeSwitchPointerInteractions(page, fixture, hasTouch, { checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const scopes = await page.locator('cem-gallery-page > [part=content] cem-theme-switch:not([hidden])').evaluateAll(nodes => nodes.map(host => {
        const trigger = host.querySelector('[part=trigger] button'), r = trigger.getBoundingClientRect();
        const choices = [...host.querySelectorAll('cem-menu button[role=menuitemradio]')];
        return { theme: host.getAttribute('data-theme'), count: choices.length,
            selected: choices.filter(n => n.getAttribute('aria-checked') === 'true').map(n => n.closest('cem-icon-button').getAttribute('value')),
            label: trigger.getAttribute('aria-label'), width: r.width, height: r.height,
            contained: r.left >= -1 && r.right <= innerWidth + 1 };
    }));
    assert.equal(scopes.length, gallery ? 38 : 1);
    for (const scope of scopes) {
        assert.equal(scope.count, 6); assert.deepEqual(scope.selected, [scope.theme]);
        assert.equal(scope.label, 'Change theme'); assert.ok(scope.contained && scope.width > 0 && scope.height > 0);
    }
    checks.push({ themeScopes: scopes });
    const hosts = gallery ? page.locator('cem-demo-element [slot=demo] cem-theme-switch:not([hidden])') : page.locator('main cem-theme-switch');
    assert.equal(await hosts.count(), gallery ? 2 : 1);
    const openStates = [];
    for (let index = 0; index < await hosts.count(); index++) {
        const host = hosts.nth(index), trigger = host.locator('[part=trigger] button');
        // Each saved key changes only its owning scope, matching keyboard checks.
        const settle = () => host.evaluate(async root => {
            for (let round = 0; round < 2; round++) {
                await Promise.all([...root.querySelectorAll('template[data-cem-island="instance"]')]
                    .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => requestAnimationFrame(done));
            }
        });
        const activate = async control => {
            await control.scrollIntoViewIfNeeded();
            scrolls.push(await control.evaluate(node => {
                const r = node.getBoundingClientRect();
                return { name: (node.getAttribute('aria-label') || node.textContent || node.localName).trim().slice(0, 80),
                    x: r.x, y: r.y, width: r.width, height: r.height, scrollY };
            }));
            await control[hasTouch ? 'tap' : 'click'](); await settle();
        };
        const observe = async state => {
            const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
            assert.ok(measured.pageWidth <= measured.viewport + 1, 'theme state document overflow');
            const menu = host.getByRole('menu');
            if (await menu.isVisible()) {
                const r = await menu.boundingBox(), v = page.viewportSize();
                assert.ok(r && r.width > 0 && r.height > 0 && r.x >= -1 && r.y >= -1 && r.x + r.width <= v.width + 1 && r.y + r.height <= v.height + 1, 'theme menu fits viewport');
                await expect(menu.getByRole('menuitemradio')).toHaveCount(6);
            }
            openStates.push({ ...measured, state: `${index}: ${state}` });
        };
        const original = await host.getAttribute('data-theme'), field = host.locator('input');
        const input = await field.count() ? await field.elementHandle() : null;
        const originalInput = input ? await field.inputValue() : null;
        const edit = async value => {
            await activate(field); await expect(field).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
            await page.keyboard.press('Tab'); await settle(); await expect(field).toHaveValue(value);
        };
        if (input) await edit('Retained pointer draft');
        const choose = async mode => {
            await activate(trigger); await expect(trigger).toHaveAttribute('aria-expanded', 'true');
            await observe(`menu open for ${mode}`);
            const item = host.locator(`cem-icon-button[value="${mode}"] button`);
            await activate(item); await expect(host).toHaveAttribute('data-theme', mode);
            await expect(item).toHaveAttribute('aria-checked', 'true');
            await expect(trigger).toHaveAttribute('aria-expanded', 'false'); await expect(trigger).toBeFocused();
            assert.equal(await host.evaluate(node => localStorage.getItem(node.getAttribute('storage-key'))), mode);
            if (input) {
                assert.ok(await field.evaluate((node, original) => node === original, input));
                await expect(field).toHaveValue('Retained pointer draft');
            }
            await observe(`selected ${mode}`);
        };
        for (const mode of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']) await choose(`cem-theme-${mode}`);
        await choose(original);
        await activate(trigger); await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await page.keyboard.press('Escape'); await settle();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false'); await expect(trigger).toBeFocused();
        if (input) { await edit(originalInput); await input.dispose(); }
        await observe('authored state restored');
        checks.push({ themePointer: { scope: index, modes: 6, retained: !!input, restored: original, escapeReturn: true } });
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
