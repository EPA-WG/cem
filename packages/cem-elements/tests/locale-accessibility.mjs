import { expect } from 'playwright/test';

export async function verifyLocaleAccessibility({ page, draft, dialog, destination }) {
    const file = page.getByRole('button', { name: 'File' });
    const chrome = page.locator('#file');
    const save = page.locator('#save');
    const task = dialog('A');
    const input = task.getByRole('textbox');
    const accept = task.locator('[submit-role=accept]');
    const begin = locale => page.evaluate(locale => { window.fixture.beginLocale(locale); }, locale);
    const publish = () => page.evaluate(() => window.fixture.apply());
    const confirm = () => page.evaluate(() => window.fixture.confirm());

    // Model a checkable menu presentation with an authored checked state.
    await save.evaluate(el => {
        el.setAttribute('role', 'menuitemcheckbox');
        el.setAttribute('aria-checked', 'true');
        el.parentElement.setAttribute('role', 'menu');
        el.closest('cem-application').style.setProperty('--command-test-accent', 'rgb(35, 95, 65)');
        el.ownerDocument.head.insertAdjacentHTML('beforeend', '<style>#save{color:var(--command-test-accent);max-inline-size:16ch;white-space:normal}@media(forced-colors:active){#save{outline:2px solid CanvasText}}</style>');
    });
    await draft('A').evaluate(field => {
        field.closest('article').style.color = 'rgb(35, 95, 65)';
        field.ownerDocument.head.insertAdjacentHTML('beforeend', '<style>dialog{color:inherit}</style>');
    });
    await draft('A').focus();
    await file.click();
    await expect(save).toHaveText('Open 1.234 files');
    await expect(save).toHaveAccessibleName('Open 1,234 files');
    await expect(save).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+S');
    await expect(save).toBeChecked();
    await expect(save).toHaveCSS('color', 'rgb(35, 95, 65)');
    await save.click();
    await input.fill(destination);
    await input.focus();

    await begin('fr');
    await publish();
    await expect(chrome).toHaveAccessibleName('Fichier');
    await expect(chrome).toHaveAttribute('lang', 'fr');
    await expect(task).toHaveAccessibleName('Enregistrer sous');
    await expect(task).toHaveAttribute('lang', 'fr');
    await expect(input).toHaveAttribute('lang', 'fr');
    await expect(task.getByRole('combobox')).toHaveAttribute('lang', 'fr');
    await expect(task).toHaveCSS('color', 'rgb(35, 95, 65)');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue(destination);
    await expect(accept).toBeDisabled();
    await expect(save).not.toHaveAttribute('aria-keyshortcuts');
    await confirm();
    await expect(accept).toBeEnabled();

    await begin('en');
    await publish();
    await expect(task).toHaveAccessibleName('Save As');
    const format = task.getByRole('combobox', { name: 'Content type' });
    await expect(format).toHaveAttribute('lang', 'en');
    await expect(format.locator('xpath=ancestor::label')).toHaveAttribute('lang', 'en');
    await expect(format.locator('option').first()).toHaveAttribute('lang', 'en');
    await expect(input).toHaveAccessibleName('File path');
    await expect(input).toHaveAttribute('lang', 'en');
    await expect(input).toBeFocused();
    await expect(input).toHaveValue(destination);
    await confirm();

    // A write remains pending when its presentation switches to a long RTL label.
    await task.getByRole('combobox').selectOption('text/markdown');
    await page.evaluate(() => window.fixture.holdReceipt());
    await accept.click();
    await expect(task).toHaveCount(0);
    await expect(chrome).toBeFocused();
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await begin('he');
    await publish();
    await expect(chrome).toHaveAccessibleName('קובץ');
    await chrome.click();
    const rtl = 'שמירת המסמך בשם חדש עם אפשרויות ייצוא נוספות';
    await expect(save).toHaveAccessibleName(rtl);
    await expect(save).not.toHaveAttribute('aria-label');
    await expect(save).toHaveAttribute('lang', 'he');
    await expect(save).toHaveCSS('direction', 'rtl');
    await expect(save).toBeDisabled();
    await expect(save).toBeChecked();
    await expect(save).toHaveAttribute('aria-busy', 'true');
    await expect(save).not.toHaveAttribute('aria-keyshortcuts');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(save).toHaveCSS('outline-style', 'solid');
    await expect(save).toHaveAccessibleName(rtl);
    await expect(chrome).toBeFocused();
    await confirm();
    await page.evaluate(() => window.fixture.releaseReceipt());
    await page.waitForFunction(() => window.fixture.menuResults.at(-1)?.status === 'succeeded');
    await expect(save).not.toHaveAttribute('aria-busy', 'true');

    await begin('fr');
    await publish();
    await confirm();
    await page.keyboard.press('Escape');
    await draft('A').focus();
    await chrome.click();
    await expect(save).toHaveText('Open 1.234 files');
    await expect(save).toHaveAccessibleName('Open 1,234 files');
    await expect(save).toHaveAttribute('lang', 'en');
    await expect(save).toHaveCSS('direction', 'ltr');
    await expect(save).toBeEnabled();
    await expect(save).toBeChecked();
    await expect(save).toHaveAttribute('aria-keyshortcuts', 'Control+Shift+S');
    await expect(chrome).toHaveAccessibleName('Fichier');
    await save.focus();
    await expect(save).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(chrome).toBeFocused();
    await expect(chrome).toHaveAttribute('lang', 'fr');
}
