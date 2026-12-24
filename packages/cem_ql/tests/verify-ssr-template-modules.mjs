import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const workspace = fileURLToPath(new URL('../../../', import.meta.url));
const runtime = '/packages/cem-elements/dist/';
const temp = await mkdtemp(path.join(os.tmpdir(), 'cem-ssr-template-modules-'));
const cli = path.join(workspace, `dist/target/cem_ml_cli/debug/cem-ml${process.platform === 'win32' ? '.exe' : ''}`);
const pages = new Map();
const resourceReads = [];
const sources = new Map();
const externalMapPath = '/maps/imports.json';
const externalMapTarget = '/maps/modules/value.cemt';
let redirectMap = false;
let pageOrigin;
function serve(handler) {
    const server = http.createServer((request, response) => {
        const url = new URL(request.url, 'http://localhost');
        handler(url, request, response).catch(() => response.writeHead(500).end());
    });
    return {
        start: async () => {
            await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
            return `http://127.0.0.1:${server.address().port}`;
        },
        stop: () => new Promise(resolve => server.close(resolve)),
    };
}
const pageServer = serve(async (url, _request, response) => {
    if (pages.has(url.pathname)) {
        response.writeHead(200, { 'Content-Type': 'text/html' }).end(pages.get(url.pathname));
    } else if (url.pathname.startsWith(runtime)) {
        const file = path.resolve(workspace, '.' + url.pathname);
        assert.ok(file.startsWith(path.join(workspace, runtime.slice(1))));
        response.writeHead(200, { 'Content-Type': file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' })
            .end(await readFile(file));
    } else {
        response.writeHead(404).end();
    }
});
const resourceServer = serve(async (url, request, response) => {
    resourceReads.push({ path: url.pathname, cookie: request.headers.cookie });
    if (redirectMap && url.pathname === externalMapPath) {
        response.writeHead(302, { Location: '/redirected-map.json', 'Access-Control-Allow-Origin': pageOrigin }).end();
        return;
    }
    const body = sources.get(url.pathname);
    if (body === undefined) {
        response.writeHead(404).end();
        return;
    }
    response.writeHead(200, {
        'Content-Type': url.pathname.endsWith('.html') ? 'text/html' : url.pathname.endsWith('.json') ? 'application/json' : 'text/cem-ml',
        'Access-Control-Allow-Origin': pageOrigin,
    }).end(body);
});

function transform(origin, readMap = false) {
    const args = ['transform', '--config', 'graph.cem', '--no-color'];
    if (readMap) args.push('--resolver-read-map', `${origin}/=${path.join(temp, 'mirror')}`);
    const result = spawnSync(cli, args, { cwd: temp, encoding: 'utf8' });
    assert.ifError(result.error);
    return result;
}

async function observe(browser, url, grants, mode, iframe = false, deniedPath = '', registryMode = '') {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));
    try {
        await page.goto(iframe ? new URL('/frame' + new URL(url).pathname, url).href : url);
        const target = iframe ? page.frames().find(frame => frame.url() === url) : page;
        assert.ok(target, 'The same-origin fixture frame loaded');
        const observation = await target.evaluate(async ({ grants, mode, deniedPath, registryMode }) => {
            const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
            const outer = document.querySelector('x-module-outer');
            const siblingRegistry = document.querySelector('[data-cem-registry="sibling"]');
            if (registryMode === 'moved-host') siblingRegistry.append(outer);
            if (registryMode === 'moved-registry') {
                siblingRegistry.append(document.querySelector('[data-cem-registry="consumer"]'));
            }
            if (registryMode === 'moved-declaration') {
                siblingRegistry.append(document.querySelector('cem-element[tag=x-module-inner]'));
            }
            if (deniedPath) {
                const { grantCemApplicationNetwork } = await import('/packages/cem-elements/dist/index.js');
                const app = document.createElement('cem-application');
                app.id = 'map-consumer';
                outer.before(app);
                app.append(outer);
                const ruleSet = document.createElement('template');
                ruleSet.innerHTML = '<export api="network" to="map-consumer"></export>';
                for (const grant of grants) {
                    const url = new URL(grant.url);
                    if (url.pathname === deniedPath) continue;
                    const rule = document.createElement('allow');
                    for (const [name, value] of Object.entries({
                        transport: 'http', scheme: 'http', host: url.hostname,
                        port: url.port, path: url.pathname, methods: 'GET',
                    })) rule.setAttribute(name, value);
                    ruleSet.content.firstElementChild.append(rule);
                }
                grantCemApplicationNetwork(null, app, ruleSet.content.firstElementChild);
            }
            const originalChild = outer.querySelector('x-module-inner');
            const originalOutput = originalChild?.querySelector('article');
            const content = originalOutput?.outerHTML;
            const form = originalOutput?.querySelector('form');
            const input = form?.querySelector('input');
            if (mode === 'stateful' && input) {
                input.value = 'Edited before hydration';
                input.focus();
                input.setSelectionRange(1, 5);
            }
            const markers = [...outer.querySelectorAll('template[data-cem-ssr-profile]')];
            const mutations = [];
            const observer = new MutationObserver(records => mutations.push(...records));
            observer.observe(outer, { childList: true, characterData: true, subtree: true });
            const runtime = new CemElementRuntime({
                ssrCrossOriginReads: grants,
                ...(mode !== 'stateful' && {
                    processingWorkerFactory: () => { throw new Error('Use main-thread runtime'); },
                }),
            });
            const innerDeclaration = document.querySelector('cem-element[tag=x-module-inner]');
            const writes = [];
            if (registryMode) {
                const records = runtime.verifiedSsrDeclarations;
                records.set = function (element, value) {
                    writes.push(element === innerDeclaration ? 'inner' : 'other');
                    return WeakMap.prototype.set.call(this, element, value);
                };
            }
            if (registryMode === 'replaced-ancestor') {
                const fetch = window.fetch.bind(window);
                window.fetch = async (...args) => {
                    const response = await fetch(...args);
                    if (new URL(response.url).pathname === '/external/child.html') {
                        // Keep every path name, the direct owner and its parent.
                        const ancestor = document.querySelector('[data-cem-registry="outer"]');
                        const replacement = ancestor.cloneNode(false);
                        ancestor.replaceWith(replacement);
                        replacement.append(...ancestor.childNodes);
                    }
                    return response;
                };
            }
            if (registryMode === 'failed-definition') {
                const define = customElements.define.bind(customElements);
                customElements.define = (name, ...args) => {
                    if (name === 'x-module-inner') throw new DOMException('Test definition failure', 'NotSupportedError');
                    return define(name, ...args);
                };
            }
            runtime.install(window);
            const settle = (promise, phase) => {
                let timeout;
                return Promise.race([promise, new Promise((_, reject) => {
                    timeout = setTimeout(() => reject(new Error(`Timed out during ${phase}: ${JSON.stringify(
                        [outer, ...document.querySelectorAll('cem-element')].flatMap(node => runtime.diagnosticsFor(node))
                    )}`)), 15000);
                })]).finally(() => clearTimeout(timeout));
            };
            for (const declaration of document.querySelectorAll('cem-element')) {
                await settle(runtime.whenDeclarationSettled(declaration), declaration.getAttribute('tag'));
            }
            await settle(runtime.whenRenderSettled(outer), 'outer render');
            const child = outer.querySelector('x-module-inner');
            if (mode === 'client' && !child) throw new Error(JSON.stringify(runtime.diagnosticsFor(outer)));
            if (child) await settle(runtime.whenRenderSettled(child), 'child render');
            const article = child?.querySelector('article');
            const snapshot = mode === 'stateful' && markers.every(node => !node.hasAttribute('data-cem-ssr-profile'))
                ? runtime.readInstanceSnapshot(child) : undefined;
            const initialMutations = [...mutations, ...observer.takeRecords()].map(record => record.target.nodeName);
            observer.disconnect();
            const focusRetained = document.activeElement === input && input?.selectionStart === 1 && input?.selectionEnd === 5;
            let updated;
            if (snapshot && input) {
                input.value = 'Edited after hydration';
                input.dispatchEvent(new Event('input', { bubbles: true }));
                await runtime.whenRenderSettled(child);
                updated = article.querySelector('p')?.textContent;
            }
            let siblingContents;
            if (siblingRegistry && registryMode === 'matched') {
                const siblingHost = document.createElement('x-module-outer');
                siblingRegistry.append(siblingHost);
                await settle(runtime.whenRenderSettled(siblingHost), 'sibling render');
                siblingContents = siblingHost.innerHTML;
            }
            return {
                siblingContents,
                writes,
                verified: runtime.verifiedSsrDeclarations.has(innerDeclaration),
                text: [...(article?.querySelectorAll('strong') ?? [])].map(node => node.textContent),
                retained: !!originalOutput && originalChild === child && originalOutput === article,
                unchanged: article?.outerHTML === content,
                markers: markers.map(node => node.hasAttribute('data-cem-ssr-profile')),
                diagnostics: [...runtime.diagnosticsFor(outer), ...runtime.diagnosticsFor(child ?? outer),
                    ...[...document.querySelectorAll('cem-element')].flatMap(node => runtime.diagnosticsFor(node))]
                    .map(({ code, message }) => [code, message]),
                ...(mode === 'stateful' && {
                    focus: focusRetained,
                    updated,
                    initialMutations,
                    inputRetained: input === article?.querySelector('input'),
                    slice: snapshot?.slices?.message,
                    formValue: snapshot?.formData?.profile?.message,
                }),
            };
        }, { grants, mode, deniedPath, registryMode });
        assert.deepEqual(pageErrors, []);
        return observation;
    } finally {
        await page.close();
    }
}

try {
    pageOrigin = await pageServer.start();
    const resourceOrigin = await resourceServer.start();
    const modules = {
        '/outer.cemt': '{module | {template @name=get @visibility=public | {body | {strong | Outer}}}}',
        '/nested/entry.cemt': '{module-map | {scope @prefix="./" | {import @specifier=leaf @target="./must-not-read.cemt"}{import @specifier=local @target="./local.cemt"}}}'
            + '{module | {import @as=leaf @src=leaf}{import @as=local @src=local}{template @name=get @visibility=public | {body | {call @from=leaf @template=get}{call @from=local @template=get}}}}',
        '/nested/value.cemt': '{module | {template @name=get @visibility=public | {body | {strong | Inner}}}}',
        '/nested/local.cemt': '{module | {template @name=get @visibility=public | {body | {strong | Local}}}}',
    };
    for (const [url, text] of Object.entries(modules)) {
        const file = path.join(temp, 'mirror', url.slice(1));
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, text);
        sources.set(url, text);
    }
    const externalPath = '/external/child.html';
    const relativeModule = '/external/relative.cemt';
    const externalSource = '<cem-element tag="x-module-inner" version="1.2.3">'
        + '<template id="x-module-inner" type="text/cem-ml">'
        + '{module | {import @as=value @src="./relative.cemt"}{import @as=page @src=page-value}{slice @name=message | Ready}{body |'
        + '{article | {call @from=value @template=get}{call @from=page @template=get}{p | {$ message}}'
        + '{form @id=module-form @name=profile | {input @name=message @value=Ready @slice=message @slice-event=input}}}}}'
        + '</template></cem-element>';
    const relativeSource = '{module | {template @name=get @visibility=public | {body | {strong | Relative}}}}';
    await mkdir(path.join(temp, 'mirror', 'external'), { recursive: true });
    for (const [url, text] of [[externalPath, externalSource], [relativeModule, relativeSource]]) {
        await writeFile(path.join(temp, 'mirror', url.slice(1)), text);
        sources.set(url, text);
    }
    const body = '<cem-element tag="x-module-outer" version="1.2.3">'
        + '<template id="x-module-outer" type="text/cem-ml">{section | {x-module-inner}}</template>'
        + '</cem-element><cem-element tag="x-module-inner" version="1.2.3">'
        + '<template id="x-module-inner" type="text/cem-ml">'
        + `{module-map | {import @specifier=leaf @target="${resourceOrigin}/outer.cemt"}{import @specifier=entry @target="${resourceOrigin}/nested/entry.cemt"}{scope @prefix="${resourceOrigin}/nested/" | {import @specifier=leaf @target="${resourceOrigin}/nested/value.cemt"}}}`
        + '{module | {import @as=leaf @src=leaf}{import @as=entry @src=entry}'
        + '{body | {article | {call @from=leaf @template=get}{call @from=entry @template=get}}}}'
        + '</template></cem-element><x-module-outer></x-module-outer>';
    const authored = `<!doctype html><html><head><title>Scoped modules</title></head><body>${body}</body></html>`;
    const documentMap = JSON.stringify({
        imports: { 'page-value': resourceOrigin + '/outer.cemt' },
        scopes: { [resourceOrigin + '/external/']: { 'page-value': resourceOrigin + '/nested/value.cemt' } },
    });
    const mapScript = `<script type="importmap">${documentMap}</script>`;
    await writeFile(path.join(temp, 'page.html'), authored);
    const params = {
        'page-url': `${pageOrigin}/published/`,
        'consumer-versions': 'x-module-outer=1.9.0,x-module-inner=1.9.0',
        'max-depth': 8, 'max-instances': 8, 'max-render-passes': 8, 'max-resources': 16,
        'max-bytes': 1048576, 'wall-ms': 60000, 'cpu-ms': 10000,
    };
    await writeFile(path.join(temp, 'graph.cem'), `{run |
        {import @id=page @src=page.html |
          {transform @id=ssr @src="builtin:cem-elements/ssr-page.cemt" @entrypoint="ssr:render-page" |
            ${Object.entries(params).map(([key, value]) => `{param @name=${key} @value="${value}"}`).join('\n')}
            {export @id=html @out=out.html @content-type=text/html}
            {export @id=summary @out=ready.json @content-type=application/vnd.cem.ssr-report+json}
          }
        }
    }`);
    const built = transform(resourceOrigin, true);
    assert.equal(built.status, 0, built.stderr);
    const output = await readFile(path.join(temp, 'out.html'), 'utf8');
    const ready = await readFile(path.join(temp, 'ready.json'), 'utf8');
    assert.match(output, /<strong>Outer<\/strong><strong>Inner<\/strong><strong>Local<\/strong>/u);
    assert.match(output, /data-cem-ssr-modules=/u);
    assert.equal(JSON.parse(ready).usage.resources, 4);
    const denied = transform(resourceOrigin);
    assert.notEqual(denied.status, 0, denied.stdout);
    assert.match(denied.stderr, /cem\.ssr\.template_import/u);
    assert.equal(await readFile(path.join(temp, 'out.html'), 'utf8'), output);
    assert.equal(await readFile(path.join(temp, 'ready.json'), 'utf8'), ready);
    assert.deepEqual(resourceReads, []);

    const externalAuthored = authored.slice(0, authored.indexOf('<cem-element tag="x-module-inner"')).replace('</head>', mapScript + '</head>')
        + `<cem-element tag="x-module-inner" version="1.2.3" src="${resourceOrigin}${externalPath}#x-module-inner"></cem-element>`
        + '<x-module-outer></x-module-outer></body></html>';
    await writeFile(path.join(temp, 'page.html'), externalAuthored);
    const externalBuild = transform(resourceOrigin, true);
    assert.equal(externalBuild.status, 0, externalBuild.stderr);
    const externalOutput = await readFile(path.join(temp, 'out.html'), 'utf8');
    assert.equal(JSON.parse(await readFile(path.join(temp, 'ready.json'), 'utf8')).usage.resources, 3);
    assert.match(externalOutput, /<strong>Relative<\/strong>/u);
    assert.match(externalOutput, /data-cem-ssr-declaration=/u);
    assert.match(externalOutput, /data-cem-ssr-modules=/u);
    assert.match(externalOutput, /data-cem-ssr-document-map="[0-9a-f]{64}"/u);
    assert.ok(externalOutput.includes(mapScript));
    assert.match(externalOutput, /<strong>Inner<\/strong>/u);
    pages.set('/external-group/', externalOutput);
    pages.set('/frame/external-group/', '<!doctype html><iframe src="/external-group/"></iframe>');
    const mapBinding = `<meta name="cem-module-map" content="${resourceOrigin}${externalMapPath}">`;
    const externalMapSource = JSON.stringify({ imports: { 'page-value': './modules/value.cemt' } });
    for (const [url, text] of [
        [externalMapPath, externalMapSource],
        [externalMapTarget, modules['/nested/value.cemt'].replace('Inner', 'Map-relative')],
    ]) {
        const local = path.join(temp, 'mirror', url.slice(1));
        await mkdir(path.dirname(local), { recursive: true });
        await writeFile(local, text);
        sources.set(url, text);
    }
    const mapAuthored = externalAuthored.replace(mapScript, mapBinding).replace('{section | {x-module-inner}}',
        '{module | {import @as=page @src=page-value}{body | {section | {call @from=page @template=get}{x-module-inner}}}}');
    await writeFile(path.join(temp, 'page.html'), mapAuthored);
    const mapBuild = transform(resourceOrigin, true);
    assert.equal(mapBuild.status, 0, mapBuild.stderr);
    const mapOutput = await readFile(path.join(temp, 'out.html'), 'utf8');
    const mapReady = await readFile(path.join(temp, 'ready.json'), 'utf8');
    assert.match(mapOutput, /<strong>Map-relative<\/strong>/u);
    assert.match(mapOutput, /data-cem-ssr-external-map=/u);
    assert.ok(mapOutput.includes(mapBinding));
    assert.equal(JSON.parse(mapReady).usage.resources, 5);
    const deniedMap = transform(resourceOrigin);
    assert.notEqual(deniedMap.status, 0, deniedMap.stdout);
    assert.match(deniedMap.stderr, /cem\.ssr\.external_import_map/u);
    assert.equal(await readFile(path.join(temp, 'out.html'), 'utf8'), mapOutput);
    assert.equal(await readFile(path.join(temp, 'ready.json'), 'utf8'), mapReady);
    const scopedAuthored = mapAuthored.replace('<body>', '<body><section data-cem-registry="outer">')
        .replace('<cem-element tag="x-module-inner"', '<section data-cem-registry="middle"><section data-cem-registry="consumer"><cem-element tag="x-module-inner"')
        .replace('</body>', '</section></section></section><section data-cem-registry="sibling"></section></body>');
    await writeFile(path.join(temp, 'page.html'), scopedAuthored);
    const scopedBuild = transform(resourceOrigin, true);
    assert.equal(scopedBuild.status, 0, scopedBuild.stderr);
    const scopedOutput = await readFile(path.join(temp, 'out.html'), 'utf8');
    assert.match(scopedOutput, /data-cem-ssr-registry="outer"/u);
    assert.match(scopedOutput, /data-cem-ssr-registry="outer\/middle\/consumer"/u);
    pages.set('/scoped-registry/', scopedOutput);
    pages.set('/frame/scoped-registry/', '<!doctype html><iframe src="/scoped-registry/"></iframe>');
    const siblingAuthored = scopedAuthored.replace('<x-module-outer></x-module-outer>', '')
        .replace('data-cem-registry="sibling"></section>', 'data-cem-registry="sibling"><x-module-outer></x-module-outer></section>');
    await writeFile(path.join(temp, 'page.html'), siblingAuthored);
    const siblingBuild = transform(resourceOrigin, true);
    assert.notEqual(siblingBuild.status, 0, siblingBuild.stdout);
    assert.match(siblingBuild.stderr, /cem\.ssr\.participant_unavailable/u);
    assert.equal(await readFile(path.join(temp, 'out.html'), 'utf8'), scopedOutput);
    pages.set('/external-map/', mapOutput);
    pages.set('/frame/external-map/', '<!doctype html><iframe src="/external-map/"></iframe>');
    pages.set('/published/', output);
    pages.set('/client/', authored);
    const grants = Object.keys(modules).map(url => ({
        documentOrigin: pageOrigin, url: resourceOrigin + url, contentType: 'text/cem-ml',
    }));
    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch({ headless: true });
        try {
            const client = await observe(browser, pageOrigin + '/client/', [], 'client');
            assert.deepEqual(client.text, ['Outer', 'Inner', 'Local'], JSON.stringify(client));
            resourceReads.length = 0;
            const matched = await observe(browser, pageOrigin + '/published/', grants, 'hydrate');
            assert.deepEqual(matched.text, client.text);
            assert.deepEqual(matched.diagnostics, []);
            assert.equal(matched.retained, true);
            assert.deepEqual(matched.markers, [false, false]);
            assert.deepEqual(resourceReads.map(entry => entry.path), Object.keys(modules));
            assert.ok(resourceReads.every(entry => entry.cookie === undefined));

            for (const scenario of ['ungranted', 'stale', 'missing-receipt']) {
                resourceReads.length = 0;
                const granted = scenario === 'ungranted' ? grants.slice(0, -1) : grants;
                if (scenario === 'missing-receipt') pages.set('/published/', output.replace(/ data-cem-ssr-modules="[^"]*"/u, ''));
                if (scenario === 'stale') sources.set('/nested/local.cemt', modules['/nested/local.cemt'].replace('Local', 'Stale'));
                const refused = await observe(browser, pageOrigin + '/published/', granted, 'hydrate');
                sources.set('/nested/local.cemt', modules['/nested/local.cemt']);
                pages.set('/published/', output);
                assert.ok(refused.diagnostics.some(([code]) => code === 'cem-element.hydration_native_refused'), JSON.stringify(refused));
                assert.equal(refused.retained && refused.unchanged, true, scenario);
                assert.deepEqual(refused.markers, [true, true]);
                assert.deepEqual(refused.text, client.text);
                const expectedReads = scenario === 'missing-receipt' ? []
                    : scenario === 'ungranted' ? Object.keys(modules).slice(0, -1) : Object.keys(modules);
                assert.deepEqual(resourceReads.map(entry => entry.path), expectedReads);
                assert.ok(resourceReads.every(entry => entry.cookie === undefined));
            }
            const externalGrants = [
                { documentOrigin: pageOrigin, url: resourceOrigin + externalPath, contentType: 'text/html' },
                { documentOrigin: pageOrigin, url: resourceOrigin + relativeModule, contentType: 'text/cem-ml' },
                { documentOrigin: pageOrigin, url: resourceOrigin + '/nested/value.cemt', contentType: 'text/cem-ml' },
            ];
            for (const iframe of [false, true]) {
                resourceReads.length = 0;
                const externalGroup = await observe(browser, pageOrigin + '/external-group/', externalGrants, 'stateful', iframe);
                assert.deepEqual(externalGroup.diagnostics, [], JSON.stringify(externalGroup));
                assert.deepEqual(externalGroup.markers, [false, false]);
                assert.deepEqual(externalGroup.text, ['Relative', 'Inner']);
                assert.ok(externalGroup.retained && externalGroup.inputRetained && externalGroup.focus);
                assert.deepEqual(externalGroup.initialMutations, []);
                assert.equal(externalGroup.slice, 'Ready');
                assert.equal(externalGroup.formValue, 'Edited before hydration');
                assert.equal(externalGroup.updated, 'Edited after hydration', JSON.stringify(externalGroup));
                assert.deepEqual(resourceReads.map(entry => entry.path), [externalPath, relativeModule, '/nested/value.cemt']);
                for (const scenario of ['stale', 'ungranted', 'changed-map']) {
                    if (scenario === 'stale') sources.set(relativeModule, relativeSource.replace('Relative', 'Modified'));
                    if (scenario === 'changed-map') pages.set('/external-group/',
                        externalOutput.replace(mapScript, mapScript.replace('/nested/value.cemt', '/outer.cemt')));
                    resourceReads.length = 0;
                    const refused = await observe(browser, pageOrigin + '/external-group/',
                        scenario === 'ungranted' ? externalGrants.slice(0, 1) : externalGrants, 'hydrate', iframe);
                    sources.set(relativeModule, relativeSource);
                    pages.set('/external-group/', externalOutput);
                    assert.deepEqual(refused.markers, [true, true], JSON.stringify(refused));
                    assert.ok(refused.retained && refused.unchanged);
                    assert.ok(refused.diagnostics.some(([code]) => code === 'cem-element.hydration_native_refused'));
                    assert.deepEqual(resourceReads.map(entry => entry.path),
                        scenario === 'stale' ? [externalPath, relativeModule] : [externalPath]);
                }
            }
            const mapGrants = [
                ...externalGrants.slice(0, 2),
                { documentOrigin: pageOrigin, url: resourceOrigin + externalMapPath, contentType: 'application/json' },
                { documentOrigin: pageOrigin, url: resourceOrigin + externalMapTarget, contentType: 'text/cem-ml' },
            ];
            for (const iframe of [false, true]) {
                const url = pageOrigin + '/external-map/';
                resourceReads.length = 0;
                const adopted = await observe(browser, url, mapGrants, 'stateful', iframe);
                assert.deepEqual(adopted.diagnostics, [], JSON.stringify(adopted));
                assert.deepEqual(adopted.markers, [false, false]);
                assert.deepEqual(adopted.initialMutations, []);
                assert.deepEqual(adopted.text, ['Relative', 'Map-relative']);
                assert.ok(adopted.retained && adopted.focus && adopted.inputRetained);
                assert.equal(adopted.updated, 'Edited after hydration');
                assert.deepEqual(resourceReads.map(entry => entry.path), [externalPath, externalMapPath, externalMapTarget, relativeModule]);
                assert.ok(resourceReads.every(entry => entry.cookie === undefined));
                for (const scenario of ['stale-map', 'redirected-map', 'changed-binding', 'missing-receipt', 'no-map-grant', 'no-consumer-grant']) {
                    if (scenario === 'stale-map') sources.set(externalMapPath, externalMapSource.replace('value', 'other'));
                    if (scenario === 'redirected-map') redirectMap = true;
                    if (scenario === 'changed-binding') pages.set('/external-map/', mapOutput.replace(mapBinding,
                        mapBinding.replace('/maps/imports.json', '/maps/changed.json')));
                    if (scenario === 'missing-receipt') pages.set('/external-map/',
                        mapOutput.replace(/ data-cem-ssr-external-map="[^"]*"/u, ''));
                    resourceReads.length = 0;
                    const result = await observe(browser, url,
                        scenario === 'no-map-grant' ? mapGrants.filter(grant => !grant.url.endsWith(externalMapPath)) : mapGrants,
                        'hydrate', iframe, scenario === 'no-consumer-grant' ? externalMapPath : '');
                    sources.set(externalMapPath, externalMapSource);
                    redirectMap = false;
                    pages.set('/external-map/', mapOutput);
                    assert.deepEqual(result.markers, [true, true], `${scenario}: ${JSON.stringify(result)}`);
                    assert.ok(result.retained && result.unchanged && result.diagnostics.some(([code]) =>
                        code === 'cem-element.hydration_native_refused'));
                    assert.deepEqual(resourceReads.map(entry => entry.path),
                        ['stale-map', 'redirected-map'].includes(scenario) ? [externalPath, externalMapPath] : [externalPath]);
                }
            }
            for (const iframe of [false, true]) {
                resourceReads.length = 0;
                const url = pageOrigin + '/scoped-registry/';
                const scoped = await observe(browser, url, mapGrants, 'stateful', iframe, '', 'matched');
                assert.deepEqual(scoped.diagnostics, [], JSON.stringify(scoped));
                assert.deepEqual(scoped.markers, [false, false]);
                assert.deepEqual(scoped.writes, ['inner']);
                assert.equal(scoped.verified, true);
                assert.deepEqual(scoped.initialMutations, []);
                assert.ok(scoped.retained && scoped.focus && scoped.inputRetained);
                assert.equal(scoped.siblingContents, '');
                assert.equal(scoped.updated, 'Edited after hydration');
                assert.deepEqual(resourceReads.map(entry => entry.path), [externalPath, externalMapPath, externalMapTarget, relativeModule]);
                for (const scenario of ['replaced-ancestor', 'failed-definition']) {
                    resourceReads.length = 0;
                    const refused = await observe(browser, url, mapGrants, 'hydrate', iframe, '', scenario);
                    assert.deepEqual(refused.writes, [], JSON.stringify(refused));
                    assert.equal(refused.verified, false);
                    assert.deepEqual(refused.markers, [true, true]);
                    assert.ok(refused.unchanged && refused.retained);
                    assert.ok(refused.diagnostics.some(([code, message]) => scenario === 'replaced-ancestor'
                        ? message === 'cem.ssr.resume_stale_declaration'
                        : code === 'cem-element.browser_define_failed'), JSON.stringify(refused));
                    assert.deepEqual(resourceReads.map(entry => entry.path), [externalPath]);
                }
                for (const scenario of ['moved-host', 'moved-declaration', 'moved-registry', 'denied-map']) {
                    resourceReads.length = 0;
                    const refused = await observe(browser, url, mapGrants, 'hydrate', iframe,
                        scenario === 'denied-map' ? externalMapPath : '', scenario);
                    assert.deepEqual(refused.markers, [true, true], JSON.stringify(refused));
                    assert.ok(refused.unchanged && refused.retained);
                    assert.ok(refused.diagnostics.length, scenario);
                    assert.deepEqual(resourceReads.map(entry => entry.path), scenario === 'denied-map' ? [externalPath] : []);
                }
            }
            console.log(`${engine.name()} ${browser.version()}: nested declaration registries preserve ownership, module resolution and application grants`);
        } finally {
            await browser.close();
        }
    }
} finally {
    await Promise.all([pageServer.stop(), resourceServer.stop()]);
    await rm(temp, { recursive: true, force: true });
}
