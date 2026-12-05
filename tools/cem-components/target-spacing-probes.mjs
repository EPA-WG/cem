import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { expect } from 'playwright/test';
import { verifyTargetFloors } from './target-floor-checks.mjs';

// Evaluation evidence, not a WCAG conformance gate. No production styles are changed.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2] ?? 'dist/reports/target-spacing');
const availablePages = ['cem-bundle', 'cem-action-gallery', 'cem-icon-button-gallery', 'cem-menu-item-gallery', 'cem-menu-item-gallery-open'];
const pages = process.argv[3]?.split(',') ?? availablePages;
assert.ok(pages.every(page => availablePages.includes(page)), 'Unknown probe fixture');
const themes = ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'];
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file)); }
    catch { response.writeHead(404).end(); }
});
const reports = [];
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${server.address().port}`;
    for (const [engineName, engine] of Object.entries({ chromium, firefox })) {
        const browser = await engine.launch();
        try {
            for (const hasTouch of [false, true]) {
                const context = await browser.newContext({ hasTouch, viewport: { width: 1280, height: 900 } });
                // Keep evidence independent of remote icon-font services; fallback text is recorded.
                await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                const page = await context.newPage();
                for (const fixture of pages) {
                    const errors = [];
                    const onError = error => errors.push(error.message);
                    page.on('pageerror', onError);
                    await page.goto(`${origin}/packages/cem-components/playgrounds/${fixture.replace(/-open$/, '')}.html`);
                    await page.locator('cem-gallery-page > [part=content] button').first().waitFor();
                    await page.waitForLoadState('networkidle');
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
                    if (fixture === 'cem-bundle') await verifyTargetFloors(page);
                    if (fixture.endsWith('-open')) {
                        const menu = page.locator('cem-demo-element[legend="Open submenu selection"] [slot=demo]');
                        await menu.getByRole('menuitem', { name: 'File', exact: true }).click();
                        await menu.getByRole('menuitem', { name: 'More', exact: true }).click();
                        await menu.getByRole('menuitem', { name: 'Deep command', exact: true }).waitFor();
                    }
                    for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
                        for (const density of ['normal', 'compact', 'super-compact']) {
                            await page.locator('cem-gallery-page > [part=content]').evaluate((node, { theme, density }) => {
                                node.setAttribute('data-theme', `cem-theme-${theme}`);
                                node.setAttribute('data-cem-density', density);
                            }, { theme, density });
                            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
                            const observation = await page.evaluate(({ fixture }) => {
                                const root = document.querySelector('cem-gallery-page > [part=content]');
                                const selector = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=treeitem],[role=tab],[role=option]';
                                const visible = node => node.checkVisibility({ checkVisibilityCSS: true }) && !node.closest('[inert]') && getComputedStyle(node).pointerEvents !== 'none';
                                const rect = node => { const r = node.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; };
                                const all = [...root.querySelectorAll(selector)].filter(node => fixture === 'cem-bundle' || node.closest('[slot=demo]'));
                                let excluded = 0;
                                const targets = all.flatMap(node => {
                                    if (!visible(node) || node.matches(':disabled,[aria-disabled=true]') || node.querySelector(selector)) { excluded++; return []; }
                                    const areas = [node, ...node.labels ?? []].filter(visible).flatMap(element => [...element.getClientRects()].map(r => ({ x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }))).filter(r => r.width > 0 && r.height > 0);
                                    if (!areas.length) { excluded++; return []; }
                                    let host = node.parentElement;
                                    while (host && !host.localName.startsWith('cem-')) host = host.parentElement;
                                    const x = Math.min(...areas.map(r => r.x)), y = Math.min(...areas.map(r => r.y));
                                    const width = Math.max(...areas.map(r => r.x + r.width)) - x, height = Math.max(...areas.map(r => r.y + r.height)) - y;
                                    const style = getComputedStyle(node);
                                    return [{ tag: host?.localName ?? node.localName, element: node.localName, part: node.getAttribute('part'),
                                        name: (node.getAttribute('aria-label') || node.textContent || node.getAttribute('name') || '').trim().replace(/\s+/g, ' ').slice(0, 100),
                                        legend: node.closest('cem-demo-element')?.getAttribute('legend'), size: host?.getAttribute('size'),
                                        densityBoundary: node.closest('[data-cem-density]')?.getAttribute('data-cem-density'),
                                        rect: rect(node), areas, box: { x, y, width, height },
                                        radius: style.borderRadius, clipPath: style.clipPath,
                                        zone: style.getPropertyValue('--cem-coupling-zone-min').trim(), guard: style.getPropertyValue('--cem-coupling-guard-min').trim(),
                                        sizeCandidate: areas.some(r => r.width >= 24 && r.height >= 24) }];
                                });
                                for (const [index, target] of targets.entries()) {
                                    target.index = index;
                                    target.spacingConflicts = [];
                                    target.spacingClearance = null;
                                    if (target.sizeCandidate) continue;
                                    const cx = target.box.x + target.box.width / 2, cy = target.box.y + target.box.height / 2;
                                    for (const [otherIndex, other] of targets.entries()) {
                                        if (index === otherIndex) continue;
                                        const areaClearance = Math.min(...other.areas.map(r => Math.hypot(Math.max(r.x - cx, 0, cx - r.x - r.width), Math.max(r.y - cy, 0, cy - r.y - r.height)) - 12));
                                        const circleClearance = other.sizeCandidate ? Infinity : Math.hypot(cx - other.box.x - other.box.width / 2, cy - other.box.y - other.box.height / 2) - 24;
                                        const clearance = Math.min(areaClearance, circleClearance);
                                        target.spacingClearance = Math.min(target.spacingClearance ?? Infinity, clearance);
                                        const areaConflict = areaClearance < -0.01;
                                        const circleConflict = circleClearance < -0.01;
                                        if (areaConflict || circleConflict) target.spacingConflicts.push(otherIndex);
                                    }
                                }
                                return { media: Object.fromEntries(['pointer: fine', 'pointer: coarse', 'hover: hover', 'any-pointer: coarse'].map(query => [query, matchMedia(`(${query})`).matches])),
                                    rootFontSize: getComputedStyle(document.documentElement).fontSize, excluded, targets };
                            }, { fixture });
                            if (fixture === 'cem-bundle') {
                                const columns = await page.locator('cem-table[label="Sortable records"]').evaluate(table => {
                                    const headers = [...table.querySelectorAll('cem-sort-header button')].map(node => node.getBoundingClientRect());
                                    const cells = [...table.querySelectorAll('[role=cell]')].map(node => node.getBoundingClientRect());
                                    return { sameRow: Math.abs(headers[0].top - headers[1].top) < 0.05,
                                        separate: headers[0].right <= headers[1].left,
                                        aligned: headers.every((header, index) => Math.abs(header.left - cells[index].left) < 0.05) };
                                });
                                assert.deepEqual(columns, { sameRow: true, separate: true, aligned: true }, 'authored table columns align independently of inherited density');
                                const sortTargets = observation.targets.filter(target => target.tag === 'cem-sort-header');
                                assert.equal(sortTargets.length, 2);
                                assert.ok(sortTargets.every(target => !target.spacingConflicts.length), 'sort headers have clear spacing');
                            }
                            assert.ok(observation.targets.length, `${fixture} must render targets`);
                            assert.ok(observation.targets.every(target => target.zone === (density === 'super-compact' ? '0px' : density === 'compact' && !hasTouch ? '1.5rem' : '3rem')), 'isolated profile resolves the canonical coupling floor');
                            assert.equal(observation.media[hasTouch ? 'pointer: coarse' : 'pointer: fine'], true, 'requested pointer media must be active');
                            reports.push({ browser: engineName, version: browser.version(), fixture, theme, colorScheme, density, hasTouch, ...observation });
                        }
                    }
                    if (fixture === 'cem-bundle') {
                        const table = page.locator('cem-table[label="Sortable records"]');
                        const header = table.getByRole('columnheader').first();
                        const button = header.getByRole('button');
                        await button.click(); await expect(header).toHaveAttribute('aria-sort', 'ascending');
                        await button.press('Enter'); await expect(header).toHaveAttribute('aria-sort', 'descending');
                        await button.press('Space'); await expect(header).not.toHaveAttribute('aria-sort');
                        await expect(button).toBeFocused();
                    }
                    assert.deepEqual(errors, [], `${fixture} page errors`);
                    page.off('pageerror', onError);
                    console.error(`${engineName} ${hasTouch ? 'coarse' : 'fine'} ${fixture}: measured`);
                }
                await context.close();
            }
        } finally { await browser.close(); }
    }
    await mkdir(output, { recursive: true });
    await writeFile(resolve(output, 'observations.json'), JSON.stringify(reports, null, 2) + '\n');
    const summary = reports.map(({ targets, ...entry }) => ({ ...entry, targets: targets.length,
        undersizedBoxes: targets.filter(t => !t.sizeCandidate).length,
        spacingConflictCandidates: targets.filter(t => !t.sizeCandidate && t.spacingConflicts.length).length }));
    await writeFile(resolve(output, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(`Measured ${reports.length} conditions; evidence: ${output}`);
} finally { await new Promise(done => server.close(done)); }
