// Browser observations only. Each activation starts in a fresh document.
// Compare the built modules with the Theme-only fixture or the standalone policy.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { handoffResponse } from './slider-menu-handoff.mjs';
import { entryResponses, sharedEntryResponses } from './slider-menu-entry-trace.mjs';
import { policyResponses } from './standalone-menu-entry-policy.mjs';
import { checkLifetime, interrupt, lifetimeProfiles } from './standalone-menu-entry-lifetime.mjs';
import { endpointOpening, endpointProfiles, exerciseEndpoints, prepareEndpoints } from './standalone-menu-endpoints.mjs';

const [directory, engine, arm, ...options] = process.argv.slice(2);
assert.ok(['chromium', 'firefox'].includes(engine) && ['runtime', 'fixture', 'policy', 'aria', 'shared'].includes(arm));
assert.ok(options.every(option => ['--targets', '--internal', '--lifetime', '--endpoints', '--projected'].includes(option)));
const projected = options.includes('--projected');
assert.ok(!projected || ['aria', 'shared'].includes(arm));
const endpoints = projected || options.includes('--endpoints');
assert.ok(!endpoints || (arm !== 'fixture' && !options.includes('--targets') && !options.includes('--lifetime')));
const policyArm = ['policy', 'aria', 'shared'].includes(arm);
const lifetime = options.includes('--lifetime');
assert.ok(!lifetime || (policyArm && !options.includes('--targets')));
const internal = options.includes('--internal');
const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';
const responses = arm === 'shared' ? await sharedEntryResponses() : policyArm ? await policyResponses(arm === 'aria') :
    arm === 'fixture' ? await entryResponses(await handoffResponse(), true) : new Map();
const launcher = '<button type="button" interaction-name="launcher">Open</button>';
const markup = `<!doctype html><title>Standalone menu entry</title>
<cem-theme-switch interaction-scope>
  ${internal ? '' : launcher}
  <section open="false" boundary="viewport"${internal ? '' : ' trigger-for="@launcher"'}>
    ${internal ? '<div part="base">' + launcher + '</div>' : ''}
    <aside part="popup"><cem-menu keynav="on" direction="column"></cem-menu></aside>
  </section>
  <button type="button" interaction-name="outside">Outside</button>
</cem-theme-switch>`;

async function connect({ timing, policy }) {
    const { CEM_POPUP_CAPABILITY: popup } = await import('/packages/cem-elements/dist/lib/popup-capability.js');
    const { CEM_COMPOSITE_MENU_CAPABILITY: menu } = await import('/packages/cem-elements/dist/lib/composite-menu-capability.js');
    const host = document.querySelector('section'), panel = host.querySelector('aside');
    const menuHost = panel.querySelector('cem-menu'), trigger = document.querySelector('button');
    const box = document.createElement('div');
    box.setAttribute('part', 'composite');
    box.setAttribute('aria-label', 'Options');
    const button = label => {
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = label;
        return item;
    };
    const first = button('First'), chosen = button('Chosen'), last = button('Last');
    chosen.setAttribute('interaction-name', 'chosen');
    if (policy === 'none' || policy === 'auto') host.setAttribute('focus-target', policy);
    if (policy === 'named' || policy === 'disabled') host.setAttribute('focus-target', '@chosen');
    if (policy === 'disabled') chosen.disabled = true;
    if (policy === 'outside') host.setAttribute('focus-target', '@outside');
    if (policy === 'typed') {
        chosen.id = 'choice';
        host.setAttribute('focus-target', chosen.id);
        host.setAttribute('data-cem-node-ref-focus-target', '');
    }
    if (policy === 'autofocus') chosen.autofocus = true;
    if (policy === 'none-autofocus') {
        host.setAttribute('focus-target', 'none');
        chosen.autofocus = true;
    }
    if (policy === 'named-autofocus') {
        host.setAttribute('focus-target', '@chosen');
        first.autofocus = true;
    }
    if (policy === 'typed-none') {
        chosen.id = 'none';
        host.setAttribute('focus-target', 'none');
        host.setAttribute('data-cem-node-ref-focus-target', '');
    }
    if (policy === 'early-target' || policy === 'early-autofocus') {
        const target = button('Early');
        target.setAttribute('interaction-name', 'early');
        panel.prepend(target);
        if (policy === 'early-autofocus') target.autofocus = true;
        else host.setAttribute('focus-target', '@early');
    }
    if (policy === 'aria-disabled') first.setAttribute('aria-disabled', 'true');
    if (policy === 'keynav-off') trigger.setAttribute('keynav', 'off');
    if (timing !== 'missing') menuHost.append(box);
    if (timing === 'ready') box.append(first, chosen, last);

    const events = [];
    const name = node => node === box ? 'Options' : node?.matches('button,a') ? node.textContent : node?.localName;
    function record(type, details = {}) {
        events.push({ type, at: performance.now(), active: name(document.activeElement),
            open: panel.matches(':popover-open'), expanded: trigger.getAttribute('aria-expanded'),
            box: box.isConnected, count: box.childElementCount, ...details });
    }
    window.traceMenuEntry = (type, surface, node, pending) => {
        if (surface === panel) record(type, { target: name(node), pending });
    };
    for (const type of ['keydown', 'keyup', 'click', 'beforetoggle', 'blur', 'focusin', 'cem-interaction-error']) {
        window.addEventListener(type, e => record(type, { key: e.key, target: name(e.target),
            trusted: e.isTrusted, prevented: e.defaultPrevented, state: e.newState,
            detail: type === 'click' ? e.detail : e.detail?.code }), !['keydown', 'keyup'].includes(type));
    }
    const settle = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    menu.connected(menuHost);
    menu.rendered(menuHost);
    popup.connected(host);
    popup.rendered(host);
    await settle();
    window.review = { events, record, settle, menu, host, menuHost, panel, trigger, first, chosen, last, box, async arrive() {
        await settle();
        record('opened');
        if (timing === 'missing') {
            menuHost.append(box);
            await settle();
            record('container');
        }
        if (timing !== 'ready') {
            if (policy === 'group') {
                const disabled = button('Disabled');
                disabled.disabled = true;
                box.append(disabled);
                await settle();
                record('disabled');
                box.append(first, chosen, disabled.cloneNode(true));
            } else box.append(first);
            await settle();
            record('first');
            if (policy === 'group') box.append(last);
            else box.append(chosen, last);
            await settle();
        }
        record('complete');
    } };
}

const inputs = ['Enter', 'Space', 'ArrowDown', 'ArrowUp', 'mouse'];
if (engine === 'chromium') inputs.push('touch');
const profiles = endpoints ? endpointProfiles(engine, arm, projected) : lifetime ? lifetimeProfiles : options.includes('--targets') ? [
    ...(policyArm ? ['empty', 'missing'].flatMap(timing =>
        ['group', 'early-autofocus'].map(policy => ({ timing, policy, inputs }))) : []),
    ...['none-autofocus', 'named-autofocus', 'typed-none'].map(policy => ({ timing: 'ready', policy, inputs })),
    ...['empty', 'missing'].map(timing => ({ timing, policy: 'early-target', inputs })),
] : [
    ...['ready', 'empty', 'missing'].flatMap(timing =>
        ['default', 'none', 'named'].map(policy => ({ timing, policy, inputs }))),
    ...['auto', 'typed', 'outside', 'disabled', 'autofocus', 'aria-disabled'].map(policy =>
        ({ timing: 'ready', policy, inputs: ['Enter', 'ArrowUp', 'mouse'] })),
    { timing: 'missing', policy: 'typed', inputs: ['Enter', 'ArrowUp'] },
    { timing: 'ready', policy: 'keynav-off', inputs: ['ArrowDown', 'ArrowUp'] },
    { timing: 'ready', policy: 'default', inputs: ['ArrowLeft', 'ArrowRight'] },
];

await mkdir(directory);
const browser = await ({ chromium, firefox })[engine].launch();
try {
    for (const touch of engine === 'chromium' ? [false, true] : [false]) {
        const page = await browser.newPage({ hasTouch: touch, viewport: { width: 320, height: 900 } });
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return route.abort();
            if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: markup });
            if (responses.has(url.pathname)) return route.fulfill(responses.get(url.pathname));
            const path = resolve(root, '.' + url.pathname);
            return path.startsWith(root + '/') ? route.fulfill({ path }) : route.abort();
        });
        for (const { timing, policy, inputs } of profiles) for (const input of inputs) {
            if ((input === 'touch') !== touch) continue;
            const id = [timing, policy, input].join('-');
            const row = { id, engine, version: browser.version(), arm, internal, timing, policy, input, errors: [] };
            const onError = e => row.errors.push(e.message);
            page.on('pageerror', onError);
            try {
                await page.goto(origin);
                await page.evaluate(connect, { timing, policy: lifetime || endpoints ? 'default' : policy });
                if (endpoints) await page.evaluate(prepareEndpoints, { policy, projected });
                const launcher = page.locator('[interaction-name=launcher]');
                const opening = endpoints ? endpointOpening(policy, input) : input;
                if (opening === 'mouse') await launcher.click();
                else if (opening === 'touch') await launcher.tap();
                else {
                    await page.keyboard.press('Tab');
                    if (opening !== 'hover') await page.keyboard.press(opening);
                }
                if (endpoints) await exerciseEndpoints(page, row);
                else if (lifetime) await interrupt(page, policy, launcher);
                else await page.evaluate(() => window.review.arrive());
                if (await page.locator('aside:popover-open').count()) await page.keyboard.press('Escape');
                row.events = await page.evaluate(async () => {
                    await window.review.settle();
                    window.review.record('end');
                    return window.review.events;
                });
                if (lifetime) checkLifetime(row);
            } catch (error) {
                row.errors.push(error.message);
                row.events = await page.evaluate(() => window.review?.events);
            }
            page.off('pageerror', onError);
            await writeFile(resolve(directory, id + '.json'), JSON.stringify(row) + '\n', { flag: 'wx' });
            console.log(id, row.events?.find(e => e.type === 'complete')?.active, row.errors.length);
            if (row.errors.length) process.exitCode = 1;
        }
        await page.close();
    }
} finally {
    await browser.close();
}
