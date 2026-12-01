import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const temp = await mkdtemp(path.join(os.tmpdir(), 'cem-config-resume-'));
const runtimeDirectory = path.join(root, 'packages/cem-elements/dist');
const runtimePath = '/packages/cem-elements/dist/';
const cli = path.join(root, `dist/target/cem_ml_cli/debug/cem-ml${process.platform === 'win32' ? '.exe' : ''}`);
const fixtures = new Map();
const runtimeRequests = [];
const template = '{article | {strong | Configured page}}';
const htmlContent = '<cem-element tag="x-config-card" version="1.2.3">'
    + `<template id="x-config-card" type="text/cem-ml">${template}</template></cem-element>`
    + '<x-config-card></x-config-card>';
const cemContent = '{cem-element @tag=x-config-card @version="1.2.3" | '
    + '{template @id=x-config-card @type="text/cem-ml" |```' + template + '```}}{x-config-card}';
const html = `<!doctype html><html><head><title>Page profiles</title></head><body>${htmlContent}</body></html>`;
const profiles = [
    ['html', 'pages/html.html', html],
    ['markdown', 'pages/markdown.cem.md', '# Page profiles\n\n```cem-ml\n' + cemContent + '\n```\n'],
    ['cem', 'cem.cem', `{html | {head | {title | Page profiles}}{body | ${cemContent}}}`],
];

const server = http.createServer(async (request, response) => {
    try {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (fixtures.has(pathname)) {
            response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(fixtures.get(pathname));
            return;
        }
        if (pathname.startsWith(runtimePath)) {
            const file = path.resolve(runtimeDirectory, pathname.slice(runtimePath.length));
            if (file.startsWith(runtimeDirectory + path.sep)) {
                const bytes = await readFile(file);
                response.writeHead(200, { 'Content-Type': file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' }).end(bytes);
                return;
            }
        }
        runtimeRequests.push(pathname);
        response.writeHead(404).end();
    } catch {
        response.writeHead(500).end();
    }
});

function graphBranch(id, source, origin, identity = '') {
    const params = {
        'page-url': `${origin}/published/{page}/`,
        'consumer-versions': 'x-config-card=1.9.0',
        'max-depth': 8,
        'max-instances': 8,
        'max-render-passes': 8,
        'max-resources': 16,
        'max-bytes': 1048576,
        'wall-ms': 60000,
        'cpu-ms': 10000,
    };
    return `{import @id=${id} @src="${source}" ${identity} |
    {transform @id=${id}-ssr @src="builtin:cem-elements/ssr-page.cemt" @entrypoint="ssr:render-page" |
      ${Object.entries(params).map(([name, value]) => `{param @name=${name} @value="${value}"}`).join('\n      ')}
      {export @id=${id}-html @content-type=text/html @out="dist/{page}/index.html"}
      {export @id=${id}-report @content-type=application/vnd.cem.ssr-report+json @out="dist/{page}/ready.json"}
    }
  }`;
}

async function observe(browser, url, mode, offOrigin, browserErrors) {
    const page = await browser.newPage();
    try {
        const pageOrigin = new URL(url).origin;
        page.on('pageerror', error => browserErrors.push(error.message));
        await page.route('**/*', route => {
            const requested = route.request().url();
            if (new URL(requested).origin === pageOrigin) return route.continue();
            offOrigin.push(requested);
            return route.abort();
        });
        await page.goto(url);
        return await page.evaluate(async mode => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const host = document.querySelector('x-config-card');
            const declaration = document.querySelector('cem-element');
            const existing = host.querySelector('article');
            const island = host.querySelector('template[data-cem-island]');
            if (mode === 'tampered') existing.querySelector('strong').textContent = 'Tampered';
            const original = host.innerHTML;
            const mutations = [];
            const observer = new MutationObserver(events => mutations.push(...events));
            observer.observe(host, { childList: true, characterData: true, attributes: true, subtree: true });
            try {
                const runtime = new CemElementRuntime({
                    processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); },
                });
                runtime.install(window);
                await runtime.whenDeclarationSettled(declaration);
                await runtime.whenRenderSettled(host);
                const article = host.querySelector('article');
                const records = [...mutations, ...observer.takeRecords()];
                const visibleTree = article?.cloneNode(true);
                const runtimeAttributes = [
                    'data-cem-render-scope', 'data-cem-render-node-id', 'data-cem-template-artifact-id',
                    'data-cem-data-revision', 'data-cem-source-fidelity', 'data-cem-source-frame',
                ];
                if (visibleTree) {
                    for (const element of [visibleTree, ...visibleTree.querySelectorAll('*')]) {
                        for (const name of runtimeAttributes) element.removeAttribute(name);
                    }
                }
                // Adoption annotates the live nodes and consumes the routing marker.
                const adoptionAnnotations = [
                    'data-cem-template-artifact-id', 'data-cem-data-revision', 'data-cem-source-fidelity',
                ];
                const unexpected = records.filter(record => {
                    if (record.type !== 'attributes') return true;
                    const node = record.target;
                    const attribute = record.attributeName;
                    return !(
                        (node === island && attribute === 'data-cem-ssr-profile')
                        || (node === host && attribute === 'data-cem-render-scope')
                        || (article?.contains(node) && adoptionAnnotations.includes(attribute))
                    );
                });
                return {
                    article: visibleTree?.outerHTML,
                    retained: Boolean(existing && article === existing),
                    unchanged: host.innerHTML === original,
                    islandRetained: Boolean(island && host.querySelector('template[data-cem-island]') === island),
                    marked: island?.hasAttribute('data-cem-ssr-profile') ?? false,
                    renderMutations: unexpected.map(record => [record.type, record.target.nodeName, record.attributeName]),
                    diagnostics: runtime.diagnosticsFor(host).map(item => item.code),
                };
            } finally {
                observer.disconnect();
            }
        }, mode);
    } finally {
        await page.close();
    }
}

try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    await mkdir(path.join(temp, 'pages'));
    for (const [, source, content] of profiles) await writeFile(path.join(temp, source), content);
    await writeFile(path.join(temp, 'ssr.cem'), `@doc cem-ml 1\n{run |
  ${graphBranch('directory', 'pages/*', origin)}
  ${graphBranch('native', 'cem.cem', origin, '@schema="https://cem.dev/ns/page/1"')}
}\n`);
    execFileSync(cli, ['transform', '--config', 'ssr.cem', '--no-color'], { cwd: temp, stdio: 'pipe' });
    fixtures.set('/client/', html);
    for (const [name, source] of profiles) {
        const destination = path.join(temp, 'dist', name);
        const compiled = await readFile(path.join(destination, 'index.html'), 'utf8');
        assert.match(compiled, /data-cem-ssr-profile="cem-native-inline\/1"/);
        const report = JSON.parse(await readFile(path.join(destination, 'ready.json'), 'utf8'));
        assert.equal(report.route.pageUrl, `${origin}/published/${name}/`);
        assert.ok(report.route.sourceUri.endsWith(source), report.route.sourceUri);
        assert.equal(report.readiness, 'native-ready');
        fixtures.set(`/published/${name}/`, compiled);
    }

    const offOrigin = [];
    const browserErrors = [];
    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch({ headless: true });
        try {
            const baseline = await observe(browser, `${origin}/client/`, 'client', offOrigin, browserErrors);
            assert.deepEqual(baseline.diagnostics, []);
            assert.equal(baseline.article, '<article><strong>Configured page</strong></article>');
            for (const [name] of profiles) {
                const url = `${origin}/published/${name}/`;
                const matched = await observe(browser, url, 'matched', offOrigin, browserErrors);
                const { unchanged: _serializedMarkup, ...adopted } = matched;
                assert.deepEqual(adopted, {
                    article: baseline.article,
                    retained: true,
                    islandRetained: true,
                    marked: false,
                    renderMutations: [],
                    diagnostics: [],
                }, `${engine.name()} ${name}`);
                const tampered = await observe(browser, url, 'tampered', offOrigin, browserErrors);
                assert.equal(tampered.retained, true, `${engine.name()} ${name}`);
                assert.equal(tampered.unchanged && tampered.islandRetained && tampered.marked, true, `${engine.name()} ${name}`);
                assert.equal(tampered.article, '<article><strong>Tampered</strong></article>');
                assert.deepEqual(tampered.renderMutations, []);
                assert.ok(tampered.diagnostics.includes('cem-element.hydration_native_refused'), JSON.stringify(tampered));
            }
            console.log(`${engine.name()} ${browser.version()}: config HTML, CEM-ML and .cem.md match client-first output and refuse tampered ranges`);
        } finally {
            await browser.close();
        }
    }
    assert.deepEqual(runtimeRequests, []);
    assert.deepEqual(offOrigin, []);
    assert.deepEqual(browserErrors, []);
} finally {
    await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
}
