import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, basename, dirname } from 'node:path';
import { chromium, firefox } from 'playwright';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { installTextSpacing } from './text-spacing-interactions.mjs';
import { writeProbeReport } from './write-probe-report.mjs';

const output = resolve(process.argv[2]);
const headerGateCandidate = process.argv.includes('--header-gate-candidate');
const headerThemes = process.argv.includes('--header-themes');
const nativeHeaderTheme = process.argv.includes('--native-header-theme');
assert.ok(!nativeHeaderTheme || headerThemes);
const mode = process.argv.find(arg => arg.startsWith('--mode='))?.split('=')[1];
const trials = Number(process.argv.find(arg => arg.startsWith('--trials='))?.split('=')[1] ?? 3);
const readinessOnly = process.argv.find(arg => arg.startsWith('--readiness='))?.split('=')[1];
assert.ok(Number.isInteger(trials) && trials >= 1 && trials <= 12);
assert.ok(!readinessOnly || ['visible', 'settled'].includes(readinessOnly));
const engine = process.argv.find(arg => arg.startsWith('--browser='))?.split('=')[1];
assert.ok(['fragments', 'navigation'].includes(mode));
assert.ok(['chromium', 'firefox'].includes(engine));
assert.ok(basename(output).startsWith(`index-review-${mode}-`), 'separate diagnostic output required');
const root = resolve(import.meta.dirname, '../..'), rows = [];
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
    const path = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try { let body = await readFile(path);
        if (headerGateCandidate && path === resolve(root, 'packages/cem-components/demo.css'))
            body = Buffer.concat([body, await readFile(resolve(import.meta.dirname, 'index-header-stability-candidate.css'))]);
        response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(body); }
    catch { response.writeHead(404).end(); }
});
const settle = page => page.evaluate(async () => {
    for (let round = 0; round < 3; round++) {
        await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    }
    await document.fonts.ready;
});
const frames = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const save = () => writeProbeReport(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
await mkdir(dirname(output), { recursive: true });
await mkdir(output); // Refuse to overwrite a retained diagnostic run.
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`, indexUrl = `${origin}/packages/cem-components/playgrounds/index.html`;
const browser = await ({ chromium, firefox }[engine]).launch();
try {
    assert.equal((await fetch(`${origin}/missing-index-review.html`)).status, 404);
    if (mode === 'fragments') {
        for (const hasTouch of [false, true]) for (const width of [1280, 320]) {
            const context = await browser.newContext({ hasTouch, viewport: { width, height: 900 } });
            await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            const page = await context.newPage();
            await page.goto(indexUrl); await page.locator('main a').first().waitFor();
            await page.waitForLoadState('networkidle');
            await page.locator('cem-gallery-page').evaluate(node => node.setAttribute('data-cem-density', 'normal'));
            await settle(page);
            for (const theme of ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'])
                for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
                    for (const density of ['normal', 'compact', 'super-compact']) {
                        await page.locator('cem-gallery-page > [part=content]').evaluate((node, { theme, density }) => {
                            node.dataset.theme = `cem-theme-${theme}`; node.dataset.cemDensity = density;
                        }, { theme, density });
                        if (headerThemes) {
                            if (nativeHeaderTheme) {
                                await page.locator('cem-gallery-page').evaluate((node, density) => node.setAttribute('data-cem-density', density), density);
                                await settle(page);
                                const trigger = page.locator('header[part=navigation] [part=trigger] > button');
                                await trigger[hasTouch ? 'tap' : 'click']();
                                const choice = page.locator(`header[part=navigation] [value="cem-theme-${theme}"] > button`);
                                await choice[hasTouch ? 'tap' : 'click']();
                                await page.getByRole('menu', { name: 'Theme', exact: true }).waitFor({ state: 'hidden' });
                            } else {
                                await page.evaluate(({ theme, density }) => {
                                    localStorage.setItem('cem-playground-theme', `cem-theme-${theme}`);
                                    document.querySelector('cem-gallery-page').setAttribute('data-cem-density', density);
                                }, { theme, density });
                            }
                            await page.waitForFunction(theme => document.querySelector('cem-gallery-page')?.getAttribute('data-theme') === `cem-theme-${theme}`, theme);
                            await settle(page);
                            assert.equal(await page.locator('cem-gallery-page').getAttribute('data-theme'), `cem-theme-${theme}`);
                        }
                        const states = [];
                        for (const spacing of [false, true]) {
                            if (spacing) await page.evaluate(installTextSpacing);
                            await frames(page);
                            const group = page.locator('main li').filter({ has: page.locator('strong', { hasText: 'cem-source-editor' }) });
                            await group.scrollIntoViewIfNeeded();
                            const measured = await page.evaluate(measureTargetSpacing, { fixture: 'index', allContent: true });
                            const fragments = await group.evaluate(row => {
                                const links = [...row.querySelectorAll('a')];
                                const rect = r => ({ x: r.x, y: r.y + scrollY, width: r.width, height: r.height });
                                const hit = (x, y) => document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href') ?? null;
                                return {
                                    nonTargetText: [...row.childNodes].filter(node => node.nodeName !== 'A').map(node => node.textContent).join(''),
                                    rowDisplay: getComputedStyle(row).display,
                                    links: links.map(node => {
                                        const style = getComputedStyle(node), areas = [...node.getClientRects()];
                                        const range = document.createRange(); range.selectNodeContents(node);
                                        return { href: node.getAttribute('href'), name: node.textContent, display: style.display, position: style.position,
                                            font: style.fontSize, lineHeight: style.lineHeight, padding: style.padding, border: style.borderWidth,
                                            box: rect(node.getBoundingClientRect()), areas: areas.map(rect), textRects: [...range.getClientRects()].map(rect),
                                            hits: areas.flatMap(r => [.2, .5, .8].flatMap(x => [.2, .5, .8].map(y => ({
                                                x: r.x + r.width * x, y: r.y + r.height * y + scrollY,
                                                href: hit(r.x + r.width * x, r.y + r.height * y) })))) };
                                    }) };
                            });
                            assert.equal(fragments.links.length, 3);
                            for (const link of fragments.links) assert.ok(link.hits.every(hit => hit.href === link.href), 'fragment hit owner');
                            const circleHits = await page.evaluate(measured => {
                                const hits = [];
                                for (const target of measured.targets) for (const otherIndex of target.spacingConflicts) {
                                    const other = measured.targets[otherIndex];
                                    const cx = target.box.x + target.box.width / 2, cy = target.box.y + target.box.height / 2;
                                    for (const area of other.areas) {
                                        const x = Math.max(area.x + .5, Math.min(cx, area.x + area.width - .5));
                                        const y = Math.max(area.y + .5, Math.min(cy, area.y + area.height - .5));
                                        const distance = Math.hypot(x - cx, y - cy);
                                        if (distance < 12) hits.push({ from: target.index, to: otherIndex, distance, x, y,
                                            href: document.elementFromPoint(x, y - scrollY)?.closest('a')?.getAttribute('href') ?? null });
                                    }
                                }
                                return hits;
                            }, measured);
                            let chrome;
                            if (headerThemes) {
                                await page.evaluate(() => scrollTo(0, 0));
                                chrome = await page.locator('cem-gallery-page > [part=navigation]').evaluate(nav => {
                                    const rect = node => node.getBoundingClientRect().toJSON();
                                    return { header: rect(nav), controls: [...nav.querySelectorAll('nav > [part=index] > a, nav > [part=theme] > [part=trigger] > button')].map(node => {
                                        const box = rect(node);
                                        return { box, hit: node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)) };
                                    }), visibility: getComputedStyle(document.querySelector('main a')).visibility };
                                });
                                assert.equal(chrome.visibility, 'visible'); assert.equal(chrome.controls.length, 2);
                                assert.ok(chrome.controls.every(c => c.hit && c.box.x >= 0 && c.box.right <= width + .1), 'header controls fit and own their centers');
                            }
                            states.push({ spacing, measured, fragments, circleHits, ...(chrome ? { chrome } : {}) });
                            if (spacing) await page.evaluate(() => { window.reflowProbeRestore(); delete window.reflowProbeRestore; });
                        }
                        await frames(page);
                        const restored = await page.evaluate(measureTargetSpacing, { fixture: 'index', allContent: true });
                        const dimensions = report => report.targets.map(t => [t.name, t.box.width, t.box.height, t.areas.map(r => [r.width, r.height])]);
                        assert.deepEqual(dimensions(restored), dimensions(states[0].measured), 'restored link dimensions');
                        rows.push({ engine, version: browser.version(), width, hasTouch, theme, colorScheme, density, ...(headerThemes ? { headerThemeInput: nativeHeaderTheme ? 'native-pointer' : 'external-storage' } : {}), states });
                        await save();
                    }
                }
            await context.close(); console.log(`${engine} ${width}px ${hasTouch ? 'coarse' : 'fine'}: fragment review complete`);
        }
    } else {
        const hasTouch = engine === 'chromium', density = hasTouch ? 'super-compact' : 'normal';
        for (const readiness of readinessOnly ? [readinessOnly] : ['visible', 'settled']) for (let trial = 1; trial <= trials; trial++) {
            const context = await browser.newContext({ hasTouch, viewport: { width: 320, height: 900 } });
            await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
            const shell = await context.newPage(), trace = [], network = [];
            const row = { engine, version: browser.version(), hasTouch, density, readiness, trial, trace, network };
            try {
                await shell.goto(indexUrl); await shell.locator('main a').first().waitFor(); await settle(shell);
                const theme = shell.getByRole('button', { name: 'Change theme', exact: true });
                await theme[hasTouch ? 'tap' : 'click']();
                await shell.getByRole('menu', { name: 'Theme', exact: true }).waitFor();
                await shell.keyboard.press('Escape');
                const page = await context.newPage();
                await page.exposeFunction('indexReviewRecord', entry => trace.push(entry));
                page.on('requestfailed', request => network.push({ type: 'failed', url: request.url(), error: request.failure()?.errorText }));
                page.on('request', request => { if (request.isNavigationRequest() && request.frame() === page.mainFrame()) network.push({ type: 'navigation-request', url: request.url() }); });
                page.on('framenavigated', frame => { if (frame === page.mainFrame()) network.push({ type: 'commit', url: frame.url() }); });
                page.on('domcontentloaded', () => network.push({ type: 'domcontentloaded', url: page.url() }));
                page.on('load', () => network.push({ type: 'load', url: page.url() }));
                page.on('pageerror', error => network.push({ type: 'pageerror', error: error.message }));
                await page.addInitScript(() => {
                    const ids = new WeakMap(); let next = 0, previous = null;
                    const id = node => { if (!node) return null; if (!ids.has(node)) ids.set(node, ++next); return ids.get(node); };
                    const target = () => document.querySelector('main a[href="./cem-accordion.html"]');
                    const record = entry => window.indexReviewRecord({ time: performance.now(), url: location.href, ...entry }).catch(() => {});
                    const describe = node => ({ id: id(node), tag: node?.localName, part: node?.getAttribute?.('part'),
                        connected: node?.isConnected ?? false, href: node?.closest?.('a')?.getAttribute('href') ?? null,
                        rect: node?.getBoundingClientRect?.().toJSON() });
                    const geometry = () => ({ scrollY, fontStatus: document.fonts.status, styles: document.querySelectorAll('style').length,
                        link: describe(target()), navigation: describe(document.querySelector('cem-gallery-page > [part=navigation]')) });
                    window.indexReviewSnapshot = () => ({ target: describe(target()), active: describe(document.activeElement), geometry: geometry() });
                    new MutationObserver(() => {
                        const current = target();
                        if (current !== previous) { record({ type: 'target-change', previous: describe(previous), current: describe(current) }); previous = current; }
                    }).observe(document, { childList: true, subtree: true });
                    for (const type of ['pointerdown', 'pointerup', 'click']) {
                        document.addEventListener(type, event => {
                            record({ type, phase: 'capture', trusted: event.isTrusted, target: describe(event.target),
                                defaultPrevented: event.defaultPrevented, geometry: geometry(), x: event.clientX, y: event.clientY,
                                hit: describe(document.elementFromPoint(event.clientX, event.clientY)) });
                            setTimeout(() => record({ type, phase: 'post-dispatch', target: describe(event.target), defaultPrevented: event.defaultPrevented }), 0);
                        }, true);
                        window.addEventListener(type, event => record({ type, phase: 'window-bubble', target: describe(event.target), defaultPrevented: event.defaultPrevented }));
                    }
                });
                await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
                await page.goto(indexUrl);
                const content = page.locator('cem-gallery-page > [part=content]'); await content.waitFor();
                await content.evaluate((node, density) => { node.dataset.theme = 'cem-theme-light'; node.dataset.cemDensity = density; }, density);
                if (readiness === 'settled') await settle(page);
                const link = page.locator('main a[href="./cem-accordion.html"]'); await link.scrollIntoViewIfNeeded();
                row.before = await page.evaluate(() => window.indexReviewSnapshot());
                await link[hasTouch ? 'tap' : 'click']();
                await page.waitForURL(`${origin}/packages/cem-components/playgrounds/cem-accordion.html`);
                row.outcome = 'navigated'; row.finalUrl = page.url();
            } catch (error) { row.outcome = 'failed'; row.error = String(error);
                row.after = await context.pages().at(-1)?.evaluate(() => window.indexReviewSnapshot?.()).catch(() => null);
            }
            finally { await context.close(); }
            rows.push(row); await save(); console.log(`${engine} ${readiness} trial ${trial}: ${row.outcome}`);
        }
    }
} catch (error) {
    const page = browser.contexts().at(-1)?.pages().at(-1);
    const state = await page?.evaluate(() => ({ url:location.href,
        pageTheme:document.querySelector('cem-gallery-page')?.getAttribute('data-theme'),
        density:document.querySelector('cem-gallery-page')?.getAttribute('data-cem-density'),
        storedTheme:localStorage.getItem('cem-playground-theme'),
        switchValue:document.querySelector('header[part=navigation] [part=theme]')?.getAttribute('value')
    })).catch(() => null);
    await writeProbeReport(resolve(output, 'failure.json'), JSON.stringify({ engine, mode, headerThemes, nativeHeaderTheme, error:String(error), state }, null, 2) + '\n');
    throw error;
} finally { await browser.close(); await new Promise(done => server.close(done)); }
console.log(`Recorded ${rows.length} ${mode} conditions in ${output}`);
