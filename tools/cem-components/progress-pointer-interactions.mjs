import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { verifyFamilyInteractions } from './enlarged-family-probes.mjs';
import { inspectProgress } from './progress-semantics-probe.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyProgressPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'progress state document overflow');
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    if (gallery) {
        checks.push(await verifyFamilyInteractions(page, fixture, false));
        await observe('passive range and description inventory');
    } else {
        const spinner = name === 'progress-spinner', host = page.locator(`main cem-${name}`);
        const inspect = () => inspectProgress(host, spinner, checks);
        const mode = page.getByRole('group', { name: 'mode', exact: true });
        const unknown = mode.getByRole('radio', { name: 'indeterminate', exact: true });
        const known = mode.getByRole('radio', { name: 'determinate', exact: true });
        const original = await inspect(); assert.equal(original.position, -1);
        if (spinner) assert.equal(original.description, 'Transferring the selected files.');
        await activate(known); await expect(known).toBeChecked();
        assert.equal((await inspect()).position, .25); await observe('determinate mode');
        const field = label => page.locator('main cem-element.properties').getByRole('textbox', { name: label, exact: true });
        const setNumber = async (label, value) => {
            const input = field(label); await activate(input); await expect(input).toBeFocused();
            await page.keyboard.press('Control+a'); await page.keyboard.type(value);
            await page.keyboard.press('Tab'); await settle(); await expect(input).toHaveValue(value);
        };
        await setNumber('value', '50'); assert.equal((await inspect()).position, .5); await observe('edited value');
        await setNumber('max', '200'); assert.equal((await inspect()).position, .25); await observe('edited maximum');
        await setNumber('value', '25'); await setNumber('max', '100');
        await activate(unknown); await expect(unknown).toBeChecked();
        const restored = await inspect(); assert.equal(restored.position, -1); assert.equal(restored.max, original.max);
        assert.equal(restored.description, original.description);
        checks.push('native mode selection and numeric editing; indeterminate range and description restored');
    }
    return { input: gallery ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
