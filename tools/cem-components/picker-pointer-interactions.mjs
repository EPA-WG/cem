import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyPickerPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery');
    const name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const date = name === 'datepicker';
    const scope = gallery ? page.locator(`cem-demo-element[legend="${date ? 'Native forms and reset' : 'Native form and reset'}"] [slot=demo]`) : page.locator('main form').first();
    const host = scope.locator(`cem-${name}`), form = gallery ? scope.locator('form') : scope;
    const reset = scope.getByRole('button', { name: gallery ? date ? 'Reset arrival' : 'Reset' : date ? 'Reset date' : 'Reset values', exact: true });
    const openStates = [];
    if (!gallery) {
        const direction = page.getByRole('group', { name: 'dir', exact: true });
        for (const value of ['rtl', 'ltr']) {
            await activate(direction.getByRole('radio', { name: value, exact: true }));
            await expect(host).toHaveAttribute('dir', value);
        }
        checks.push('native property radio direction round trip through the fieldset change handler');
    }
    if (name === 'slider') {
        const inputs = host.locator('input[type=range]');
        const original = await inputs.evaluateAll(nodes => nodes.map(node => node.value));
        for (let i = 0; i < await inputs.count(); i++) {
            const input = inputs.nth(i);
            // Canonical range inputs and native thumbs share the same square hit height.
            // The transparent track is intentionally pointer-inert.
            await input.scrollIntoViewIfNeeded();
            const thumb = await input.evaluate(node => {
                const r = node.getBoundingClientRect(), fraction = (Number(node.value) - Number(node.min)) / (Number(node.max) - Number(node.min));
                const x = r.height / 2 + (getComputedStyle(node).direction === 'rtl' ? 1 - fraction : fraction) * (r.width - r.height);
                return { x, y: r.height / 2, left: r.left, top: r.top, size: r.height, width: r.width };
            });
            await input.evaluate(node => {
                const record = { node, event: null, listener: null };
                record.listener = event => { record.event = { trusted: event.isTrusted, pointerType: event.pointerType }; };
                node.addEventListener('pointerdown', record.listener, { once: true });
                window.pickerRangePointer = record;
            });
            let received;
            try { await activate(input, { position: { x: thumb.x, y: thumb.y } }); }
            finally {
                received = await page.evaluate(() => {
                    const record = window.pickerRangePointer;
                    record.node.removeEventListener('pointerdown', record.listener);
                    delete window.pickerRangePointer;
                    return record.event;
                });
            }
            assert.deepEqual(received, { trusted: true, pointerType: hasTouch ? 'touch' : 'mouse' });
            if (!hasTouch) {
                await expect(input).toBeFocused();
                await page.mouse.move(thumb.left + thumb.x, thumb.top + thumb.y);
                await page.mouse.down();
                await page.mouse.move(thumb.left + thumb.x + thumb.width * .1, thumb.top + thumb.y, { steps: 5 });
                await page.mouse.up(); await settle();
                assert.notEqual(await input.inputValue(), original[i], 'native range mouse drag changes value');
            }
            checks.push({ rangeThumb: thumb, received, route: hasTouch ? 'native thumb tap; no focus or touch-drag claim' : 'native thumb click and mouse drag' });
        }
        const values = await inputs.evaluateAll(nodes => nodes.map(node => ({ name: node.name, value: node.value, min: Number(node.min), max: Number(node.max), step: Number(node.step) })));
        for (const item of values) {
            assert.ok(Number(item.value) >= item.min && Number(item.value) <= item.max);
            assert.equal((Number(item.value) - item.min) % item.step, 0);
        }
        if (gallery) assert.ok(Number(values[0].value) <= Number(values[1].value), 'range thumbs do not cross');
        assert.deepEqual(await form.evaluate(node => [...new FormData(node).entries()]), values.map(({ name, value }) => [name, value]));
        await activate(reset);
        assert.deepEqual(await inputs.evaluateAll(nodes => nodes.map(node => node.value)), original);
        checks.push('native range thumb activation, step/bounds, paired ordering, form values and reset');
    } else {
        const input = host.locator('input[slot=input]'), toggle = host.locator('button[slot=toggle]');
        const original = await input.inputValue(), typed = date ? '2026-08-12' : '10:00';
        await activate(input); await expect(input).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type(typed); await page.keyboard.press('Tab'); await settle();
        await expect(input).toHaveValue(typed); await activate(reset); await expect(input).toHaveValue(original);
        const surface = host.locator(date ? 'dialog' : '[part=popup]');
        const isOpen = () => surface.evaluate((node, date) => date ? node.open : node.matches(':popover-open'), date);
        await activate(toggle); assert.equal(await isOpen(), true);
        const bounds = await surface.evaluate(node => ({ ...node.getBoundingClientRect().toJSON(), viewport: [innerWidth, innerHeight] }));
        assert.ok(bounds.width > 0 && bounds.height > 0 && bounds.left >= -1 && bounds.top >= -1 && bounds.right <= bounds.viewport[0] + 1 && bounds.bottom <= bounds.viewport[1] + 1, JSON.stringify(bounds));
        const popupId = await surface.getAttribute('id'); assert.ok(popupId);
        openStates.push(await page.evaluate(measureTargetSpacing, { fixture, allContent: true, popupId }));
        checks.push({ popupBounds: bounds });
        await page.keyboard.press('Escape'); await settle();
        assert.equal(await isOpen(), false); await expect(input).toHaveValue(original);
        await activate(toggle);
        if (date) {
            await activate(surface.locator('[data-date="2026-08-12"]'));
            await expect(input).toHaveValue(original);
            await activate(surface.getByRole('button', { name: 'Apply', exact: true }));
        } else await activate(surface.locator('[role=option][data-value="10:00"]'));
        await expect(input).toHaveValue(typed); assert.equal(await isOpen(), false);
        await expect(input).toBeFocused();
        const fieldName = await input.getAttribute('name');
        assert.deepEqual(await form.evaluate((node, name) => new FormData(node).getAll(name), fieldName), [typed]);
        await activate(reset); await expect(input).toHaveValue(original);
        checks.push('native picker editing, toggle, Escape cancellation, pointer commit, focus return, form value and reset');
    }
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
