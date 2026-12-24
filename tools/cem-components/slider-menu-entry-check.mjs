// Reproduce a registered menu with an external launcher but no container
// when Enter is consumed. Insert the container and first button separately.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { handoffResponse } from './slider-menu-handoff.mjs';
import { entryResponses } from './slider-menu-entry-trace.mjs';

const output = resolve(process.argv[2]);
const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';
const markup = `<!doctype html><title>Deferred Theme container</title>
<cem-theme-switch interaction-scope>
  <button type="button" interaction-name="theme-trigger">Change theme</button>
  <section open="false" boundary="viewport" trigger-for="@theme-trigger">
    <aside part="popup"><cem-menu keynav="on" direction="column"></cem-menu></aside>
  </section>
</cem-theme-switch>
<button type="button">Outside</button>`;

async function connect() {
    const { CEM_POPUP_CAPABILITY: popup } = await import('/packages/cem-elements/dist/lib/popup-capability.js');
    const { CEM_COMPOSITE_MENU_CAPABILITY: menu } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    const host = document.querySelector('section'), panel = host.querySelector('aside');
    const menuHost = panel.querySelector('cem-menu');
    const events = [];
    const name = node => node?.matches('button') ? node.textContent : node?.localName;
    function record(type, target, details) {
        events.push({ type, at: performance.now(), active: name(document.activeElement), target: name(target),
            open: panel.matches(':popover-open'), box: !!menuHost.querySelector('[part=composite]'),
            button: !!menuHost.querySelector('button'), ...details });
    }
    window.traceMenuEntry = (type, surface, node, pending) => {
        if (surface === panel) record(type, node, { pending });
    };
    for (const type of ['keydown', 'click', 'beforetoggle', 'focusin', 'blur']) {
        document.addEventListener(type, e => record(type, e.target, { trusted: e.isTrusted, state: e.newState, key: e.key }), true);
    }
    menu.connected(menuHost);
    menu.rendered(menuHost);
    popup.connected(host);
    popup.rendered(host);
    window.fixture = { events, record, menuHost, panel };
}

async function run(browser, responses, arm, scenario) {
    const id = arm + '-' + scenario;
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    const row = { id, version: browser.version(), errors: [] };
    page.on('pageerror', error => row.errors.push(error.message));
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: markup });
        if (responses.has(url.pathname)) return route.fulfill(responses.get(url.pathname));
        const path = resolve(root, '.' + url.pathname);
        return path.startsWith(root + '/') ? route.fulfill({ path }) : route.abort();
    });
    const press = key => page.keyboard.press(key);
    const close = async () => {
        await press('Escape');
        await page.locator('aside').waitFor({ state: 'hidden', timeout: 2000 });
    };
    try {
        await page.goto(origin);
        await page.evaluate(connect);
        await press('Tab');
        await press('Enter');
        await page.waitForFunction(() => window.fixture.events.some(e => e.type === 'consumed'), null, { timeout: 2000 });
        if (scenario === 'dismiss') await close();
        await page.evaluate(async scenario => {
            const { menuHost, record } = window.fixture;
            if (scenario === 'blur') document.activeElement.blur();
            if (scenario === 'outside') document.querySelector('body > button').focus();
            record('before-container');
            const box = document.createElement('div');
            box.setAttribute('part', 'composite');
            box.setAttribute('aria-label', 'Theme');
            menuHost.append(box);
            await new Promise(requestAnimationFrame);
            record('before-button');
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = 'Light';
            box.append(button);
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            record('after-button');
        }, scenario);
        if (await page.locator('aside:popover-open').count()) await close();
        if (scenario === 'reopen') {
            await press('Enter');
            await page.waitForFunction(() => document.activeElement.textContent === 'Light', null, { timeout: 2000 });
            await close();
        }
        row.events = await page.evaluate(() => window.fixture.events);
        const events = row.events;
        const first = type => events.find(e => e.type === type);
        const expected = { blur: 'body', outside: 'Outside' }[scenario] ?? 'Change theme';
        assert.equal(first('requested').pending, true);
        assert.equal(first('lookup').target, 'cem-menu');
        assert.equal(first('resolved').target, undefined);
        assert.equal(first('consumed').box, false);
        assert.equal(first('consumed').pending, false);
        assert.equal(first('before-container').box, false);
        assert.equal(first('before-button').box, true);
        assert.equal(first('before-button').button, false);
        assert.equal(first('after-button').button, true);
        for (const type of ['before-container', 'before-button', 'after-button']) {
            assert.equal(first(type).active, expected);
            assert.equal(first(type).open, scenario !== 'dismiss');
        }
        const arrival = events.slice(events.indexOf(first('before-container')), events.indexOf(first('after-button')));
        assert.ok(arrival.every(e => !e.pending && !['focusin', 'lookup', 'resolved'].includes(e.type)));
        assert.ok(arrival.some(e => e.type === 'synchronized' && e.box && !e.button));
        if (scenario !== 'dismiss') assert.ok(arrival.some(e => e.type === 'synchronized' && e.target === 'Light'));
        assert.equal(events.filter(e => e.type === 'consumed').length, scenario === 'reopen' ? 2 : 1);
        assert.ok(events.every(e => e.trusted !== false));
        assert.equal(events.at(-1).open, false);
        assert.equal(events.at(-1).active, expected);
        if (scenario === 'reopen') assert.equal(events.filter(e => e.type === 'resolved').at(-1).target, 'Light');
    } catch (error) {
        row.errors.push(error.message);
        row.events ??= await page.evaluate(() => window.fixture?.events);
    } finally {
        await writeFile(resolve(output, id + '.json'), JSON.stringify(row, null, 2) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(id, row.events?.find(e => e.type === 'after-button')?.active, row.errors.join(' '));
    if (row.errors.length) process.exitCode = 1;
}

await mkdir(output);
const browser = await chromium.launch();
try {
    for (const arm of ['original', 'handoff']) {
        const responses = await entryResponses(arm === 'handoff' && await handoffResponse());
        for (const scenario of ['arrive', 'dismiss', 'blur', 'outside', 'reopen']) {
            await run(browser, responses, arm, scenario);
        }
    }
} finally {
    await browser.close();
}
