// Real loopback HTTP and WebSocket endpoints record only requests that actually reached them.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium, firefox } from 'playwright';
import { WebSocketServer } from 'ws';

const hits = [];
const heldWorkerBodies = new Map();
let holdStylesheet;
let previewStreamClosed;
let pauseModule;
let moduleMessage = 'Authorized module';
const emptyWasm = Buffer.from('0061736d01000000', 'hex');
const previewDeclaration = await readFile(new URL('../../cem-components/src/components/cem-media-preview/cem-media-preview.xhtml', import.meta.url), 'utf8');
const sockets = new WebSocketServer({ noServer: true });
let streamClosed;
const dist = new URL('../dist/', import.meta.url);
function endpoint() {
    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, 'http://' + req.headers.host);
        if (url.pathname.startsWith('/runtime/')) {
            const file = new URL(url.pathname.slice(9), dist);
            if (!file.href.startsWith(dist.href)) return res.writeHead(404).end();
            res.setHeader('content-type', file.href.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
            try { res.end(await readFile(file)); } catch { res.writeHead(404).end(); }
            return;
        }
        if (url.pathname === '/' || url.pathname === '/frame') {
            res.setHeader('content-type', 'text/html');
            res.end('<!doctype html><title>Application network checks</title><main></main>');
            return;
        }
        hits.push([url.hostname, url.port, req.method, url.pathname]);
        res.setHeader('Access-Control-Allow-Origin', '*');
        if (url.pathname.startsWith('/worker/')) {
            const value = url.pathname.split('/').at(-1).replace('.json', '');
            const send = () => res.writeHead(200, { 'cache-control': 'no-store', 'content-type': 'application/json' })
                .end(JSON.stringify({ label: value + ' value' }));
            const pending = heldWorkerBodies.get(url.pathname);
            if (pending) { heldWorkerBodies.delete(url.pathname); pending(send); }
            else send();
            return;
        }
        if (url.pathname === '/blue/styles/root.css') {
            return res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'no-store' })
                .end('@import "./member.css";');
        }
        if (url.pathname === '/blue/styles/member.css') {
            const send = () => res.writeHead(200, { 'content-type': 'text/css', 'cache-control': 'no-store' })
                .end('article { color: rgb(19, 41, 68) }');
            if (holdStylesheet) {
                const held = holdStylesheet;
                holdStylesheet = undefined;
                held(send);
            } else send();
            return;
        }
        if (url.pathname === '/blue/entry.cemt') {
            return res.writeHead(200, { 'cache-control': 'no-store', 'content-type': 'text/cem-ml' }).end(
                '{module | {import @as=leaf @src="./member.cemt"}{template @name=message @visibility=public | {call @from=leaf @template=message}}}');
        }
        if (url.pathname === '/blue/member.cemt') {
            res.writeHead(200, { 'cache-control': 'no-store', 'content-type': 'text/cem-ml' });
            const finish = () => res.end('{module | {template @name=message @visibility=public | {p | ' + moduleMessage + '}}}');
            if (pauseModule) {
                res.flushHeaders();
                const paused = pauseModule;
                pauseModule = undefined;
                paused({ finish, closed: new Promise(resolve => res.on('close', resolve)) });
            } else finish();
            return;
        }
        if (url.pathname === '/preview/runtime.wasm') {
            return res.writeHead(200, { 'content-type': 'application/wasm' }).end(emptyWasm);
        }
        if (url.pathname === '/preview/runtime/stream') {
            res.writeHead(200, { 'content-type': 'application/wasm' });
            res.write(emptyWasm);
            previewStreamClosed = new Promise(resolve => res.on('close', resolve));
            return;
        }
        if (url.pathname === '/blue/declaration.xhtml') {
            res.writeHead(200, { 'content-type': 'application/xhtml+xml' }).end(
                '<cem-element xmlns="http://www.w3.org/1999/xhtml"><template id="view" type="text/cem-ml">{p | Granted document}</template></cem-element>');
            return;
        }
        if (url.pathname.endsWith('/redirect')) {
            res.writeHead(302, { location: url.searchParams.get('to') }).end();
        } else if (url.pathname.endsWith('/stream')) {
            res.writeHead(200, { 'content-type': 'text/plain' });
            res.write('first');
            streamClosed = new Promise(resolve => res.on('close', resolve));
        } else {
            res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
        }
    });
    server.on('upgrade', (req, socket, head) => {
        hits.push([req.headers.host, 'websocket', req.url]);
        sockets.handleUpgrade(req, socket, head, ws => ws.on('message', data => ws.send(data.toString())));
    });
    return server;
}

const servers = [endpoint(), endpoint()];
try {
    for (const server of servers) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const ports = servers.map(server => server.address().port);
    const hosts = ['firewall.test', 'api.firewall.test', 'api-east.firewall.test', 'deep.api.firewall.test', 'alien.test'];
    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch(engine === chromium
            ? { args: ['--no-proxy-server', '--host-resolver-rules=' + hosts.map(h => 'MAP ' + h + ' 127.0.0.1').join(',')] }
            : { firefoxUserPrefs: { 'network.dns.localDomains': hosts.join(','), 'network.proxy.type': 0 } });
        try {
            for (const mode of ['light', 'iframe']) {
                const page = await browser.newPage();
                try {
                    // A test host exposing one redirect hop. Only the two local fixtures are reachable.
                    await page.exposeFunction('readHop', async address => {
                        const url = new URL(address);
                        assert.ok(hosts.includes(url.hostname) && ports.includes(Number(url.port)));
                        const response = await fetch('http://127.0.0.1:' + url.port + url.pathname + url.search,
                            { redirect: 'manual' });
                        return { status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() };
                    });
                    await page.goto('http://127.0.0.1:' + ports[0]);
                    await verify(page, mode, ports);
                    await verifyPreview(page, mode, ports[0]);
                    await verifyModuleCache(page, mode, ports[0]);
                    await verifyWorkerResources(page, mode, ports[0]);
                    await verifyStylesheetCache(page, mode, ports[0]);
                    console.log(engine.name(), mode, 'passed');
                } finally { await page.close(); }
            }
        } finally { await browser.close(); }
    }
} finally {
    for (const ws of sockets.clients) ws.terminate();
    sockets.close();
    for (const server of servers) { server.closeAllConnections(); server.close(); }
}

async function verify(page, mode, ports) {
    await page.evaluate(async ({ mode, ports }) => {
        const api = await import('/runtime/index.js');
        const create = (doc, name, content) => {
            const app = doc.createElement('cem-application');
            app.id = name;
            app.innerHTML = '<browser-policy>' + content + '</browser-policy>';
            return app;
        };
        function rules(host, path, port, extras = '') {
            return '<allow transport="http" scheme="http" methods="GET HEAD" host="' + host + '" path="' + path
                + '" port="' + port + '" redirect="checked" ' + extras + '></allow>';
        }
        const socketRule = '<allow transport="websocket" scheme="ws" host="firewall.test" path="/blue/socket" credentials="include" port="'+ports[0]+'"></allow>';
        const outer = ports.map(port => rules('**.firewall.test', '/blue/**', port) + rules('firewall.test', '/blue/**', port)).join('') + socketRule;
        const inner = rules('api.firewall.test', '/blue/exact-api', ports[0]) + rules('api-*.firewall.test', '/blue/*/report-*.json', ports[0])
            + rules('*.firewall.test', '/blue/one', ports[0]) + rules('api.firewall.test', '/red', ports[0])
            + rules('**.firewall.test', '/blue/deep', ports[0])
            + ports.map(port => rules('firewall.test', '/blue/**', port)).join('') + socketRule;
        const exp = (id, content, delegate = false) => '<export api="network" to="' + id + '" delegate="' + delegate + '">' + content + '</export>';
        const root = create(document, 'shell', exp('middle', outer, true) + exp('peer', outer));
        const middle = create(document, 'middle', exp('editor', outer).replace('<export ', '<export scope="workspace" '));
        const peer = create(document, 'peer', exp('untrusted', outer));
        const untrusted = create(document, 'untrusted', '');
        document.querySelector('main').append(root); root.append(middle, peer); peer.append(untrusted);
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            frame.src = '/frame';
            const loaded = new Promise(resolve => frame.onload = resolve);
            middle.append(frame); await loaded; doc = frame.contentDocument;
        }
        const leaf = create(doc, 'editor', '<filter api="network">' + inner + '</filter>');
        leaf.firstElementChild.setAttribute('scope', 'workspace');
        (mode === 'iframe' ? doc.body : middle).append(leaf);
        const template = document.createElement('template');
        template.innerHTML = exp('shell', outer, true);
        api.grantCemApplicationNetwork(null, root, template.content.firstElementChild);
        const issueMiddle = () => api.grantCemApplicationNetwork(root, middle);
        const issueLeaf = () => api.grantCemApplicationNetwork(middle, leaf);
        const middleGrant = issueMiddle();
        issueLeaf(); api.grantCemApplicationNetwork(root, peer);
        for (const [issuer, child] of [[peer, untrusted], [root, leaf], [leaf, middle]]) {
            let refused = false;
            try { api.grantCemApplicationNetwork(issuer, child); } catch { refused = true; }
            if (!refused) throw Error('Unauthorized delegation');
        }
        const url = (path, host = 'firewall.test', port = ports[0]) => 'http://' + host + ':' + port + path;
        function request(address, method = 'GET') {
            return { authoredUrl: address, baseUrl: location.href, resolvedUrl: address, method, headers: {},
                resolverIdentity: 'test', contextIdentity: 'test', resourcePolicyStamp: 'test', signal: new AbortController().signal,
                policy: { allowCrossOrigin: true, redirect: 'follow', maxResponseBytes: 4096, timeoutMs: 3000 } };
        }
        const hop = async address => {
            const { status, headers, body } = await window.readHop(address);
            return new Response(body, { status, headers });
        };
        window.run = async (path, host, port, checked, who = leaf) => {
            try {
                const response = await api.openCemApplicationHttpResource(who, request(url(path, host, port)), checked ? hop : undefined);
                for await (const chunk of response.body) { /* drain the granted read */ }
                return 'ok';
            } catch { return 'denied'; }
        };
        window.testDeclaration = async (path, tag) => {
            // Install in the element's own realm, as independently loaded iframe apps do.
            const runtime = doc.defaultView.networkRuntime;
            const declaration = doc.createElement('cem-element');
            declaration.setAttribute('tag', tag);
            declaration.innerHTML = '<template><http-request slice="remote" method="HEAD" url="' + url(path)
                + '"></http-request><output></output></template>';
            leaf.append(declaration);
            await runtime.whenDeclarationSettled(declaration);
            const element = doc.createElement(tag);
            leaf.append(element);
            await runtime.whenRenderSettled(element);
            return () => runtime.readInstanceSnapshot(element).slices.remote?.state;
        };
        window.testExternal = async granted => {
            const app = granted ? leaf : leaf.appendChild(doc.createElement('cem-application'));
            if (!granted) app.id = 'private-view';
            const declaration = doc.createElement('cem-element');
            const tag = granted ? 'external-granted' : 'external-refused';
            declaration.setAttribute('tag', tag);
            declaration.setAttribute('src', url('/blue/declaration.xhtml#view'));
            app.append(declaration);
            await doc.defaultView.networkRuntime.whenDeclarationSettled(declaration).catch(() => {});
            return !!doc.defaultView.customElements.get(tag);
        };
        window.testNativePublication = async () => {
            const runtime = doc.defaultView.networkRuntime;
            async function render(tag, source, native = false) {
                const declaration = doc.createElement('cem-element');
                declaration.setAttribute('tag', tag);
                const template = doc.createElement('template');
                if (native) { template.setAttribute('type', 'text/cem-ml'); template.textContent = source; }
                else template.innerHTML = source;
                declaration.append(template);
                leaf.append(declaration);
                await runtime.whenDeclarationSettled(declaration).catch(() => {});
                const node = doc.createElement(tag);
                leaf.append(node);
                await runtime.whenRenderSettled(node).catch(() => {});
                return node;
            }
            const targets = [
                ['native-image', '<img src="' + url('/red-native-image') + '">', false, 'img[src]'],
                ['native-allowed-image', '<img src="' + url('/blue/unmanaged-image') + '">', false, 'img[src]'],
                ['native-picture', '<img srcset="' + url('/red-srcset') + ' 1x">', false, 'img[srcset]'],
                ['native-iframe', '<iframe src="' + url('/red-embedded') + '"></iframe>', false, 'iframe'],
                ['native-srcdoc', '<iframe srcdoc="&lt;img src=&quot;' + url('/red-srcdoc') + '&quot;&gt;"></iframe>', false, 'iframe'],
                ['native-prefetch', '<link rel=prefetch href="' + url('/red-hint') + '">', false, 'link'],
                ['native-script', '<script src="' + url('/red-script') + '"></script>', false, 'script'],
                ['native-meta', '<meta http-equiv=refresh content="0;url=' + url('/red-refresh') + '">', false, 'meta'],
                ['native-form-target', '<form action="' + url('/red-submit') + '"><button>Submit</button></form>', false, 'form[action]'],
                ['native-submit-override', '<form><button formmethod=get>Submit</button></form>', false, 'button[formmethod]'],
                ['native-form-association', '<button form=host-form>Submit</button>', false, 'button[form]'],
                ['native-inline', '<p style="background-image:u' + String.fromCharCode(92) + '72l(' + url('/red-escaped') + ')">CSS</p>', false, 'p[style]'],
                ['native-css-quoted-comment', '<p style="content:&quot;/*&quot;;background:url('
                    + url('/red-css-quoted-comment') + ');/* */">CSS</p>', false, 'p[style]'],
                ['native-declarative-shadow', '<div><template shadowrootmode=open><span>Shadow</span></template></div>',
                    false, 'template[shadowrootmode]'],
                ['native-blue-ql', '{img @src="' + url('/red-processing-image') + '"}', true, 'img[src]'],
                ['native-svg-image', '<svg><image href="' + url('/red-svg-image') + '"/></svg>', false, 'image[href]'],
            ];
            const refused = [];
            for (const [tag, source, native, selector] of targets) refused.push(!(await render(tag, source, native)).querySelector(selector));
            const safe = await render('native-form-safe', '<form><input name=draft><button>Submit</button></form>');
            const form = safe.querySelector('form');
            const method = form?.getAttribute('method');
            form?.requestSubmit();
            const styled = await render('native-css-source',
                '<style>p{background-image:image-set("' + url('/red-css-image-set') + '" 1x)}</style><p>Safe content</p>');
            const patched = await render('native-css-patch',
                '{attribute @name=tone | color:green}{p @style="{$datadom.attributes.tone}" | Keep this}', true);
            const prior = patched.querySelector('p');
            const styleBefore = prior?.getAttribute('style');
            patched.setAttribute('tone', 'background:url(' + url('/red-patched-css') + ')');
            await runtime.whenRenderSettled(patched).catch(() => {});
            const unchangedPatch = !!prior && patched.querySelector('p') === prior && prior.getAttribute('style') === styleBefore;
            return { refused, method, unchangedPatch, styleBefore, contents: styled.querySelector('p')?.textContent,
                styles: [...doc.querySelectorAll('style')].some(sheet => sheet.textContent.includes('/red-css-image-set')) };
        };
        window.startLive = async () => {
            const { body } = await api.openCemApplicationHttpResource(leaf, request(url('/blue/stream')));
            const iterator = body[Symbol.asyncIterator]();
            const first = await iterator.next();
            if (new TextDecoder().decode(first.value) !== 'first') throw Error('missing first chunk');
            const next = iterator.next().then(() => 'delivered', () => 'revoked');
            const received = [], closed = [];
            let socket;
            await new Promise((resolve, reject) => {
                socket = api.openCemApplicationWebSocket(leaf, url('/blue/socket').replace('http:', 'ws:'), {
                    open() { socket.send('ready'); }, message(data) { received.push(data); resolve(); },
                    closed(reason) { closed.push(reason); reject(Error(reason)); },
                });
            });
            middleGrant.revoke();
            let sendDenied = false;
            try { socket.send('late'); } catch { sendDenied = true; }
            const denied = await window.run('/blue/exact');
            const peerStatus = await window.run('/blue/exact', undefined, undefined, false, peer);
            issueMiddle();
            const stale = await window.run('/blue/exact');
            issueLeaf();
            const fresh = await window.run('/blue/exact');
            return { next: await next, sendDenied, denied, peerStatus, stale, fresh, received, closed };
        };
    }, {mode, ports});
    const frame = mode === 'iframe' ? page.frames().find(frame => frame.url().endsWith('/frame')) : page;
    await frame.evaluate(async () => {
        const { installCemElementRuntime } = await import('/runtime/index.js');
        window.networkRuntime = installCemElementRuntime(window, {
            httpResourcePolicy: { allowCrossOrigin: true }, processingWorkerFactory() { throw Error('Use owned fallback'); },
            loadHttpResource() { throw Error('Legacy page loader must never carry an application request'); },
        });
    });
    for (const [path, tag, expected] of [['/blue/declaration', 'remote-allowed', 'loaded'], ['/red', 'remote-refused', 'failed']]) {
        const before = hits.length;
        await page.evaluate(async ([path, tag]) => { window.readDeclaration = await window.testDeclaration(path, tag); }, [path, tag]);
        await page.waitForFunction(expected => window.readDeclaration() === expected, expected, { timeout: 10000 });
        assert.equal(hits.length - before, expected === 'loaded' ? 1 : 0);
    }
    const requestsBeforePublication = hits.length, address = frame.url();
    const publication = await page.evaluate(() => window.testNativePublication());
    assert.deepEqual(publication, { refused: Array(16).fill(true), method: 'dialog', unchangedPatch: true, styleBefore: 'color:green', contents: 'Safe content', styles: false });
    await frame.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(frame.url(), address);
    assert.equal(hits.length, requestsBeforePublication, 'unmanaged loads must never contact a destination');

    const beforeExternal = hits.length;
    assert.equal(await page.evaluate(() => window.testExternal(true)), true);
    assert.equal(hits.length, beforeExternal + 1);
    assert.equal(await page.evaluate(() => window.testExternal(false)), false, 'An ungranted app cannot reuse the external declaration cache');
    assert.equal(hits.length, beforeExternal + 1, 'No request from the ungranted app');
    const attempt = async (path, host, expected, options = {}) => {
        const before = hits.length;
        const status = await page.evaluate(args => window.run(...args), [path, host, ports[0], !!options.checked]);
        assert.equal(status, expected, host + path);
        assert.equal(hits.length - before, options.hits ?? (expected === 'ok' ? 1 : 0), 'destination hit count for ' + path);
    };
    for (const [host, path, expected] of [
        ['firewall.test','/blue','ok'], ['firewall.test','/blueprint','denied'],
        ['api.firewall.test','/blue/exact-api','ok'], ['api-east.firewall.test','/blue/exact-api','denied'],
        ['api.firewall.test','/red','denied'], ['api.firewall.test','/blue/one','ok'],
        ['deep.api.firewall.test','/blue/one','denied'], ['deep.api.firewall.test','/blue/deep','ok'],
        ['alien.test','/blue/deep','denied'], ['api-east.firewall.test','/blue/a/report-7.json','ok'],
        ['api.firewall.test','/blue/a/report-7.json','denied'], ['api-east.firewall.test','/blue/a/b/report-7.json','denied'],
        ['firewall.test','/blue/a%2Fb','denied'],
    ]) await attempt(path, host, expected);
    const redirect = target => '/blue/redirect?to=' + encodeURIComponent(target);
    const other = 'http://firewall.test:' + ports[1];
    await attempt(redirect(other + '/blue/final'), 'firewall.test', 'denied', { hits: 1 });
    await attempt(redirect(other + '/blue/final'), 'firewall.test', 'ok', { checked: true, hits: 2 });
    await attempt(redirect(other + redirect('/red')), 'firewall.test', 'denied', { checked: true, hits: 2 });
    assert.deepEqual(await page.evaluate(() => window.startLive()), { next: 'revoked', sendDenied: true, denied: 'denied',
        peerStatus: 'ok', stale: 'denied', fresh: 'ok', received: ['ready'], closed: ['grant-revoked'] });
    await Promise.race([streamClosed, new Promise((_, reject) => {
        const timeout = setTimeout(() => reject(Error('Revoked HTTP stream stayed open')), 5000); timeout.unref();
    })]);
}

async function verifyPreview(page, mode, port) {
    await page.goto('http://127.0.0.1:' + port);
    const before = hits.length;
    await page.evaluate(async ({ mode, port, declarationSource }) => {
        const { createCemGraphqlPreviewHost, grantCemApplicationNetwork, installCemElementRuntime } = await import('/runtime/index.js');
        const { mountCemLivePreview } = await import('/runtime/lib/live-preview.js');
        const root = document.createElement('cem-application');
        root.id = 'preview-owner';
        const rules = path => '<allow transport="http" scheme="http" host="127.0.0.1" port="' + port
            + '" path="' + path + '" methods="GET POST" credentials="same-origin"></allow>';
        const exportTo = (id, delegate) => '<export api="network" to="' + id + '" delegate="' + delegate + '">'
            + rules('/preview/**') + '</export>';
        root.innerHTML = '<browser-policy>' + exportTo('preview-editor', false) + '</browser-policy>';
        document.querySelector('main').append(root);
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            frame.id = 'preview-host';
            const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
            frame.src = '/frame';
            root.append(frame);
            await loaded;
            doc = frame.contentDocument;
        }
        const app = doc.createElement('cem-application');
        app.id = 'preview-editor';
        app.innerHTML = '<browser-policy><filter api="network">' + [
            '/preview/runtime.wasm', '/preview/graphql', '/preview/runtime/redirect', '/preview/runtime/stream',
        ].map(rules).join('') + '</filter></browser-policy>';
        (mode === 'iframe' ? doc.body : root).append(app);

        const source = '{p | Preview}';
        const hash = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256', value))]
            .map(byte => byte.toString(16).padStart(2, '0')).join('');
        const grant = { id: 'test', mutationIdempotency: 'server-keyed', wasmUrl: '/preview/runtime.wasm', factoryUrl: '/preview/factory.js',
            endpoint: '/preview/graphql', wasmSha256: await hash(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])),
            sourceSha256: await hash(new TextEncoder().encode(source)),
            resources: [], initialRead: { operation: 'Read', variables: {} }, bindings: {},
            actions: { Update: { event: 'click', variables: {} } } };
        let revision = 0;
        const factory = { createCemComponentWasmBindings() {
            const memory = new WebAssembly.Memory({ initial: 1 });
            return {
                async initialize() {}, release() {},
                applicationIdentity: () => 'preview-test', responseRevision: () => revision,
                applicationDocument: () => 'query Read { status } mutation Update { status }',
                validateQueryVariables() {}, validateVariables() {}, claimMutation() {},
                retainResponse(operation) {
                    revision++;
                    return '<button host-command="Update">' + (operation === 'Read' ? 'Update' : 'Updated') + '</button>';
                },
                captureResponse() {}, sealCheckpoint() {}, confirmResponseRetirement() {},
                restoreResponse() {}, disposeResponse() {}, memory: () => memory, inventory() {},
            };
        } };
        let controller, frame, rootGrant;
        window.previewTest = {
            async start(overrides = {}, preloaded = true) {
                controller?.dispose();
                frame?.remove();
                frame = doc.createElement('iframe');
                frame.id = 'managed-preview';
                app.append(frame);
                try {
                    const host = createCemGraphqlPreviewHost(location.origin, [{ ...grant, ...overrides }],
                        preloaded ? new Map([[location.origin + grant.factoryUrl, factory]]) : undefined);
                    controller = mountCemLivePreview(frame, { source, sourceUri: 'studio://test/preview.cem', resources: [],
                        application: { id: 'test' }, runtimeOptions: { applicationHost: host } });
                    await controller.ready;
                    return 'ready';
                } catch (error) { return String(error); }
            },
            issue() {
                const trusted = document.createElement('template');
                trusted.innerHTML = exportTo('preview-owner', true);
                rootGrant = grantCemApplicationNetwork(null, root, trusted.content.firstElementChild);
                grantCemApplicationNetwork(root, app);
            },
            revoke() { rootGrant.revoke(); return !frame.hasAttribute('srcdoc'); },
            async offline() {
                const runtime = installCemElementRuntime(doc.defaultView, {
                    processingWorkerFactory() { throw Error('Use owned fallback'); },
                });
                const wrapper = doc.createElement('template');
                wrapper.innerHTML = declarationSource;
                const declaration = wrapper.content.firstElementChild;
                doc.body.prepend(declaration);
                runtime.registerDeclaration(declaration);
                await runtime.whenDeclarationSettled(declaration);
                const add = async (mode, attributes) => {
                    const preview = doc.createElement('cem-media-preview');
                    preview.setAttribute('mode', mode);
                    for (const [name, value] of Object.entries(attributes)) preview.setAttribute(name, value);
                    app.append(preview);
                    await runtime.whenRenderSettled(preview);
                    return runtime.diagnosticsFor(preview).map(diagnostic => diagnostic.message);
                };
                return [
                    ...await add('live', { 'source-uri': 'studio://test/offline.cem', value: '{p | Local preview}' }),
                    ...await add('artifact-tree', { 'artifact-path': 'index.html', 'resource-set': JSON.stringify({ artifacts: [
                        { path: 'index.html', contentType: 'text/html',
                            text: '<p>Offline artifact</p><img src="' + location.origin + '/preview/forbidden-image">' },
                    ] }) }),
                ];
            },
        };
    }, { mode, port, declarationSource: previewDeclaration });
    const expectHits = expected => assert.deepEqual(hits.slice(before).map(entry => entry.slice(2)), expected);
    const host = mode === 'iframe' ? page.frameLocator('#preview-host') : page;
    assert.deepEqual(await page.evaluate(() => window.previewTest.offline()), []);
    await host.frameLocator('iframe[part~="live-document"]').getByText('Local preview').waitFor();
    await host.frameLocator('iframe[part~="artifact-document"]').getByText('Offline artifact').waitFor();
    assert.match(await page.evaluate(() => window.previewTest.start()), /NotAllowedError/);
    expectHits([]);
    await page.evaluate(() => window.previewTest.issue());
    assert.match(await page.evaluate(() => window.previewTest.start({}, false)), /preloaded_factory_required/);
    assert.match(await page.evaluate(() => window.previewTest.start({ wasmUrl: '/preview/denied.wasm' })), /NotAllowedError/);
    expectHits([]);
    assert.match(await page.evaluate(() => window.previewTest.start({
        wasmUrl: '/preview/runtime/redirect?to=/preview/denied.wasm',
    })), /fetch|NetworkError/i);
    const expected = [['GET', '/preview/runtime/redirect']];
    expectHits(expected);
    assert.match(await page.evaluate(() => window.previewTest.start({ endpoint: '/preview/denied-query' })), /NotAllowedError/);
    expected.push(['GET', '/preview/runtime.wasm']);
    expectHits(expected);
    assert.equal(await page.evaluate(() => window.previewTest.start()), 'ready');
    expected.push(['GET', '/preview/runtime.wasm'], ['GET', '/preview/graphql']);
    const preview = host.frameLocator('#managed-preview');
    await preview.getByRole('button', { name: 'Update', exact: true }).click();
    await preview.getByRole('button', { name: 'Updated', exact: true }).waitFor();
    expected.push(['POST', '/preview/graphql']);
    expectHits(expected);
    assert.equal(await page.evaluate(() => window.previewTest.revoke()), true);
    const streaming = page.waitForResponse(response => new URL(response.url()).pathname === '/preview/runtime/stream');
    await page.evaluate(() => {
        window.previewTest.issue();
        window.previewPending = window.previewTest.start({ wasmUrl: '/preview/runtime/stream' });
    });
    await streaming;
    assert.equal(await page.evaluate(() => window.previewTest.revoke()), true);
    assert.match(await page.evaluate(() => window.previewPending), /abort|revoked|disposed/i);
    await Promise.race([previewStreamClosed, new Promise((_, reject) => {
        setTimeout(() => reject(Error('Revoked preview stream stayed open')), 5000).unref();
    })]);
    expected.push(['GET', '/preview/runtime/stream']);
    expectHits(expected);
}

async function verifyModuleCache(page, mode, port) {
    await page.goto('http://127.0.0.1:' + port);
    await page.evaluate(async ({ mode, port }) => {
        const { grantCemApplicationNetwork, installCemElementRuntime } = await import('/runtime/index.js');
        const rule = path => '<allow transport="http" scheme="http" host="127.0.0.1" port="' + port
            + '" path="' + path + '" methods="GET"></allow>';
        const exportTo = (id, delegate = false) => '<export api="network" to="' + id + '" delegate="' + delegate
            + '">' + rule('/blue/**') + '</export>';
        const root = document.createElement('cem-application');
        root.id = 'module-owner';
        root.innerHTML = '<browser-policy>' + ['reader', 'partial', 'independent'].map(id => exportTo(id)).join('') + '</browser-policy>';
        document.querySelector('main').append(root);
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
            frame.src = '/frame';
            root.append(frame);
            await loaded;
            doc = frame.contentDocument;
        }
        const container = mode === 'iframe' ? doc.body : root;
        const apps = new Map();
        for (const id of ['reader', 'partial', 'independent']) {
            const app = doc.createElement('cem-application');
            app.id = id;
            if (id === 'partial') app.innerHTML = '<browser-policy><filter api="network">' + rule('/blue/entry.cemt') + '</filter></browser-policy>';
            container.append(app);
            apps.set(id, app);
        }
        const trusted = document.createElement('template');
        trusted.innerHTML = exportTo('module-owner', true);
        let rootGrant;
        const grant = id => grantCemApplicationNetwork(root, apps.get(id));
        const issue = () => {
            rootGrant = grantCemApplicationNetwork(null, root, trusted.content.firstElementChild);
            grant('reader');
        };
        issue();
        let workerSawClosure = false;
        const runtime = installCemElementRuntime(doc.defaultView, {
            processingWorkerFactory({ scriptUrl, name, type }) {
                const worker = new Worker(scriptUrl, { name, type });
                const post = worker.postMessage.bind(worker);
                worker.postMessage = message => {
                    if (message.operation === 'compile' && message.payload.moduleClosure?.modules.length === 2)
                        workerSawClosure = true;
                    post(message);
                };
                return worker;
            },
            loadSrcDocument() { throw Error('Application module reached the page loader'); },
        });
        const register = async (tag, parent) => {
            const declaration = doc.createElement('cem-element');
            declaration.setAttribute('tag', tag);
            const template = doc.createElement('template');
            template.id = tag;
            template.setAttribute('type', 'text/cem-ml');
            template.content.append(doc.createTextNode('{import @as=entry @src="/blue/entry.cemt"}{call @from=entry @template=message}'));
            declaration.append(template);
            parent.append(declaration);
            runtime.registerDeclaration(declaration);
            await runtime.whenDeclarationSettled(declaration);
        };
        await register('module-cache-check', container);
        window.moduleTest = {
            workerSawClosure: () => workerSawClosure,
            grant, issue, revoke: () => rootGrant.revoke(),
            registerRestricted: () => register('restricted-module-check', apps.get('partial')),
            async render(id, tag = 'module-cache-check') {
                const instance = doc.createElement(tag);
                apps.get(id).append(instance);
                await runtime.whenRenderSettled(instance);
                const outcome = instance.querySelector('p')?.textContent ?? runtime.diagnosticsFor(instance).map(d => d.message).join('\n');
                instance.remove();
                return outcome;
            },
        };
    }, { mode, port });
    const before = hits.length;
    const paths = () => hits.slice(before).map(entry => entry[3]);
    const entry = '/blue/entry.cemt', member = '/blue/member.cemt';
    const authorized = 'Authorized module';
    const pending = new Promise(resolve => { pauseModule = resolve; });
    await page.evaluate(() => {
        window.firstModule = window.moduleTest.render('reader');
        window.secondModule = window.moduleTest.render('reader');
    });
    const held = await Promise.race([pending, new Promise((_, reject) => {
        setTimeout(() => reject(Error('Module import never reached the held member')), 5000).unref();
    })]);
    assert.match(await page.evaluate(() => window.moduleTest.render('partial')), /network.*denied/i);
    assert.deepEqual(paths(), [entry, member], 'An ungranted sibling cannot join the pending compile');
    await page.evaluate(() => window.moduleTest.grant('independent'));
    assert.equal(await page.evaluate(() => window.moduleTest.render('independent')), authorized);
    assert.deepEqual(paths(), [entry, member, entry, member], 'Another grant uses its own acquisition while the first is pending');
    held.finish();
    assert.deepEqual(await page.evaluate(() => Promise.all([window.firstModule, window.secondModule])), [authorized, authorized]);
    assert.equal(await page.evaluate(() => window.moduleTest.render('reader')), authorized);
    assert.equal(await page.evaluate(() => window.moduleTest.workerSawClosure()), true);
    assert.deepEqual(paths(), [entry, member, entry, member], 'One grant shares both pending work and compiled output');
    await page.evaluate(() => window.moduleTest.grant('partial'));
    assert.match(await page.evaluate(() => window.moduleTest.render('partial')), /network.*denied/i);
    assert.deepEqual(paths(), [entry, member, entry, member, entry], 'A sibling needs permission for the transitive member');
    const beforeRestricted = paths().length;
    await page.evaluate(() => window.moduleTest.registerRestricted());
    assert.match(await page.evaluate(() => window.moduleTest.render('reader', 'restricted-module-check')), /network.*denied/i);
    const restrictedRequests = paths().slice(beforeRestricted);
    assert.ok(restrictedRequests.length && restrictedRequests.every(path => path === entry),
        'A broader consumer cannot expand a sibling declaration grant');
    const beforeRevocation = paths().length;

    await page.evaluate(() => { window.moduleTest.revoke(); window.moduleTest.issue(); });
    const revokedLoad = new Promise(resolve => { pauseModule = resolve; });
    await page.evaluate(() => { window.revokedModule = window.moduleTest.render('reader'); });
    const revoked = await revokedLoad;
    await page.evaluate(() => window.moduleTest.revoke());
    assert.match(await page.evaluate(() => window.revokedModule), /abort|revok/i);
    await Promise.race([revoked.closed, new Promise((_, reject) => {
        setTimeout(() => reject(Error('Revoked module stream stayed open')), 5000).unref();
    })]);
    assert.match(await page.evaluate(() => window.moduleTest.render('reader')), /abort|revoked|network.*denied/i);
    await page.evaluate(() => window.moduleTest.issue());
    assert.equal(await page.evaluate(() => window.moduleTest.render('reader')), authorized);
    assert.deepEqual(paths().slice(beforeRevocation), [entry, member, entry, member]);
    moduleMessage = 'Changed module';
    try {
        await page.evaluate(() => { window.moduleTest.revoke(); window.moduleTest.issue(); });
        assert.match(await page.evaluate(() => window.moduleTest.render('reader')), /Module dependencies changed/);
        assert.deepEqual(paths().slice(beforeRevocation), [entry, member, entry, member, entry, member]);
    } finally {
        moduleMessage = authorized;
    }
}

async function verifyWorkerResources(page, mode, port) {
    await page.goto('http://127.0.0.1:' + port);
    await page.evaluate(async ({ mode, port }) => {
        const { grantCemApplicationNetwork, installCemElementRuntime } = await import('/runtime/index.js');
        const root = document.createElement('cem-application');
        root.id = 'worker-owner';
        const exportTo = (id, delegate = false) => '<export api="network" to="' + id + '" delegate="' + delegate
            + '"><allow transport="http" scheme="http" host="127.0.0.1" port="' + port
            + '" path="/worker/**" methods="GET"></allow></export>';
        root.innerHTML = '<browser-policy>' + exportTo('reader') + exportTo('other') + '</browser-policy>';
        document.querySelector('main').append(root);
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
            frame.src = '/frame';
            root.append(frame);
            await loaded;
            doc = frame.contentDocument;
        }
        const container = mode === 'iframe' ? doc.body : root;
        const consumers = new Map();
        for (const id of ['reader', 'other', 'denied']) {
            const app = doc.createElement('cem-application');
            app.id = id;
            container.append(app);
            consumers.set(id, app);
        }
        const ceiling = doc.createElement('template');
        ceiling.innerHTML = exportTo('worker-owner', true);
        let rootGrant, otherGrant;
        const issue = () => {
            rootGrant = grantCemApplicationNetwork(null, root, ceiling.content.firstElementChild);
            grantCemApplicationNetwork(root, consumers.get('reader'));
            otherGrant = grantCemApplicationNetwork(root, consumers.get('other'));
        };
        issue();
        const retained = [], released = [], renderedDocuments = [];
        const workerJobs = new Map(), releases = new Map();
        const views = new Map();
        let holdPath, holdStage, reply, queuedDocuments = 0;
        const runtime = installCemElementRuntime(doc.defaultView, {
            processingWorkerFactory({ scriptUrl, name, type }) {
                const worker = new Worker(scriptUrl, { name, type });
                const forward = worker.postMessage.bind(worker);
                worker.postMessage = message => {
                    if (message.direction === 'request' && message.operation === 'document') {
                        const payload = message.payload;
                        if (payload.action === 'retain') {
                            const record = { path: new URL(payload.sourceUri).pathname, id: payload.handle.documentKey };
                            retained.push(record);
                            if (holdStage === 'retain' && record.path === holdPath) workerJobs.set(message.jobId, record.path);
                        } else releases.set(message.jobId, payload.handle.documentKey);
                    }
                    if (message.direction === 'request' && message.operation === 'render-diff') {
                        const documents = (message.payload.documents ?? []).map(({ handle }) => handle.documentKey);
                        renderedDocuments.push(...documents);
                        if (holdStage === 'render' && retained.some(record => record.path === holdPath && documents.includes(record.id)))
                            workerJobs.set(message.jobId, holdPath);
                    }
                    forward(message);
                };
                worker.addEventListener('message', event => {
                    const releasedId = releases.get(event.data.jobId);
                    if (releasedId) {
                        releases.delete(event.data.jobId);
                        if (event.data.outcome === 'success' && event.data.result.retained === false) released.push(releasedId);
                    }
                    if (!workerJobs.delete(event.data.jobId)) return;
                    event.stopImmediatePropagation();
                    reply = () => worker.dispatchEvent(new MessageEvent('message', { data: event.data }));
                });
                return worker;
            },
            onProcessingTrace(event) { if (event.kind === 'enqueue' && event.operation === 'document') queuedDocuments++; },
            loadHttpResource() { throw Error('Scoped worker resource reached the page loader'); },
        });
        const declaration = doc.createElement('cem-element');
        declaration.setAttribute('tag', 'worker-resource-check');
        const template = doc.createElement('template');
        template.id = 'worker-resource-check';
        template.setAttribute('type', 'text/cem-ml');
        template.content.append(doc.createTextNode([
            '{attribute @name=resource}',
            '{http-request @slice=catalog @url="{$resource}" @method=GET @content-type="application/json"}',
            '{output | {$datadom.slices.catalog.state}}',
            '{p | {$datadom.slices.catalog.data.children.children.children.children.value}}',
        ].join('\n')));
        declaration.append(template);
        container.append(declaration);
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        window.workerResources = {
            issue, revoke: () => rootGrant.revoke(), revokeOther: () => otherGrant.revoke(),
            inspect: () => ({ retained, released, renderedDocuments, queuedDocuments, held: !!reply }),
            hold(path, stage) { holdPath = path; holdStage = stage; },
            deliver() { const send = reply; reply = undefined; holdPath = undefined; send(); },
            add(label, owner) {
                const instance = doc.createElement('worker-resource-check');
                instance.setAttribute('resource', '/worker/' + label + '.json');
                consumers.get(owner).append(instance);
                views.set(label, instance);
            },
            status(label) {
                const instance = views.get(label);
                return { state: instance.querySelector('output')?.textContent, value: instance.querySelector('p')?.textContent, diagnostics: runtime.diagnosticsFor(instance) };
            },
        };
    }, { mode, port });
    const before = hits.length;
    const path = label => '/worker/' + label + '.json';
    const inspect = () => page.evaluate(() => window.workerResources.inspect());
    const add = (label, owner) => page.evaluate(([label, owner]) => window.workerResources.add(label, owner), [label, owner]);
    const status = (label, state, value = null) => page.waitForFunction(([label, state, value]) => {
        const result = window.workerResources.status(label);
        return result.state === state && (result.value || null) === value;
    }, [label, state, value], { timeout: 10000 }).catch(async error => {
        throw Error(JSON.stringify(await page.evaluate(label => window.workerResources.status(label), label)), { cause: error });
    });
    const withheld = label => new Promise(resolve => {
        heldWorkerBodies.set(path(label), resolve);
        const timeout = setTimeout(() => resolve(() => { throw Error('No request for ' + label); }), 5000);
        timeout.unref();
    });
    const holdReply = (label, stage = 'retain') => page.evaluate(([path, stage]) => window.workerResources.hold(path, stage), [path(label), stage]);
    const waitReply = () => page.waitForFunction(() => window.workerResources.inspect().held, undefined, { timeout: 10000 });
    const deliver = () => page.evaluate(() => window.workerResources.deliver());

    await add('warm', 'reader');
    await status('warm', 'loaded', 'warm value');
    const warm = (await inspect()).retained.find(record => record.path === path('warm'));
    assert.ok(warm && (await inspect()).renderedDocuments.includes(warm.id), 'A real worker consumes the admitted document');
    await add('denied', 'denied');
    await status('denied', 'failed');
    assert.deepEqual(hits.slice(before).map(entry => entry[3]), [path('warm')]);

    const busy = withheld('busy'), queued = withheld('queued');
    await holdReply('busy');
    await add('busy', 'reader');
    await add('queued', 'other');
    const [sendBusy, sendQueued] = await Promise.all([busy, queued]);
    sendBusy();
    await waitReply();
    const queuedBefore = (await inspect()).queuedDocuments;
    sendQueued();
    await page.waitForFunction(previous => window.workerResources.inspect().queuedDocuments > previous, queuedBefore, { timeout: 10000 });
    await page.evaluate(() => window.workerResources.revokeOther());
    await deliver();
    await status('queued', 'failed');
    await status('busy', 'loaded', 'busy value');
    assert.ok(!(await inspect()).retained.some(record => record.path === path('queued')), 'Revoked queued bytes never cross the worker boundary');

    await holdReply('late');
    await add('late', 'reader');
    await waitReply();
    const late = (await inspect()).retained.find(record => record.path === path('late'));
    assert.ok(late, 'The late document already reached the worker');
    await page.evaluate(() => window.workerResources.revoke());
    await deliver();
    await status('late', 'failed');
    await status('warm', 'failed');
    await page.waitForFunction(ids => ids.every(id => window.workerResources.inspect().released.includes(id)), [warm.id, late.id], { timeout: 10000 });
    assert.ok(!(await inspect()).renderedDocuments.includes(late.id), 'A late acknowledgment cannot authorize rendering');
    await page.evaluate(() => window.workerResources.issue());
    await add('fresh', 'reader');
    await status('fresh', 'loaded', 'fresh value');
    await holdReply('frames', 'render');
    await add('frames', 'reader');
    await waitReply();
    const frames = (await inspect()).retained.find(record => record.path === path('frames'));
    assert.ok(frames && (await inspect()).renderedDocuments.includes(frames.id), 'The worker prepared frames using the granted data');
    await page.evaluate(() => window.workerResources.revoke());
    await deliver();
    await status('frames', 'failed');
    await page.waitForFunction(id => window.workerResources.inspect().released.includes(id), frames.id, { timeout: 10000 });
    assert.deepEqual(hits.slice(before).map(entry => entry[3]).sort(), ['busy', 'frames', 'fresh', 'late', 'queued', 'warm'].map(path).sort());
}

async function verifyStylesheetCache(page, mode, port) {
    await page.goto('http://127.0.0.1:' + port);
    await page.evaluate(async ({ mode, port }) => {
        const { grantCemApplicationNetwork, installCemElementRuntime } = await import('/runtime/index.js');
        const root = document.createElement('cem-application');
        root.id = 'style-owner';
        const allow = path => '<allow transport="http" scheme="http" host="127.0.0.1" port="' + port + '" path="' + path
            + '" methods="GET"></allow>';
        const exportTo = (id, delegate = false) => '<export api="network" to="' + id + '" delegate="' + delegate + '">'
            + allow('/blue/styles/**') + '</export>';
        root.innerHTML = '<browser-policy>' + ['first', 'partial', 'second'].map(id => exportTo(id)).join('') + '</browser-policy>';
        document.querySelector('main').append(root);
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
            frame.src = '/frame';
            root.append(frame);
            await loaded;
            doc = frame.contentDocument;
        }
        const parent = mode === 'iframe' ? doc.body : root;
        const apps = new Map();
        for (const id of ['first', 'partial', 'second']) {
            const app = doc.createElement('cem-application');
            app.id = id;
            if (id === 'partial') app.innerHTML = '<browser-policy><filter api="network">' + allow('/blue/styles/root.css') + '</filter></browser-policy>';
            parent.append(app);
            apps.set(id, app);
        }
        const ceiling = doc.createElement('template');
        ceiling.innerHTML = exportTo('style-owner', true);
        grantCemApplicationNetwork(null, root, ceiling.content.firstElementChild);
        const first = grantCemApplicationNetwork(root, apps.get('first'));
        grantCemApplicationNetwork(root, apps.get('second'));
        grantCemApplicationNetwork(root, apps.get('partial'));
        const runtime = installCemElementRuntime(doc.defaultView, {
            retainedStylesheets: { read() { throw Error('Scoped stylesheet reached the page reader'); } },
            processingWorkerFactory() { throw Error('Use owned fallback'); },
        });
        const declaration = doc.createElement('cem-element');
        declaration.setAttribute('tag', 'style-cache-check');
        const template = doc.createElement('template');
        template.setAttribute('type', 'text/cem-ml');
        template.content.append(doc.createTextNode('{style |\x60\x60\x60@import "/blue/styles/root.css";\x60\x60\x60}{article | Styled consumer}'));
        declaration.append(template);
        parent.append(declaration);
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        const consumers = new Map();
        const inspect = id => {
            const element = consumers.get(id);
            const article = element.querySelector('article');
            return { color: article && doc.defaultView.getComputedStyle(article).color,
                marker: element.getAttribute('data-cem-css-context') };
        };
        window.styleProof = { inspect, revoke: () => first.revoke(),
            styles: () => doc.querySelectorAll('style[data-cem-declaration-style]').length,
            async mount(id) {
                consumers.get(id)?.remove();
                const node = doc.createElement('style-cache-check');
                consumers.set(id, node);
                apps.get(id).append(node);
                await runtime.whenRenderSettled(node);
                return inspect(id);
            },
        };
    }, { mode, port });
    const before = hits.length;
    const rootCss = '/blue/styles/root.css', memberCss = '/blue/styles/member.css';
    const paths = () => hits.slice(before).map(entry => entry[3]);
    const mount = id => page.evaluate(id => window.styleProof.mount(id), id);
    const held = new Promise((resolve, reject) => {
        holdStylesheet = resolve;
        setTimeout(() => reject(Error('Scoped stylesheet never requested its member')), 7500).unref();
    });
    await page.evaluate(() => { window.pendingStyle = window.styleProof.mount('first'); });
    const finish = await held;
    const denied = await mount('partial');
    assert.equal(denied.marker, null);
    assert.notEqual(denied.color, 'rgb(19, 41, 68)');
    assert.deepEqual(paths(), [rootCss, memberCss, rootCss]);
    finish();
    const first = await page.evaluate(() => window.pendingStyle);
    assert.equal(first.color, 'rgb(19, 41, 68)');
    const second = await mount('second');
    assert.deepEqual(second, first);
    assert.equal(await page.evaluate(() => window.styleProof.styles()), 1, 'A checked consumer can reuse the installed emission');
    assert.equal((await mount('partial')).marker, null);
    assert.deepEqual(paths(), [rootCss, memberCss, rootCss, rootCss, memberCss, rootCss]);
    await page.evaluate(() => window.styleProof.revoke());
    const [retired, active] = await page.evaluate(() => ['first', 'second'].map(window.styleProof.inspect));
    assert.equal(retired.marker, null);
    assert.notEqual(retired.color, 'rgb(19, 41, 68)');
    assert.deepEqual(active, second);
}
