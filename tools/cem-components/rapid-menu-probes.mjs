import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';

const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/rapid-menu');
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const bytes = await readFile(file);
        const type = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }[extname(file)];
        response.writeHead(200, { 'content-type': type ?? 'application/octet-stream' }).end(bytes);
    } catch { response.writeHead(404).end(); }
});
await mkdir(output, { recursive: true });
await new Promise(done => server.listen(0, '127.0.0.1', done));
try {
    const results = await Promise.allSettled([chromium, firefox].map(async engine => {
        const browser = await engine.launch();
        const observations = [], errors = [];
        try {
            const page = await browser.newPage();
            page.on('pageerror', error => errors.push(error.message));
            await page.goto(`http://127.0.0.1:${server.address().port}/packages/cem-components/playgrounds/cem-dropdown-gallery.html`);
            const host = page.locator('cem-demo-element[legend="Nested menus"] [slot=demo] cem-dropdown');
            const trigger = host.locator(':scope > [part=base] button');
            await trigger.waitFor(); await page.waitForLoadState('networkidle');
            const settled = () => page.evaluate(async () => {
                for (let pass = 0; pass < 3; pass++) {
                    await Promise.all([...document.querySelectorAll('cem-dropdown,cem-menu,cem-menu-item')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node)));
                    await new Promise(done => requestAnimationFrame(done));
                }
            });
            await settled();
            const conditions = [];
            for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native']) {
                for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                    for (const density of ['normal', 'compact', 'super-compact']) for (const dir of ['ltr', 'rtl']) conditions.push({ theme, colorScheme, density, dir, forcedColors: 'none' });
                }
            }
            for (const density of ['normal', 'super-compact']) for (const dir of ['ltr', 'rtl']) conditions.push({ theme: 'native', colorScheme: 'light', density, dir, forcedColors: 'active' });
            const focused = async label => {
                await page.waitForFunction(({ selector, label }) => {
                    const host = document.querySelector(selector), active = document.activeElement;
                    return host?.contains(active) && active.textContent?.trim() === label;
                }, { selector: 'cem-demo-element[legend="Nested menus"] [slot=demo] cem-dropdown', label }, { timeout: 2000 });
            };
            for (const condition of conditions) {
                await page.emulateMedia({ colorScheme: condition.colorScheme, forcedColors: condition.forcedColors, reducedMotion: 'reduce' });
                await page.locator('cem-gallery-page > [part=content]').evaluate((node, values) => {
                    node.dataset.theme = `cem-theme-${values.theme}`; node.dataset.cemDensity = values.density;
                }, condition);
                await host.evaluate((node, dir) => { node.dir = dir; }, condition.dir);
                await settled();
                const forward = condition.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
                for (let cycle = 0; cycle < 5; cycle++) {
                    await trigger.focus(); await page.keyboard.press('Enter'); await focused('File');
                    // No render/animation waits between submenu entry, sibling movement and deeper entry.
                    await page.keyboard.press(forward); await page.keyboard.press('ArrowDown'); await page.keyboard.press(forward);
                    await focused('PDF');
                    assert.equal(await host.locator(':popover-open').count(), 3);
                    await page.keyboard.press('Escape'); await focused('Export');
                    await page.keyboard.press('Escape'); await focused('File');
                    await page.keyboard.press('Escape'); await focused('Commands');
                    assert.equal(await host.locator(':popover-open').count(), 0);
                }
                const floor = await trigger.evaluate(node => getComputedStyle(node).getPropertyValue('--cem-coupling-zone-min').trim());
                if (condition.density === 'super-compact') assert.equal(floor, '0px');
                observations.push({ browser: engine.name(), version: browser.version(), ...condition, cycles: 5, floor });
                await writeFile(resolve(output, `${engine.name()}.partial.json`), JSON.stringify(observations, null, 2));
            }
            assert.deepEqual(errors, []);
            await writeFile(resolve(output, `${engine.name()}.json`), JSON.stringify(observations, null, 2));
            console.log(`${engine.name()}: ${observations.length} conditions, ${observations.length * 5} rapid cycles passed`);
        } finally { await browser.close(); }
    }));
    for (const result of results) if (result.status === 'rejected') throw result.reason;
} finally { await new Promise(done => server.close(done)); }
