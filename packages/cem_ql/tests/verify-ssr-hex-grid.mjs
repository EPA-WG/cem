import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const temp = await mkdtemp(path.join(os.tmpdir(), 'cem-ssr-hex-grid-'));
const cli = path.join(root, 'dist/target/cem_ml_cli/debug/cem-ml' + (process.platform === 'win32' ? '.exe' : ''));
const galleryPath = '/packages/cem-elements/demo/hex-grid.html';
const gallery = await readFile(path.resolve(root, '.' + galleryPath), 'utf8');
const logo = '/packages/cem-elements/demo/framework-logos/react.svg';
const remoteLogo = 'https://upload.wikimedia.org/wikipedia/commons/a/a7/React-icon.svg';
const assetReads = [];
const pages = new Map();
const assets = new Map([
    ['/head/site.css', ['text/css', '#css-proof { letter-spacing: 7px; }']],
    ['/head/main.js', ['text/javascript',
        'import stamp from "head-dependency"; document.documentElement.dataset.boot = stamp;']],
    ['/head/dependency.js', ['text/javascript', 'export default "granted";']],
]);
const localDirectories = ['/packages/cem-elements/demo/', '/packages/cem-elements/dist/',
    '/packages/cem-demo-element/dist/', '/packages/cem-ml-npm/dist/wasm/browser/'];
const mime = new Map([['.css', 'text/css'], ['.js', 'text/javascript'], ['.svg', 'image/svg+xml'],
    ['.wasm', 'application/wasm'], ['.md', 'text/plain']]);

const server = http.createServer(async (request, response) => {
    try {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pages.has(pathname)) {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(pages.get(pathname));
        } else if (assets.has(pathname)) {
            assetReads.push(pathname);
            const [type, content] = assets.get(pathname);
            response.writeHead(200, { 'Content-Type': type }).end(content);
        } else {
            const file = path.resolve(root, '.' + pathname);
            const type = mime.get(path.extname(file));
            if (!type || !localDirectories.some(directory => file.startsWith(path.resolve(root, '.' + directory) + path.sep))) {
                response.writeHead(404).end();
                return;
            }
            response.writeHead(200, { 'Content-Type': type }).end(await readFile(file));
        }
    } catch {
        response.writeHead(404).end();
    }
});

try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    const map = '{"imports":{"head-dependency":"./dependency.js"}}';
    const markup = '<!doctype html><html><head><title>Page asset grants</title><base href="/head/">'
        + '<link rel="stylesheet" href="./site.css"><script type="importmap">' + map + '</script>'
        + '<script type="module" src="./main.js"></script></head><body><p id="css-proof">Static</p>'
        + '<cem-element tag="asset-card" version="1.0.0"><template id="asset-card" type="text/cem-ml">'
        + '{article | SSR output}</template></cem-element><asset-card></asset-card></body></html>';
    const params = [
        ['page-url', origin + '/published/'], ['consumer-versions', 'asset-card=1.0.0'],
        ['max-depth', 8], ['max-instances', 8], ['max-render-passes', 8], ['max-resources', 8],
        ['max-bytes', 1048576], ['wall-ms', 60000], ['cpu-ms', 10000],
    ];
    const grants = [
        ['page-stylesheet', origin + '/head/site.css'],
        ['page-bootstrap', origin + '/head/main.js'],
        ['page-importmap-sha256', createHash('sha256').update(map).digest('hex')],
    ];
    const config = entries => '@doc cem-ml 1\n{run | {import @id=fixture @src=page.html |'
        + '{transform @id=ssr @src="builtin:cem-elements/ssr-page.cemt" @entrypoint="ssr:render-page" |'
        + entries.map(([name, value]) => '{param @name=' + name + ' @value="' + value + '"}').join('\n')
        + '{export @id=html @content-type=text/html @out="dist/page.html"}}}}';
    const run = async (source, authorization, settings = params) => {
        await writeFile(path.join(temp, 'page.html'), source);
        await writeFile(path.join(temp, 'ssr.cem'), config([...settings, ...authorization]));
        execFileSync(cli, ['transform', '--config', 'ssr.cem', '--no-color'], { cwd: temp, stdio: 'pipe' });
    };
    await run(markup, grants);
    const published = await readFile(path.join(temp, 'dist/page.html'), 'utf8');
    const denied = error => /cem\.ssr\.browser_asset_not_granted/.test(error.stderr.toString());
    await assert.rejects(run(markup, []), denied);
    await assert.rejects(run(markup, grants.slice(0, 2)), denied);
    await assert.rejects(run(markup.replace('./dependency.js', './ungranted.js'), grants), denied);
    await assert.rejects(run(markup.replace('./main.js', './changed.js'), grants), denied);
    await assert.rejects(run(markup.replace('./site.css', 'https://elsewhere.test/site.css'), grants), denied);
    await assert.rejects(run(markup.replace('</head>', '<link rel="stylesheet" href="./site.css"></head>'), grants), denied);
    await assert.rejects(run(markup.replace('<script type="module" src="./main.js"></script></head><body>',
        '</head><body><script type="module" src="./main.js"></script>'), grants),
        error => /cem\.html\.script_rejected/.test(error.stderr.toString()));
    await assert.rejects(run(markup.replace('</head>', '<script type="">alert(1)</script></head>'), grants),
        error => /cem\.html\.script_rejected/.test(error.stderr.toString()));
    assert.deepEqual(assetReads, []);
    assert.equal(await readFile(path.join(temp, 'dist/page.html'), 'utf8'), published);
    assert.match(published, /<article>SSR output<\/article>/u);
    pages.set('/published/', published);
    pages.set('/frame/', '<!doctype html><iframe src="/published/"></iframe>');
    pages.set(galleryPath, gallery);

    const settings = params.map(([name, value]) => [name, ({
        'page-url': origin + galleryPath,
        'consumer-versions': 'cem-demo-element=0.1.1,cem-hex-grid=1.0.0,cem-hex-image-link=1.0.0,'
            + 'cem-themed-framework-grid=1.0.0,cem-image-button-grid=1.0.0',
        'max-instances': 64, 'max-render-passes': 64, 'max-bytes': 3145728,
        'cpu-ms': 30000, 'wall-ms': 60000,
    })[name] ?? value]);
    const galleryMap = gallery.match(/<script type="importmap">([^]*?)<\/script>/u)[1].trim();
    await run(gallery, [
        ['page-stylesheet', new URL('./demo.css', origin + galleryPath).href],
        ['page-bootstrap', new URL('./hex-grid-bootstrap.js', origin + galleryPath).href],
        ['page-importmap-sha256', createHash('sha256').update(galleryMap).digest('hex')],
    ], settings);
    const ssrGallery = await readFile(path.join(temp, 'dist/page.html'), 'utf8');
    assert.equal((ssrGallery.match(/data-cem-ssr-demo-profile=/g) ?? []).length, 9);

    pages.set('/image-grants/', '<!doctype html><html><head><base href="/head/"></head><body>'
        + '<cem-element tag="image-grant-card"><template type="text/cem-ml">'
        + '{img @data-cem-deferred-src="./probe.svg" @alt=Probe}</template></cem-element>'
        + '<cem-application id="granted"><image-grant-card></image-grant-card></cem-application>'
        + '<cem-application id="denied"><image-grant-card></image-grant-card></cem-application></body></html>');
    assets.set('/head/probe.svg', ['image/svg+xml',
        '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"><path d="M0 0H2V2H0Z"/></svg>']);

    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch({ headless: true });
        try {
            const page = await browser.newPage();
            for (const iframe of [false, true]) {
                assetReads.length = 0;
                await page.goto(origin + (iframe ? '/frame/' : '/published/'));
                const target = iframe ? page.frameLocator('iframe').locator('html') : page.locator('html');
                assert.equal(await target.getAttribute('data-boot'), 'granted');
                assert.equal(await target.locator('asset-card article').textContent(), 'SSR output');
                assert.equal(await target.locator('#css-proof').evaluate(el => getComputedStyle(el).letterSpacing), '7px');
                assert.deepEqual(new Set(assetReads), new Set(['/head/site.css', '/head/main.js', '/head/dependency.js']));
            }

            const remoteBytes = await readFile(path.resolve(root, '.' + logo));
            await page.route(remoteLogo, route => route.fulfill({
                contentType: 'image/svg+xml', body: remoteBytes,
                headers: { 'Access-Control-Allow-Origin': origin },
            }));
            const statuses = [];
            page.on('pageerror', error => statuses.push(error.message));
            await page.goto(origin + galleryPath);
            await page.waitForFunction(() => document.querySelectorAll('cem-demo-element .hex-link').length === 38,
                undefined, { timeout: 60000 });
            const cards = await page.locator('cem-demo-element').evaluateAll(hosts => hosts.map(host => ({
                links: host.querySelectorAll('.hex-link').length,
                ready: host.state,
            })));
            assert.deepEqual(cards.map(card => card.links), [14, 6, 6, 3, 1, 1, 3, 1, 3]);
            assert.ok(cards.every(card => card.ready === 'ready'));
            assert.equal(await page.locator('.hex-link[aria-current=page]').count(), 1);
            const imagesSettled = () => {
                const images = [...document.querySelectorAll('.hex-logo')];
                return images.length === 38 && images.every(image =>
                    image.dataset.cemImageState === (image.alt === 'Unavailable logo' ? 'error' : 'load'));
            };
            await page.waitForFunction(imagesSettled);
            assert.deepEqual(statuses, []);
            const absent = origin + '/packages/cem-elements/demo/framework-logos/not-granted.svg';
            let deniedReads = 0;
            await page.route(absent, route => { deniedReads++; return route.abort(); });
            const firstLogo = page.locator('cem-hex-image-link').first();
            await firstLogo.evaluate(host => host.setAttribute('image-src', './framework-logos/not-granted.svg'));
            await page.waitForFunction(() => document.querySelector('cem-hex-image-link .hex-logo')?.dataset.cemImageState === 'error');
            assert.equal(deniedReads, 0);
            pages.set(galleryPath, ssrGallery);
            const bootstrapPath = new URL('./hex-grid-bootstrap.js', origin + galleryPath).href;
            let releaseBootstrap;
            const released = new Promise(resolve => { releaseBootstrap = resolve; });
            await page.route(bootstrapPath, async route => { await released; await route.continue(); });
            try {
                await page.goto(origin + galleryPath, { waitUntil: 'commit' });
                await page.waitForFunction(() => document.querySelectorAll('cem-demo-element .hex-link').length === 38);
                const before = await page.evaluate(() => {
                    const hosts = [...document.querySelectorAll('cem-demo-element')];
                    const selector = 'cem-demo-element .hex-link, cem-demo-element .hex-logo, cem-demo-element code';
                    const keep = [...document.querySelectorAll(selector)];
                    const focus = document.querySelector('.hex-link');
                    if (focus instanceof HTMLElement) focus.focus();
                    const errors = [];
                    document.addEventListener('cem-error', event => errors.push(event.detail), true);
                    document.addEventListener('cem-demo-error', event => errors.push(String(event.detail.error)), true);
                    window.__ssrHexGrid = { hosts, selector, keep, focus, errors };
                    return [hosts.length, keep.length, document.querySelectorAll('.hex-logo[src]').length];
                });
                assert.deepEqual(before, [9, 85, 0]);
            } finally {
                releaseBootstrap();
            }
            try {
                await page.waitForFunction(() => [...document.querySelectorAll('cem-demo-element')].every(
                    host => host.dataset.state === 'ready' || host.dataset.state === 'error'));
                const states = await page.locator('cem-demo-element').evaluateAll(hosts => hosts.map(host => host.dataset.state));
                assert.deepEqual(states, Array(9).fill('ready'));
                await page.waitForFunction(imagesSettled, undefined, { timeout: 60000 });
            } catch (error) {
                const summary = await page.evaluate(() => ({
                    states: [...document.querySelectorAll('cem-demo-element')].map(host => host.dataset.state),
                    refusalCount: document.querySelectorAll('template[data-cem-ssr-profile]').length,
                    imageStates: [...document.querySelectorAll('.hex-logo')].map(image => image.dataset.cemImageState),
                    reasons: window.__ssrHexGrid.errors.slice(0, 8),
                }));
                throw new Error(JSON.stringify(summary), { cause: error });
            }
            const observed = await page.evaluate(() => {
                const { hosts, selector, keep, focus } = window.__ssrHexGrid;
                const live = [...document.querySelectorAll(selector)];
                return {
                    states: hosts.map(host => host.dataset.state),
                    retained: live.length === keep.length && live.every((node, index) => node === keep[index]),
                    focus: document.activeElement === focus,
                    links: hosts.map(host => host.querySelectorAll('.hex-link').length),
                    refusals: document.querySelectorAll('template[data-cem-ssr-profile]').length,
                };
            });
            assert.deepEqual(observed.states, Array(9).fill('ready'));
            assert.deepEqual(observed.links, [14, 6, 6, 3, 1, 1, 3, 1, 3]);
            assert.equal(observed.retained && observed.focus, true);
            assert.equal(observed.refusals, 0);
            pages.set(galleryPath, gallery);
            assetReads.length = 0;
            await page.goto(origin + '/image-grants/');
            await page.evaluate(async origin => {
                const { installCemElementRuntime, grantCemApplicationNetwork } =
                    await import('/packages/cem-elements/dist/index.js');
                const url = new URL('/head/probe.svg', origin);
                const ceiling = document.createElement('template');
                ceiling.innerHTML = '<export api="network" to="granted"><allow transport="http" scheme="http" host="'
                    + url.hostname + '" port="' + url.port + '" path="' + url.pathname + '" methods="GET" /></export>';
                const grant = grantCemApplicationNetwork(null, document.querySelector('#granted'),
                    ceiling.content.firstElementChild);
                const runtime = installCemElementRuntime(window);
                runtime.observeDeferredImages(document.body, candidate => candidate.href === url.href);
                window.__revokeImageGrant = () => grant.revoke();
            }, origin);
            await page.waitForFunction(() => document.querySelector('#granted img')?.dataset.cemImageState === 'load'
                && document.querySelector('#denied img')?.dataset.cemImageState === 'error');
            assert.deepEqual(assetReads, ['/head/probe.svg']);
            await page.evaluate(() => window.__revokeImageGrant());
            await page.waitForFunction(() => !document.querySelector('#granted img').hasAttribute('src'));
            await page.close();
            console.log(engine.name() + ' ' + browser.version()
                + ': SSR head grants and all nine hex-grid examples retain rendered output');
        } finally {
            await browser.close();
        }
    }
} finally {
    await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
}
