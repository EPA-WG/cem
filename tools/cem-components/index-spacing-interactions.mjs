import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

const validated = new WeakSet();
export async function verifyIndexSpacingInteractions(page, { hasTouch, activate, checks = [], scrolls = [], observeState, installSpacing } = {}) {
    const keyboard = !activate;
    const links = page.locator('main a[href]');
    const hrefs = await links.evaluateAll(nodes => nodes.map(node => node.href));
    const components = (await readdir(new URL('../../packages/cem-components/src/components/', import.meta.url), { withFileTypes: true }))
        .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
    assert.deepEqual((await page.locator('main li > strong').allTextContents()).map(name => name.split(' — ')[0]).sort(), components);
    const local = hrefs.filter(href => new URL(href).origin === new URL(page.url()).origin);
    assert.deepEqual(local.map(href => new URL(href).pathname.split('/').at(-1)).sort(), components.flatMap(name => [`${name}.html`, `${name}-gallery.html`]).concat('cem-bundle.html').sort());
    assert.deepEqual(hrefs.filter(href => !local.includes(href)), ['https://github.com/EPA-WG/cem/blob/develop/packages/cem-demo-element/README.md#editable-playground']);
    if (!validated.has(page)) {
        for (const href of local) {
            const response = await page.request.get(href);
            assert.equal(response.status(), 200, href);
            assert.match(await response.text(), /<cem-gallery-page\b/);
            await response.dispose();
        }
        validated.add(page);
    }
    checks.push({ components: components.length, localDestinations: local.length, externalLinks: hrefs.length - local.length });
    if (keyboard) {
        const samples = await links.evaluateAll(nodes => nodes.map(node => {
            const s = getComputedStyle(node), font = parseFloat(s.fontSize);
            return { line: parseFloat(s.lineHeight) / font, letter: parseFloat(s.letterSpacing) / font, word: parseFloat(s.wordSpacing) / font };
        }));
        assert.equal(samples.length, 120);
        assert.ok(samples.every(s => Math.abs(s.line - 1.5) < .01 && Math.abs(s.letter - .12) < .01 && Math.abs(s.word - .16) < .01));
        checks.push({ spacedLinks: samples.length });
        const focus = async link => {
            await expect(link).toBeFocused();
            const state = await link.evaluate(node => {
                const r = node.getBoundingClientRect();
                return { visible: node.matches(':focus-visible'), fits: r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 };
            });
            assert.ok(state.visible && state.fits, JSON.stringify(state));
        };
        await links.nth(1).focus(); await page.keyboard.press('Shift+Tab'); await focus(links.first());
        for (let i = 1; i < hrefs.length; i++) { await page.keyboard.press('Tab'); await focus(links.nth(i)); }
        for (let i = hrefs.length - 2; i >= 0; i--) { await page.keyboard.press('Shift+Tab'); await focus(links.nth(i)); }
        checks.push({ forwardStops: hrefs.length, reverseStops: hrefs.length - 1 });
    }
    console.error('index fixture: inventory/traversal complete');
    const theme = page.getByRole('button', { name: 'Change theme', exact: true });
    if (keyboard) { await theme.focus(); await page.keyboard.press('Enter'); }
    else await activate(theme);
    console.error('index fixture: theme activated');
    const menu = page.getByRole('menu', { name: 'Theme', exact: true });
    await expect(menu).toBeVisible();
    await observeState?.();
    const open = await page.evaluate(measureTargetSpacing, { fixture: 'index', allContent: true });
    await page.keyboard.press('Escape'); await expect(menu).toBeHidden(); await expect(theme).toBeFocused();
    checks.push('theme menu activation, Escape dismissal and return focus');
    // Fresh pages preserve the matrix document and its restoration baseline while
    // exercising unmodified same-tab links with real native activation.
    const settings = await page.locator('cem-gallery-page > [part=content]').evaluate(node => ({ theme: node.getAttribute('data-theme'), density: node.getAttribute('data-cem-density'), colorScheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' }));
    console.error('index fixture: menu dismissed');
    for (const href of [local[0], local[1], local.at(-1)]) {
        const probe = await page.context().newPage();
        const loadFailures = [];
        probe.on('requestfailed', request => loadFailures.push({ url: request.url(), error: request.failure()?.errorText }));
        probe.on('pageerror', error => loadFailures.push({ pageError: error.message }));
        try {
            await probe.emulateMedia({ colorScheme: settings.colorScheme, reducedMotion: 'reduce' });
            await probe.goto(page.url());
            const root = probe.locator('cem-gallery-page > [part=content]'); await root.waitFor();
            await root.evaluate((node, s) => { node.setAttribute('data-theme', s.theme); node.setAttribute('data-cem-density', s.density); }, settings);
            if (keyboard) await probe.evaluate(installSpacing);
            // Use the same runtime readiness boundary as the matrix document.
            // A visible content root alone does not establish settled rendering.
            await probe.evaluate(async () => {
                for (let round = 0; round < 3; round++) {
                    await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')]
                        .map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                }
                await document.fonts.ready;
            });
            const link = probe.locator('main a[href]').filter({ hasText: href === local.at(-1) ? 'Release bundle' : href === local[0] ? 'Properties' : 'Gallery' }).first();
            assert.equal(await link.evaluate(node => node.href), href);
            await link.scrollIntoViewIfNeeded();
            await link.evaluate(node => {
                window.indexNavigationTarget = node;
                window.indexNavigationEvents = [];
                for (const type of ['pointerdown', 'pointerup', 'click']) document.addEventListener(type, event => {
                    const entry = { type, trusted: event.isTrusted, href: event.target.closest('a')?.getAttribute('href'), x: event.clientX, y: event.clientY };
                    window.indexNavigationEvents.push(entry);
                    setTimeout(() => { entry.defaultPrevented = event.defaultPrevented; entry.targetConnected = event.target.isConnected; }, 0);
                }, true);
            });
            if (keyboard) { await link.focus(); await probe.keyboard.press('Enter'); }
            else await link[hasTouch ? 'tap' : 'click']();
            try { await probe.waitForURL(href); } catch (error) {
                console.error('index navigation failure', JSON.stringify(await probe.evaluate(() => ({ url: location.href, targetConnected: window.indexNavigationTarget?.isConnected, events: window.indexNavigationEvents, active: document.activeElement?.localName, links: [...document.querySelectorAll('main a[href]')].slice(0, 2).map(node => { const r = node.getBoundingClientRect(); return { html: node.outerHTML, rect: r.toJSON(), hit: document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.localName }; }) })))); throw error;
            } await probe.locator('cem-gallery-page main').waitFor();
            checks.push({ navigation: new URL(href).pathname, input: keyboard ? 'Enter' : hasTouch ? 'native emulated tap' : 'native click' });
        } catch (error) {
            error.message += `\nIndex navigation evidence: ${JSON.stringify({ expected: href, actual: probe.url(), loadFailures })}`;
            throw error;
        } finally { await probe.close(); }
    }
    await observeState?.();
    return keyboard ? checks : { input: hasTouch ? 'native emulated tap' : 'native click', checks, scrolls, open, openStates: [{ ...open, state: 'theme menu open' }] };
}
