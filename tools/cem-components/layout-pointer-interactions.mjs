import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { verifyFamilyInteractions } from './enlarged-family-probes.mjs';
import { inspectLayout, inspectDivider } from './layout-semantics-probe.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyLayoutPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'layout state document overflow');
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    if (gallery) {
        checks.push(...await verifyFamilyInteractions(page, fixture, false));
        await observe('passive layout and semantic inventory');
    } else {
        const host = page.locator(`main cem-${name}`);
        const inspect = () => (name === 'divider' ? inspectDivider : inspectLayout)(host, name, checks);
        const choose = async (property, value) => {
            const radio = page.getByRole('group', { name: property, exact: true }).getByRole('radio', { name: value, exact: true });
            await activate(radio); await expect(radio).toBeChecked(); await settle();
        };
        await inspect();
        if (name === 'divider') {
            for (const [property, first, second] of [['orientation','horizontal','vertical'], ['decorative','absent','present'], ['inset','absent','present']]) {
                await choose(property, second);
                if (property === 'orientation') await expect(host).toHaveAttribute(property, second);
                else assert.equal(await host.evaluate((node, key) => node.hasAttribute(key), property), true);
                await inspect(); await observe(`${property} changed`);
                await choose(property, first);
                if (property === 'orientation') await expect(host).toHaveAttribute(property, first);
                else assert.equal(await host.evaluate((node, key) => node.hasAttribute(key), property), false);
                await inspect();
            }
            checks.push('native orientation/decorative/inset controls and separator restoration');
        } else {
            for (const value of ['sm', 'lg']) {
                await choose('gap', value); await expect(host).toHaveAttribute('gap', value);
                await inspect(); await observe(`gap ${value}`);
            }
            await choose('gap', 'md'); await expect(host).toHaveAttribute('gap', 'md');
            if (name === 'grid') {
                await choose('columns', '1'); await expect(host).toHaveAttribute('columns', '1');
                await inspect(); await observe('one column');
                await choose('columns', 'auto'); await expect(host).toHaveAttribute('columns', 'auto');
            }
            await inspect(); checks.push('native gap/column controls and authored-state restoration');
        }
    }
    return { input: gallery ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
