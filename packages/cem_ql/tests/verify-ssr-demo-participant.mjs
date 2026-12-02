import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
    + '<cem-demo-element id="authored" description="Updated description">'
    + '<aside slot="description">Previous description</aside><figure slot="demo"></figure>'
    + '<template slot="source"><strong>Authored live view</strong></template>'
    + '<section slot="text" class="source-box"></section><header slot="legend"><b>Authored legend</b></header>'
    + '<output slot="status" role="log">Previous status</output></cem-demo-element>'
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

const previewPath = '/snippets/example.html';
const cemPath = '/snippets/example.cem';
const preview = '<article><a href="./guide.html">Read the guide</a><button type="button">Preview</button></article>';
const cem = '{article | {strong | External CEM}}';
let pageOrigin;
let remoteMode = '';
const remoteReads = [];
const remoteServer = http.createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    remoteReads.push({ pathname, cookie: request.headers.cookie });
    const headers = { 'Access-Control-Allow-Origin': pageOrigin };
    if (remoteMode === 'redirect' && pathname === previewPath) {
        response.writeHead(302, { ...headers, Location: '/redirected.html' }).end();
    } else if (pathname === previewPath) {
        response.writeHead(200, { ...headers, 'Content-Type': 'text/html' })
            .end(remoteMode === 'stale' ? preview.replace('Preview', 'Changed') : preview);
    } else if (pathname === cemPath) {
        response.writeHead(200, { ...headers, 'Content-Type': 'text/cem-ml' }).end(cem);
    } else {
        response.writeHead(404).end();
    }
});

async function observeExternal(browser, url, grants, mode, iframe) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto(iframe ? new URL('/external-frame/', url).href : url);
        const target = iframe ? page.frames().find(frame => frame.url() === url) : page;
        assert.ok(target);
        const result = await target.evaluate(async ({ grants, mode }) => {
            const hosts = [...document.querySelectorAll('cem-demo-element')];
            if (mode === 'app-denied') {
                const { grantCemApplicationNetwork } = await import('/packages/cem-elements/dist/index.js');
                const app = document.createElement('cem-application');
                app.id = 'isolated-preview';
                hosts[0].before(app);
                app.append(...hosts);
                const template = document.createElement('template');
                template.innerHTML = '<export api="network" to="isolated-preview"></export>';
                grantCemApplicationNetwork(null, app, template.content.firstElementChild);
            }
            if (mode === 'binding-changed') hosts[0].setAttribute('src', new URL('other.html', hosts[0].getAttribute('src')).href);
            const originals = hosts.map(host => ({
                markup: host.innerHTML,
                code: host.querySelector('code'),
                root: host.querySelector('[slot=demo] article'),
            }));
            const focus = originals[0].root.querySelector('button');
            focus.focus();
            let renders = 0;
            for (const host of hosts) host.addEventListener('cem-demo-render', () => ++renders);
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const runtime = new CemElementRuntime({ ssrCrossOriginReads: grants });
            runtime.install(window);
            const { defineCemDemoElement, setCemDemoSsrSourceReader } =
                await import('/packages/cem-demo-element/dist/cem-demo-element.js');
            if (mode !== 'no-reader') setCemDemoSsrSourceReader(document, runtime.readCemDemoSsrSource.bind(runtime));
            defineCemDemoElement(customElements);
            await Promise.all(hosts.map(host => host.updateComplete));
            const output = {
                states: hosts.map(host => host.state),
                source: hosts.map(host => host.source),
                href: originals[0].root.querySelector('a').href,
                focus: document.activeElement === focus,
                retained: hosts.every((host, index) => originals[index].markup === host.innerHTML
                    && originals[index].code === host.querySelector('code')
                    && originals[index].root === host.querySelector('[slot=demo] article')),
                renders,
            };
            if (mode === 'matched') {
                hosts[0].src = new URL('other.html', hosts[0].src).href;
                await hosts[0].updateComplete;
                output.changeRefused = hosts[0].state === 'error' && hosts[0].innerHTML === originals[0].markup;
            }
            return output;
        }, { grants, mode });
        assert.deepEqual(errors, []);
        return result;
    } finally {
        await page.close();
    }
}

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
                layout: [...host.children].filter(element => element.slot && element.slot !== 'source')
                    .map(element => [element.localName, element.slot]),
            }));
            const focus = hosts[0].querySelector('[slot=demo] button:not(:disabled)');
            focus?.focus();
            const nested = hosts[0].querySelector('x-demo-card strong');
            if (mode === 'tampered') {
                hosts[0].querySelector('code').append('changed');
                hosts[1].querySelector('[slot=demo] strong').textContent = 'changed';
                hosts[2].querySelector('template').setAttribute('data-cem-ssr-demo-profile', 'unknown');
                hosts[3].querySelector('[slot=legend] b').textContent = 'Changed authored region';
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

const localDemo = (tag, label) =>
    `<cem-demo-element legend="${label}"><template><cem-element tag="${tag}" version="1.2.3">
`
    + `<template id="${tag}" type="text/cem-ml">`
    + (tag === 'x-local-first' ? '{style |```\n.local-title { letter-spacing: 3px; }\n```}' : '')
    + `{strong @class=local-title | ${label}}</template></cem-element>
`
    + `<${tag}>\n<template${tag === 'x-local-first' ? ' type="text/html"' : ''}>`
    + `<button type="button">Authored payload</button></template>\n</${tag}>`
    + '<button type="button">Keep focus</button></template></cem-demo-element>';
const localMarkup = '<!doctype html><html><head><title>Locally declared demos</title></head><body>'
    + localDemo('x-local-first', 'First preview') + localDemo('x-local-second', 'Second preview') + '</body></html>';

async function observeLocal(browser, origin, mode, iframe) {
    const page = await browser.newPage();
    try {
        const url = origin + '/local/';
        await page.goto(iframe ? origin + '/local-frame/' : url);
        const target = iframe ? page.frames().find(frame => frame.url() === url) : page;
        assert.ok(target);
        const result = await target.evaluate(async mode => {
            const hosts = Array.from(document.querySelectorAll('cem-demo-element'));
            const wrappers = hosts.map(host => host.querySelector('[data-cem-registry]'));
            const declarations = wrappers.map(wrapper => wrapper.querySelector('cem-element'));
            const previews = wrappers.map(wrapper => wrapper.querySelector('strong'));
            const style = declarations[0].querySelector('style[data-cem-declaration-style]');
            const islands = previews.map(preview => preview.parentElement.firstChild);
            const focus = wrappers[1].querySelector('button');
            focus.focus();
            if (mode === 'changed-style') style.textContent = style.textContent.replace('3px', '8px');
            if (mode === 'missing-style') style.remove();
            if (mode === 'changed-cssom') style.sheet.cssRules[0].cssRules[0].style.letterSpacing = '8px';
            if (mode === 'changed-explicit-payload') {
                islands[0].content.firstElementChild.children[3].querySelector('button').textContent = 'Changed payload';
            }
            if (mode === 'moved-declaration') wrappers[1].prepend(declarations[0]);
            if (mode === 'moved-registry') {
                hosts[0].querySelector('[slot=status]').append(wrappers[0]);
            }
            if (mode === 'swapped-owner') {
                const a = wrappers[0].getAttribute('data-cem-registry');
                const b = wrappers[1].getAttribute('data-cem-registry');
                wrappers[0].setAttribute('data-cem-registry', b);
                declarations[0].setAttribute('data-cem-ssr-registry', b);
                wrappers[1].setAttribute('data-cem-registry', a);
                declarations[1].setAttribute('data-cem-ssr-registry', a);
            }
            let renders = 0;
            let changed = false;
            const observer = new MutationObserver(() => { changed = true; });
            for (const host of hosts) {
                host.addEventListener('cem-demo-render', () => ++renders);
                observer.observe(host, { childList: true, characterData: true, subtree: true });
            }
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const runtime = new CemElementRuntime({
                retainedStylesheets: {},
                processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); },
            });
            runtime.install(window);
            await Promise.all(declarations.map(declaration => runtime.whenDeclarationSettled(declaration)));
            const { defineCemDemoElement, setCemDemoSsrRegistryVerifier } =
                await import('/packages/cem-demo-element/dist/cem-demo-element.js');
            if (mode !== 'no-verifier') setCemDemoSsrRegistryVerifier(document, runtime.verifyCemDemoSsrRegistry.bind(runtime));
            defineCemDemoElement(window.customElements);
            await Promise.all(hosts.map(host => host.updateComplete));
            if (mode === 'matched') {
                await Promise.all(previews.map(preview => runtime.whenRenderSettled(preview.parentElement)));
            }
            const states = hosts.map(host => host.state);
            changed ||= observer.takeRecords().length > 0;
            observer.disconnect();
            if (mode === 'matched') {
                hosts[0].source = '<button>Unproved update</button>';
                await hosts[0].render();
            }
            return {
                states, renders, changed, focus: document.activeElement === focus,
                retained: previews.every((preview, index) => preview.isConnected
                    && preview.parentElement.firstChild === islands[index]
                    && wrappers[index].querySelector('strong') === preview),
                labels: previews.map(preview => preview.textContent),
                spacing: getComputedStyle(previews[0]).letterSpacing,
                styleRetained: declarations[0].querySelector('style[data-cem-declaration-style]') === style,
                changeRefused: mode !== 'matched' || hosts[0].state === 'error',
                previews: previews.map(preview => runtime.diagnosticsFor(preview.parentElement).map(item => item.code)),
                declarations: declarations.map(declaration => runtime.diagnosticsFor(declaration)
                    .map(item => item.code).filter(code => code !== 'cem.processing_host.worker_startup_fallback')),
            };
        }, mode);
        assert.equal(result.retained && result.focus && result.changeRefused, true, JSON.stringify(result));
        assert.equal(result.renders, 0);
        assert.equal(result.changed, false);
        assert.deepEqual(result.labels, ['First preview', 'Second preview']);
        const ambiguousOwner = ['moved-declaration', 'swapped-owner', 'no-verifier'].includes(mode);
        assert.deepEqual(result.states, mode === 'matched' ? ['ready', 'ready']
            : ambiguousOwner ? ['error', 'error'] : ['error', 'ready'], JSON.stringify(result));
        if (mode === 'matched') {
            assert.deepEqual(result.declarations, [[], []]);
            assert.deepEqual(result.previews, [[], []]);
            assert.equal(result.spacing, '3px');
            assert.equal(result.styleRetained, true);
        } else if (['moved-declaration', 'moved-registry', 'swapped-owner'].includes(mode)) {
            assert.ok(result.declarations[0].length, JSON.stringify(result));
        }
    } finally {
        await page.close();
    }
}

try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = pageOrigin = `http://127.0.0.1:${server.address().port}`;
    await new Promise(resolve => remoteServer.listen(0, '127.0.0.1', resolve));
    const remote = `http://127.0.0.1:${remoteServer.address().port}`;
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
    const run = (...options) => execFileSync(cli, ['transform', '--config', 'ssr.cem', '--no-color', ...options],
        { cwd: temp, stdio: 'pipe' });
    run();
    const htmlPath = path.join(temp, 'dist/demos/index.html');
    const reportPath = path.join(temp, 'dist/demos/ready.json');
    const html = await readFile(htmlPath, 'utf8');
    const report = await readFile(reportPath, 'utf8');
    assert.equal(html.match(/data-cem-ssr-demo-profile="cem-demo-element\/1"/g)?.length, 4);
    assert.deepEqual(JSON.parse(report).participants.map(({ tag, depth }) => [tag, depth]), [
        ['cem-demo-element', 1], ['x-demo-card', 2], ['cem-demo-element', 1], ['cem-demo-element', 1], ['cem-demo-element', 1],
    ]);
    await writeFile(path.join(temp, 'demos.html'), markup.replace('id="html"', 'id="html" src="/ungranted.html"'));
    assert.throws(run, error => /cem.ssr.demo_profile/.test(error.stderr.toString()));
    assert.equal(await readFile(htmlPath, 'utf8'), html);
    assert.equal(await readFile(reportPath, 'utf8'), report);
    pages.set('/client/', markup);
    pages.set('/published/demos/', html);

    await writeFile(path.join(temp, 'demos.html'), localMarkup);
    const localConfig = config.replace('x-demo-card=1.2.3', 'x-local-first=1.2.3,x-local-second=1.2.3');
    await writeFile(path.join(temp, 'ssr.cem'), localConfig);
    run();
    const localHtml = await readFile(htmlPath, 'utf8');
    const localReport = await readFile(reportPath, 'utf8');
    assert.equal(localHtml.match(/data-cem-ssr-registry="ssr-demo-/g)?.length, 2);
    assert.deepEqual(JSON.parse(localReport).participants.map(({ tag, depth }) => [tag, depth]), [
        ['cem-demo-element', 1], ['x-local-first', 2], ['cem-demo-element', 1], ['x-local-second', 2],
    ]);
    await writeFile(path.join(temp, 'demos.html'), localMarkup.replace('</body>', '<x-local-first></x-local-first></body>'));
    assert.throws(run, error => /cem.ssr.participant_unavailable/.test(error.stderr.toString()));
    await writeFile(path.join(temp, 'demos.html'), localMarkup.replace(
        '<template type="text/html"><button type="button">Authored payload</button>',
        '<template type="text/cem-ml">{button | Authored payload}',
    ));
    assert.throws(run, error => /cem.ssr.page_payload_profile/.test(error.stderr.toString()));

    for (const [css, diagnostic] of [
        ['.local-title { background-image: url("./missing.svg"); }', /cem.ssr.css_asset_refused/],
        ['@import "./missing.css";', /cem.ssr.css_closure_refused/],
    ]) {
        await writeFile(path.join(temp, 'demos.html'),
            localMarkup.replace('.local-title { letter-spacing: 3px; }', css));
        assert.throws(run, error => diagnostic.test(error.stderr.toString()));
    }
    assert.equal(await readFile(htmlPath, 'utf8'), localHtml);
    assert.equal(await readFile(reportPath, 'utf8'), localReport);
    pages.set('/local/', localHtml);
    pages.set('/local-frame/', '<!doctype html><html><head><title>Local demo frame</title></head>'
        + '<body><iframe src="/local/"></iframe></body></html>');

    const externalMarkup = '<!doctype html><html><head><title>External demos</title></head><body>'
        + `<cem-demo-element id="external-html" src="${remote}${previewPath}">`
        + '<header slot="legend">External source</header><figure slot="demo"></figure>'
        + '<template slot="source"></template></cem-demo-element>'
        + `<cem-demo-element id="external-cem" type="cem-ml" src="${remote}${cemPath}"></cem-demo-element>`
        + '</body></html>';
    await writeFile(path.join(temp, 'demos.html'), externalMarkup);
    await writeFile(path.join(temp, 'ssr.cem'), config.replace(',x-demo-card=1.2.3', ''));
    assert.throws(run, error => /cem.ssr.demo_profile/.test(error.stderr.toString()));
    assert.equal(await readFile(htmlPath, 'utf8'), localHtml);
    const mirror = path.join(temp, 'mirror');
    await mkdir(path.join(mirror, 'snippets'), { recursive: true });
    await writeFile(path.join(mirror, previewPath.slice(1)), preview);
    await writeFile(path.join(mirror, cemPath.slice(1)), cem);
    run('--resolver-read-map', `${remote}/=${mirror}`);
    const externalHtml = await readFile(htmlPath, 'utf8');
    assert.equal(JSON.parse(await readFile(reportPath, 'utf8')).usage.resources, 2);
    assert.equal(externalHtml.match(/data-cem-ssr-demo-source=/g)?.length, 2);
    assert.ok(externalHtml.includes(`${remote}/snippets/guide.html`));
    assert.deepEqual(remoteReads, []);
    await writeFile(path.join(temp, 'demos.cem'), `{html | {head | {title | Native external demo}}
        {body | {cem-demo-element @src="${remote}${previewPath}"} }}`);
    await writeFile(path.join(temp, 'ssr.cem'), config.replace(',x-demo-card=1.2.3', '')
        .replace('@src=demos.html', '@src=demos.cem @schema="https://cem.dev/ns/page/1"'));
    run('--resolver-read-map', `${remote}/=${mirror}`);
    const nativeExternal = await readFile(htmlPath, 'utf8');
    assert.match(nativeExternal, /data-cem-ssr-demo-source=/u);
    assert.ok(nativeExternal.includes(`${remote}/snippets/guide.html`));
    pages.set('/external/', externalHtml);
    pages.set('/external-frame/', '<!doctype html><html><head><title>Demo frame</title></head>'
        + '<body><iframe src="/external/"></iframe></body></html>');
    const externalGrants = [
        { documentOrigin: origin, url: remote + previewPath, contentType: 'text/html' },
        { documentOrigin: origin, url: remote + cemPath, contentType: 'text/cem-ml' },
    ];

    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch({ headless: true });
        try {
            const client = await observe(browser, origin, 'client');
            assert.deepEqual(client.errors, []);
            assert.deepEqual(client.data.map(row => row.state), ['ready', 'ready', 'ready', 'ready']);
            assert.deepEqual(client.data.map(row => row.live), ['ReadKeep\xa0focus & textNested preview', 'CEM preview', '', 'Authored live view']);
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
            assert.deepEqual(rejected.data.map(row => row.state), ['error', 'error', 'error', 'error']);
            assert.equal(rejected.errors.length, 4);
            assert.equal(rejected.retained && rejected.focus && rejected.nested, true);
            assert.equal(rejected.renders, 0);
            assert.deepEqual(rejected.mutations, []);
            for (const iframe of [false, true]) {
                for (const mode of ['matched', 'moved-declaration', 'moved-registry', 'swapped-owner', 'changed-explicit-payload',
                    'changed-style', 'missing-style', 'changed-cssom', 'no-verifier']) {
                    await observeLocal(browser, origin, mode, iframe);
                }
                for (const mode of ['matched', 'no-reader', 'no-grant', 'app-denied', 'stale', 'redirect', 'binding-changed']) {
                    remoteMode = mode;
                    remoteReads.length = 0;
                    const result = await observeExternal(browser, origin + '/external/',
                        mode === 'no-grant' ? [] : externalGrants, mode, iframe);
                    assert.equal(result.retained && result.focus, true, `${mode}: ${JSON.stringify(result)}`);
                    assert.equal(result.renders, 0);
                    assert.equal(result.href, `${remote}/snippets/guide.html`);
                    const fullyDenied = ['no-reader', 'no-grant', 'app-denied'].includes(mode);
                    assert.deepEqual(result.states, mode === 'matched' ? ['ready', 'ready']
                        : fullyDenied ? ['error', 'error'] : ['error', 'ready'], `${mode}: ${JSON.stringify(result)}`);
                    assert.deepEqual(remoteReads.map(read => read.pathname).sort(),
                        fullyDenied ? [] : (mode === 'binding-changed' ? [cemPath] : [cemPath, previewPath]).sort());
                    assert.ok(remoteReads.every(read => read.cookie === undefined));
                    if (mode === 'matched') {
                        assert.deepEqual(result.source, [preview, cem]);
                        assert.equal(result.changeRefused, true);
                    }
                }
            }
            console.log(`${engine.name()} ${browser.version()}: inline and external demos retain their nodes; stale sources and moved registries are refused`);
        } finally {
            await browser.close();
        }
    }
    assert.deepEqual(missing, []);
} catch (error) {
    if (error.stderr) process.stderr.write(error.stderr);
    throw error;
} finally {
    await Promise.all([server, remoteServer].map(server => new Promise(resolve => server.close(resolve))));
    await rm(temp, { recursive: true, force: true });
}
