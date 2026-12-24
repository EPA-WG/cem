// Minimal compiled XHTML fixture. Only the page-owned arm removes the
// declaration from the button response. Never patch the registry or focus.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox } from 'playwright';

const [directory, engine, option] = process.argv.slice(2);
assert.ok(['chromium', 'firefox'].includes(engine));
assert.ok(!option || option === '--sample');
const root = resolve(import.meta.dirname, '../..');
const origin = 'http://127.0.0.1';
const url = origin + '/packages/cem-components/playgrounds/icon-owner.html';
const imports = await readFile(resolve(root, 'packages/cem-components/playgrounds/importmap.source.json'), 'utf8');
const path = '/packages/cem-components/src/components/cem-icon-button/cem-icon-button.xhtml';
const original = await readFile(root + path, 'utf8');
const nested = '{cem-element @tag=cem-icon @src="../cem-icon/cem-icon.xhtml#cem-icon"}';
assert.equal(original.split(nested).length, 2);
const stripped = original.replace(nested, '');
const icon = '@epa-wg/cem-components/components/cem-icon/cem-icon.xhtml#cem-icon';
const controls = {
    link: '<cem-icon-button href="./index.html" image="⌂" variant="contextual" aria-label="Component playground"><template>Playground</template></cem-icon-button>',
    button: '<cem-icon-button image="◐" variant="contextual" aria-label="Change theme"></cem-icon-button>',
};
function markup(arm, layout) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="text-scale" content="scale">
<title>Icon declaration ownership</title>
<script type="importmap">${imports}</script>
<link rel="stylesheet" href="../../cem-theme/dist/lib/css/cem-combined.css">
<link rel="stylesheet" href="../dist/styles.css">
<style>body { font-family: system-ui, sans-serif; } nav { display: flex; align-items: center; gap: var(--cem-gap-related); }</style>
<script type="module">
    import { installCemElementRuntime } from '@epa-wg/cem-elements';
    window.runtime = installCemElementRuntime(window);
</script></head><body class="cem-theme-light" data-cem-density="super-compact" data-cem-spacing="normal">
${arm === 'nested' ? '' : `<cem-element tag="cem-icon" src="${icon}"></cem-element>`}
<cem-element tag="cem-icon-button" src="@epa-wg/cem-components/components/cem-icon-button/cem-icon-button.xhtml#cem-icon-button"></cem-element>
<nav>${layout.map(name => controls[name]).join('\n')}</nav>
<button type="button">After controls</button>
</body></html>`;
}

function observe() {
    const events = [];
    const ids = new WeakMap();
    let counter = 0;
    const id = node => {
        if (!node) return null;
        if (!ids.has(node)) ids.set(node, ++counter);
        return ids.get(node);
    };
    const name = node => node?.matches('nav a') ? 'link' : node?.matches('nav button') ? 'button' :
        node?.matches('body > button') ? 'after' : node?.localName;
    const hosts = () => [...document.querySelectorAll('nav > cem-icon-button')];
    const control = host => host.querySelector(':scope > [part~=control]');
    const glyph = node => node?.querySelector('[part~=glyph]');
    const log = (type, fields) => events.push({ type, at: performance.now(), ...fields });
    customElements.whenDefined('cem-icon').then(() => log('defined'));
    let resolveFirst;
    window.firstControl = new Promise(resolve => { resolveFirst = resolve; });
    const seen = new WeakSet();
    new MutationObserver(() => {
        for (const host of hosts()) {
            const node = control(host);
            if (!node) continue;
            if (!seen.has(node)) {
                seen.add(node);
                log('control', { name: name(node), id: id(node) });
                if (host === host.parentElement.firstElementChild) resolveFirst();
            }
            const image = glyph(node);
            if (image && !seen.has(image)) {
                seen.add(image);
                log('glyph', { name: name(node), id: id(image) });
            }
        }
    }).observe(document, { childList: true, subtree: true });
    function describe(node) {
        if (!node) return null;
        const { x, y, width, height } = node.getBoundingClientRect();
        const image = glyph(node);
        const css = getComputedStyle(node);
        return { name: name(node), id: id(node), label: node.getAttribute('aria-label'),
            width, height, minHeight: css.minHeight, zone: css.getPropertyValue('--cem-coupling-zone-min').trim(),
            text: node.textContent.trim(), glyph: image?.textContent, glyphId: id(image),
            glyphVisible: !!image?.getBoundingClientRect().width && !!image.getBoundingClientRect().height,
            hit: !!width && !!height && node.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
            visible: node.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
            focused: node.matches(':focus-visible') };
    }
    for (const type of ['focusin', 'keydown', 'click']) document.addEventListener(type, event => {
        log(type, { target: name(event.target), trusted: event.isTrusted, key: event.key, shift: event.shiftKey,
            ...(type === 'focusin' && { control: describe(event.target) }) });
    }, true);
    window.readIcons = () => events;
    window.sampleIcons = phase => {
        const declarations = [...document.querySelectorAll('cem-element[tag="cem-icon"]')];
        const details = node => window.runtime.diagnosticsFor(node).map(d => [d.severity, d.code]);
        log(phase, { active: name(document.activeElement), density: document.body.dataset.cemDensity,
            controls: hosts().map(host => describe(control(host))),
            declarations: declarations.map(node => ({ id: id(node), src: node.getAttribute('src'),
                owner: node.parentElement === document.body ? 'page' : name(control(node.parentElement)),
                diagnostics: details(node) })),
            diagnostics: [...document.querySelectorAll('cem-icon-button, cem-icon, cem-element[tag="cem-icon-button"]')].flatMap(details) });
    };
}

async function run(browser, arm, layout, iteration) {
    const id = [layout.join('-'), iteration, arm].join('-');
    const row = { id, engine, version: browser.version(), arm, layout, iteration, resources: [], errors: [] };
    const page = await browser.newPage({ viewport: { width: 320, height: 900 } });
    page.on('pageerror', error => row.errors.push(error.message));
    page.on('requestfailed', r => row.errors.push([r.url(), r.failure()]));
    await page.addInitScript(observe);
    await page.route('**/*', route => {
        const u = new URL(route.request().url());
        const file = resolve(root, '.' + u.pathname);
        if (u.origin !== origin || !file.startsWith(root + '/')) return route.abort();
        if (u.href === url) return route.fulfill({ contentType: 'text/html', body: markup(arm, layout) });
        if (file.endsWith('.xhtml')) row.resources.push(u.pathname);
        if (u.pathname === path) return route.fulfill({ contentType: 'application/xhtml+xml',
            body: arm === 'page' ? stripped : original });
        return route.fulfill({ path: file });
    });
    const press = key => page.keyboard.press(key);
    const sample = phase => page.evaluate(phase => window.sampleIcons(phase), phase);
    try {
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => window.firstControl.then(() => true), null, { timeout: 8000 });
        for (const _ of layout) await press('Tab');
        await sample('entry');
        await page.waitForFunction(count =>
            document.querySelectorAll('nav [part~=control] [part~=glyph]').length === count, layout.length,
            { timeout: 8000 });
        await page.evaluate(async () => {
            const all = selector => [...document.querySelectorAll(selector)];
            await Promise.all(all('cem-element').map(node => window.runtime.whenDeclarationSettled(node)));
            await Promise.all(all('cem-icon-button, cem-icon').map(node => window.runtime.whenRenderSettled(node)));
            window.iconClass = customElements.get('cem-icon');
            window.sampleIcons('settled');
        });
        // Reach the trailing native button without assigning focus. A second
        // control might still have been absent during the first two Tabs.
        if (!await page.evaluate(() => document.activeElement.matches('body > button'))) await press('Tab');
        await sample('boundary');
        for (const _ of layout) await press('Shift+Tab');
        await sample('reverse');
        // Independently challenge the live registration after the measurements.
        row.beforeChallenge = row.resources.length;
        row.sameClass = await page.evaluate(async src => {
            const duplicate = document.createElement('cem-element');
            duplicate.setAttribute('tag', 'cem-icon');
            duplicate.setAttribute('src', src);
            document.body.append(duplicate);
            await window.runtime.whenDeclarationSettled(duplicate);
            window.sampleIcons('challenged');
            duplicate.remove();
            return !!window.iconClass && window.iconClass === customElements.get('cem-icon');
        }, icon);
        for (const _ of layout) await press('Tab');
        await sample('forward');
    } catch (error) {
        row.errors.push(error.message);
    } finally {
        row.events = await page.evaluate(() => window.readIcons());
        await writeFile(resolve(directory, id + '.json'), JSON.stringify(row) + '\n', { flag: 'wx' });
        await page.close();
    }
    console.log(id, row.events.find(e => e.type === 'settled')?.declarations.map(d => [d.owner, d.diagnostics.length]), row.errors);
    if (row.errors.length) process.exitCode = 1;
}

await mkdir(directory);
const browser = await ({ chromium, firefox })[engine].launch();
try {
    for (const layout of [['link', 'button'], ['button', 'link'], ['link'], ['button']]) {
        for (let i = 1; i <= (option ? 1 : 3); i++) {
            const arms = ['nested', 'page', 'both'];
            for (let j = 0; j < arms.length; j++) await run(browser, arms[(i + j - 1) % arms.length], layout, i);
        }
    }
} finally {
    await browser.close();
}
