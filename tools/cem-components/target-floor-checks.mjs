import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// Adjacent production controls in a disposable browser fixture, never gallery markup.
export async function verifyTargetFloors(page) {
    const tags = ['cem-checkbox', 'cem-radio', 'cem-switch', 'cem-field', 'cem-text-field', 'cem-textarea', 'cem-chip'];
    await page.evaluate(async tags => {
        const region = document.createElement('section');
        region.setAttribute('aria-label', 'Target floor checks');
        region.style.cssText = 'display:flex;flex-wrap:wrap;align-items:start';
        region.dataset.cemDensity = 'normal';
        document.querySelector('cem-gallery-page > [part=content]').append(region);
        for (const tag of tags) for (let index = 0; index < 2; index++) {
            const host = document.createElement(tag);
            host.setAttribute('label', 'X');
            if (tag === 'cem-chip') host.setAttribute('checkable', '');
            if (tag === 'cem-radio') host.setAttribute('name', 'floor-radio');
            region.append(host);
            await window.cemPlaygroundRuntime.whenRenderSettled(host);
        }
        const passive = document.createElement('cem-chip'); passive.textContent = 'Passive'; region.append(passive);
        await window.cemPlaygroundRuntime.whenRenderSettled(passive);
        const fill = document.createElement('cem-textarea'); fill.setAttribute('fit', 'fill');
        const frame = document.createElement('div'); frame.style.cssText = 'width:20px;height:20px';
        frame.append(fill); region.append(frame); await window.cemPlaygroundRuntime.whenRenderSettled(fill);
    }, tags);
    const region = page.getByRole('region', { name: 'Target floor checks', exact: true });
    const precise = await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine) and (not (any-pointer: coarse))').matches);
    const measure = () => region.evaluate(node => [...node.querySelectorAll('cem-checkbox > label,cem-radio > label,cem-switch > label,cem-field [part=control],cem-text-field [part=control],cem-textarea [part=control],cem-chip[checkable] > button')].map(target => {
        const r = target.getBoundingClientRect(), style = getComputedStyle(target), glyph = target.querySelector('input')?.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height, minWidth: parseFloat(style.minInlineSize), minHeight: parseFloat(style.minBlockSize), glyph: glyph ? [glyph.width, glyph.height] : null };
    }));
    try {
        for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']) {
            await region.evaluate((node, theme) => node.setAttribute('data-theme', `cem-theme-${theme}`), theme);
            for (const forcedColors of ['none', 'active']) {
                await page.emulateMedia({ forcedColors });
                let glyphs;
                for (const density of ['normal', 'compact', 'super-compact']) {
                    await region.evaluate((node, density) => { node.dataset.cemDensity = density; }, density);
                    const rows = await measure();
                    assert.equal(rows.length, 15);
                    const floor = density === 'super-compact' ? 0 : density === 'compact' && precise ? 24 : 48;
                    for (const row of rows) {
                        assert.equal(row.minWidth, floor); assert.equal(row.minHeight, floor);
                        assert.ok(row.width >= floor && row.height >= floor, `${theme}/${density}: target below floor`);
                    }
                    for (let a = 0; a < 14; a++) for (let b = a + 1; b < 14; b++) {
                        const overlapWidth = Math.min(rows[a].right, rows[b].right) - Math.max(rows[a].left, rows[b].left);
                        const overlapHeight = Math.min(rows[a].bottom, rows[b].bottom) - Math.max(rows[a].top, rows[b].top);
                        assert.ok(overlapWidth <= 0.01 || overlapHeight <= 0.01, 'adjacent activation areas must not overlap');
                    }
                    const current = rows.filter(row => row.glyph).map(row => row.glyph);
                    if (glyphs) assert.deepEqual(current, glyphs, 'label floor must not enlarge native glyphs');
                    glyphs = current;
                    await region.evaluate(node => node.style.setProperty('--cem-coupling-zone-min', '56px'));
                    for (const row of await measure()) assert.ok(row.width >= 56 && row.height >= 56, 'inherited override');
                    await region.evaluate(node => node.style.removeProperty('--cem-coupling-zone-min'));
                }
            }
        }
        await page.emulateMedia({ forcedColors: 'none' });
        await region.evaluate(node => { node.dataset.cemDensity = 'normal'; });
        for (const tag of ['cem-checkbox', 'cem-radio', 'cem-switch']) {
            const label = region.locator(`${tag} > label`).first(), input = label.locator('input');
            await expect(input).not.toBeChecked();
            // Top padding is outside the centered native glyph; it must activate the input.
            await label.click({ position: { x: 2, y: 2 } });
            await expect(input).toBeChecked();
        }
        const chip = region.locator('cem-chip[checkable] button').first();
        await chip.click({ position: { x: 2, y: 2 } }); await expect(chip).toHaveAttribute('aria-pressed', 'true');
        await expect(region.locator('cem-chip:not([checkable]) button')).toHaveCount(0);
        assert.ok(await region.locator('cem-chip:not([checkable]) span').evaluate(node => node.getBoundingClientRect().height < 48), 'passive chip stays content-sized');
        for (const tag of ['cem-field', 'cem-text-field', 'cem-textarea']) {
            const input = region.locator(`${tag} [part=control]`).first();
            await input.fill('Retained'); await expect(input).toHaveValue('Retained');
        }
    } finally {
        await region.evaluate(node => node.remove());
        await page.emulateMedia({ forcedColors: 'none' });
    }
}
