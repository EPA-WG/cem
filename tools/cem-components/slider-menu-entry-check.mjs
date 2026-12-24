// Reproduce a registered menu with an external launcher but no container
// when Enter is consumed. Insert the container and first button separately.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { handoffResponse } from './slider-menu-handoff.mjs';
import { entryResponses } from './slider-menu-entry-trace.mjs';

const output = resolve(process.argv[2]);
const defer = process.argv.includes('--defer-entry');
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
    const host = document.querySelector('section'), menuHost = host.querySelector('cem-menu');
    const events = [];
    const name = node => node?.matches('button') ? node.textContent : node?.localName;
    function record(type, target, details) {
        const panel = host.querySelector('aside'), menuHost = panel.querySelector('cem-menu');
        events.push({ type, at: performance.now(), active: name(document.activeElement), target: name(target),
            open: panel.matches(':popover-open'), box: !!menuHost?.querySelector('[part=composite]'),
            button: !!menuHost?.querySelector('button'), ...details });
    }
    window.traceMenuEntry = (type, surface, node, pending) => {
        if (surface?.matches('aside')) record(type, node, { pending });
    };
    for (const type of ['keydown', 'click', 'beforetoggle', 'focusin', 'blur']) {
        document.addEventListener(type, e => record(type, e.target, { trusted: e.isTrusted, state: e.newState, key: e.key }), true);
    }
    menu.connected(menuHost);
    menu.rendered(menuHost);
    popup.connected(host);
    popup.rendered(host);
    window.fixture = { events, record, menuHost, menu };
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
        // beforetoggle can be the final event when focus stays put. Read
        // the native open state after dismissal instead of inferring it.
        await page.evaluate(() => window.fixture.record('closed'));
    };
    try {
        await page.goto(origin);
        await page.evaluate(connect);
        await press('Tab');
        if (scenario === 'pointer') await page.locator('[interaction-name]').click();
        else await press('Enter');
        await page.waitForFunction(() => window.fixture.events.some(e => e.type === 'consumed'), null, { timeout: 2000 });
        const check = arm === 'deferred' ? checkDeferred : checkOriginal;
        await check(page, scenario, press, close, row);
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

async function checkOriginal(page, scenario, press, close, row) {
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
}

async function checkDeferred(page, scenario, press, close, row) {
    const reopen = scenario === 'reopen' || scenario === 'reopen-pointer';
    if (scenario === 'dismiss' || reopen) await close();
    if (reopen) {
        if (scenario === 'reopen-pointer') await page.locator('[interaction-name]').click();
        else await press('Enter');
        await page.waitForFunction(() => window.fixture.events.filter(e => e.type === 'consumed').length === 2,
            null, { timeout: 2000 });
    }
    await page.evaluate(async scenario => {
        const { menu, record } = window.fixture;
        const trigger = document.querySelector('[interaction-name]');
        const panel = document.querySelector('aside');
        let host = panel.querySelector('cem-menu');
        if (scenario === 'blur' || scenario === 'refocus') trigger.blur();
        if (scenario === 'refocus') trigger.focus();
        if (scenario === 'outside') document.querySelector('body > button').focus();
        if (scenario === 'replace-trigger') {
            const replacement = document.createElement('button');
            replacement.setAttribute('interaction-name', 'theme-trigger');
            replacement.textContent = 'Replacement';
            trigger.replaceWith(replacement);
            replacement.focus();
        }
        if (scenario === 'replace-panel') {
            const replacement = document.createElement('aside');
            replacement.setAttribute('part', 'popup');
            panel.replaceWith(replacement);
            replacement.append(host);
        }
        if (scenario === 'replace-menu') {
            const replacement = host.cloneNode(false);
            menu.disconnected(host);
            host.replaceWith(replacement);
            host = replacement;
            menu.connected(host);
            menu.rendered(host);
        }
        record('before-container');
        let box = document.createElement('div');
        box.setAttribute('part', 'composite');
        box.setAttribute('aria-label', 'Theme');
        host.append(box);
        await new Promise(requestAnimationFrame);
        if (scenario === 'replace-box') {
            const replacement = box.cloneNode(false);
            box.replaceWith(replacement);
            box = replacement;
        }
        const disabled = document.createElement('button');
        disabled.disabled = true;
        disabled.textContent = 'Disabled';
        box.append(disabled);
        await new Promise(requestAnimationFrame);
        record('before-button');
        const first = document.createElement('button');
        first.textContent = 'Light';
        const last = document.createElement('button');
        last.textContent = 'Dark';
        box.append(first, last);
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        record('after-button');
    }, scenario);
    if (await page.locator('aside:popover-open').count()) await close();
    row.events = await page.evaluate(() => window.fixture.events);
    const events = row.events;
    const all = type => events.filter(e => e.type === type);
    const deliver = ['arrive', 'reopen'].includes(scenario);
    const launches = reopen ? 2 : 1;
    const expected = { blur: 'body', outside: 'Outside', 'replace-trigger': 'Replacement' }[scenario] ?? 'Change theme';
    assert.ok(events.every(e => e.trusted !== false));
    assert.equal(all('click').length, launches);
    assert.equal(all('consumed').length, launches);
    assert.ok(all('consumed').every(e => !e.box && !e.pending));
    assert.ok(all('closed').every(e => !e.open));
    assert.ok(all('deferred').every(e => !e.box && e.open && e.active === 'Change theme'));
    assert.equal(all('deferred').length, launches - Number(scenario.endsWith('pointer')));
    assert.equal(all('cancelled').length, ['arrive', 'pointer'].includes(scenario) ? 0 : 1);
    if (reopen) assert.ok(events.indexOf(all('cancelled')[0]) < events.indexOf(all('requested')[1]));
    assert.deepEqual(all('delivering').map(e => [e.active, e.target, e.open]), deliver ? [['Change theme', 'Light', true]] : []);
    assert.equal(all('before-button')[0].active, expected);
    assert.ok(all('before-button')[0].box && all('before-button')[0].button);
    assert.equal(all('synchronized').some(e => e.target === 'Disabled'), false);
    assert.equal(all('after-button')[0].active, deliver ? 'Light' : expected);
    assert.deepEqual(all('focusin').filter(e => ['Light', 'Dark', 'Disabled', 'div'].includes(e.target))
        .map(e => e.target), deliver ? ['Light'] : []);
    assert.equal(events.at(-1).open, false);
    assert.equal(events.at(-1).active, expected);
}

await mkdir(output);
const browser = await chromium.launch();
try {
    for (const arm of defer ? ['deferred'] : ['original', 'handoff']) {
        const responses = await entryResponses(arm !== 'original' && await handoffResponse(), defer);
        const scenarios = ['arrive', 'dismiss', 'blur', 'outside', 'reopen'];
        if (defer) scenarios.push('refocus', 'replace-trigger', 'replace-panel', 'replace-menu', 'replace-box', 'pointer', 'reopen-pointer');
        for (const scenario of scenarios) {
            await run(browser, responses, arm, scenario);
        }
    }
} finally {
    await browser.close();
}
