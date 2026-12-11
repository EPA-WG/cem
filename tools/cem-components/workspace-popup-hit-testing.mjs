import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Browser-only geometry and hit evidence; no selection or production mutation.
export function sampleWorkspacePopupHits({ popupId, measurement }) {
    const popup = document.getElementById(popupId);
    const option = t => t.tag === 'cem-select' && t.element === 'div';
    const describe = node => node ? { tag: node.localName, role: node.getAttribute('role'), text: (node.textContent ?? '').trim().slice(0, 80) } : null;
    const hit = (x, y) => {
        x -= scrollX; y -= scrollY;
        const insideViewport = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight;
        const top = insideViewport ? document.elementFromPoint(x, y) : null;
        return { x, y, insideViewport, top: describe(top), popupOwns: !!top && popup.contains(top), option: describe(top?.closest('[role=option]')) };
    };
    const pairs = [], seen = new Set(), targets = new Map(measurement.targets.map(t => [t.index, t]));
    for (const from of measurement.targets) for (const index of from.spacingConflicts) {
        const to = targets.get(index);
        if (!option(from) && !option(to)) continue;
        const key = [from.index, index].sort((a, b) => a - b).join('/');
        if (seen.has(key)) continue; seen.add(key);
        const intersections = [];
        for (const a of from.areas) for (const b of to.areas) {
            const left = Math.max(a.x, b.x), top = Math.max(a.y, b.y), right = Math.min(a.x + a.width, b.x + b.width), bottom = Math.min(a.y + a.height, b.y + b.height);
            if (right <= left || bottom <= top) continue;
            // Interior fractions avoid ambiguous pixel-boundary rounding.
            for (const [fx, fy] of [[.5, .5], [.1, .1], [.9, .1], [.1, .9], [.9, .9]]) intersections.push(hit(left + (right - left) * fx, top + (bottom - top) * fy));
        }
        pairs.push({ kind: option(from) && option(to) ? 'canonical-rows' : 'popup-background',
            from, to, geometry: intersections.length ? 'area-overlap' : 'proximity-only', intersections });
    }
    const options = [...popup.querySelectorAll('[role=option]')].map(node => {
        const r = node.getBoundingClientRect(), point = hit(r.x + scrollX + r.width / 2, r.y + scrollY + r.height / 2);
        return { name: node.textContent.trim(), value: node.getAttribute('data-value') ?? node.getAttribute('value'), rect: r.toJSON(), point, ownCenter: node.contains(document.elementFromPoint(point.x, point.y)) };
    });
    const bounds = popup.getBoundingClientRect();
    // Find an actual page point outside the popup and all controls, rather than
    // clicking a background input and changing its native selection.
    let outside;
    for (let y = 8; y < innerHeight && !outside; y += 32) for (const x of [8, innerWidth - 8]) {
        const node = document.elementFromPoint(x, y);
        if (node && !popup.contains(node) && !node.closest('button,a,input,textarea,select,label,[role=combobox],[role=option]')) { outside = { x, y, top: describe(node) }; break; }
    }
    return { pairs, options, outside, popupBounds: bounds.toJSON(), viewport: { width: innerWidth, height: innerHeight } };
}

export async function verifyWorkspacePopupHitTesting(page, fixture, hasTouch) {
    assert.equal(fixture, 'cem-workspace');
    const checks = [], openStates = [], scrolls = [];
    const settle = () => page.evaluate(async () => {
        for (let i = 0; i < 2; i++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(n => window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        }
    });
    const activate = async node => { await node.scrollIntoViewIfNeeded(); await node[hasTouch ? 'tap' : 'click'](); await settle(); };
    const coordinate = async point => { await page[hasTouch ? 'touchscreen' : 'mouse'][hasTouch ? 'tap' : 'click'](point.x, point.y); await settle(); };
    const properties = page.locator('main .properties'), host = properties.locator('cem-workspace'), editor = host.locator('textarea');
    const original = await editor.inputValue(), identity = await editor.elementHandle();
    try {
        for (const [name, value, label] of [['layout', 'browser', 'Browser'], ['layout', 'project', 'Project'], ['layout', 'workbench', 'Workbench'], ['appearance', 'flush', 'Flush'], ['appearance', 'surface', 'Surface'], ['dir', 'rtl', 'rtl'], ['dir', 'ltr', 'ltr'], ['fit', 'fill', 'Fill'], ['fit', 'content', 'Content']]) {
            const control = properties.getByRole('combobox', { name, exact: true });
            const open = async () => {
                await activate(control); await expect(control).toHaveAttribute('aria-expanded', 'true');
                return await control.getAttribute('aria-controls');
            };
            const popupId = await open();
            const measured = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
            openStates.push({ ...measured, state: `${name} popup open` });
            const sampled = await page.evaluate(sampleWorkspacePopupHits, { popupId, measurement: measured });
            const evidence = { name, value, ...sampled }; checks.push(evidence);
            const b = sampled.popupBounds, v = sampled.viewport;
            assert.ok(b.left >= -1 && b.top >= -1 && b.right <= v.width + 1 && b.bottom <= v.height + 1, 'popup contained');
            assert.ok(sampled.options.length >= 2 && sampled.options.every(o => o.point.insideViewport && o.ownCenter), 'every option owns its visible center');
            for (const pair of sampled.pairs) for (const point of pair.intersections)
                assert.ok(point.insideViewport && point.popupOwns, 'popup owns sampled overlap points');
            const selected = sampled.options.find(o => o.name === label); assert.ok(selected);
            const overlap = sampled.pairs.filter(p => p.kind === 'popup-background').flatMap(p => p.intersections).find(p => p.popupOwns && p.option?.text === label);
            evidence.activationPoint = { ...(overlap ?? selected.point), source: overlap ? 'background overlap' : 'option center' };
            await page.evaluate(() => {
                window.workspaceHitClicks = [];
                window.workspaceHitListener = e => window.workspaceHitClicks.push({ trusted: e.isTrusted, option: e.target.closest('[role=option]')?.textContent.trim(), tag: e.target.localName });
                document.addEventListener('click', window.workspaceHitListener, true);
            });
            try { await coordinate(evidence.activationPoint); evidence.clicks = await page.evaluate(() => window.workspaceHitClicks); }
            finally { await page.evaluate(() => { document.removeEventListener('click', window.workspaceHitListener, true); delete window.workspaceHitListener; delete window.workspaceHitClicks; }); }
            assert.ok(evidence.clicks.some(e => e.trusted && e.option === label), 'trusted coordinate input reaches selected option');
            await expect(control).toHaveAttribute('aria-expanded', 'false'); await expect(control).toHaveAttribute('value', value); await expect(host).toHaveAttribute(name, value); await expect(control).toBeFocused();
            evidence.selection = true;
            await open(); await page.keyboard.press('Escape'); await settle();
            await expect(control).toHaveAttribute('aria-expanded', 'false'); await expect(control).toBeFocused(); await expect(control).toHaveAttribute('value', value); evidence.escape = true;
            const outsidePopupId = await open();
            const outsideSample = await page.evaluate(sampleWorkspacePopupHits, { popupId: outsidePopupId, measurement: { targets: [] } });
            assert.ok(outsideSample.outside, 'outside dismissal point available'); evidence.outsidePoint = outsideSample.outside;
            await coordinate(outsideSample.outside); await expect(control).toHaveAttribute('aria-expanded', 'false'); await expect(control).toHaveAttribute('value', value); evidence.outsideDismissal = true;
            assert.equal(await editor.evaluate((node, old) => node === old, identity), true); await expect(editor).toHaveValue(original);
        }
        return { input: hasTouch ? 'native emulated tap' : 'native click', diagnostic: 'workspace-popup-hit-testing', checks, openStates, scrolls, editorUnchanged: true };
    } catch (error) { error.popupHitEvidence = { checks, openStates }; throw error; }
    finally { await identity.dispose(); }
}
