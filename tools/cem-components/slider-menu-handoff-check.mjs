// Hold the standalone menu empty until the browser has focused its fallback.
// Use real popup and menu capabilities, with and without the served candidate.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { handoffResponse, menuModule } from './slider-menu-handoff.mjs';

const output = resolve(process.argv[2]);
const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';
const candidate = await handoffResponse();
const markup = `<!doctype html><title>Standalone menu entry</title>
<cem-theme-switch>
  <section open="false" boundary="viewport">
    <div part="base"><button type="button">Change theme</button></div>
    <aside part="popup"><cem-menu keynav="on" direction="column">
      <div part="composite" aria-label="Theme"></div>
    </cem-menu></aside>
  </section>
</cem-theme-switch>
<button type="button">Outside</button>`;

async function connect() {
    const { CEM_POPUP_CAPABILITY: popup } = await import('/packages/cem-elements/dist/lib/popup-capability.js');
    const { CEM_COMPOSITE_MENU_CAPABILITY: menu } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    const host = document.querySelector('section'), panel = host.querySelector('aside');
    const box = panel.querySelector('[part=composite]');
    const name = node => node?.getAttribute('aria-label') ?? (node?.matches('button') ? node.textContent : node?.localName);
    const events = [];
    const record = (type, e) => events.push({ type, active: name(document.activeElement),
        target: name(e?.target), related: name(e?.relatedTarget), key: e?.key, state: e?.newState,
        trusted: e?.isTrusted, open: panel.matches(':popover-open'), tabindex: box.getAttribute('tabindex'),
        buttons: box.childElementCount });
    for (const type of ['focusin', 'blur', 'click', 'beforetoggle', 'keydown', 'keyup']) {
        document.addEventListener(type, e => record(type, e), true);
    }
    menu.connected(box.parentElement);
    menu.rendered(box.parentElement);
    popup.connected(host);
    popup.rendered(host);
    window.fixture = { events, record, box, panel };
}

async function run(browser, handoff, scenario) {
    const id = (handoff ? 'candidate-' : 'original-') + scenario;
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    const row = { id, version: browser.version(), errors: [] };
    page.on('pageerror', e => row.errors.push(e.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: markup });
        if (handoff && url.pathname === menuModule) return route.fulfill(candidate);
        const path = resolve(root, '.' + url.pathname);
        return path.startsWith(root + '/') ? route.fulfill({ path }) : route.abort();
    });
    const press = key => page.keyboard.press(key);
    async function open() {
        await press('Enter');
        await page.waitForFunction(() => document.activeElement === window.fixture.box &&
            window.fixture.panel.matches(':popover-open'), null, { timeout: 2000 });
    }
    try {
        await page.goto(origin);
        await page.evaluate(connect);
        await press('Tab');
        await open();
        if (scenario === 'dismiss' || scenario === 'reopen') {
            await press('Escape');
            await page.waitForFunction(() => !window.fixture.panel.matches(':popover-open') &&
                document.activeElement === document.querySelector('section button'), null, { timeout: 2000 });
            if (scenario === 'reopen') await open();
        }
        await page.evaluate(scenario => {
            const { box, record } = window.fixture;
            if (scenario === 'blur') box.blur();
            if (scenario === 'outside') document.querySelector('body > button').focus();
            record('before-arrival');
            for (const text of ['Disabled', 'Light', 'Dark']) {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = text;
                button.disabled = text === 'Disabled';
                box.append(button);
            }
        }, scenario);
        if (scenario === 'outside') await page.locator('aside').waitFor({ state: 'hidden', timeout: 2000 });
        await page.evaluate(async () => {
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            window.fixture.record('after-arrival');
        });
        if (await page.locator('aside:popover-open').count()) await press('Escape');
        await page.locator('aside').waitFor({ state: 'hidden', timeout: 2000 });
        row.events = await page.evaluate(() => window.fixture.events);
        const before = row.events.find(e => e.type === 'before-arrival');
        const after = row.events.find(e => e.type === 'after-arrival');
        const expected = { dismiss: 'Change theme', blur: 'body', outside: 'Outside' }[scenario];
        assert.equal(before.active, expected ?? 'Theme');
        assert.equal(before.open, scenario !== 'dismiss');
        assert.equal(before.buttons, 0);
        assert.equal(after.buttons, 3);
        assert.equal(after.open, !['dismiss', 'outside'].includes(scenario));
        assert.equal(after.active, expected ?? (handoff ? 'Light' : 'body'));
        const transfers = row.events.slice(row.events.indexOf(before), row.events.indexOf(after))
            .filter(e => e.type === 'focusin');
        assert.deepEqual(transfers.map(e => [e.target, e.tabindex]),
            handoff && !expected ? [['Light', '-1']] : []);
        if (after.open) assert.equal(after.tabindex, null);
        assert.equal(row.events.at(-1).active, expected ?? (handoff ? 'Change theme' : 'body'));
        assert.equal(row.events.filter(e => e.type === 'click').length, scenario === 'reopen' ? 2 : 1);
        assert.ok(row.events.every(e => e.trusted !== false));
    } catch (error) {
        row.errors.push(error.message);
        row.events ??= await page.evaluate(() => window.fixture?.events);
    } finally {
        await writeFile(resolve(output, id + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(id, row.events?.find(e => e.type === 'after-arrival')?.active, row.errors.join(' '));
    if (row.errors.length) process.exitCode = 1;
}

await mkdir(output);
const browser = await chromium.launch();
try {
    for (const scenario of ['arrive', 'dismiss', 'blur', 'outside', 'reopen']) {
        for (const handoff of [false, true]) await run(browser, handoff, scenario);
    }
} finally {
    await browser.close();
}
