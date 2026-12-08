import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

// Observe a real native submission, preventing navigation only in the test.
export async function verifySheetDemoForm(page, scope, { focus, activate, settle }) {
    const form = scope.locator('form'), input = form.locator('input');
    const original = await input.inputValue();
    await focus(input);
    await page.keyboard.press('Control+a'); await page.keyboard.type('Reset this draft'); await settle();
    await expect(input).toHaveValue('Reset this draft');
    await activate(form.getByRole('button', { name: 'Reset filters', exact: true }));
    await expect(input).toHaveValue(original);
    await form.evaluate(node => {
        const probe = { result: null, listener: null };
        probe.listener = event => {
            event.preventDefault();
            probe.result = { value: new FormData(node).get('query'), type: event.submitter?.type, owned: event.submitter?.form === node };
        };
        node.sheetDemoSubmitProbe = probe;
        node.addEventListener('submit', probe.listener);
    });
    try {
        await activate(form.getByRole('button', { name: 'Apply filters', exact: true }));
        assert.deepEqual(await form.evaluate(node => node.sheetDemoSubmitProbe.result), { value: original, type: 'submit', owned: true });
    } finally {
        await form.evaluate(node => {
            node.removeEventListener('submit', node.sheetDemoSubmitProbe.listener);
            delete node.sheetDemoSubmitProbe;
        });
    }
}
