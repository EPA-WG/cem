import { indexFixtures, verifyIndexInteractions } from './enlarged-index-probes.mjs';
import { workspaceFixtures, verifyWorkspaceInteractions } from './enlarged-workspace-probes.mjs';
import assert from 'node:assert/strict';
import { editorFixtures, verifyEditorInteractions } from './enlarged-editor-probes.mjs';
import { menuFixtures, verifyMenuInteractions } from './enlarged-menu-probes.mjs';
import { familyFixtures, verifyFamilyInteractions } from './enlarged-family-probes.mjs';

// Test-only observations; no synthetic DOM events or component behavior patches.
export async function verifyEnlargedInteractions(page, fixture, nativePointer, nativeOpenLink, observeState = async () => {}) {
    if (indexFixtures.includes(fixture)) return verifyIndexInteractions(page, nativeOpenLink);
    if (workspaceFixtures.includes(fixture)) return verifyWorkspaceInteractions(page, fixture, observeState);
    if (editorFixtures.includes(fixture)) return verifyEditorInteractions(page, fixture, observeState);
    if (menuFixtures.includes(fixture)) return verifyMenuInteractions(page, fixture, observeState);
    if (familyFixtures.includes(fixture)) return verifyFamilyInteractions(page, fixture, nativePointer);
    const checks = [];
    assert.ok(['cem-action', 'cem-icon-button', 'cem-menu-item', 'cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery'].includes(fixture));
    const settled = async () => {
        await page.evaluate(async () => {
            for (let round = 0; round < 2; round++) {
                await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                await new Promise(done => requestAnimationFrame(done));
            }
        });
    };
    const focused = async control => {
        await settled();
        const state = await control.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { tag: node.outerHTML.slice(0, 200), bounds: r.toJSON(), viewport: [innerWidth, innerHeight], active: document.activeElement === node, visible: node.matches(':focus-visible'),
                fullyVisible: r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1,
                inViewport: r.bottom > 0 && r.top < innerHeight && r.left >= -1 && r.right <= innerWidth + 1 };
        });
        checks.push({ focus: state });
        assert.ok(state.active && state.visible && state.fullyVisible, `focused control unavailable: ${JSON.stringify(state)}`);
    };
    const roundTrip = async control => {
        // Seed the local sequence explicitly, then use actual browser keyboard navigation.
        await control.focus();
        await page.keyboard.press('Tab');
        assert.equal(await control.evaluate(node => document.activeElement === node), false);
        await page.keyboard.press('Shift+Tab');
        await focused(control);
    };
    const activate = async (control, key) => {
        await roundTrip(control);
        await control.evaluate(node => { window.cemInteractionClicks = []; window.cemInteractionObserver = event => window.cemInteractionClicks.push({ trusted: event.isTrusted, detail: event.detail }); node.addEventListener('click', window.cemInteractionObserver); });
        await page.keyboard.press(key); await settled();
        await control.evaluate(node => node.removeEventListener('click', window.cemInteractionObserver));
        assert.deepEqual(await page.evaluate(() => window.cemInteractionClicks), [{ trusted: true, detail: 0 }]);
        checks.push(`native ${key} activation`);
    };
    if (['cem-action', 'cem-icon-button', 'cem-menu-item'].includes(fixture)) {
        const properties = page.locator('main .properties');
        const preview = page.locator(`main .preview ${fixture}`).first();
        const control = preview.locator('button, a').first();
        const label = properties.getByRole('textbox', { name: fixture === 'cem-action' ? 'Label' : 'label', exact: true });
        const original = await label.inputValue();
        await roundTrip(label);
        await page.keyboard.press('Control+a');
        await page.keyboard.type('Enlarged command');
        await page.keyboard.press('Tab'); await settled();
        assert.equal(await label.inputValue(), 'Enlarged command');
        assert.equal(await preview.getAttribute('label'), 'Enlarged command');
        await observeState();
        await page.keyboard.press('Shift+Tab'); await focused(label);
        await activate(control, 'Enter');
        await activate(control, 'Space');
        // Exercise each authored radio group, restoring its initial state before
        // advancing so hidden/disabled/type modes cannot contaminate later checks.
        for (const group of await properties.locator('fieldset').all()) {
            const radios = group.locator('input[type=radio]');
            const initial = await radios.evaluateAll(nodes => nodes.findIndex(node => node.checked));
            assert.ok(initial === 0 || initial === 1, 'property probe requires an initial first/second radio');
            const target = initial === 0 ? 1 : 0;
            await roundTrip(radios.nth(initial));
            await page.keyboard.press(initial === 0 ? 'ArrowDown' : 'ArrowUp');
            await focused(radios.nth(target));
            assert.equal(await radios.nth(target).isChecked(), true);
            const legend = (await group.locator('legend').innerText()).toLowerCase();
            if (legend === 'disabled') assert.equal(await control.isDisabled(), true);
            if (legend === 'hidden') assert.equal(await preview.isVisible(), false);
            await observeState();
            await page.keyboard.press(initial === 0 ? 'ArrowUp' : 'ArrowDown');
            await focused(radios.nth(initial));
            assert.equal(await radios.nth(initial).isChecked(), true);
            await observeState();
            checks.push({ property: legend, restored: true });
        }
        assert.equal(await control.isEnabled(), true);
        await activate(control, 'Enter');
        await roundTrip(label);
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
        await page.keyboard.press('Tab'); await settled();
        assert.equal(await label.inputValue(), original);
        assert.equal(await preview.getAttribute('label'), original);
        await observeState();
        checks.push('label editing, blur persistence, preview projection and restore');
    } else if (fixture === 'cem-bundle') {
        for (const label of ['Bundled field', 'Bundled notes', 'Bundled text field']) {
            const control = page.getByRole('textbox', { name: label, exact: true });
            const original = await control.inputValue();
            await roundTrip(control);
            await page.keyboard.press('Control+a');
            await page.keyboard.type('Enlarged draft');
            if (label === 'Bundled notes') { await page.keyboard.press('Enter'); await page.keyboard.type('Second line'); }
            await page.keyboard.press('End'); await page.keyboard.press('Backspace'); await page.keyboard.type('!');
            const expected = label === 'Bundled notes' ? 'Enlarged draft\nSecond lin!' : 'Enlarged draf!';
            assert.equal(await control.inputValue(), expected);
            await observeState();
            await page.keyboard.press('Tab'); await settled();
            assert.equal(await control.inputValue(), expected);
            await page.keyboard.press('Shift+Tab'); await focused(control);
            await page.keyboard.press('Control+a'); await page.keyboard.insertText(original);
            await page.keyboard.press('Tab'); await settled();
            assert.equal(await control.inputValue(), original);
            checks.push(`${label}: replace, caret/delete, blur persistence, reverse Tab, restore`);
        }
        const checkbox = page.getByRole('checkbox', { name: 'Bundled cem-checkbox', exact: true });
        const checked = await checkbox.isChecked();
        await roundTrip(checkbox); await page.keyboard.press('Space'); await settled();
        assert.equal(await checkbox.isChecked(), !checked);
        await observeState();
        await page.keyboard.press('Space'); await settled(); assert.equal(await checkbox.isChecked(), checked);
        checks.push('checkbox Space toggle and restore');
        await activate(page.getByRole('button', { name: 'Bundled action', exact: true }), 'Enter');
        await activate(page.getByRole('button', { name: 'Bundled action', exact: true }), 'Space');
        await observeState();
    } else if (fixture === 'cem-action-gallery') {
        const matrix = page.locator('cem-demo-element[legend="Intent and bend"] [slot=demo] .matrix');
        const buttons = matrix.getByRole('button');
        assert.equal(await buttons.count(), 15);
        await matrix.focus();
        assert.equal(await matrix.evaluate(node => document.activeElement === node), true, 'matrix must support keyboard scrolling');
        const initial = await matrix.evaluate(node => ({ left: node.scrollLeft, width: node.clientWidth, extent: node.scrollWidth }));
        if (initial.extent > initial.width + 1) {
            for (let step = 0; step < 8; step++) await page.keyboard.press('ArrowRight');
            await page.waitForTimeout(250);
            assert.ok(await matrix.evaluate((node, left) => node.scrollLeft > left, initial.left), 'native ArrowRight scrolls matrix');
            for (let step = 0; step < 8; step++) await page.keyboard.press('ArrowLeft');
            await page.waitForTimeout(250);
        }
        const cellVisible = async index => {
            const button = buttons.nth(index);
            await focused(button);
            const local = await button.evaluate(node => {
                const box = node.getBoundingClientRect(), scrollport = node.closest('.matrix').getBoundingClientRect();
                return { visible: box.left >= scrollport.left - 1 && box.right <= scrollport.right + 1,
                    box: box.toJSON(), scrollport: scrollport.toJSON(),
                    scrollLeft: node.closest('.matrix').scrollLeft, label: node.textContent.trim() };
            });
            let diagnostics;
            if (!local.visible && process.argv.includes('--matrix-focus-diagnostics')) {
                const inspect = () => button.evaluate(node => {
                    const box = node.getBoundingClientRect(), scrollport = node.closest('.matrix').getBoundingClientRect();
                    return { active: document.activeElement === node, visible: box.left >= scrollport.left - 1 && box.right <= scrollport.right + 1,
                        box: box.toJSON(), scrollport: scrollport.toJSON(), scrollLeft: node.closest('.matrix').scrollLeft };
                });
                await page.waitForTimeout(500);
                diagnostics = { after500: await inspect() };
                await button.evaluate(node => node.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }));
                diagnostics.afterNearest = await inspect();
            }
            // Diagnostic intervention never replaces the original failed assertion.
            assert.equal(local.visible, true, `matrix action ${index} fits local scrollport: ${JSON.stringify({ ...local, diagnostics })}`);
        };
        for (let index = 0; index < 15; index++) { await page.keyboard.press('Tab'); await cellVisible(index); }
        for (let index = 13; index >= 0; index--) { await page.keyboard.press('Shift+Tab'); await cellVisible(index); }
        await page.keyboard.press('Shift+Tab');
        assert.equal(await matrix.evaluate(node => document.activeElement === node), true);
        checks.push({ matrix: { ...initial, actions: 15, forward: 15, reverse: 14, keyboardScroll: initial.extent > initial.width + 1 } });
        const group = page.locator('cem-demo-element[legend="Controlled selection"] [slot=demo]').getByRole('group', { name: 'Layout choice' });
        const compact = group.getByRole('button', { name: 'Compact', exact: true });
        const comfortable = group.getByRole('button', { name: 'Comfortable', exact: true });
        await activate(comfortable, 'Enter'); assert.equal(await comfortable.getAttribute('aria-pressed'), 'true');
        await observeState();
        assert.equal(await compact.getAttribute('aria-pressed'), 'false');
        await activate(compact, 'Space'); assert.equal(await compact.getAttribute('aria-pressed'), 'true');
        await observeState();
        assert.equal(await comfortable.getAttribute('aria-pressed'), 'false');
        checks.push('container-owned selection and restore');
    } else if (fixture === 'cem-icon-button-gallery') {
        const demo = page.locator('cem-demo-element[legend="Command activation"] [slot=demo]');
        for (const key of ['Enter', 'Space']) {
            await activate(demo.getByRole('button', { name: 'Run command', exact: true }), key);
            assert.equal((await demo.getByRole('status').textContent()).trim(), 'Last activation: click');
            await observeState();
        }
        checks.push('rendered command status');
    } else {
        const demo = page.locator('cem-demo-element[legend="Open submenu selection"] [slot=demo]');
        const item = name => demo.getByRole('menuitem', { name, exact: true });
        await item('File').focus(); await page.keyboard.press('ArrowDown'); await settled(); await focused(item('New'));
        await observeState();
        await page.keyboard.press('ArrowDown'); await focused(item('More'));
        await page.keyboard.press('ArrowRight'); await settled(); await focused(item('Deep command'));
        await observeState();
        await page.keyboard.press('Escape'); await settled(); await focused(item('More'));
        await page.keyboard.press('Escape'); await settled(); await focused(item('File'));
        await observeState();
        await page.keyboard.press('Tab'); await settled();
        assert.equal(await demo.locator(':popover-open').count(), 0);
        checks.push('nested menu arrows, Escape focus restoration, Tab exit');
    }
    return checks;
}
