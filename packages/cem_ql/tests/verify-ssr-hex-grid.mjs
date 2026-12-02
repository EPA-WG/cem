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
    const run = async (source, authorization) => {
        await writeFile(path.join(temp, 'page.html'), source);
        await writeFile(path.join(temp, 'ssr.cem'), config([...params, ...authorization]));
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
                assert.deepEqual(new Set(assetReads), new Set(assets.keys()));
            }

            const remoteBytes = await readFile(path.resolve(root, '.' + logo));
            await page.route(remoteLogo, route => route.fulfill({ contentType: 'image/svg+xml', body: remoteBytes }));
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
            await page.waitForFunction(() => [...document.querySelectorAll('.hex-logo')].every(image =>
                image.complete && (image.alt === 'Unavailable logo' ? image.naturalWidth === 0 : image.naturalWidth > 0)));
            assert.deepEqual(statuses, []);
            const absent = origin + '/packages/cem-elements/demo/framework-logos/not-granted.svg';
            let deniedReads = 0;
            await page.route(absent, route => { deniedReads++; return route.abort(); });
            const firstLogo = page.locator('cem-hex-image-link').first();
            await firstLogo.evaluate(host => host.setAttribute('src', './framework-logos/not-granted.svg'));
            await page.waitForFunction(() => !document.querySelector('cem-hex-image-link')?.querySelector('.hex-link'));
            assert.equal(deniedReads, 0);
            await page.close();
            console.log(engine.name() + ' ' + browser.version()
                + ': SSR head grants in both host types and all nine client hex-grid examples');
        } finally {
            await browser.close();
        }
    }
} finally {
    await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
}
