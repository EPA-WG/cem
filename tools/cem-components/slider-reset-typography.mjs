// Diagnostic only. Compare the gallery's native button with an unstyled
// document in the same browser. Never override the button's own font.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const scope = 'cem-demo-element[legend="Native form and reset"] [slot=demo]';

function metrics(button, profile) {
    if (profile) {
        const content = button.closest('cem-gallery-page > [part=content]');
        content.dataset.theme = 'cem-theme-' + profile.theme;
        content.dataset.cemDensity = profile.density;
    }
    const style = getComputedStyle(button);
    const token = name => style.getPropertyValue('--cem-' + name).trim();
    const bounds = button.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(button);
    const text = range.getBoundingClientRect();
    const form = button.form;
    const demo = form?.closest('[slot=demo]');
    return {
        family: style.fontFamily, font: style.fontSize, weight: style.fontWeight, line: style.lineHeight,
        parentFont: getComputedStyle(button.parentElement).fontSize,
        textWidth: text.width, textHeight: text.height, height: bounds.height, width: bounds.width,
        overflow: [button.scrollWidth - button.clientWidth, button.scrollHeight - button.clientHeight],
        minHeight: style.minHeight, padding: style.paddingBlock, border: style.borderBlockStartWidth,
        ...(profile && {
            ui: token('typography-ui-font-size'), zone: token('coupling-zone-min'),
            controlHeight: token('control-height'), paddingY: token('control-padding-y'),
            checkboxFont: getComputedStyle(demo.querySelector('label')).fontSize,
            layout: form.querySelector('cem-slider').getAttribute('layout'),
            pageWidth: document.documentElement.scrollWidth,
            gap: bounds.top - form.querySelector('input[slot=end]').getBoundingClientRect().bottom,
        }),
    };
}

// Record matching declarations directly in Chromium, including browser rules.
async function matchedFonts(page, output) {
    const session = await page.context().newCDPSession(page);
    try {
        await session.send('DOM.enable');
        await session.send('CSS.enable');
        const { root } = await session.send('DOM.getDocument');
        const { nodeId } = await session.send('DOM.querySelector', {
            nodeId: root.nodeId, selector: scope + ' form cem-action button[type=reset]',
        });
        const { matchedCSSRules } = await session.send('CSS.getMatchedStylesForNode', { nodeId });
        const rules = matchedCSSRules.map(({ rule }) => ({
            selector: rule.selectorList.text, origin: rule.origin,
            properties: rule.style.cssProperties.filter(p => /^(font($|-)|line-height|all$)/.test(p.name))
                .map(({ name, value }) => [name, value]),
        }));
        await writeFile(join(output, 'button-rules.json'), JSON.stringify(rules, null, 2) + '\n');
    } finally {
        await session.detach();
    }
}

async function checkReset(demo, button) {
    const form = demo.locator('form');
    await form.getByRole('slider', { name: 'Minimum price' }).press('End');
    assert.deepEqual(await form.evaluate(f => [...new FormData(f)]), [['minimum', '75'], ['maximum', '75']]);
    const observed = await form.evaluateHandle(f => {
        const record = { inputs: [...f.querySelectorAll('input')], resets: [] };
        f.addEventListener('reset', e => record.resets.push(e.isTrusted), { once: true });
        return record;
    });
    try {
        await button.press('Enter');
        return await form.evaluate((f, record) => ({
            entries: [...new FormData(f)], resets: record.resets,
            retained: record.inputs.length === 2 && record.inputs.every(input => input.isConnected && input.form === f),
            focus: document.activeElement === f.querySelector('button'),
        }), observed);
    } finally {
        await observed.dispose();
    }
}

export async function measureReset({ page, mode, themes, reset, resize, advance, nativeMetrics, settle, output }, reports, frame) {
    const target = frame ?? page;
    const version = page.context().browser().version();
    const demo = target.locator(scope);
    const button = reports ? demo.getByRole('button', { name: 'Reset', exact: true }) : page.locator('button');
    await button.waitFor();
    const rows = reports ?? [];
    const textOnly = mode === 'firefox-text';
    const file = join(output, frame ? 'embedded.json' : reports ? 'observations.partial.json' : 'unstyled.json');
    const record = async (kind, width) => {
        const native = await nativeMetrics();
        if (frame) native.frame = await target.evaluate(() => ({
            width: innerWidth, rootFont: parseFloat(getComputedStyle(document.documentElement).fontSize),
        }));
        if (!reports) rows.push({ mode, version, kind, width, native, button: await button.evaluate(metrics) });
        else {
            for (const theme of themes) for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
                for (const density of ['normal', 'compact', 'super-compact']) {
                    const profile = { theme, scheme, density };
                    const row = { mode, version, kind, width, native, ...profile, button: await button.evaluate(metrics, profile) };
                    rows.push(row);
                    if (density === 'super-compact') row.reset = await checkReset(demo, button);
                }
            }
        }
        await writeFile(file, JSON.stringify(rows, null, 2) + '\n');
        console.log(mode, frame ? 'embedded' : reports ? 'gallery' : 'unstyled', kind, native.frame?.width ?? native.innerWidth);
    };
    for (const width of frame ? [1280] : [1280, 320]) {
        await resize(width);
        await reset();
        const baseline = await nativeMetrics();
        await record('baseline', width);
        if (reports && width === 1280 && mode === 'chromium-page') await matchedFonts(page, output);
        const sheet = await target.addStyleTag({ content: 'html { font-size: 200% !important }' });
        try {
            await settle();
            await record('root-200', width);
        } finally {
            await sheet.evaluate(node => node.remove());
            await settle();
        }
        // Page zoom halves the CSS viewport. Use a 640px window to reach
        // 320px at 200%. Firefox text-only zoom keeps the viewport width.
        const nativeWidth = width === 320 && !textOnly ? 640 : width;
        if (nativeWidth !== width) await resize(nativeWidth);
        await advance(2, baseline);
        await record(textOnly ? 'text-200' : 'page-200', nativeWidth);
        await reset();
        if (nativeWidth !== width) await resize(width);
        await record('restored', width);
    }
    await resize(1280);
}

// Firefox can keep its top-level content viewport at 500px when X11 requests
// 320px. Keep that observation and measure a 320px child separately.
export async function openNarrowPriceGallery(page, preserveHeader = false) {
    const wrapper = new URL('narrow-price-gallery.html', page.url()).href;
    await page.route(wrapper, route => route.fulfill({ contentType: 'text/html',
        body: '<!doctype html><title>CEM native zoom probe</title>' +
            '<iframe name="narrow-price-gallery" width="320" height="800" src="cem-slider-gallery.html"></iframe>' }));
    await page.goto(wrapper);
    await page.waitForLoadState('networkidle');
    const frame = page.frame({ name: 'narrow-price-gallery' });
    assert.ok(frame);
    await frame.locator(scope + ' form button[type=reset]').waitFor();
    await frame.locator('cem-gallery-page').evaluate(async (node, preserveHeader) => {
        if (!preserveHeader) node.dataset.cemDensity = 'normal';
        await window.cemPlaygroundRuntime.whenRenderSettled(node);
        await document.fonts.ready;
    }, preserveHeader);
    return frame;
}
