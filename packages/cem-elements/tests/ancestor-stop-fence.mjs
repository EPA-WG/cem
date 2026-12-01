import assert from 'node:assert/strict';

export async function verifyAncestorStop(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    const hits = [];
    let sockets = 0, socketClosed;
    const closed = new Promise(resolve => { socketClosed = resolve; });
    await page.routeWebSocket(origin.replace('http:', 'ws:') + '/epoch/socket', socket => {
        sockets++;
        socket.onClose(socketClosed);
    });
    await context.route(origin + '/epoch/**', route => {
        hits.push(new URL(route.request().url()).pathname);
        return route.fulfill({ contentType: 'text/plain', body: 'fresh response' });
    });
    try {
        await page.goto(origin + '/ancestor-stop');
        const { app } = await mountEditor(page, mode, 'container');
        const evidence = await app.evaluate(async editor => {
            const api = await import('/runtime/index.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            const outer = editor.ownerDocument.defaultView.top.document;
            const shell = outer.querySelector('#shell'), container = outer.querySelector('#container');
            const make = (parent, id) => {
                const root = parent.appendChild(parent.ownerDocument.createElement('cem-application'));
                root.id = id;
                return root;
            };
            const descendant = make(editor, 'descendant'), detached = make(editor, 'unmanaged'), parked = make(container, 'parked');
            const sibling = make(shell, 'sibling');
            const rule = '<allow transport="http" scheme="http" methods="GET" host="127.0.0.1" path="/epoch/**"></allow>' +
                '<allow transport="websocket" scheme="ws" host="127.0.0.1" path="/epoch/socket" credentials="include"></allow>';
            const network = (id, delegate = false) => '<export api="network" to="' + id + '" delegate="' + delegate + '">' + rule + '</export>';
            function policy(root, source) {
                const element = root.ownerDocument.createElement('browser-policy');
                element.innerHTML = source;
                root.prepend(element);
            }
            policy(shell, network('container', true));
            policy(container, network('editor'));
            policy(editor, '<filter api="network">' + rule + '</filter>' +
                '<filter api="indexed-db"><allow database="drafts" store="files" operations="get put"></allow></filter>' +
                '<filter api="cache-storage"><allow cache="media" scheme="https" host="assets.example.com" path="/**" method="GET" operations="match put enumerate"></allow></filter>' +
                '<filter api="cookies"><allow host="assets.example.com" path="/**" cookie-scope="host-only" name="theme" operations="read set subscribe"></allow></filter>');
            const ceiling = outer.createElement('template');
            ceiling.innerHTML = network('shell', true);
            api.grantCemApplicationNetwork(null, shell, ceiling.content.firstElementChild);
            api.grantCemApplicationNetwork(shell, container);
            api.grantCemApplicationNetwork(container, editor);

            const rootManager = api.createCemApplicationCommandManager(shell);
            rootManager.register('container', container);
            const middleManager = api.createCemApplicationCommandManager(container);
            const editorRegistration = middleManager.register('editor', editor);
            middleManager.register('parked', parked);
            const leafManager = api.createCemApplicationCommandManager(editor);
            const leaf = leafManager.register('descendant', descendant);
            assertBrowser(middleManager.manage('app.pause', 'parked'));
            const group = { kind: 'session', storeId: 'shared', scope: 'notes', read: true, write: true, subscribe: true };
            api.grantCemApplicationSharedStore(shell, editor, group);
            api.grantCemApplicationSharedStore(shell, shell, group);
            api.grantCemApplicationIndexedDatabase(editor, editor, { database: 'drafts', scope: 'db', stores: ['files'] });
            api.grantCemApplicationCache(editor, editor, { scope: 'cache', cache: 'media' });
            api.grantCemApplicationCookieJar(editor, editor, { scope: 'jar', jarId: 'jar' });
            const cacheKey = { url: 'https://assets.example.com/item' };
            const cookie = { name: 'theme', domain: 'assets.example.com', path: '/', hostOnly: true, value: 'old' };
            const source = api.getCemApplicationSharedStore(shell, 'notes');
            const services = () => ({
                local: api.getCemApplicationStorage(editor), session: api.getCemApplicationStorage(editor, 'session'),
                location: applicationResources(editor).location, notes: api.getCemApplicationSharedStore(editor, 'notes'),
                db: api.getCemApplicationIndexedDatabase(editor, 'db'), cache: api.getCemApplicationCache(editor, 'cache'),
                jar: api.getCemApplicationCookieJar(editor, 'jar'), unmanaged: api.getCemApplicationStorage(detached),
            });
            const previous = services();
            previous.local.setItem('draft', 'initial');
            previous.session.setItem('draft', 'session');
            previous.location.write('history.pushState', '/epoch-draft');
            previous.unmanaged.setItem('draft', 'unmanaged');
            await source.setItem('theme', 'initial');
            await previous.db.write([{ type: 'put', store: 'files', key: 'file', value: 'saved' }]);
            await previous.cache.write([{ type: 'put', request: cacheKey, response: new Response('cached') }]);
            previous.jar.set(cacheKey.url, cookie);
            const retiredChanges = [];
            previous.local.subscribe('draft', () => retiredChanges.push('local'));
            previous.location.subscribe(() => retiredChanges.push('location'));
            previous.jar.subscribe(cacheKey.url, () => retiredChanges.push('cookie'));
            await previous.notes.subscribe(change => retiredChanges.push(change.newValue));
            const siblingStore = api.getCemApplicationStorage(sibling);

            const deferred = () => {
                let resolve;
                const promise = new Promise(done => { resolve = done; });
                return { promise, resolve };
            };
            const commandHeld = deferred(), commandEntered = deferred();
            let commandRuns = 0, preStopCallback, commandSignal, visibleCallbacks = 0;
            leaf.exportCommand('held', {}, async call => {
                commandRuns++;
                commandSignal = call.signal;
                preStopCallback = () => { if (call.current()) visibleCallbacks++; };
                commandEntered.resolve();
                await commandHeld.promise;
                preStopCallback();
                return 'succeeded';
            });
            leaf.exportCommand('probe', {}, () => { commandRuns++; return 'succeeded'; });
            editorRegistration.allowParentService('status', {}, () => 'succeeded');
            const oldRoute = leaf.childCommand('probe'), oldService = editorRegistration.parentService('status');
            const pendingCommand = leaf.childCommand('held').invoke();
            await commandEntered.promise;

            const control = editor.appendChild(editor.ownerDocument.createElement('button'));
            control.type = 'button';
            control.setAttribute('host-command', 'probe');
            const form = editor.appendChild(editor.ownerDocument.createElement('form'));
            form.setAttribute('host-command-submit', 'probe');
            let hostRuns = 0;
            const releaseControl = api.bindCemHostCommands(editor, {
                current: () => true, report: error => { throw error; }, commands: { probe() { hostRuns++; } },
            });
            control.click();

            const config = editor.ownerDocument.createElement('cem-localization');
            config.setAttribute('version', '1');
            config.setAttribute('default-lang', 'en');
            config.innerHTML = '<catalog lang="en" type="application/json" src="en"></catalog><catalog lang="fr" type="application/json" src="fr"></catalog>';
            editor.prepend(config);
            const catalogWait = deferred(), catalogEntered = deferred(), reads = [];
            const locale = api.bindCemApplicationLocalization(editor, {
                async load({ lang }) {
                    reads.push(lang);
                    if (lang === 'fr') { catalogEntered.resolve(); await catalogWait.promise; }
                    return { sourceUri: 'memory:' + lang, bytes: new TextEncoder().encode(JSON.stringify({ version: 1, lang, messages: [] })) };
                },
            });
            assertBrowser(await locale.ready);

            const lateNetwork = deferred(), httpEntered = deferred();
            function request(path) {
                const url = outer.location.origin + '/epoch/' + path;
                return { baseUrl: outer.URL, authoredUrl: url, resolvedUrl: url, method: 'GET', headers: {},
                    signal: new AbortController().signal, credentials: 'omit',
                    policy: { allowCrossOrigin: false, redirect: 'error', maxResponseBytes: 1024, timeoutMs: 3000 } };
            }
            const response = async (path, hop) => {
                const loaded = await api.openCemApplicationHttpResource(control, request(path), hop);
                let text = '';
                for await (const chunk of loaded.body) text += new TextDecoder().decode(chunk);
                return text;
            };
            async function refused(run) {
                try { await run(); return false; }
                catch { return true; }
            }
            let networkSignal;
            const pendingHttp = refused(() => response('old', (_url, init) => {
                networkSignal = init.signal;
                httpEntered.resolve();
                return lateNetwork.promise;
            }));
            await httpEntered.promise;
            const opened = deferred(), socketEvents = [];
            const socketUrl = outer.location.origin.replace('http:', 'ws:') + '/epoch/socket';
            const socket = api.openCemApplicationWebSocket(control, socketUrl, {
                open: () => opened.resolve(),
                message: data => socketEvents.push(data),
                closed: reason => socketEvents.push(reason),
            });
            await opened.promise;

            const proto = editor.ownerDocument.defaultView.IDBObjectStore.prototype;
            const put = proto.put;
            let reachedWrite = false;
            proto.put = function(value, key) {
                const write = put.call(this, value, key);
                if (value === 'must roll back') write.addEventListener('success', () => {
                    reachedWrite = true;
                    rootManager.manage('app.pause', 'container');
                }, { once: true });
                return write;
            };
            try {
                assertBrowser(await refused(() => previous.db.write([{ type: 'put', store: 'files', key: 'file', value: 'must roll back' }])));
            } finally { proto.put = put; }
            assertBrowser(reachedWrite && networkSignal.aborted && commandSignal.aborted);
            const stoppedCommand = await pendingCommand;
            assertBrowser(!middleManager.manage('app.activate', 'editor'));
            const readWhilePaused = reads.length;
            config.setAttribute('locate', 'fr');
            control.click();
            preStopCallback();
            await source.setItem('theme', 'while stopped');
            siblingStore.setItem('control', 'independent');
            const deniedDuringStop = await probes();
            const lazy = reads.length === readWhilePaused;
            rootManager.manage('app.activate', 'container');
            await catalogEntered.promise;
            const deniedDuringResume = await probes();
            lateNetwork.resolve(new Response('retired response'));
            commandHeld.resolve();
            const pending = [await pendingHttp, stoppedCommand.status, await refused(() => socket.send('retired'))];
            const completed = new Promise(resolve => editor.addEventListener('cem-localechange', resolve, { once: true }));
            catalogWait.resolve();
            await completed;
            const fresh = services();
            const oldHandles = await probePrevious();
            const oldRoutes = [(await oldRoute.invoke()).status, (await oldService.invoke()).status];
            const newRoutes = [(await leaf.childCommand('probe').invoke()).status, (await editorRegistration.parentService('status').invoke()).status];
            const parkedStillStopped = await refused(() => api.getCemApplicationStorage(parked));
            const beforeNewCallbacks = retiredChanges.length;
            const newChanges = [];
            await fresh.notes.subscribe(change => newChanges.push(change.newValue));
            await source.setItem('theme', 'fresh');
            fresh.local.setItem('draft', 'new');
            fresh.location.write('history.replaceState', '/epoch-new');
            fresh.jar.set(cacheKey.url, { ...cookie, value: 'new' });
            control.click();
            const newState = [fresh.local.getItem('draft'), fresh.session.getItem('draft'), new URL(fresh.location.href).pathname,
                await fresh.notes.getItem('theme'), await fresh.db.get('files', 'file'),
                await (await fresh.cache.match(cacheKey)).text(), fresh.jar.get(cacheKey.url, cookie).value, fresh.unmanaged.getItem('draft')];
            const freshHttp = await response('fresh');
            releaseControl();
            locale.dispose();
            return { deniedDuringStop, deniedDuringResume, oldHandles, oldRoutes, newRoutes, pending, lazy, parkedStillStopped,
                newState, freshHttp, beforeNewCallbacks, retiredChanges, newChanges, hostRuns, commandRuns, visibleCallbacks,
                sibling: siblingStore.getItem('control'), socketEvents };

            function assertBrowser(value) { if (!value) throw Error('Expected application fence transition'); }
            function probePrevious() {
                return Promise.all([
                    () => previous.local.getItem('draft'), () => previous.session.removeItem('draft'),
                    () => previous.location.href, () => previous.notes.keys(), () => previous.db.get('files', 'file'),
                    () => previous.cache.match(cacheKey), () => previous.jar.get(cacheKey.url, cookie), () => previous.unmanaged.getItem('draft'),
                ].map(refused));
            }
            async function probes() {
                control.click();
                return {
                    old: await probePrevious(),
                    nativeSubmitFenced: !form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
                    socket: await refused(() => api.openCemApplicationWebSocket(control, socketUrl, {
                        message: () => {}, closed: () => {},
                    })),
                    acquire: await refused(services), network: await refused(() => response('must-not-open')),
                    command: (await leaf.childCommand('probe').invoke()).status,
                    service: (await editorRegistration.parentService('status').invoke()).status,
                };
            }
        });
        const allDenied = Array(8).fill(true);
        const fenced = { old: allDenied, nativeSubmitFenced: true, socket: true, acquire: true, network: true, command: 'unavailable', service: 'unavailable' };
        assert.deepEqual(evidence, {
            deniedDuringStop: fenced, deniedDuringResume: fenced, oldHandles: allDenied, oldRoutes: ['unavailable', 'unavailable'],
            newRoutes: ['succeeded', 'succeeded'], pending: [true, 'unavailable', true], lazy: true, parkedStillStopped: true,
            newState: ['new', 'session', '/epoch-new', 'fresh', 'saved', 'cached', 'new', 'unmanaged'],
            freshHttp: 'fresh response', beforeNewCallbacks: 0, retiredChanges: [], newChanges: ['fresh'],
            hostRuns: 2, commandRuns: 2, visibleCallbacks: 0, sibling: 'independent', socketEvents: [],
        });
        assert.deepEqual(hits, ['/epoch/fresh']);
        assert.equal(sockets, 1);
        let timer;
        try {
            await Promise.race([closed, new Promise((_, reject) => {
                timer = setTimeout(() => reject(Error('Stopped WebSocket did not close')), 3000);
            })]);
        } finally { clearTimeout(timer); }
    } finally {
        await page.close();
        await context.unroute(origin + '/epoch/**');
    }
}
