import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { installTextSpacing } from './text-spacing-interactions.mjs';

const example = 'cem-demo-element[legend="Action typography comparison"] > [slot=demo]';
const original = 'cem-demo-element[legend="Native form and reset"] > [slot=demo]';
const fixture = name => readFile(new URL('./fixtures/action-typography.' + name, import.meta.url), 'utf8');

export function actionComparison(args) {
    const flags = ['--stacked', '--insets'].filter(flag => args.includes(flag));
    if (flags.length > 1) throw new Error('Compare one layout change at a time');
    return flags[0]?.slice(2);
}

// Only this Playwright page gets the extra samples. Use the actual gallery,
// declarations and native controls for both sides of each comparison.
export async function installActionSamples(page) {
    const samples = await fixture('html');
    await page.route('**/cem-slider-gallery.html', async route => {
        const source = new URL('../../packages/cem-components/playgrounds/cem-slider-gallery.html', import.meta.url);
        const body = (await readFile(source, 'utf8'))
            .replace('{cem-element @tag=cem-slider ', '{cem-element @tag=cem-icon @src="@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml#cem-icon"}\n$&')
            .replace('<cem-demo-element id="forms"', samples + '$&');
        await route.fulfill({ contentType: 'text/html', body });
    });
}

function capture({ example, original, sheet, layouts, theme, density }) {
    const root = document.querySelector('cem-gallery-page > [part=content]');
    root.dataset.theme = 'cem-theme-' + theme;
    root.dataset.cemDensity = density;
    const form = document.querySelector(original + ' form');
    const demo = document.querySelector(example);
    const buttons = [...document.querySelectorAll(example + ' cem-action > button'), form.querySelector('button')];
    const rect = node => {
        const { x, y, width, height } = node.getBoundingClientRect();
        return { x, y, width, height };
    };
    const measure = button => {
        const style = getComputedStyle(button);
        const label = button.querySelector(':scope > span') ?? button;
        const range = document.createRange();
        range.selectNodeContents(label);
        const icon = button.querySelector('cem-icon');
        return {
            text: button.getAttribute('aria-label') || label.textContent.trim(),
            disabled: button.disabled, size: button.parentElement.getAttribute('size'),
            box: rect(button), label: rect(label), lines: [...range.getClientRects()].filter(r => r.width && r.height).map(r => r.toJSON()),
            font: style.fontSize, family: style.fontFamily, weight: style.fontWeight, line: style.lineHeight,
            tracking: style.letterSpacing, optical: style.fontOpticalSizing,
            direction: style.direction, gap: style.columnGap,
            geometry: [style.minHeight, style.paddingBlock, style.paddingInline, style.borderTopWidth, style.gap],
            overflow: [button.scrollWidth - button.clientWidth, button.scrollHeight - button.clientHeight],
            ...(icon && { layout: style.flexDirection, icon: rect(icon), glyph: rect(icon.querySelector('[part~=glyph]')),
                iconSize: getComputedStyle(icon.querySelector('[part~=icon]')).fontSize }),
        };
    };
    const trace = () => {
        const page = demo.closest('cem-gallery-page');
        const frame = demo.closest('cem-demo-element');
        const outer = getComputedStyle(page), inner = getComputedStyle(demo), border = getComputedStyle(frame);
        return {
            page: rect(page).width, outer: [outer.paddingInlineStart, outer.paddingInlineEnd].map(parseFloat),
            frame: rect(frame).width, border: [border.borderInlineStartWidth, border.borderInlineEndWidth].map(parseFloat),
            demo: rect(demo).width, inner: [inner.paddingInlineStart, inner.paddingInlineEnd].map(parseFloat),
            form: rect(demo.querySelector('form')).width,
        };
    };
    const snapshot = () => ({
        ...(layouts.pageOnly && { widths: trace() }),
        buttons: buttons.map(measure), end: rect(form.querySelector('input[slot=end]')),
        viewport: innerWidth, documentWidth: document.documentElement.scrollWidth,
        rootFont: getComputedStyle(document.documentElement).fontSize,
        zone: getComputedStyle(root).getPropertyValue('--cem-coupling-zone-min').trim(),
        coarse: matchMedia('(pointer: coarse)').matches, dpr: devicePixelRatio,
    });
    const compareFonts = () => {
        sheet.sheet.disabled = true;
        const baseline = snapshot();
        sheet.sheet.disabled = false;
        return { baseline, candidate: snapshot() };
    };
    for (const style of Object.values(layouts)) style.sheet.disabled = true;
    const pair = compareFonts();
    // Inset changes are cumulative. Measure the page alone before the demo.
    for (const [key, style] of Object.entries(layouts)) {
        style.sheet.disabled = false;
        pair[key] = compareFonts();
    }
    for (const style of Object.values(layouts)) style.sheet.disabled = true;
    const retained = buttons.every(button => button.isConnected);
    sheet.sheet.disabled = true;
    const restored = buttons.every((button, i) => {
        const { width, height } = rect(button);
        const { box } = pair.baseline.buttons[i];
        return width === box.width && height === box.height;
    });
    return { ...pair, retained, restored };
}

async function activateIcons(target, kind) {
    const form = target.locator(example + ' form');
    const record = await form.evaluateHandle(form => {
        const clicks = [];
        const listen = event => {
            const button = event.target.closest('button');
            clicks.push([button?.querySelector(':scope > span')?.textContent.trim(), button?.type, event.isTrusted]);
        };
        form.addEventListener('click', listen);
        return () => {
            form.removeEventListener('click', listen);
            return clicks;
        };
    });
    let clicks;
    try {
        for (const name of ['Add to favorites', 'حفظ الإعدادات', 'Download selected documents']) {
            const button = form.getByRole('button', { name, exact: true });
            if (kind.includes('-touch-')) await button.locator('cem-icon').tap();
            else if (kind.includes('-mouse-')) await button.locator('cem-icon').click();
            else await button.press('Space');
        }
    } finally {
        clicks = await record.evaluate(finish => finish());
        await record.dispose();
    }
    return clicks;
}

async function activate(target, sheet, candidate, touch) {
    await sheet.evaluate((style, enabled) => { style.sheet.disabled = !enabled; }, candidate);
    const form = target.locator(example + ' form');
    const submit = form.getByRole('button', { name: 'Save search' });
    const price = target.locator(original + ' form');
    const reset = price.getByRole('button', { name: 'Reset', exact: true });
    const record = await form.evaluateHandle(form => {
        const submits = [];
        form.addEventListener('submit', e => {
            e.preventDefault();
            submits.push([e.isTrusted, ...new FormData(form, e.submitter)]);
        }, { once: true });
        return submits;
    });
    try {
        if (touch) await submit.tap();
        else await submit.press('Space');
        await price.getByRole('slider', { name: 'Minimum price' }).press('End');
        const before = await price.evaluate(f => [...new FormData(f)]);
        if (touch) await reset.tap();
        else await reset.press('Enter');
        return { submits: await record.jsonValue(), before, after: await price.evaluate(f => [...new FormData(f)]),
            focus: await reset.evaluate(node => node === document.activeElement) };
    } finally {
        await record.dispose();
    }
}

export async function measureActions({ page, target = page, themes, kind, touch, output, comparison }) {
    await target.locator(example + ' cem-action[disabled] button').waitFor();
    await target.locator(original + ' form input[slot=end]').waitFor();
    await target.locator(example + ' cem-icon [part~=glyph]').nth(2).waitFor();
    await target.evaluate(() => document.fonts.ready);
    const sheet = await target.addStyleTag({ content: await fixture('css') });
    const layouts = {};
    try {
        if (comparison === 'stacked') {
            layouts.stacked = await target.addStyleTag({
                content: await readFile(new URL('./fixtures/action-stacked.css', import.meta.url), 'utf8'),
            });
        } else if (comparison === 'insets') {
            const padding = '{ padding-inline: var(--cem-dim-x-small); }';
            layouts.pageOnly = await target.addStyleTag({ content: 'body > cem-gallery-page:has(' + example + ') ' + padding });
            layouts.reduced = await target.addStyleTag({ content: example + ' ' + padding });
        }
        const rows = [];
        for (const theme of themes) for (const scheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
            await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
            for (const density of ['normal', 'compact', 'super-compact']) {
                const pair = await target.evaluate(capture, { example, original, sheet, layouts, theme, density });
                const row = { kind, theme, scheme, density, touch, version: page.context().browser().version(), ...pair };
                if (theme === 'light') {
                    for (const [key, style] of Object.entries({ original: null, ...layouts })) {
                        const layout = style ? row[key] : row;
                        if (style) await style.evaluate(node => { node.sheet.disabled = false; });
                        for (const side of ['baseline', 'candidate']) {
                            layout[side].activation = await activate(target, sheet, side === 'candidate', touch);
                            if (comparison) layout[side].clicks = await activateIcons(target, kind);
                        }
                    }
                }
                rows.push(row);
            }
        }
        await writeFile(join(output, kind + '.json'), JSON.stringify(rows) + '\n', { flag: 'wx' });
        console.log(kind, rows.length);
        return rows;
    } finally {
        for (const style of Object.values(layouts)) await style.evaluate(node => node.remove());
        await sheet.evaluate(node => node.remove());
    }
}

export async function measureOverrides(page, options) {
    for (const width of options.comparison ? [320] : [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const run = override => measureActions({ page, ...options, kind: options.id + '-' + width + '-' + override });
        await run('default');
        await page.evaluate(installTextSpacing);
        try { await run('spacing'); }
        finally {
            await page.evaluate(() => {
                window.reflowProbeRestore();
                delete window.reflowProbeRestore;
            });
        }
        const style = await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
        try { await run('double'); }
        finally { await style.evaluate(node => node.remove()); }
    }
}
