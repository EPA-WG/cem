import { mkdir, writeFile, rename } from 'node:fs/promises';
import { resolve } from 'node:path';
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
            // Preserve raw menu/background intersections while asserting the
            // demo-owned fields and utility links after the popup is dismissed.
            if (!await menu.isVisible()) assert.equal(measured.targets.filter(target =>
                (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length,
                0, 'closed theme demo controls and utility links need clear spacing');
            if (await menu.isVisible()) {
                const r = await menu.boundingBox(), v = page.viewportSize();
                assert.ok(r && r.width > 0 && r.height > 0 && r.x >= -1 && r.y >= -1 && r.x + r.width <= v.width + 1 && r.y + r.height <= v.height + 1, 'theme menu fits viewport');
                await expect(menu.getByRole('menuitemradio')).toHaveCount(6);
            }
            openStates.push({ ...measured, state: `${index}: ${state}` });
        };
        const diagnostics = process.argv.includes('--theme-selection-diagnostics');
        const parallelSettlement = process.argv.includes('--theme-parallel-settlement');
        assert.ok(!parallelSettlement || diagnostics, 'old parallel settlement is diagnostic-only');
        if (diagnostics) await host.evaluate(root => {
            window.themeSelectionObserver?.disconnect();
            window.themeSelectionTrace = [];
            window.themeSelectionObserver = new MutationObserver(records => {
                for (const record of records) {
                    const node = record.target;
                    window.themeSelectionTrace.push({ at: performance.now(), type: record.type,
                        tag: node.localName, value: node.getAttribute?.('value'), attribute: record.attributeName,
                        oldValue: record.oldValue, current: record.attributeName ? node.getAttribute(record.attributeName) : null });
                }
            });
            window.themeSelectionObserver.observe(root, { subtree: true, childList: true, attributes: true,
                attributeOldValue: true, attributeFilter: ['data-theme', 'selected', 'aria-checked'] });
        });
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
            // The reflected host theme can precede nested projected action renders.
            // Await owners before descendants; do not rely on an assertion timeout
            // to drain work queued by the parent after concurrent child waits.
            if (!parallelSettlement) await host.evaluate(async root => {
                const runtime = window.cemPlaygroundRuntime, visited = new Set();
                await runtime.whenRenderSettled(root); visited.add(root);
                for (;;) {
                    const owners = [...root.querySelectorAll('template[data-cem-island="instance"]')]
                        .map(node => node.parentElement).filter(node => !visited.has(node));
                    if (!owners.length) break;
                    for (const owner of owners) { await runtime.whenRenderSettled(owner); visited.add(owner); }
                }
            });
            const beforeChecked = diagnostics ? await item.evaluate(node => ({
                at: performance.now(), selected: node.closest('cem-icon-button').getAttribute('selected'),
                checked: node.getAttribute('aria-checked')
            })) : null;
            const checkedStarted = Date.now();
            try { await expect(item).toHaveAttribute('aria-checked', 'true'); }
            catch (error) {
                if (diagnostics) {
                    const samples = [];
                    const sample = async stage => samples.push({ stage, ...await host.evaluate(root => ({
                        at: performance.now(), theme: root.getAttribute('data-theme'),
                        stored: localStorage.getItem(root.getAttribute('storage-key')),
                        choices: [...root.querySelectorAll('cem-menu cem-icon-button')].map(action => ({
                            value: action.getAttribute('value'), selected: action.getAttribute('selected'),
                            checked: action.querySelector('button')?.getAttribute('aria-checked'),
                            revision: action.getAttribute('data-cem-data-revision'),
                            buttonRevision: action.querySelector('button')?.getAttribute('data-cem-data-revision')
                        }))
                    })) });
                    await sample('assertion timeout');
                    for (const delay of [100, 500, 5000]) { await page.waitForTimeout(delay); await sample(`after another ${delay}ms`); }
                    await host.evaluate(async root => {
                        const runtime = window.cemPlaygroundRuntime;
                        await runtime.whenRenderSettled(root);
                        for (const node of root.querySelectorAll('cem-dropdown,cem-menu,cem-icon-button')) await runtime.whenRenderSettled(node);
                    });
                    await sample('explicit owner-to-child settlement');
                    const trace = await page.evaluate(() => window.themeSelectionTrace);
                    const output = resolve(process.argv[2]); await mkdir(output, { recursive: true });
                    const file = resolve(output, `theme-selection-diagnostic-${Date.now()}.json`);
                    await writeFile(file + '.tmp', JSON.stringify({ fixture, hasTouch, scope: index, mode, beforeChecked, samples, trace }, null, 2) + '\n');
                    await rename(file + '.tmp', file);
                }
                // Diagnostic waits/interventions never replace the original failure.
                throw error;
            }
            if (diagnostics) checks.push({ checkedSettlement: { scope: index, mode, settlement: parallelSettlement ? 'parallel' : 'owner-to-child', beforeChecked, assertionMs: Date.now() - checkedStarted } });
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
        if (diagnostics) await page.evaluate(() => window.themeSelectionObserver?.disconnect());
        checks.push({ themePointer: { scope: index, modes: 6, retained: !!input, restored: original, escapeReturn: true } });
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
