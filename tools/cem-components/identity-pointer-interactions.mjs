import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { inspectIdentity } from './identity-semantics-probe.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyIdentityPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const hosts = gallery ? page.locator(`cem-demo-element [slot=demo] cem-${name}:visible`)
        : name === 'icon' ? page.getByRole('region', { name: 'Icon preview', exact: true }).locator('cem-icon') : page.locator(`main cem-${name}`);
    const openStates = [];
    const inspect = () => inspectIdentity(hosts, name, checks);
    const observe = async state => {
        await inspect();
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'identity state document overflow');
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and grouped utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    await inspect();
    if (gallery) {
        if (name === 'icon') {
            const link = page.locator('cem-demo-element[legend="Visible labels and projected content"] [slot=demo]').getByRole('link', { name: 'Details', exact: true });
            await activate(link);
            assert.equal(new URL(page.url()).hash, '#icon-labels');
            await page.evaluate(() => history.replaceState(null, '', location.pathname));
            checks.push('projected native link activation and fragment restoration');
        }
        await observe('authored content and semantic inventory');
    } else {
        const property = name === 'text' ? 'text' : 'label';
        const field = page.getByRole('textbox', { name: property, exact: true }), original = await field.inputValue();
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Retained pointer draft'); await page.keyboard.press('Tab'); await settle();
        await expect(field).toHaveValue('Retained pointer draft'); await expect(hosts).toHaveAttribute(property, 'Retained pointer draft');
        await observe('edited label/text');
        await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await page.keyboard.press('Tab'); await settle();
        await expect(hosts).toHaveAttribute(property, original);
        const changes = name === 'text' ? [['variant','body','caption'], ['kind','none','project'], ['dir','ltr','rtl']]
            : name === 'avatar' ? [['content','fallback','projected'], ['dir','ltr','rtl']]
            : [['size','normal','small'], ['direction','row','column'], ['image-mode','value','empty']];
        for (const [property, first, second] of changes) {
            const group = page.getByRole('group', { name: property, exact: true });
            const changed = group.getByRole('radio', { name: second, exact: true }), initial = group.getByRole('radio', { name: first, exact: true });
            await activate(changed); await expect(changed).toBeChecked();
            if (property === 'content') await expect(hosts).toContainText('Projected content');
            else if (property === 'image-mode') await expect(hosts).toHaveAttribute('image', '');
            else await expect(hosts).toHaveAttribute(property, second);
            await observe(`${property} changed`);
            await activate(initial); await expect(initial).toBeChecked();
            if (!['content', 'image-mode'].includes(property)) await expect(hosts).toHaveAttribute(property, first);
            await inspect();
        }
        checks.push('native text editing and variant/content/direction choices; authored-state restoration');
    }
    return { input: gallery && name !== 'icon' ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
