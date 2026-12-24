// Exercise the shared runtime or historical policy fixture through the public XHTML
// loader. No direct capability connections or focus calls in this fixture.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';
import { policyResponses } from './standalone-menu-entry-policy.mjs';
import { sharedEntryResponses } from './slider-menu-entry-trace.mjs';
import { compiledCases } from './standalone-menu-compiled-cases.mjs';

const [directory, engine, arm = 'aria', option] = process.argv.slice(2);
assert.ok(['runtime', 'aria', 'links', 'shared'].includes(arm));
assert.ok(option === undefined || option === '--links');
const includeLinks = option === '--links';
assert.ok(!['links', 'shared'].includes(arm) || includeLinks);
assert.ok(['chromium', 'firefox'].includes(engine));
const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';
const url = origin + '/packages/cem-components/playgrounds/compiled-menu.html';
const imports = await readFile(resolve(root, 'packages/cem-components/playgrounds/importmap.source.json'), 'utf8');
const responses = arm === 'shared' ? await sharedEntryResponses() : arm === 'runtime' ? new Map() : await policyResponses(true, { disabledLinks: arm === 'links' });
const capabilities = { 'cem-dropdown': 'popup', 'cem-menu': 'composite-menu', 'cem-menu-item': 'action-control' };
const declarations = Object.entries(capabilities).map(([tag, capability]) =>
    `<cem-element tag="${tag}" capability="${capability}" src="@epa-wg/cem-components/components/${tag}/${tag}.xhtml#${tag}"></cem-element>`).join('\n');
const attributes = {
    button: 'host-command="choose"',
    explicit: 'host-command="choose" aria-disabled="false"',
    aria: 'host-command="choose" aria-disabled="true"',
    native: 'host-command="choose" disabled',
    link: 'href="#destination"',
    unavailable: 'href="#destination" disabled',
};

function markup({ items, internal, density }) {
    const labels = ['First', 'Middle', 'Last'];
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Compiled standalone menu</title>
<script type="importmap">${imports}</script>
<link rel="stylesheet" href="../../cem-theme/dist/lib/css/cem-combined.css">
<script type="module">
    import { installCemElementRuntime, bindCemHostCommands } from '@epa-wg/cem-elements';
    window.runtime = installCemElementRuntime(window);
    bindCemHostCommands(document.querySelector('main'), {
        commands: { choose: request => window.logMenu('command', { command: request.command }) },
        current: () => true, report: error => window.logMenu('error', { error: String(error) }),
    });
</script></head>
<body class="cem-theme-light" keynav>${declarations}
<main interaction-scope data-cem-density="${density}">
    ${internal ? '' : '<button type="button" interaction-name="launcher">Open</button>'}
    <cem-dropdown label="Open" open="false"${internal ? '' : ' trigger-for="@launcher"'}>
        <cem-menu direction="column" aria-label="Options">
            ${items.map((type, i) => `<cem-menu-item label="${labels[i]}" ${attributes[type]}></cem-menu-item>`).join('\n')}
        </cem-menu>
    </cem-dropdown>
</main></body></html>`;
}

function observe() {
    const events = [], clicks = [];
    const label = node => node?.matches?.('[part~=composite]') ? 'Options' :
        node?.matches?.('button,a') ? node.textContent.trim() : node?.localName;
    const log = (type, details = {}) => events.push({ type, at: performance.now(), active: label(document.activeElement),
        open: !!document.querySelector('aside:popover-open'), ...details });
    window.logMenu = log;
    window.traceMenuEntry = (type, panel, node, pending) => log(type, {
        target: label(node), pending,
        // Sample the actual group at the transfer boundary, before later
        // projection can change the last item in the menu.
        group: ['delivering', 'cancelled'].includes(type) ? controls().filter(item =>
            !item.matches(':disabled') && !item.closest('[hidden],[inert]') &&
            item.getClientRects().length && getComputedStyle(item).visibility === 'visible').map(label) : undefined,
    });
    for (const type of ['focusin', 'blur', 'beforetoggle', 'keydown', 'click', 'cem-popup-dismiss', 'cem-interaction-error']) {
        window.addEventListener(type, event => {
            log(type, { target: label(event.target), trusted: event.isTrusted, prevented: event.defaultPrevented,
                state: event.newState, key: event.key, code: event.detail?.code });
            if (type === 'click') clicks.push(event);
        }, type !== 'keydown');
    }
    const controls = () => [...document.querySelectorAll('cem-menu-item > [part~=control]')];
    const watch = new WeakSet();
    const track = () => {
        for (const control of controls()) if (!watch.has(control)) {
            watch.add(control);
            control.addEventListener('click', () => log('item-click', { target: label(control) }));
        }
    };
    new MutationObserver(track).observe(document, { subtree: true, childList: true });
    window.sampleMenu = async phase => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const hosts = [...document.querySelectorAll('cem-dropdown,cem-menu,cem-menu-item')];
        const trigger = document.querySelector('main > button, [part=base] > button');
        const box = document.querySelector('cem-menu > [part~=composite]');
        log(phase, {
            hash: location.hash, expanded: trigger?.getAttribute('aria-expanded'),
            role: box?.getAttribute('role'), tabindex: box?.getAttribute('tabindex'),
            diagnostics: hosts.flatMap(host => window.runtime.diagnosticsFor(host).map(d => ({
                label: host.getAttribute('label'), code: d.code, message: d.message,
            }))),
            items: controls().map(node => ({
                label: label(node), tag: node.localName, role: node.getAttribute('role'),
                href: node.getAttribute('href'), tabindex: node.getAttribute('tabindex'),
                disabled: node.matches(':disabled'), aria: node.getAttribute('aria-disabled'),
                hostDisabled: node.parentElement.hasAttribute('disabled'),
                hostAria: node.parentElement.getAttribute('aria-disabled'),
                height: node.getBoundingClientRect().height,
                rowHeight: getComputedStyle(node).getPropertyValue('--cem-menu-row-height').trim(),
            })),
        });
    };
    window.readMenu = () => ({ events, clicks: clicks.map(e => ({ target: label(e.target),
        trusted: e.isTrusted, prevented: e.defaultPrevented })) });
}

async function collect(browser, profile) {
    const { id, items, delayed, internal, touch } = profile;
    const row = { ...profile, arm, engine, version: browser.version(), resources: [], modules: [], errors: [] };
    const page = await browser.newPage({ viewport: { width: 320, height: 900 }, hasTouch: touch });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => row.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') row.errors.push(m.text()); });
    page.on('requestfailed', r => row.errors.push([r.url(), r.failure()]));
    await page.addInitScript(observe);
    let release;
    const gate = new Promise(done => { release = done; });
    await page.route('**/*', async route => {
        const u = new URL(route.request().url());
        const path = resolve(root, '.' + u.pathname);
        if (u.origin !== origin || !path.startsWith(root + '/')) return route.abort();
        if (u.href === url) return route.fulfill({ contentType: 'text/html', body: markup(profile) });
        if (responses.has(u.pathname)) {
            row.modules.push(u.pathname);
            return route.fulfill(responses.get(u.pathname));
        }
        if (/\.(xhtml|wasm)$/.test(path)) row.resources.push(u.pathname);
        if (delayed && path.endsWith('/cem-menu-item.xhtml')) {
            row.held = true;
            await gate;
        }
        return route.fulfill({ path });
    });
    const sample = phase => page.evaluate(phase => window.sampleMenu(phase), phase);
    const press = key => page.keyboard.press(key);
    const trigger = page.locator(internal ? 'cem-dropdown > [part~=base] > button' : 'main > button');
    const ready = async () => {
        await page.waitForFunction(count => document.querySelectorAll('cem-menu-item > [role=menuitem]').length === count, items.length);
        await page.evaluate(async () => {
            for (const node of document.querySelectorAll('cem-dropdown,cem-menu,cem-menu-item'))
                await window.runtime.whenRenderSettled(node);
        });
    };
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.locator('cem-menu > [part~=composite][role=menu]').waitFor({ state: 'attached' });
        await trigger.waitFor();
        if (!delayed) await ready();
        await press('Tab');
        for (const [opening, move, activation] of profile.attempts) {
            await sample('before');
            if (opening === 'mouse') await trigger.click();
            else if (opening === 'touch') await trigger.tap();
            else await press(opening);
            await sample('opened');
            if (delayed) {
                release();
                await ready();
            }
            await sample('entered');
            if (move) await press(move);
            await sample('target');
            if (activation === 'mouse' || activation === 'touch') {
                const point = await page.evaluate(() => {
                    const node = document.activeElement;
                    if (!node.matches('cem-menu-item > [part~=control]')) return;
                    const rect = node.getBoundingClientRect();
                    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
                    const hit = document.elementFromPoint(x, y) === node;
                    window.logMenu('hit', { x, y, hit });
                    return hit ? { x, y } : null;
                });
                if (point && activation === 'mouse') await page.mouse.click(point.x, point.y);
                if (point && activation === 'touch') await page.touchscreen.tap(point.x, point.y);
            } else if (activation) await press(activation);
            await sample('activated');
            if (await page.locator('aside:popover-open').count()) await press('Escape');
            await sample('end');
        }
    } catch (error) {
        row.errors.push(error.message);
        row.html = await page.locator('main').evaluate(node => node.outerHTML).catch(() => null);
    } finally {
        release();
        Object.assign(row, await page.evaluate(() => window.readMenu()));
        await writeFile(resolve(directory, id + '.json'), JSON.stringify(row) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(id, row.events.find(e => e.type === 'entered')?.active, row.errors);
    if (row.errors.length) process.exitCode = 1;
}

await mkdir(directory);
const browser = await ({ chromium, firefox })[engine].launch();
try {
    for (const profile of compiledCases(engine, includeLinks)) await collect(browser, profile);
} finally {
    await browser.close();
}
