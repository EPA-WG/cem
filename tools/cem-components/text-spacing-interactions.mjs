import { verifyIndexSpacingInteractions } from './index-spacing-interactions.mjs';
import { workspaceFixtures as workspaceSpacingFixtures } from './enlarged-workspace-probes.mjs';
export { workspaceSpacingFixtures };
import { editorFixtures as editorSpacingFixtures } from './enlarged-editor-probes.mjs';
export { editorSpacingFixtures };
import { menuFixtures as menuSpacingFixtures } from './enlarged-menu-probes.mjs';
export { menuSpacingFixtures };
import assert from 'node:assert/strict';
import { expect } from 'playwright/test';
import { verifyEnlargedInteractions } from './enlarged-interaction-probes.mjs';
import { verifyFamilyInteractions } from './enlarged-family-probes.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { measureFieldSpacingTheme, assertFieldSpacingTheme } from './field-spacing-theme-probe.mjs';
import { measureOriginalDemoLayout, assertOriginalDemoLayout } from './original-demo-layout-probe.mjs';

export const originalSpacingFixtures = ['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery'];

export const commandPropertySpacingFixtures = ['cem-action', 'cem-icon-button', 'cem-menu-item'];

export const spacingFixtures = ['field', 'text-field', 'textarea', 'checkbox', 'radio', 'switch', 'select', 'autocomplete']
    .flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const surfaceSpacingFixtures = ['dialog', 'dialog-shell', 'tooltip']
    .flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const collectionSpacingFixtures = ['fieldset', 'list', 'suggestions'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const pickerSpacingFixtures = ['datepicker', 'timepicker', 'slider'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const navigationSpacingFixtures = ['nav', 'tabs', 'stepper', 'tree'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const disclosureSpacingFixtures = ['accordion', 'expansion', 'dropdown'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const tableSpacingFixtures = ['table', 'sort-header', 'paginator'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const compositionSpacingFixtures = ['chip', 'app-bar', 'sheet'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const contentSpacingFixtures = ['card', 'badge', 'alert'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const progressSpacingFixtures = ['progress', 'progress-spinner'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const feedbackSpacingFixtures = ['skeleton', 'recovery-status', 'toast'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const layoutSpacingFixtures = ['stack', 'grid', 'divider'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const identitySpacingFixtures = ['text', 'icon', 'avatar'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const previewSpacingFixtures = ['surface', 'media-preview', 'data-view'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const payloadSpacingFixtures = ['tab', 'step', 'tree-item'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const choiceThemeSpacingFixtures = ['option', 'option-group', 'theme-switch'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

// Browser-side override shared by the geometric and interaction modes.
export function installTextSpacing() {
    if (window.reflowProbeRestore) throw new Error('A text override is already installed');
    const style = document.createElement('style');
    style.textContent = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-block-end: 2em !important; }';
    document.head.append(style);
    window.reflowProbeRestore = () => style.remove();
}

export function spacingSamples() {
    const root = document.querySelector('cem-gallery-page > [part=content]') ?? document.body;
    return [...root.querySelectorAll('p,input:not([type=hidden]),textarea,[contenteditable],button,[role=combobox],[role=option]')]
        .filter(node => node.checkVisibility({ checkVisibilityCSS: true })).map(node => {
            const s = getComputedStyle(node);
            return { tag: node.localName, text: (node.getAttribute('aria-label') || node.textContent || '').slice(0, 80),
                font: parseFloat(s.fontSize), line: parseFloat(s.lineHeight), letter: parseFloat(s.letterSpacing),
                word: parseFloat(s.wordSpacing), paragraph: node.localName === 'p' ? parseFloat(s.marginBlockEnd) : null };
        });
}

export function assertSpacing(samples) {
    assert.ok(samples.length);
    assert.ok(samples.some(row => row.paragraph !== null), 'spacing requires an authored paragraph sample');
    const failures = samples.filter(s => ![s.font, s.line, s.letter, s.word].every(Number.isFinite) || Math.abs(s.line - s.font * 1.5) > .1
        || Math.abs(s.letter - s.font * .12) > .1 || Math.abs(s.word - s.font * .16) > .1
        || s.paragraph !== null && Math.abs(s.paragraph - s.font * 2) > .1);
    assert.deepEqual(failures, [], 'all sampled text controls and paragraphs receive the overrides');
}

export async function verifyTextSpacingInteractions(page, fixture, density) {
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    await settle();
    const fieldTheme = spacingFixtures.includes(fixture) ? await page.evaluate(measureFieldSpacingTheme) : null;
    if (fieldTheme) assertFieldSpacingTheme(fieldTheme, density);
    const demoLayout = originalSpacingFixtures.includes(fixture) ? await page.evaluate(measureOriginalDemoLayout) : null;
    if (demoLayout) assertOriginalDemoLayout(demoLayout, fixture, density);
    await page.evaluate(() => {
        window.spacingOpenPopovers = [...document.querySelectorAll(':popover-open')];
        // Only live, uniquely named runtime anchor leases are transient. Preserve
        // authored anchor names, priorities and every other inline declaration.
        window.spacingReadStyle = node => {
            const style = document.createElement('span').style;
            style.cssText = node.style.cssText;
            const names = style.getPropertyValue('anchor-name').split(',').map(name => name.trim()).filter(Boolean);
            const retained = names.filter(name => !/^--cem-surface-[0-9a-f-]{36}$/.test(name)
                || ![...document.querySelectorAll('[style]')].some(panel => panel.style.getPropertyValue('position-anchor').trim() === name));
            if (retained.length !== names.length) {
                if (retained.length) style.setProperty('anchor-name', retained.join(', '), style.getPropertyPriority('anchor-name'));
                else style.removeProperty('anchor-name');
            }
            return style.cssText;
        };
        // Calibrate on an inert author/runtime mixture: changing the author's
        // name or another declaration must remain observable.
        const anchor = document.createElement('span'), panel = document.createElement('span');
        const lease = '--cem-surface-00000000-0000-0000-0000-000000000000';
        anchor.style.cssText = `color: red; anchor-name: --authored, ${lease} !important`;
        panel.style.setProperty('position-anchor', lease); document.body.append(panel);
        try {
            if (window.spacingReadStyle(anchor) !== 'color: red; anchor-name: --authored !important;') throw new Error('Anchor style calibration failed');
            anchor.style.setProperty('anchor-name', '--changed', 'important');
            if (!window.spacingReadStyle(anchor).includes('--changed')) throw new Error('Authored anchor change was hidden');
            anchor.style.setProperty('anchor-name', lease);
            panel.remove();
            if (!window.spacingReadStyle(anchor).includes(lease)) throw new Error('Unleased anchor was hidden');
        } finally { panel.remove(); }
        const root = document.querySelector('cem-gallery-page > [part=content]') ?? document.body;
        window.spacingBaseline = [...root.querySelectorAll('button,a[href],input:not([type=hidden]),textarea,select,[contenteditable]')]
            .filter(node => node.checkVisibility({ checkVisibilityCSS: true })).map(node => {
                const r = node.getBoundingClientRect(), s = getComputedStyle(node);
                return { node, style: window.spacingReadStyle(node), width: r.width, height: r.height,
                    values: [s.lineHeight, s.letterSpacing, s.wordSpacing, s.marginBlockEnd] };
            });
    });
    let observed, interactions, sampleCount;
    const openStates = [];
    try {
        await page.evaluate(installTextSpacing); await settle();
        const samples = await page.evaluate(spacingSamples); assertSpacing(samples); sampleCount = samples.length;
        if (fieldTheme) assert.deepEqual(await page.evaluate(measureFieldSpacingTheme), fieldTheme, 'text spacing preserves inherited CEM dimensions and demo gap tokens');
        const observeState = async () => {
            assertSpacing(await page.evaluate(spacingSamples));
            const state = await page.evaluate(measureTextReflow, { mode: 'spacing-open', fixture });
            assert.ok(state.pageWidth <= state.viewport + 1, `open state document overflow: ${state.pageWidth}/${state.viewport}; owners: ${JSON.stringify(state.edgeOwners.filter(row => row.category !== 'source/code'))}`);
            assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0, JSON.stringify(state.clippedText));
            assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0, JSON.stringify(state.textEdges));
            openStates.push(state);
        };
        const specimenScrollChecks = [];
        if (['cem-icon-button', 'cem-icon-button-gallery'].includes(fixture)) {
            const regions = page.locator('cem-demo-focus-region .demo-scroll-region');
            assert.equal(await regions.count(), 3);
            for (const region of await regions.all()) {
                const before = await region.evaluate(node => ({ name: node.getAttribute('aria-label'), role: node.getAttribute('role'),
                    tabIndex: node.tabIndex, left: node.scrollLeft, width: node.clientWidth, extent: node.scrollWidth }));
                assert.ok(before.name && before.role === 'region' && before.tabIndex === 0);
                if (before.extent > before.width + 1) {
                    await region.focus(); await page.keyboard.press('ArrowRight');
                    await expect.poll(() => region.evaluate(node => node.scrollLeft)).toBeGreaterThan(before.left);
                    await region.evaluate((node, left) => { node.scrollLeft = left; }, before.left);
                }
                specimenScrollChecks.push(before);
            }
        }
        interactions = fixture === 'index' ? await verifyIndexSpacingInteractions(page, { observeState, installSpacing: installTextSpacing }) : originalSpacingFixtures.includes(fixture) || workspaceSpacingFixtures.includes(fixture) || editorSpacingFixtures.includes(fixture) || menuSpacingFixtures.includes(fixture) || commandPropertySpacingFixtures.includes(fixture)
            ? await verifyEnlargedInteractions(page, fixture, undefined, undefined, observeState)
            : await verifyFamilyInteractions(page, fixture, undefined, observeState, { fontMode: 'fallback' });
        if (specimenScrollChecks.length) interactions.push({ specimenScrollChecks });
        assertSpacing(await page.evaluate(spacingSamples));
        observed = await page.evaluate(measureTextReflow, { mode: 'spacing-interactions', fixture });
        assert.ok(observed.pageWidth <= observed.viewport + 1, `document overflow: ${observed.pageWidth}/${observed.viewport}; owners: ${JSON.stringify(observed.edgeOwners.filter(row => row.category !== 'source/code'))}`);
        assert.equal(observed.clippedTextByCategory.documentation + observed.clippedTextByCategory.example, 0, JSON.stringify(observed.clippedText.filter(r => r.category !== 'source/code')));
        assert.equal(observed.textEdgesByCategory.documentation + observed.textEdgesByCategory.example, 0, JSON.stringify(observed.textEdges.filter(r => r.category !== 'source/code')));
        const zone = await page.locator(fixture.startsWith('cem-menu-keynav') ? 'body' : 'cem-gallery-page > [part=content]').evaluate(node => getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim());
        if (density === 'super-compact') assert.equal(zone, '0px');
    } finally {
        await page.evaluate(() => {
            window.reflowProbeRestore?.(); delete window.reflowProbeRestore;
            // Native outside interaction dismisses unrelated gallery examples too.
            // Restore their initial open state before comparing baseline geometry.
            for (const panel of window.spacingOpenPopovers ?? []) if (panel.isConnected && !panel.matches(':popover-open')) panel.showPopover();
            delete window.spacingOpenPopovers;
        });
        await settle();
    }
    // Anchor cleanup can leave an empty style attribute; compare declarations,
    // so absent and empty attributes are equivalent while authored styles persist.
    const restoration = await page.evaluate(() => {
        const rows = window.spacingBaseline; delete window.spacingBaseline;
        const changed = rows.filter(({ node, style, width, height, values }) => {
            if (!node.isConnected || window.spacingReadStyle(node) !== style) return true;
            const r = node.getBoundingClientRect(), s = getComputedStyle(node);
            return Math.abs(r.width - width) > .1 || Math.abs(r.height - height) > .1
                || JSON.stringify(values) !== JSON.stringify([s.lineHeight, s.letterSpacing, s.wordSpacing, s.marginBlockEnd]);
        });
        return { controls: rows.length, changed: changed.length, differences: changed.map(({ node, style, width, height, values }) => ({
            tag: node.localName, text: node.textContent?.slice(0, 80), connected: node.isConnected,
            before: { style, width, height, values }, after: { style: window.spacingReadStyle(node),
                width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height,
                values: [getComputedStyle(node).lineHeight, getComputedStyle(node).letterSpacing, getComputedStyle(node).wordSpacing, getComputedStyle(node).marginBlockEnd] }
        })) };
    });
    await page.evaluate(() => { delete window.spacingReadStyle; });
    assert.ok(restoration.controls > 0); assert.equal(restoration.changed, 0, `author styles and baseline geometry must restore: ${JSON.stringify(restoration.differences)}`);
    if (fieldTheme) assert.deepEqual(await page.evaluate(measureFieldSpacingTheme), fieldTheme, 'restored CEM dimensions and demo gaps');
    if (demoLayout) assert.deepEqual(await page.evaluate(measureOriginalDemoLayout), demoLayout, 'demo REM gaps and link destinations restore');
    return { ...observed, interactions, openStates, spacingSamples: sampleCount, restoration, ...(fieldTheme && { fieldTheme }), ...(demoLayout && { demoLayout }) };
}
