import assert from 'node:assert/strict';

export async function verifyApplicationCache(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/cache-policy-test');
        const { app } = await mountEditor(page, mode, 'CacheHost');
        const actual = await app.evaluate(async app => {
            const { getCemApplicationCache: cache, grantCemApplicationCache: grant } = await import('/runtime/index.js');
            const window = app.ownerDocument.defaultView.top, parent = window.document.querySelector('#CacheHost');
            function policy(root, markup, shared = false) {
                const node = root.ownerDocument.createElement('browser-policy');
                if (shared) { node.setAttribute('cache-storage', 'shared'); node.setAttribute('scope', 'media'); }
                node.innerHTML = markup;
                root.append(node);
            }
            function allow(path, ops, extra = '') {
                return `<allow cache="media" scheme="https" host="assets.example.com" path="${path}"
                    method="GET" operations="${ops}" ${extra}></allow>`;
            }
            const full = allow('/**', 'match put delete enumerate', 'query="any"');
            policy(parent, `<filter api="cache-storage">${full}</filter>
                <export api="cache-storage" to="editor" scope="media">
                    ${allow('/projects/**', 'match put delete enumerate', 'query="any"')}
                    ${allow('/incoming/*', 'put delete')}
                </export>`);
            policy(app, `<filter api="cache-storage">
                ${allow('/projects/blue/**', 'match put delete enumerate')}
                ${allow('/projects/blue/search', 'match put enumerate', 'query="?view=1"')}
                ${allow('/outside/**', 'match put delete enumerate')}
                ${allow('/incoming/*', 'match put delete enumerate')}
            </filter>`, true);
            const settings = { cache: 'media', scope: 'media' }, owner = { ...settings, scope: 'owner' };
            const nativeCaches = await window.caches.keys();
            const request = path => ({ url: 'https://assets.example.com' + path });
            const blue = request('/projects/blue/file'), red = request('/projects/red/file');
            const query = request('/projects/blue/search?view=1'), inbox = request('/incoming/file');
            const put = (request, text) => ({ type: 'put', request, response: new Response(text) });
            const remove = request => ({ type: 'delete', request });
            async function outcome(run) {
                try { return { value: await run() }; }
                catch (error) { return { error: error.name }; }
            }
            const ungranted = await outcome(() => cache(app, 'media'));
            const upward = await outcome(() => grant(app, parent, settings));
            const wrongAlias = await outcome(() => grant(parent, app, { ...settings, scope: 'other' }));
            grant(parent, parent, owner);
            const source = cache(parent, 'owner');
            const lease = grant(parent, app, settings), reviewer = cache(app, 'media');
            await source.write([put(red, 'hidden'), put(inbox, 'private-input'), put(query, 'query')]);
            await reviewer.write([{ type: 'put', request: { url: blue.url + '#view' },
                response: new Response(new Uint8Array([0, 255, 5]), { status: 201, statusText: 'Created',
                    headers: { 'content-type': 'application/octet-stream', 'set-cookie': 'secret=value' } }) }]);
            const match = await reviewer.match(blue);
            const response = [match.status, match.statusText, match.headers.get('content-type'), match.headers.get('set-cookie'),
                [...new Uint8Array(await match.arrayBuffer())]];
            const missed = await reviewer.match(request('/projects/blue/none'));
            const denied = [];
            for (const deniedRequest of [red, request('/outside/file'), inbox, request('/projects/blueprint/file'),
                request('/projects/blue/search?view=2'), { url: blue.url.replace('https', 'http') },
                { url: blue.url.replace('com/', 'com:444/') }, { url: blue.url.replace('assets.', 'edge.assets.') }])
                denied.push(await outcome(() => reviewer.match(deniedRequest)));
            const invalid = await Promise.all([
                outcome(() => reviewer.match({ ...blue, method: 'POST' })),
                outcome(() => reviewer.match(request('/projects/blue/%2f'))),
                outcome(() => reviewer.match({ url: blue.url.replace('https://', 'https://user@') })),
            ]);
            const badBatch = await outcome(() => reviewer.write([put(blue, 'forbidden batch'), put(red, 'outside grant')]));
            const invalidResponse = await outcome(() => reviewer.write([put(blue, 'failed batch'),
                { type: 'put', request: query, response: new Response('bad variant', { headers: { vary: 'accept-language' } }) }]));
            const opaque = [await reviewer.write([put(inbox, 'replaced')]), await reviewer.write([remove(inbox)]),
                await reviewer.write([remove(inbox)])].map(value => value === undefined);
            await source.write([put(inbox, 'hidden again')]);
            const keys = await reviewer.keys(), ownerKeys = await source.keys();

            const proto = window.IDBObjectStore.prototype, nativePut = proto.put, nativeGet = proto.get;
            let pendingWrite = false, pendingRead = false;
            proto.put = function(value, key) {
                const request = nativePut.call(this, value, key);
                if (key === blue.url) request.addEventListener('success', () => { pendingWrite = true; lease.revoke(); });
                return request;
            };
            let revokedWrite;
            try { revokedWrite = await outcome(() => reviewer.write([put(query, 'rollback'), put(blue, 'rollback')])); }
            finally { proto.put = nativePut; }
            const rolledBack = [await (await source.match(query)).text(), [...new Uint8Array(await (await source.match(blue)).arrayBuffer())]];
            const readLease = grant(parent, app, settings), reader = cache(app, 'media');
            proto.get = function(key) {
                const request = nativeGet.call(this, key);
                if (key === query.url) request.addEventListener('success', () => { pendingRead = true; readLease.revoke(); });
                return request;
            };
            let revokedRead;
            try { revokedRead = await outcome(() => reader.match(query)); }
            finally { proto.get = nativeGet; }
            const stale = await outcome(() => reviewer.keys());
            const freshLease = grant(parent, app, settings), fresh = cache(app, 'media');
            const ready = await fresh.write([remove(blue), put(query, 'committed')]);
            freshLease.revoke();
            const committed = [ready, await source.match(blue), await (await source.match(query)).text()];

            const privateApp = window.document.createElement('cem-application');
            privateApp.id = 'private-cache';
            parent.append(privateApp);
            policy(privateApp, '<filter api="cache-storage">' + full + '</filter>');
            grant(privateApp, privateApp, owner);
            const privateCache = cache(privateApp, 'owner');
            const empty = await privateCache.keys();
            await privateCache.write([put(query, 'private')]);
            const isolated = [empty, await (await privateCache.match(query)).text(), await (await source.match(query)).text()];
            return { ungranted, upward, wrongAlias, response, missed, denied, invalid, badBatch, invalidResponse, opaque, keys,
                ownerKeys: ownerKeys.map(key => key.url), pendingWrite, pendingRead, revokedWrite, revokedRead, stale, rolledBack,
                committed, isolated, nativeUntouched: JSON.stringify(nativeCaches) === JSON.stringify(await window.caches.keys()) };
        });
        const no = { error: 'NotAllowedError' }, invalid = { error: 'TypeError' };
        const root = 'https://assets.example.com';
        assert.deepEqual(actual, {
            ungranted: no, upward: no, wrongAlias: no,
            response: [201, 'Created', 'application/octet-stream', null, [0, 255, 5]], missed: undefined,
            denied: Array(8).fill(no), invalid: Array(3).fill(invalid), badBatch: no, invalidResponse: invalid,
            opaque: [true, true, true], keys: ['/projects/blue/file', '/projects/blue/search?view=1'].map(path => ({ url: root + path, method: 'GET' })),
            ownerKeys: ['/incoming/file', '/projects/blue/file', '/projects/blue/search?view=1', '/projects/red/file'].map(path => root + path),
            pendingWrite: true, pendingRead: true, revokedWrite: no, revokedRead: no, stale: no,
            rolledBack: ['query', [0, 255, 5]], committed: [undefined, undefined, 'committed'], isolated: [[], 'private', 'committed'],
            nativeUntouched: true,
        });
    } finally { await page.close(); }
}
