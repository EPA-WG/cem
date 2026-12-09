import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { inspectPayload } from './payload-semantics-probe.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyPayloadPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:not([hidden])`)
        : page.locator(`main .properties cem-${name}`).first();
    const openStates = [];
    const observe = async state => {
        await inspectPayload(hosts, checks);
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'payload state document overflow');
        if (!['option', 'option-group'].includes(name)) assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and grouped utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    const setValue = async (field, value) => {
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
        await page.keyboard.press('Tab'); await settle(); await expect(field).toHaveValue(value);
    };
    await inspectPayload(hosts, checks);
    if (!gallery) {
        const field = page.getByRole('textbox', { name: 'label', exact: true }), original = await field.inputValue();
        await setValue(field, 'Pointer payload'); await expect(hosts).toHaveAttribute('label', 'Pointer payload');
        await observe('label edited'); await setValue(field, original); await expect(hosts).toHaveAttribute('label', original);
        const choose = async (property, value) => {
            const radio = page.getByRole('group', { name: property, exact: true }).getByRole('radio', { name: value, exact: true });
            await activate(radio); await expect(radio).toBeChecked();
        };
        await choose('content', 'projected');
        if (name === 'tree-item') await expect(hosts.locator('cem-tree-item[label="Child node"]')).toHaveCount(1);
        else if (name === 'option-group') await expect(hosts.locator('cem-option')).toHaveText('Child option');
        else await expect(hosts.locator('strong')).toHaveText('Projected content');
        await observe('projected content');
        const flags = name === 'step' ? ['disabled','completed','optional','editable','invalid']
            : name === 'tree-item' ? ['disabled','expandable','loading'] : name === 'option' ? ['selected', 'disabled'] : ['disabled'];
        for (const property of flags) {
            await choose(property, 'present'); assert.notEqual(await hosts.getAttribute(property), null);
            await observe(`${property} present`);
            await choose(property, 'absent'); assert.equal(await hosts.getAttribute(property), null);
            await observe(`${property} absent`);
        }
        await choose('dir', 'rtl'); await expect(hosts).toHaveAttribute('dir', 'rtl'); await observe('RTL projected content');
        await choose('dir', 'ltr'); await expect(hosts).toHaveAttribute('dir', 'ltr');
        await choose('content', 'fallback'); await expect(hosts.locator(':scope > [part=root]')).toHaveText('');
        checks.push('native property editing, projected content, boolean metadata, direction and authored restoration');
    } else if (['option', 'option-group'].includes(name)) {
        const owners = page.locator('cem-demo-element [slot=demo] cem-select');
        assert.equal(await owners.count(), 5);
        for (let index = 0; index < await owners.count(); index++) {
            const owner = owners.nth(index), options = owner.getByRole('option');
            await expect(options).toHaveCount(2);
            await expect(options.nth(1)).toHaveAttribute('aria-disabled', 'true');
            if (name === 'option-group') await expect(owner.getByRole('group', { name: 'Group', exact: true })).toHaveCount(1);
            await activate(options.first());
            await expect(options.first()).toHaveAttribute('aria-selected', 'true');
            await expect(owner.getByRole('listbox')).toBeFocused();
            assert.equal(await owner.evaluate(node => node.value), 'one');
            checks.push({ choiceOwner: { theme: index, selected: 'one', disabledSibling: true } });
            await observe(`choice selected in authored theme ${index}`);
        }
    } else {
        const ownerName = name === 'tab' ? 'tabs' : name === 'step' ? 'stepper' : 'tree';
        const owners = page.locator(`cem-demo-element [slot=demo] cem-${ownerName}`);
        const semantics = await owners.evaluateAll((nodes, name) => nodes.map(host => {
            const items = [...host.querySelectorAll(name === 'tab' ? '[part=tab]' : name === 'step' ? '[part=header]' : '[role=treeitem]')];
            const r = host.getBoundingClientRect();
            return { count: items.length, roles: items.map(n => n.getAttribute('role')),
                disabled: items.map(n => n.matches(':disabled') || n.getAttribute('aria-disabled') === 'true'),
                width: r.width, contained: r.left >= -1 && r.right <= innerWidth + 1 };
        }), name);
        assert.equal(semantics.length, 5);
        for (const state of semantics) {
            assert.equal(state.count, 2); assert.ok(state.contained && state.width > 0);
            if (name !== 'step') {
                assert.deepEqual(state.disabled, [false,true]);
                assert.deepEqual(state.roles, [name === 'tab' ? 'tab' : 'treeitem', name === 'tab' ? 'tab' : 'treeitem']);
            }
        }
        checks.push({ payloadOwners: semantics });
        const owner = page.locator(`cem-demo-element[legend="light variation matrix"] [slot=demo] cem-${ownerName}`);
        if (name === 'tab') {
            const tabs = owner.getByRole('tab');
            await activate(tabs.first()); await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
            await expect(tabs.nth(1)).toBeDisabled();
            const field = owner.getByRole('textbox', { name: 'Draft', exact: true }), original = await field.inputValue();
            await setValue(field, 'Retained pointer draft'); await observe('owned tab draft edited');
            await setValue(field, original);
            checks.push('native tab activation, disabled sibling and retained panel input restoration');
        } else if (name === 'step') {
            const headers = owner.locator('[part=header]'), first = headers.first(), second = headers.nth(1);
            await activate(second); await expect(second).toHaveAttribute('aria-current', 'step');
            await expect(owner.locator('[part=panel]:visible')).toHaveText('Optional'); await observe('optional step selected');
            await expect(first).toHaveAttribute('aria-disabled', 'true');
            // Locator actionability refuses aria-disabled controls before sending
            // input. For this negative check, hit-test and use native coordinates
            // so the owner must reject an actual pointer event.
            await first.scrollIntoViewIfNeeded();
            const hit = await first.evaluate(node => {
                const r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
                const target = document.elementFromPoint(x, y);
                return { x, y, width: r.width, height: r.height, nativeDisabled: node.matches(':disabled'),
                    visible: x >= 0 && x < innerWidth && y >= 0 && y < innerHeight,
                    hitsControl: target === node || node.contains(target) };
            });
            assert.ok(hit.visible && hit.hitsControl && !hit.nativeDisabled);
            scrolls.push({ name: 'non-editable step header', ...hit });
            if (hasTouch) await page.touchscreen.tap(hit.x, hit.y);
            else await page.mouse.click(hit.x, hit.y);
            await settle(); await expect(second).toHaveAttribute('aria-current', 'step');
            // Completed non-editable steps intentionally reject returning input.
            // Reset only through the same public API used by the keyboard fixture.
            await owner.evaluate(node => { node.selectedIndex = 0; }); await settle();
            await expect(first).toHaveAttribute('aria-current', 'step');
            await expect(owner.locator('[part=panel]:visible')).toHaveText('Complete');
            checks.push('native forward activation, non-editable return rejected, public selection reset');
        } else {
            const branch = owner.getByRole('treeitem', { name: 'One', exact: true });
            const child = owner.getByRole('treeitem', { name: 'Two', exact: true });
            await expect(child).toBeDisabled(); await expect(child).toHaveAttribute('aria-disabled', 'true');
            await expect(branch).toHaveAttribute('aria-expanded', 'true');
            await activate(branch); await expect(branch).toHaveAttribute('aria-expanded', 'false'); await observe('branch collapsed');
            await activate(branch); await expect(branch).toHaveAttribute('aria-expanded', 'true');
            checks.push('native branch collapse/expand and disabled child semantics');
        }
    }
    await observe('authored state restored');
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
