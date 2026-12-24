// The compiled matrix covers real declarations. Here vary one boundary
// at a time on a projected control, using the built runtime, without response patches.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { chromium, firefox } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';

async function connect(variant) {
    const { CEM_ACTION_CONTROL_CAPABILITY: action } = await import('/packages/cem-elements/dist/lib/action-control-capability.js');
    const { CEM_POPUP_CAPABILITY: popup } = await import('/packages/cem-elements/dist/lib/popup-capability.js');
    const { CEM_COMPOSITE_MENU_CAPABILITY: menu } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    document.body.innerHTML = `<section interaction-scope open="false">
        <div part="base"><button type="button">Open</button></div>
        <aside part="popup"><cem-menu keynav="on" direction="column">
            <div part="composite" aria-label="Actions">
                <cem-menu-item disabled href="#disabled"><a interaction-name="disabled" part="control"
                    aria-disabled="true" tabindex="-1">Unavailable</a></cem-menu-item>
                <button type="button" interaction-name="other">Other</button>
            </div>
        </cem-menu></aside>
    </section>`;
    const host = document.querySelector('section'), list = host.querySelector('cem-menu');
    const anchor = list.querySelector('a'), owner = anchor.parentElement;
    const diagnostics = [];
    window.traceMenuEntry = () => {};
    window.addEventListener('cem-interaction-error', e => diagnostics.push(e.detail.code), true);
    switch (variant) {
        case 'href': anchor.href = '#unexpected'; break;
        case 'disabled-control': anchor.setAttribute('disabled', ''); break;
        case 'missing-source': owner.removeAttribute('href'); break;
        case 'disabled-ancestor': owner.parentElement.setAttribute('disabled', ''); break;
        case 'aria-ancestor': owner.parentElement.setAttribute('aria-disabled', 'true'); break;
        case 'hidden': owner.hidden = true; break;
        case 'inert': owner.inert = true; break;
        case 'none': host.setAttribute('focus-target', 'none'); break;
        case 'named': host.setAttribute('focus-target', '@other'); break;
        case 'autofocus': list.querySelector('button').autofocus = true; break;
        case 'invalid': host.setAttribute('focus-target', '@disabled'); break;
    }
    if (variant !== 'unguarded') action.connected(owner);
    if (variant === 'disconnected') action.disconnected(owner);
    menu.connected(list);
    menu.rendered(list);
    popup.connected(host);
    popup.rendered(host);
    window.inspectMenu = () => ({
        open: host.querySelector('aside').matches(':popover-open'),
        active: document.activeElement.textContent.trim(), diagnostics,
    });
}

for (const engine of [chromium, firefox]) test(engine.name() + ' disabled-link exception boundaries', async () => {
    const browser = await engine.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => {
            const u = new URL(route.request().url());
            const path = resolve(root, '.' + u.pathname);
            if (u.origin !== origin) return route.abort();
            if (u.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><body>' });
            if (!path.startsWith(root + '/')) return route.abort();
            return route.fulfill({ path });
        });
        for (const [variant, active] of Object.entries({
            automatic: 'Unavailable', unguarded: 'Open', disconnected: 'Open', href: 'Open', 'disabled-control': 'Open', 'missing-source': 'Open',
            'disabled-ancestor': 'Open', 'aria-ancestor': 'Open', hidden: 'Other', inert: 'Other',
            none: 'Open', named: 'Other', autofocus: 'Other', invalid: 'Other',
        })) {
            await page.goto(origin);
            await page.evaluate(connect, variant);
            await page.keyboard.press('Tab');
            await page.keyboard.press(variant === 'invalid' ? 'ArrowUp' : 'ArrowDown');
            const result = await page.evaluate(() => window.inspectMenu());
            const diagnostics = variant === 'invalid' ? ['interaction-focus-target-invalid'] : [];
            assert.deepEqual(result, { open: true, active, diagnostics }, variant);
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => !window.inspectMenu().open, null, { timeout: 2000 });
            assert.equal((await page.evaluate(() => window.inspectMenu())).active, 'Open', variant);
        }
        assert.deepEqual(errors, []);
    } finally {
        await browser.close();
    }
});
