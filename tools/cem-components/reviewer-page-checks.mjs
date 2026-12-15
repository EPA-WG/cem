import assert from 'node:assert/strict';

export function reviewerExample(page) {
    const demo = page.locator('cem-demo-element[legend="Grouped rich choices"] [slot=demo]');
    const dialog = demo.getByRole('dialog', { name: 'Choose a reviewer', exact: true });
    return {
        demo, dialog,
        original: demo.locator('cem-select[label=Reviewer]:not([size])'),
        trigger: demo.getByRole('button', { name: 'Larger reviewer choices', exact: true }),
        list: dialog.getByRole('listbox', { name: 'Reviewer', exact: true }),
    };
}

export async function verifyReviewerKeyboard(page) {
    const { original, trigger, dialog, list } = reviewerExample(page);
    const combo = original.getByRole('combobox', { name: 'Reviewer', exact: true });
    await trigger.waitFor();
    await original.evaluate(node => window.cemPlaygroundRuntime.whenRenderSettled(node));
    // The declarative wrapper must still fill the gallery's available demo width.
    const widthLoss = await original.evaluate(host => {
        const demo = host.closest('[slot=demo]'), style = getComputedStyle(demo);
        return demo.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - host.getBoundingClientRect().width;
    });
    assert.ok(Math.abs(widthLoss) < 1, 'Reviewer width changed by ' + widthLoss + ' CSS pixels');
    await combo.press('Tab');
    assert.equal(await trigger.evaluate(node => node === document.activeElement), true,
        await page.evaluate(() => document.activeElement.outerHTML.slice(0, 250)));
    await page.keyboard.press('Enter');
    await dialog.waitFor();
    assert.equal(await dialog.evaluate(node => node.matches(':modal') && node.contains(document.activeElement)), true);
    const engineering = list.getByRole('group', { name: 'Engineering' });
    const ada = engineering.getByRole('option', { name: 'Ada Lovelace', exact: true });
    assert.equal(await ada.locator('strong').textContent(), 'Ada');
    assert.equal(await ada.getAttribute('aria-selected'), 'true');
    const unavailable = list.getByRole('group', { name: 'Unavailable' });
    assert.equal(await unavailable.getByRole('option', { name: 'Former reviewer' }).isDisabled(), true);
    await list.focus();
    await page.keyboard.press('End');
    await engineering.getByRole('option', { name: 'Grace Hopper', selected: true }).waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await original.locator('[role=combobox][value=grace]').waitFor();
    assert.equal(await trigger.evaluate(node => node === document.activeElement), true,
        await page.evaluate(() => document.activeElement.outerHTML.slice(0, 250)));
    await page.keyboard.press('Shift+Tab');
    assert.equal(await combo.evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('ArrowDown');
    await original.getByRole('listbox').waitFor();
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await original.locator('[role=combobox][value=ada]').waitFor();
}
