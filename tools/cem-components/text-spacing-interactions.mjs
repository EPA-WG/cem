import assert from 'node:assert/strict';
import { verifyFamilyInteractions } from './enlarged-family-probes.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';

export const spacingFixtures = ['field', 'text-field', 'textarea', 'checkbox', 'radio', 'switch', 'select', 'autocomplete']
    .flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const surfaceSpacingFixtures = ['dialog', 'dialog-shell', 'tooltip']
    .flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const collectionSpacingFixtures = ['fieldset', 'list', 'suggestions'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const pickerSpacingFixtures = ['datepicker', 'timepicker', 'slider'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

export const navigationSpacingFixtures = ['nav', 'tabs', 'stepper', 'tree'].flatMap(name => [`cem-${name}`, `cem-${name}-gallery`]);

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
    return [...root.querySelectorAll('p,input:not([type=hidden]),textarea,button,[role=combobox],[role=option]')]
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
    await page.evaluate(() => {
        const root = document.querySelector('cem-gallery-page > [part=content]');
        window.spacingBaseline = [...root.querySelectorAll('button,a[href],input:not([type=hidden]),textarea,select,[contenteditable]')]
            .filter(node => node.checkVisibility({ checkVisibilityCSS: true })).map(node => {
                const r = node.getBoundingClientRect(), s = getComputedStyle(node);
                return { node, style: node.style.cssText, width: r.width, height: r.height,
                    values: [s.lineHeight, s.letterSpacing, s.wordSpacing, s.marginBlockEnd] };
            });
    });
    let observed, interactions, sampleCount;
    const openStates = [];
    try {
        await page.evaluate(installTextSpacing); await settle();
        const samples = await page.evaluate(spacingSamples); assertSpacing(samples); sampleCount = samples.length;
        interactions = await verifyFamilyInteractions(page, fixture, undefined, async () => {
            assertSpacing(await page.evaluate(spacingSamples));
            const state = await page.evaluate(measureTextReflow, { mode: 'spacing-open', fixture });
            assert.ok(state.pageWidth <= state.viewport + 1, `open state document overflow: ${state.pageWidth}/${state.viewport}; owners: ${JSON.stringify(state.edgeOwners.filter(row => row.category !== 'source/code'))}`);
            assert.equal(state.clippedTextByCategory.documentation + state.clippedTextByCategory.example, 0, JSON.stringify(state.clippedText));
            assert.equal(state.textEdgesByCategory.documentation + state.textEdgesByCategory.example, 0, JSON.stringify(state.textEdges));
            openStates.push(state);
        });
        assertSpacing(await page.evaluate(spacingSamples));
        observed = await page.evaluate(measureTextReflow, { mode: 'spacing-interactions', fixture });
        assert.ok(observed.pageWidth <= observed.viewport + 1, `document overflow: ${observed.pageWidth}/${observed.viewport}; owners: ${JSON.stringify(observed.edgeOwners.filter(row => row.category !== 'source/code'))}`);
        assert.equal(observed.clippedTextByCategory.documentation + observed.clippedTextByCategory.example, 0, JSON.stringify(observed.clippedText.filter(r => r.category !== 'source/code')));
        assert.equal(observed.textEdgesByCategory.documentation + observed.textEdgesByCategory.example, 0, JSON.stringify(observed.textEdges.filter(r => r.category !== 'source/code')));
        const zone = await page.locator('cem-gallery-page > [part=content]').evaluate(node => getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim());
        if (density === 'super-compact') assert.equal(zone, '0px');
    } finally {
        await page.evaluate(() => { window.reflowProbeRestore?.(); delete window.reflowProbeRestore; });
        await settle();
    }
    // Anchor cleanup can leave an empty style attribute; compare declarations,
    // so absent and empty attributes are equivalent while authored styles persist.
    const restoration = await page.evaluate(() => {
        const rows = window.spacingBaseline; delete window.spacingBaseline;
        const changed = rows.filter(({ node, style, width, height, values }) => {
            if (!node.isConnected || node.style.cssText !== style) return true;
            const r = node.getBoundingClientRect(), s = getComputedStyle(node);
            return Math.abs(r.width - width) > .1 || Math.abs(r.height - height) > .1
                || JSON.stringify(values) !== JSON.stringify([s.lineHeight, s.letterSpacing, s.wordSpacing, s.marginBlockEnd]);
        });
        return { controls: rows.length, changed: changed.length, differences: changed.map(({ node, style, width, height, values }) => ({
            tag: node.localName, text: node.textContent?.slice(0, 80), connected: node.isConnected,
            before: { style, width, height, values }, after: { style: node.style.cssText,
                width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height,
                values: [getComputedStyle(node).lineHeight, getComputedStyle(node).letterSpacing, getComputedStyle(node).wordSpacing, getComputedStyle(node).marginBlockEnd] }
        })) };
    });
    assert.ok(restoration.controls > 0); assert.equal(restoration.changed, 0, `author styles and baseline geometry must restore: ${JSON.stringify(restoration.differences)}`);
    return { ...observed, interactions, openStates, spacingSamples: sampleCount, restoration };
}
