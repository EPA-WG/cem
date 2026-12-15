import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

export function priorityExample(page) {
    const demo = page.locator('#examples article').filter({ has: page.getByRole('heading', { name: 'Single listbox', exact: true }) });
    const dialog = demo.getByRole('dialog', { name: 'Choose a priority', exact: true });
    return {
        demo, dialog,
        original: demo.locator('#example-single').getByRole('listbox', { name: 'Priority', exact: true }),
        trigger: demo.getByRole('button', { name: 'Larger priority choices', exact: true }),
        list: dialog.getByRole('listbox', { name: 'Priority', exact: true }),
        done: dialog.getByRole('button', { name: 'Done', exact: true }),
    };
}

export async function verifyPriorityKeyboard(page) {
    const { original, trigger, dialog, list, done } = priorityExample(page);
    await trigger.waitFor();
    await expect(original.getByRole('option', { selected: true })).toHaveText('Normal');
    await original.press('Tab');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    assert.ok(await dialog.evaluate(node => node.matches(':modal') && node.contains(document.activeElement)));
    await expect(list.getByRole('option', { selected: true })).toHaveText('Normal');
    if (await done.evaluate(node => node === document.activeElement)) await page.keyboard.press('Shift+Tab');
    await expect(list).toBeFocused();
    await page.keyboard.press('End');
    await expect(list.getByRole('option', { selected: true })).toHaveText('High');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(original.getByRole('option', { selected: true })).toHaveText('High');
    await page.keyboard.press('Shift+Tab');
    await expect(original).toBeFocused();
    await page.keyboard.press('Home');
    await expect(original.getByRole('option', { selected: true })).toHaveText('Low');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Space');
    await expect(list.getByRole('option', { selected: true })).toHaveText('Low');
    await done.press('Enter');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(original).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(original.getByRole('option', { selected: true })).toHaveText('Normal');
}
