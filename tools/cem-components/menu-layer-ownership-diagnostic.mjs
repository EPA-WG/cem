import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { verifyMenuPointerInteractions } from './menu-pointer-interactions.mjs';

// Separate Light/super-compact ownership witnesses. Never filters raw candidates.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/menu-layer-ownership');
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.css': 'text/css', '.js': 'text/javascript', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file)); }
    catch { response.writeHead(404).end(); }
});
await mkdir(output, { recursive: true });
const rows = [];
const save = () => writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [browserName, engine] of Object.entries({ chromium, firefox })) {
        const browser = await engine.launch();
        try {
            for (const width of [1280, 320]) for (const hasTouch of [false, true]) for (const fixture of ['cem-menu-keynav', 'cem-menu-keynav-rtl']) {
                const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
                try {
                    await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                    const page = await context.newPage();
                    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
                    await page.goto(`${origin}/packages/cem-components/playgrounds/${fixture}.html`);
                    if (fixture.endsWith('-rtl')) await page.waitForURL('**/cem-menu-keynav.html#rtl');
                    for (const menu of await page.locator('main > section[dir] > section > cem-menu').all())
                        await menu.locator(':scope > [part~=composite] > cem-menu-item > button').first().waitFor();
                    for (const dropdown of await page.locator('main > section[dir] cem-dropdown').all())
                        await dropdown.locator('[part=base] button').waitFor();
                    await page.waitForLoadState('networkidle');
                    await page.evaluate(async () => {
                        document.body.dataset.cemDensity = 'normal';
                        await window.cemPlaygroundRuntime.whenRenderSettled(document.body);
                        for (let round = 0; round < 3; round++) {
                            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                            await new Promise(done => setTimeout(done, 100));
                        }
                        await document.fonts.ready;
                        document.body.classList.remove('cem-theme-light');
                        document.body.dataset.theme = 'cem-theme-light'; document.body.dataset.cemDensity = 'super-compact';
                    });
                    const settle = () => page.evaluate(async () => {
                        for (let round = 0; round < 2; round++) {
                            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
                            await new Promise(done => requestAnimationFrame(done));
                        }
                    });
                    await settle();
                    const row = { browser: browserName, width, hasTouch, fixture, states: [] }; rows.push(row);
                    const observeLayers = async ({ state, measurement }) => {
                        const owners = await page.evaluate(targets => {
                            const buttons = [...document.querySelectorAll('button')];
                            const menus = [...document.querySelectorAll('cem-menu')];
                            const owner = node => {
                                const menu = node.closest('cem-menu'), popup = node.closest(':popover-open');
                                return { menuIndex: menus.indexOf(menu), label: menu?.getAttribute('aria-label'),
                                    direction: menu?.getAttribute('direction'), section: node.closest('main > section[dir]')?.dir,
                                    popupIndex: popup ? menus.indexOf(popup) : null, popup: !!popup };
                            };
                            return targets.filter(target => target.element === 'button' && target.tag === 'cem-menu-item').map(target => {
                                const matches = buttons.filter(node => {
                                    const r = node.getBoundingClientRect();
                                    return node.closest('cem-menu-item') && Math.abs(r.x + scrollX - target.rect.x) < .1
                                        && Math.abs(r.y + scrollY - target.rect.y) < .1 && Math.abs(r.width - target.rect.width) < .1
                                        && Math.abs(r.height - target.rect.height) < .1
                                        && (node.getAttribute('aria-label') || node.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 100) === target.name;
                                });
                                if (matches.length !== 1) throw new Error(`Ambiguous measured button: ${target.index}/${target.name}`);
                                const node = matches[0], r = node.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
                                const hit = document.elementFromPoint(x, y);
                                return { index: target.index, name: target.name, rect: target.rect, ...owner(node),
                                    centerInViewport: x >= 0 && x < innerWidth && y >= 0 && y < innerHeight,
                                    centerHitsSelf: hit === node || node.contains(hit), hitOwner: hit ? owner(hit) : null };
                            });
                        }, measurement.targets);
                        const pairs = measurement.targets.flatMap(target => target.spacingConflicts.map(index => ({ from: target.index, to: index })));
                        row.states.push({ state, targets: measurement.targets, owners, pairs }); await save();
                        for (const pair of pairs) {
                            const a = owners.find(owner => owner.index === pair.from), b = owners.find(owner => owner.index === pair.to);
                            assert.ok(a && b && a.popup !== b.popup, 'Every navigation candidate must cross popup/background owners');
                        }
                    };
                    await verifyMenuPointerInteractions(page, fixture, hasTouch, {
                        checks: [], scrolls: [], settle, observeLayers,
                        activate: async (control, options) => { await control.scrollIntoViewIfNeeded(); await control[hasTouch ? 'tap' : 'click'](options); await settle(); },
                    });
                    console.log(`${browserName} ${width}px ${hasTouch ? 'coarse' : 'fine'} ${fixture}: owner checks passed`);
                } finally { await context.close(); }
            }
        } finally { await browser.close(); }
    }
    assert.equal(rows.length, 16);
    await save();
} finally { await new Promise(done => server.close(done)); }
