// Keep the three acceptance profiles independent. The browser runner records
// narrow + doubled root separately as an additional stress case.
export const spacingCSS = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important } p { margin-block-end: 2em !important }';
export const doubleCSS = 'html { font-size: 200% !important }';
export const schemes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native/light', 'native/dark'];
export const densities = ['normal', 'compact', 'super-compact'];
export const profiles = [
    ['reflow', 320, ''],
    ['spacing', 320, spacingCSS],
    ['resize', 1280, doubleCSS],
];

export async function collectProfiles(page, standalone, rows) {
    const root = page.locator(standalone ? 'body' : 'cem-gallery-page > [part=content]');
    for (const [mode, width, content] of profiles) {
        await page.setViewportSize({ width, height: 900 });
        const style = content && await page.addStyleTag({ content });
        for (const scheme of schemes) {
            const [theme, colorScheme = theme.endsWith('dark') ? 'dark' : 'light'] = scheme.split('/');
            await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
            for (const density of densities) {
                const result = await root.evaluate(async (node, { theme, density }) => {
                    if (node === document.body) node.classList.remove('cem-theme-light');
                    node.setAttribute('data-theme', 'cem-theme-' + theme);
                    node.setAttribute('data-cem-density', density);
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                    const html = document.documentElement;
                    const style = getComputedStyle(node);
                    return {
                        width: html.clientWidth, overflow: html.scrollWidth - html.clientWidth,
                        font: getComputedStyle(html).fontSize, spacing: style.letterSpacing,
                        zone: style.getPropertyValue('--cem-coupling-zone-min').trim(),
                        fine: matchMedia('(pointer: fine)').matches, dark: matchMedia('(prefers-color-scheme: dark)').matches,
                    };
                }, { theme, density });
                rows.push({ mode, scheme, density, ...result });
            }
        }
        if (style) await style.evaluate(node => node.remove());
    }
}

// Independent comparison with the original pointer runner's two native selects.
// Start from the first enabled page action and use reverse Tab to visit the select.
export async function paginatorKeyboard(page, name, results) {
    const host = name.endsWith('-gallery.html')
        ? page.locator('cem-demo-element[legend="Direction and hidden"] [slot=demo] cem-paginator:not([hidden])').first()
        : page.locator('main cem-paginator');
    const select = host.locator('select');
    const state = () => host.evaluate(async e => {
        await window.cemPlaygroundRuntime.whenRenderSettled(e);
        return [e.querySelector('select').value, e.getAttribute('page-size'), e.getAttribute('page-index')];
    });
    for (const width of [320, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        for (const scheme of schemes) {
            const [theme, colorScheme = theme.endsWith('dark') ? 'dark' : 'light'] = scheme.split('/');
            await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
            for (const density of densities) {
                const media = await page.locator('cem-gallery-page > [part=content]').evaluate(async (node, args) => {
                    node.setAttribute('data-theme', 'cem-theme-' + args.theme);
                    node.setAttribute('data-cem-density', args.density);
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                    return matchMedia('(pointer: coarse)').matches;
                }, { theme, density });
                const sample = { width, scheme, density, media, values: [await state()], focus: [] };
                results.push(sample);
                for (const key of ['Home', 'ArrowDown']) {
                    await host.locator('button:enabled').first().focus();
                    await page.keyboard.press('Shift+Tab');
                    const focused = await select.evaluate(e => e === document.activeElement);
                    sample.focus.push(focused);
                    if (!focused) break;
                    await page.keyboard.press(key);
                    await page.keyboard.press('Tab');
                    sample.values.push(await state());
                }
            }
        }
    }
}
