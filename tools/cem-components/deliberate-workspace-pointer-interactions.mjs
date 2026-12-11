import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { verifyWorkspacePointerInteractions } from './workspace-pointer-interactions.mjs';

import { deliberateTouchProfile } from './deliberate-editor-pointer-interactions.mjs';

// Explicit alternate evidence. Never substituted for the raw rapid-tap profile.
export async function verifyDeliberateWorkspacePointerInteractions(page, fixture, hasTouch) {
    assert.ok(hasTouch && ['cem-workspace', 'cem-workspace-gallery'].includes(fixture));
    const checks = [], scrolls = [];
    const settle = () => page.evaluate(async () => {
        for (let round = 0; round < 2; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(done));
        }
    });
    const activate = async locator => {
        await locator.scrollIntoViewIfNeeded();
        const started = performance.now();
        await page.waitForTimeout(600);
        const elapsedBeforeTapMs = performance.now() - started;
        const geometry = await locator.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { name: (node.getAttribute('aria-label') || node.textContent || node.localName).trim().slice(0, 80),
                x: r.x, y: r.y, width: r.width, height: r.height, scrollY };
        });
        scrolls.push({ ...geometry, requestedBeforeTapMs: 600, elapsedBeforeTapMs });
        await locator.tap();
        await settle();
    };
    const result = await verifyWorkspacePointerInteractions(page, fixture, true, { activate, settle, checks, scrolls });
    return { ...result, input: 'native emulated deliberate tap (600ms before each tap)', touchCadence: deliberateTouchProfile };
}
