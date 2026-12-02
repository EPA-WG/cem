import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const temp = await mkdtemp(path.join(os.tmpdir(), 'cem-demo-ssr-'));
const cli = path.join(root, `dist/target/cem_ml_cli/debug/cem-ml${process.platform === 'win32' ? '.exe' : ''}`);
const assetDirectories = [
    '/packages/cem-elements/dist/',
    '/packages/cem-demo-element/dist/',
    '/packages/cem-ml-npm/dist/wasm/browser/',
];
const importMap = '<script type="importmap">{"imports":{"@epa-wg/cem-ml/wasm":'
    + '"/packages/cem-ml-npm/dist/wasm/browser/cem_ml.js"}}</script>';
const markup = '<!doctype html><html><head><title>SSR demos</title></head><body>'
    + '<cem-element tag="x-demo-card" version="1.2.3">'
    + '<template id="x-demo-card" type="text/cem-ml">{strong | Nested preview}</template></cem-element>'
    + '<cem-demo-element id="html" legend="HTML sample" description="Passive controls">'
    + '<template slot="source"><button type="button" disabled>Read</button><button title="Try &quot;this&quot;" type="button">'
    + 'Keep focus &amp; text</button><x-demo-card><b>Authored child</b></x-demo-card></template></cem-demo-element>'
    + '<cem-demo-element id="cem" type="cem-ml"><template>{article @id=example | {strong | CEM preview}}</template></cem-demo-element>'
    + '<cem-demo-element id="source" demo="false"><template><p>Source only</p></template></cem-demo-element>'
    + '</body></html>';
const pages = new Map();
const missing = [];
const server = http.createServer(async (request, response) => {
    try {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pages.has(pathname)) {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
                .end(pages.get(pathname).replace('</head>', importMap + '</head>'));
            return;
        }
        if (assetDirectories.some(prefix => pathname.startsWith(prefix))) {
            const file = path.resolve(root, '.' + pathname);
            if (assetDirectories.some(prefix => file.startsWith(path.resolve(root, '.' + prefix) + path.sep))) {
                const bytes = await readFile(file);
                response.writeHead(200, { 'Content-Type': file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' }).end(bytes);
                return;
            }
        }
        if (pathname === '/favicon.ico') return response.writeHead(204).end();
        missing.push(pathname);
        response.writeHead(404).end();
    } catch (error) {
        missing.push(error.message);
        response.writeHead(500).end();
    }
});

async function observe(browser, origin, mode) {
    const page = await browser.newPage();
    const browserErrors = [];
    try {
        page.on('pageerror', error => browserErrors.push(error.message));
        await page.route('**/*', route => {
            const url = route.request().url();
            assert.equal(new URL(url).origin, origin);
            return route.continue();
        });
        await page.goto(origin + (mode === 'client' ? '/client/' : '/published/demos/'));
        const result = await page.evaluate(async mode => {
            const hosts = Array.from(document.querySelectorAll('cem-demo-element'));
            const data = () => hosts.map(host => ({
                source: host.querySelector('code')?.innerHTML,
                text: host.querySelector('code')?.textContent,
                legend: host.querySelector('[slot=legend]')?.textContent,
                live: host.querySelector('[slot=demo]')?.textContent,
                state: host.state,
                result: host.lastResult?.status,
            }));
            const focus = hosts[0].querySelector('[slot=demo] button:not(:disabled)');
            focus?.focus();
            const nested = hosts[0].querySelector('x-demo-card strong');
            if (mode === 'tampered') {
                hosts[0].querySelector('code').append('changed');
                hosts[1].querySelector('[slot=demo] strong').textContent = 'changed';
                hosts[2].querySelector('template').setAttribute('data-cem-ssr-demo-profile', 'unknown');
            }
            const ownedNodes = host => [host.firstChild, host.querySelector('pre'), host.querySelector('code'),
                host.querySelector('[slot=demo]'), host.querySelector('[slot=demo]')?.firstChild];
            const nodes = hosts.map(ownedNodes);
            const mutations = [];
            const observer = new MutationObserver(records => mutations.push(...records));
            const errors = [];
            let renders = 0;
            for (const host of hosts) {
                observer.observe(host, { childList: true, characterData: true, subtree: true });
                host.addEventListener('cem-demo-render', () => ++renders);
                host.addEventListener('cem-demo-error', event => errors.push(host.id + ": " + String(event.detail.error)));
            }

            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const runtime = new CemElementRuntime({
                processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); },
            });
            runtime.install(window);
            await runtime.whenDeclarationSettled(document.querySelector('cem-element'));
            const { defineCemDemoElement } = await import('/packages/cem-demo-element/dist/cem-demo-element.js');
            defineCemDemoElement(window.customElements);
            await Promise.all(hosts.map(host => host.updateComplete));
            await runtime.whenRenderSettled(hosts[0].querySelector('x-demo-card'));
            const beforeUpdates = {
                data: data(),
                errors,
                renders,
                focus: document.activeElement === focus,
                nested: hosts[0].querySelector('x-demo-card strong') === nested,
                retained: hosts.every((host, index) =>
                    ownedNodes(host).every((node, position) => node === nodes[index][position])),
                mutations: [...mutations, ...observer.takeRecords()].map(record => record.target.nodeName),
            };
            observer.disconnect();
            if (mode === 'matched' && hosts.every(host => host.state === 'ready')) {
                hosts[1].source = '{article | Updated after hydration}';
                await hosts[1].updateComplete;
                beforeUpdates.updated = hosts[1].querySelector('[slot=demo] article')?.textContent;
            }
            return beforeUpdates;
        }, mode);
        assert.deepEqual(browserErrors, []);
        return result;
    } finally {
        await page.close();
    }
}

try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const params = {
        'page-url': `${origin}/published/{page}/`,
        'consumer-versions': 'cem-demo-element=0.1.1,x-demo-card=1.2.3',
        'max-depth': 8,
        'max-instances': 16,
        'max-render-passes': 16,
        'max-resources': 16,
        'max-bytes': 1048576,
        'wall-ms': 60000,
        'cpu-ms': 10000,
    };
    const config = `@doc cem-ml 1
{run | {import @id=demos @src=demos.html |
  {transform @id=ssr @src="builtin:cem-elements/ssr-page.cemt" @entrypoint="ssr:render-page" |
    ${Object.entries(params).map(([key, value]) => `{param @name=${key} @value="${value}"}`).join('\n    ')}
    {export @id=html @content-type=text/html @out="dist/{page}/index.html"}
    {export @id=report @content-type=application/vnd.cem.ssr-report+json @out="dist/{page}/ready.json"}
  }
}}
`;
    await writeFile(path.join(temp, 'demos.html'), markup);
    await writeFile(path.join(temp, 'ssr.cem'), config);
    const run = () => execFileSync(cli, ['transform', '--config', 'ssr.cem', '--no-color'], { cwd: temp, stdio: 'pipe' });
    run();
    const htmlPath = path.join(temp, 'dist/demos/index.html');
    const reportPath = path.join(temp, 'dist/demos/ready.json');
    const html = await readFile(htmlPath, 'utf8');
    const report = await readFile(reportPath, 'utf8');
    assert.equal(html.match(/data-cem-ssr-demo-profile="cem-demo-element\/1"/g)?.length, 3);
    assert.deepEqual(JSON.parse(report).participants.map(({ tag, depth }) => [tag, depth]), [
        ['cem-demo-element', 1], ['x-demo-card', 2], ['cem-demo-element', 1], ['cem-demo-element', 1],
    ]);
    await writeFile(path.join(temp, 'demos.html'), markup.replace('id="html"', 'id="html" src="/ungranted.html"'));
    assert.throws(run, error => /cem.html.external_resource_rejected/.test(error.stderr.toString()));
    assert.equal(await readFile(htmlPath, 'utf8'), html);
    assert.equal(await readFile(reportPath, 'utf8'), report);
    pages.set('/client/', markup);
    pages.set('/published/demos/', html);

    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch({ headless: true });
        try {
            const client = await observe(browser, origin, 'client');
            assert.deepEqual(client.errors, []);
            assert.deepEqual(client.data.map(row => row.state), ['ready', 'ready', 'ready']);
            assert.deepEqual(client.data.map(row => row.live), ['ReadKeep\xa0focus & textNested preview', 'CEM preview', '']);
            const adopted = await observe(browser, origin, 'matched');
            assert.deepEqual(adopted.errors, []);
            assert.deepEqual(adopted.data, client.data);
            assert.equal(adopted.retained, true, 'retained source and live nodes');
            assert.equal(adopted.focus, true, 'retained focus');
            assert.equal(adopted.nested, true, 'retained nested DCE output');
            assert.equal(adopted.renders, 0);
            assert.deepEqual(adopted.mutations, []);
            assert.equal(adopted.updated, 'Updated after hydration');
            const rejected = await observe(browser, origin, 'tampered');
            assert.deepEqual(rejected.data.map(row => row.state), ['error', 'error', 'error']);
            assert.equal(rejected.errors.length, 3);
            assert.equal(rejected.retained && rejected.focus && rejected.nested, true);
            assert.equal(rejected.renders, 0);
            assert.deepEqual(rejected.mutations, []);
            console.log(`${engine.name()} ${browser.version()}: demo source and live regions hydrate in place; altered proof is refused`);
        } finally {
            await browser.close();
        }
    }
    assert.deepEqual(missing, []);
} catch (error) {
    if (error.stderr) process.stderr.write(error.stderr);
    throw error;
} finally {
    await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
}
