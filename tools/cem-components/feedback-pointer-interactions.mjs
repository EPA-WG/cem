import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { verifyFamilyInteractions } from './enlarged-family-probes.mjs';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyFeedbackPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, 'feedback state document overflow');
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    const passive = async root => {
        const state = await root.evaluate(node => {
            const r = node.getBoundingClientRect(), walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), boxes = [];
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                const range = document.createRange(); range.selectNodeContents(walker.currentNode); boxes.push(...range.getClientRects());
            }
            return { text: node.textContent.trim(), inert: node.inert, hidden: node.getAttribute('aria-hidden'),
                role: node.getAttribute('role'), live: node.getAttribute('aria-live'),
                passive: !node.hasAttribute('tabindex') && !node.querySelector('button,input,select,textarea,a[href],[tabindex]'),
                contained: r.width > 0 && r.height > 0 && boxes.every(b => b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1) };
        });
        assert.ok(state.passive && state.contained, JSON.stringify(state)); checks.push({ feedback: state }); return state;
    };
    if (name === 'recovery-status') {
        const host = gallery ? demo('Projected label and accessible name').locator('cem-recovery-status') : page.locator('main cem-recovery-status');
        const summary = host.locator('summary'), details = host.locator('details'), status = host.locator('[part=status]');
        assert.equal(await details.evaluate(node => node.open), false);
        await expect(status).toHaveAttribute('role', 'status'); await expect(status).toHaveAttribute('aria-live', 'polite');
        await expect(status).toHaveAttribute('aria-atomic', 'true');
        if (gallery) await expect(summary).toHaveAttribute('aria-label', 'Session recovery diagnostics');
        await activate(summary); assert.equal(await details.evaluate(node => node.open), true);
        const descriptions = host.locator('[part=description]');
        assert.ok(await descriptions.count());
        for (const description of await descriptions.all()) await passive(description);
        await observe('recovery disclosure open');
        if (!gallery) {
            const states = page.getByRole('group', { name: 'state', exact: true });
            await activate(states.getByRole('radio', { name: 'observing', exact: true }));
            await expect(status).toContainText('Status observed'); assert.equal(await details.evaluate(node => node.open), true);
            await observe('observing metadata retains disclosure');
            await activate(states.getByRole('radio', { name: 'unconfigured', exact: true }));
            await expect(status).toContainText('Not configured'); assert.equal(await details.evaluate(node => node.open), true);
        }
        await activate(summary); assert.equal(await details.evaluate(node => node.open), false);
        checks.push('native recovery disclosure activation, polite status and retained open state; restore');
    } else if (gallery) {
        checks.push(...await verifyFamilyInteractions(page, fixture, false));
        await observe('passive fallback and projected feedback');
    } else {
        const root = page.locator(`main cem-${name} [part=root]`);
        const inspect = async () => {
            const state = await passive(root);
            if (name === 'skeleton') { assert.equal(state.inert, true); assert.equal(state.hidden, 'true'); assert.equal(state.live, null); }
            else { assert.equal(state.inert, false); assert.equal(state.role, 'status'); assert.equal(state.live, 'polite'); }
            return state;
        };
        const initial = await inspect(), group = page.getByRole('group', { name: 'content', exact: true });
        await activate(group.getByRole('radio', { name: 'projected', exact: true }));
        assert.equal((await inspect()).text, 'Authored message markup'); await observe('projected feedback');
        await activate(group.getByRole('radio', { name: 'fallback', exact: true }));
        assert.equal((await inspect()).text, initial.text);
        checks.push('native content selection and feedback semantics; fallback restored');
    }
    return { input: gallery && name !== 'recovery-status' ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
