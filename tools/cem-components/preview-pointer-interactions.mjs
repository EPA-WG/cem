import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { inspectPreview } from './preview-semantics-probe.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyPreviewPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:visible`) : page.locator(`main cem-${name}`);
    const openStates = [];
    const observe = async state => {
        await inspectPreview(hosts, name, checks);
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'preview state document overflow');
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and grouped utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    const setValue = async (control, value) => {
        await activate(control); await expect(control).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.insertText(value);
        await page.keyboard.press('Tab'); await settle(); await expect(control).toHaveValue(value);
    };
    const edit = async control => {
        const original = await control.inputValue();
        await setValue(control, 'Retained pointer draft'); await observe('native editor changed');
        await setValue(control, original);
    };
    const regionAccess = async region => {
        await activate(region); await expect(region).toBeFocused();
        checks.push({ previewRegion: await region.evaluate(node => ({ label: node.getAttribute('aria-label'),
            width: node.clientWidth, scrollWidth: node.scrollWidth, role: node.getAttribute('role') })) });
    };
    await inspectPreview(hosts, name, checks);
    if (name === 'surface') {
        if (gallery) {
            await edit(demo('Presence and state precedence').getByRole('textbox', { name: 'Filter', exact: true }).first());
            await edit(demo('Direction and hidden').getByRole('textbox', { name: 'Filter', exact: true }));
        } else {
            const field = hosts.getByRole('textbox', { name: 'Filter', exact: true }), original = await field.inputValue();
            await setValue(field, 'Retained pointer filter');
            for (const [property, value] of [['empty','present'], ['busy','present'], ['busy','absent'], ['empty','absent']]) {
                const radio = page.getByRole('group', { name: property, exact: true }).getByRole('radio', { name: value, exact: true });
                await activate(radio); await expect(radio).toBeChecked();
                assert.equal(await hosts.getAttribute(property) !== null, value === 'present');
                await expect(field).toHaveValue('Retained pointer filter'); await observe(`${property} ${value}`);
            }
            await setValue(field, original);
        }
        checks.push('projected native editor retains draft through busy/empty precedence; restored');
    } else if (name === 'media-preview') {
        if (gallery) {
            const literal = demo('Literal text and truncation').locator('cem-media-preview[mode=text]').first();
            await regionAccess(literal.locator('[part=text]'));
            assert.equal(await literal.locator('[part=text]').textContent(), await literal.getAttribute('value'));
            const frame = demo('Live CEM view').locator('iframe');
            await activate(frame.contentFrame().getByRole('button', { name: 'Try it', exact: true }));
            await expect(frame.contentFrame().getByText('Hello from light DOM', { exact: true })).toBeVisible();
            checks.push('native pointer activation inside isolated live preview; transient frame state');
        } else {
            const mode = page.getByRole('radiogroup', { name: 'mode', exact: true });
            for (const value of ['text', 'document', 'message', 'media']) {
                const radio = mode.getByRole('radio', { name: value, exact: true });
                await activate(radio); await expect(radio).toBeChecked(); await expect(hosts).toHaveAttribute('mode', value);
                if (value === 'text') {
                    await edit(page.getByRole('textbox', { name: 'value', exact: true }));
                    assert.equal(await hosts.locator('[part=text]').textContent(), await hosts.getAttribute('value'));
                    await regionAccess(hosts.locator('[part=text]'));
                }
                await observe(`preview mode ${value}`);
            }
        }
    } else if (gallery) {
        await regionAccess(demo('Typed JSON values').locator('[part=scroll]'));
        await regionAccess(demo('Quoted CSV').locator('[part=scroll]'));
        assert.equal(await demo('Malformed and unsupported input').getByRole('alert').count(), 2);
        await expect(demo('Bounded nested structure')).toContainText('Depth limit: 4');
    } else {
        const field = page.getByRole('textbox', { name: 'Source value', exact: true }), original = await field.inputValue();
        await setValue(field, '[{"name":"Pointer draft","score":7}]');
        await expect(hosts.locator('tbody')).toContainText('Pointer draft'); await observe('valid JSON edited');
        await regionAccess(hosts.locator('[part=scroll]'));
        await setValue(field, '['); await expect(hosts.getByRole('alert')).toHaveCount(1); await observe('malformed JSON');
        await setValue(field, original); await expect(hosts.getByRole('alert')).toHaveCount(0);
        await expect(hosts.locator('tbody tr')).toHaveCount(2);
        checks.push('native source edit, error reporting and original data restoration');
    }
    await observe('final authored host state');
    return { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
