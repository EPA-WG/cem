import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';

// Separate settled-geometry diagnosis. Never replaces the raw input matrix.
const root = resolve(import.meta.dirname, '../..');
const baseline = process.argv[2] ?? '67653d04';
const html = 'packages/cem-components/playgrounds/cem-icon-button.html';
const css = 'packages/cem-components/demo.css';
const originals = new Map([html, css].map(file => [file, execFileSync('git', ['show', `${baseline}:${file}`], { cwd: root })]));
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.css': 'text/css', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file)); }
    catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const cases = [
    { browser: 'chromium', width: 1280, density: 'super-compact', hasTouch: false, group: 'direction' },
    { browser: 'chromium', width: 320, density: 'super-compact', hasTouch: false, group: 'direction' },
    { browser: 'chromium', width: 320, density: 'normal', hasTouch: false, group: 'image source' },
    { browser: 'firefox', width: 320, density: 'normal', hasTouch: true, group: 'image source' },
];
await mkdir(resolve(root, 'dist/reports'), { recursive: true });
const rows = [];
const snapshot = page => page.locator('main .preview cem-icon-button').first().evaluate(host => {
    const button = host.querySelector('button'), icon = host.querySelector('cem-icon'), r = button.getBoundingClientRect();
    const boundary = document.querySelector('cem-gallery-page > [part=content]');
    const attrs = node => Object.fromEntries(['direction', 'image', 'label'].map(name => [name, node?.getAttribute(name)]));
    return { density: boundary.getAttribute('data-cem-density'), zone: getComputedStyle(button).getPropertyValue('--cem-coupling-zone-min').trim(), host: attrs(host), icon: attrs(icon), width: r.width, height: r.height, text: button.textContent,
        layout: getComputedStyle(button).flexDirection };
});
const settled = page => page.evaluate(async () => {
    const runtime = window.cemPlaygroundRuntime;
    for (let round = 0; round < 3; round++) {
        await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => runtime.whenRenderSettled(node.parentElement)));
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
});
try {
    for (const test of cases) {
        const browser = await ({ chromium, firefox }[test.browser]).launch();
        try {
            for (const mode of ['baseline', 'final']) {
                const context = await browser.newContext({ hasTouch: test.hasTouch, viewport: { width: test.width, height: 900 } });
                await context.route('**/*', async route => {
                    const url = new URL(route.request().url());
                    if (url.origin !== origin) { await route.abort(); return; }
                    const file = url.pathname.slice(1);
                    if (mode === 'baseline' && originals.has(file)) await route.fulfill({ body: originals.get(file), contentType: mime[extname(file)] });
                    else await route.continue();
                });
                const page = await context.newPage();
                await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
                await page.goto(`${origin}/${html}`); await page.waitForLoadState('networkidle');
                await page.locator('main .preview cem-icon-button button').waitFor();
                // Match the established runner's initial module/render preparation.
                await page.locator('cem-gallery-page').evaluate(async node => {
                    node.setAttribute('data-cem-density', 'normal');
                    await window.cemPlaygroundRuntime.whenRenderSettled(node);
                });
                await page.evaluate(async () => {
                    const runtime = window.cemPlaygroundRuntime;
                    for (let round = 0; round < 3; round++) {
                        await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => runtime.whenRenderSettled(node.parentElement)));
                        await new Promise(done => setTimeout(done, 100));
                    }
                    await document.fonts.ready;
                });
                await page.locator('cem-gallery-page > [part=content]').evaluate((node, density) => {
                    node.setAttribute('data-theme', 'cem-theme-light'); node.setAttribute('data-cem-density', density);
                }, test.density);
                // Programmatic fill isolates geometry; this is not pointer-edit acceptance.
                await page.locator('main .properties').getByRole('textbox', { name: 'label', exact: true }).fill('Pointer command');
                await page.keyboard.press('Tab'); await settled(page);
                const radios = page.getByRole('radiogroup', { name: test.group, exact: true }).locator('input[type=radio]');
                const states = [{ state: 'initial', settled: await snapshot(page) }];
                rows.push({ ...test, mode, states });
                await writeFile(resolve(root, 'dist/reports/command-gap-transition-diagnostic.partial.json'), JSON.stringify({ baseline, rows }, null, 2) + '\n');
                assert.equal(states[0].settled.density, test.density, 'Initial content density must be calibrated');
                if (test.density === 'super-compact') assert.equal(states[0].settled.zone, '0px');
                for (const [index, state] of [[1, 'changed'], [0, 'restored']]) {
                    await radios.nth(index)[test.hasTouch ? 'tap' : 'click']();
                    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                    const immediate = await snapshot(page); await settled(page);
                    states.push({ state, immediate, settled: await snapshot(page) });
                }
                await context.close();
            }
        } finally { await browser.close(); }
    }
    await writeFile(resolve(root, 'dist/reports/command-gap-transition-diagnostic.json'), JSON.stringify({ baseline, rows }, null, 2) + '\n');
    for (let index = 0; index < rows.length; index += 2) {
        for (let state = 0; state < rows[index].states.length; state++) {
            const before = rows[index].states[state].settled, after = rows[index + 1].states[state].settled;
            assert.equal(before.density, cases[index / 2].density); assert.equal(after.density, before.density);
            if (before.density === 'super-compact') { assert.equal(before.zone, '0px'); assert.equal(after.zone, '0px'); }
            assert.equal(before.host.label, 'Pointer command');
            if (cases[index / 2].group === 'direction') {
                const direction = state === 1 ? 'column' : 'row';
                assert.equal(before.host.direction, direction); assert.equal(before.icon.direction, direction);
            } else {
                assert.equal(before.host.image, state === 1 ? '★' : null);
                assert.equal(before.icon.image, state === 1 ? '★' : 'circle');
            }
            assert.deepEqual(after.host, before.host); assert.deepEqual(after.icon, before.icon);
            assert.ok(Math.abs(before.width - after.width) < .1 && Math.abs(before.height - after.height) < .1,
                `Settled dimensions differ: ${JSON.stringify({ test: cases[index / 2], before, after })}`);
        }
    }
    console.log('All 12 baseline/final settled state comparisons match; raw immediate observations retained.');
} finally { server.close(); }
