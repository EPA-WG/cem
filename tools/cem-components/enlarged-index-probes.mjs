import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { measureTextReflow } from './text-reflow-measurement.mjs';

export const indexFixtures = ['index'];
const validated = new WeakSet();
export async function verifyIndexInteractions(page, nativeOpenLink) {
    const checks = [];
    const links = page.locator('main a[href]');
    const hrefs = await links.evaluateAll(nodes => nodes.map(node => node.href));
    const names = await page.locator('main li > strong').allTextContents();
    const components = (await readdir(new URL('../../packages/cem-components/src/components/', import.meta.url), { withFileTypes: true }))
        .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    assert.deepEqual(names.map(name => name.split(' — ')[0]).sort(), components);
    const expected = components.flatMap(name => [`${name}.html`, `${name}-gallery.html`]).concat('cem-bundle.html').sort();
    const local = hrefs.filter(href => new URL(href).origin === new URL(page.url()).origin);
    const external = hrefs.filter(href => !local.includes(href));
    assert.deepEqual(external, ['https://github.com/EPA-WG/cem/blob/develop/packages/cem-demo-element/README.md#editable-playground']);
    assert.deepEqual(local.map(href => new URL(href).pathname.split('/').at(-1)).sort(), expected);
    if (!validated.has(page)) {
        // Validate every authored destination once per browser run, separately
        // from representative real keyboard navigation under each zoom condition.
        for (const href of local) {
            const response = await page.request.get(href);
            assert.equal(response.status(), 200, href);
            assert.match(await response.text(), /<cem-gallery-page\b/, href);
            await response.dispose();
        }
        validated.add(page);
    }
    checks.push({ localDestinations: local.length, externalLinks: external.length, components: components.length });
    const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    const focus = async control => {
        await settle();
        const state = await control.evaluate(node => {
            const r = node.getBoundingClientRect();
            return { href: node.getAttribute('href'), label: node.getAttribute('aria-label') || node.textContent, active: document.activeElement === node, visible: node.matches(':focus-visible'),
                bounds: r.toJSON(), viewport: [innerWidth, innerHeight],
                fullyVisible: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 };
        });
        checks.push({ focus: state });
        assert.ok(state.active && state.visible && state.fullyVisible, `index focus unavailable: ${JSON.stringify(state)}`);
    };
    // Seed inside the document, then traverse every catalog link in both
    // directions, avoiding browser chrome beyond the final document stop.
    await links.nth(1).focus(); await page.keyboard.press('Shift+Tab'); await focus(links.nth(0));
    for (let i = 1; i < hrefs.length; i++) { await page.keyboard.press('Tab'); await focus(links.nth(i)); }
    for (let i = hrefs.length - 2; i >= 0; i--) { await page.keyboard.press('Shift+Tab'); await focus(links.nth(i)); }
    const home = page.getByRole('link', { name: 'Component playground', exact: true });
    const theme = page.getByRole('button', { name: 'Change theme', exact: true });
    await home.focus(); await page.keyboard.press('Tab'); await focus(theme);
    await page.keyboard.press('Enter');
    await page.getByRole('menu', { name: 'Theme', exact: true }).waitFor();
    await page.keyboard.press('Escape'); await settle();
    assert.equal(await page.getByRole('menu', { name: 'Theme', exact: true }).isVisible(), false);
    await focus(theme);
    checks.push('theme menu opens with Enter and returns focus on Escape');
    const samples = [0, 1, Math.floor(hrefs.length / 2), hrefs.length - 2, hrefs.length - 1]
        .map(index => ({ control: links.nth(index), href: hrefs[index] }));
    samples.push({ control: home, href: new URL(await home.getAttribute('href'), page.url()).href });
    for (const { control, href } of samples) {
        await control.focus();
        // Home is the first document stop; use its following boundary instead.
        const isHome = href === page.url();
        await page.keyboard.press(isHome ? 'Tab' : 'Shift+Tab');
        await page.keyboard.press(isHome ? 'Shift+Tab' : 'Tab'); await focus(control);
        const opened = page.context().waitForEvent('page');
        // Native modified Enter preserves this matrix document and its zoom,
        // theme and density while exercising actual link navigation.
        assert.ok(nativeOpenLink, 'native link shortcut driver is required');
        nativeOpenLink();
        const destination = await opened, errors = [];
        destination.on('pageerror', error => errors.push(error.message));
        try {
            await destination.waitForLoadState('domcontentloaded');
            assert.equal(destination.url(), href);
            await destination.locator('cem-gallery-page main').waitFor();
            assert.ok((await destination.title()).trim());
            assert.deepEqual(errors, []);
            checks.push({ navigation: new URL(destination.url()).pathname, key: 'Control+Enter' });
        } finally { await destination.close(); }
    }
    const measured = await page.evaluate(measureTextReflow, { mode: 'index-interactions', fixture: 'index' });
    assert.equal(measured.clippedTextCount, 0, JSON.stringify(measured.clippedText));
    assert.equal(measured.textEdgeCount, 0, JSON.stringify(measured.textEdges));
    checks.push({ clipping: 0, textEdges: 0 });
    return checks;
}
