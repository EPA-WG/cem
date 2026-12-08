import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

export async function verifyContentPointerInteractions(page, fixture, hasTouch, { activate, settle, checks, scrolls }) {
    const gallery = fixture.endsWith('-gallery'), name = fixture.replace(/^cem-/, '').replace(/-gallery$/, '');
    const demo = legend => page.locator(`cem-demo-element[legend="${legend}"] [slot=demo]`);
    const openStates = [];
    const observe = async state => {
        const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
        assert.ok(measured.pageWidth <= measured.viewport + 1, `state document overflow: ${measured.pageWidth}/${measured.viewport}`);
        assert.equal(measured.targets.filter(target => (target.element !== 'a' || target.demoLinkGroup) && target.spacingConflicts.length).length, 0, 'demo controls and utility links need clear spacing');
        openStates.push({ ...measured, state });
    };
    const passive = async roots => {
        const states = await roots.evaluateAll(nodes => nodes.map(node => {
            const r = node.getBoundingClientRect(), walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT), boxes = [];
            while (walker.nextNode()) {
                if (!walker.currentNode.textContent.trim()) continue;
                const range = document.createRange(); range.selectNodeContents(walker.currentNode); boxes.push(...range.getClientRects());
            }
            return { role: node.getAttribute('role'), tone: node.getAttribute('data-tone'),
                passive: !node.querySelector('button,input,select,textarea,a[href],[tabindex]') && !node.hasAttribute('tabindex'),
                contained: boxes.every(b => b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1),
                inline: getComputedStyle(node).display === 'inline', width: node.clientWidth, scroll: node.scrollWidth };
        }));
        assert.ok(states.length && states.every(s => s.passive && s.contained && (s.inline || s.scroll <= s.width + 1)), JSON.stringify(states));
        checks.push({ passiveContent: states }); return states;
    };
    if (name === 'card') {
        const host = gallery ? demo('Direction and hidden').locator('cem-card:not([hidden])') : page.locator('main cem-card');
        const field = host.getByRole('textbox', { name: 'Note', exact: true }), original = await field.inputValue();
        await activate(field); await expect(field).toBeFocused();
        await page.keyboard.press('Control+a'); await page.keyboard.type('Retained pointer draft'); await settle();
        await expect(field).toHaveValue('Retained pointer draft');
        const contained = await field.evaluate(node => {
            const r = node.getBoundingClientRect(), box = node.closest('cem-card').querySelector('[part=root]').getBoundingClientRect();
            return r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1;
        });
        assert.ok(contained, 'card editor stays inside its root'); await observe('card edited');
        if (!gallery) {
            const busy = page.getByRole('group', { name: 'busy', exact: true });
            await activate(busy.getByRole('radio', { name: 'present', exact: true }));
            await expect(host.locator('[part=root]')).toHaveAttribute('aria-busy', 'true');
            await expect(field).toHaveValue('Retained pointer draft'); await observe('busy card retains edit');
            await activate(busy.getByRole('radio', { name: 'absent', exact: true }));
            assert.equal(await host.locator('[part=root]').getAttribute('aria-busy'), null);
            await expect(field).toHaveValue('Retained pointer draft');
        }
        await activate(field); await page.keyboard.press('Control+a'); await page.keyboard.insertText(original); await settle();
        await expect(field).toHaveValue(original); checks.push(gallery ? 'native card editing, containment and restoration' : 'native card editing, containment, busy retention and restoration');
    } else if (gallery) {
        const roots = demo(name === 'badge' ? 'Supported tones' : 'Severity and explicit urgency').locator(`cem-${name} [part=root]`);
        const states = await passive(roots), tones = ['info', 'success', 'warning', 'danger', 'info'];
        assert.deepEqual(states.map(s => s.tone), name === 'badge' ? tones : tones.flatMap(t => [t,t]));
        if (name === 'alert') assert.deepEqual(states.map(s => s.role), tones.flatMap(() => ['status','alert']));
        await observe('passive tone and role inventory');
    } else {
        const root = page.locator(`main cem-${name} [part=root]`);
        const choose = async (group, option) => activate(page.getByRole('group', { name: group, exact: true }).getByRole('radio', { name: option, exact: true }));
        await passive(root);
        await choose('content', 'projected');
        assert.equal((await root.textContent()).trim(), name === 'badge' ? 'Projected content' : 'Authored message markup');
        await passive(root); await observe('projected content'); await choose('content', 'fallback');
        await choose('tone', 'success'); await expect(root).toHaveAttribute('data-tone', 'success');
        await passive(root); await observe('success tone'); await choose('tone', 'info'); await expect(root).toHaveAttribute('data-tone', 'info');
        if (name === 'alert') {
            await choose('role', 'alert'); await expect(root).toHaveAttribute('role', 'alert');
            await passive(root); await observe('explicit alert urgency'); await choose('role', 'status'); await expect(root).toHaveAttribute('role', 'status');
        }
        checks.push('native content/tone and explicit urgency choices; fallback restoration');
    }
    return { input: gallery && name !== 'card' ? 'passive semantic/geometry inspection' : hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open: openStates.at(-1), openStates };
}
