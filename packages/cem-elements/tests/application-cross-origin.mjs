import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const guestMarkup = `<cem-application id="editor"><browser-policy indexed-db="shared" scope="records">
  <filter api="named-store" scope="drafts"><allow key-mask="shared/blue/**" operations="read set remove enumerate subscribe"></allow></filter>
  <filter api="indexed-db"><allow database="workspace" store="drafts" key-mask="shared/blue/**" operations="get put scan count"></allow>
    <allow database="workspace" store="drafts" index="state" key-mask="shared/blue/**" operations="index-scan"></allow></filter>
</browser-policy></cem-application>`;
const hostMarkup = `<cem-application id="host"><browser-policy>
  <filter api="indexed-db"><allow database="workspace" store="drafts" operations="get put scan count"></allow>
    <allow database="workspace" store="drafts" index="state" operations="index-scan"></allow></filter>
  <export api="indexed-db" to="editor" scope="records">
    <allow database="workspace" store="drafts" key-mask="shared/**" operations="get put scan count"></allow>
    <allow database="workspace" store="drafts" index="state" operations="index-scan"></allow></export>
  <export api="named-store" to="editor" scope="drafts"><allow key-mask="shared/**" operations="read set remove enumerate subscribe"></allow></export>
  <export api="named-store" to="editor" scope="inbox"><allow key="shared/blue/a" operations="set remove"></allow></export>
</browser-policy></cem-application>`;

async function server(markup) {
    const runtime = new URL('../dist/', import.meta.url);
    const instance = createServer(async (req, res) => {
        const pathname = new URL(req.url, 'http://localhost').pathname;
        if (!pathname.startsWith('/runtime/')) {
            res.setHeader('Content-Type', 'text/html');
            res.end('<!doctype html><meta charset=utf-8>' + markup);
            return;
        }
        try {
            const file = new URL(pathname.slice('/runtime/'.length), runtime);
            if (!file.href.startsWith(runtime.href)) throw Error();
            res.setHeader('Content-Type', 'text/javascript');
            res.end(await readFile(file));
        } catch { res.writeHead(404).end(); }
    });
    await new Promise(resolve => instance.listen(0, '127.0.0.1', resolve));
    return { origin: 'http://127.0.0.1:' + instance.address().port, close: () => instance.close() };
}

export async function verifyCrossOriginProviders(browser) {
    const host = await server(hostMarkup), guest = await server(guestMarkup), foreign = await server(guestMarkup);
    const page = await browser.newPage();
    try {
        await page.goto(host.origin);
        await page.evaluate(async origins => {
            window.runtime = await import('/runtime/index.js');
            window.owner = document.getElementById('host');
            await Promise.all(Object.entries(origins).map(([id, origin]) => new Promise(resolve => {
                const frame = document.createElement('iframe');
                frame.id = id;
                frame.src = origin;
                frame.onload = resolve;
                window.owner.append(frame);
            })));
        }, { allowed: guest.origin, sibling: guest.origin, foreign: foreign.origin });
        const frame = name => page.frames().find(frame => frame.name() === name);
        const allowed = frame('allowed');
        assert.equal(new URL(allowed.url()).origin, guest.origin);
        const setup = await page.evaluate(async origin => {
            const api = window.runtime, app = window.owner, target = document.getElementById('allowed');
            const named = { api: 'named-store', origin, recipient: 'editor', storeId: 'workspace', scope: 'drafts',
                read: true, write: true, subscribe: true, kind: 'session' };
            window.offer = (definition, frame = target) => api.grantCemApplicationCrossOriginProvider(app, frame, definition);
            window.named = named;
            window.classify = async run => {
                try { return await run(); } catch (error) { return error.name; }
            };
            api.grantCemApplicationSharedStore(app, app, { ...named, scope: 'source' });
            window.source = api.getCemApplicationSharedStore(app, 'source');
            for (const key of ['shared/blue/a', 'shared/red/b', 'private']) await window.source.setItem(key, key);
            window.lease = window.offer(named);
            window.inbox = window.offer({ ...named, scope: 'inbox', read: false, subscribe: false });
            const sourceDatabase = { database: 'workspace', scope: 'db-source', stores: ['drafts'],
                indexes: [{ store: 'drafts', name: 'state', keyPath: 'state' }],
                delegate: [{ store: 'drafts', operations: ['get', 'put', 'scan', 'count'] },
                    { store: 'drafts', index: 'state', operations: ['index-scan'] }] };
            window.sourceDatabase = sourceDatabase;
            window.upstream = api.grantCemApplicationIndexedDatabase(app, app, sourceDatabase);
            window.db = api.getCemApplicationIndexedDatabase(app, 'db-source');
            await window.db.write(['shared/blue/a', 'shared/red/b', 'private'].map(key =>
                ({ type: 'put', store: 'drafts', key, value: { state: 'ready', key } })));
            window.databaseOffer = window.offer({ api: 'indexed-db', origin, recipient: 'editor', fromScope: 'db-source',
                scope: 'records', stores: ['drafts'] });
            return Promise.all([
                window.classify(() => window.offer({ ...named, scope: 'unexported' })),
                window.classify(() => window.offer({ ...named, origin: '*' })),
                window.classify(() => window.offer({ ...named, origin: location.origin })),
            ]);
        }, guest.origin);
        assert.deepEqual(setup, ['NotAllowedError', 'TypeError', 'NotAllowedError']);

        async function loadClient(target) {
            await target.evaluate(async parentOrigin => {
                window.runtime = await import('/runtime/index.js');
                window.root = document.getElementById('editor');
                window.connect = (api, scope, signal, origin = parentOrigin) =>
                    window.runtime.connectCemApplicationCrossOriginProvider(window.root, { api, scope, parentOrigin: origin, signal });
                window.result = async run => { try { return await run(); } catch (error) { return error.name; } };
            }, host.origin);
        }
        await Promise.all([allowed, frame('sibling'), frame('foreign')].map(loadClient));
        // Correct origin with the wrong WindowProxy, and the assigned WindowProxy with the wrong origin.
        await page.evaluate(() => { window.offer(window.named, document.getElementById('foreign')); });
        for (const wrong of [frame('sibling'), frame('foreign')]) {
            assert.equal(await wrong.evaluate(() => window.result(() => window.connect('named-store', 'drafts', AbortSignal.timeout(300)))),
                'InvalidStateError');
        }
        assert.equal(await allowed.evaluate(origin => window.result(() =>
            window.connect('named-store', 'drafts', AbortSignal.timeout(300), origin)), foreign.origin), 'InvalidStateError');
        assert.equal(await allowed.evaluate(async () => {
            window.root.id = 'other';
            try { return await window.result(() => window.connect('named-store', 'drafts', AbortSignal.timeout(300))); }
            finally { window.root.id = 'editor'; }
        }), 'InvalidStateError');
        const store = await allowed.evaluate(async () => {
            window.namedConnection = await window.connect('named-store', 'drafts');
            await window.connect('named-store', 'inbox');
            const { getCemApplicationSharedStore: get, getCemApplicationStorage: storage } = window.runtime;
            window.store = get(window.root, 'drafts');
            const inbox = get(window.root, 'inbox');
            window.changes = [];
            window.unsubscribe = await window.store.subscribe(change => window.changes.push(change.newValue));
            const { version } = await window.store.read('shared/blue/a');
            const values = await Promise.all([window.store.setItem('shared/blue/a', 'first', version),
                window.store.setItem('shared/blue/a', 'second'), window.store.getItem('shared/blue/a')]);
            return {
                keys: await window.store.keys(), values,
                red: await window.result(() => window.store.getItem('shared/red/b')),
                clear: await window.result(() => window.store.clear()),
                readInbox: await window.result(() => inbox.getItem('shared/blue/a')),
                conditionalInbox: await window.result(() => inbox.removeItem('shared/blue/a', version)),
                privateStorage: await window.result(() => storage(window.root)),
            };
        });
        assert.deepEqual(store, {
            keys: ['shared/blue/a'], values: [undefined, undefined, 'second'], red: 'NotAllowedError', clear: 'NotAllowedError',
            readInbox: 'NotAllowedError', conditionalInbox: 'NotAllowedError', privateStorage: 'Error',
        });
        await page.evaluate(async () => {
            await window.source.setItem('shared/red/b', 'hidden change');
            await window.source.setItem('shared/blue/a', 'first host write');
            await window.source.setItem('shared/blue/a', 'second host write');
        });
        await allowed.waitForFunction(() => window.changes.length === 2, null, { timeout: 5000 });
        assert.deepEqual(await allowed.evaluate(() => window.changes), ['first host write', 'second host write']);
        await allowed.evaluate(() => window.unsubscribe());
        await page.evaluate(() => window.source.setItem('shared/blue/a', 'host update'));
        await allowed.evaluate(async () => {
            await window.store.getItem('shared/blue/a');
            if (window.changes.length !== 2) throw Error('Unsubscribed child received an update');
            const inbox = window.runtime.getCemApplicationSharedStore(window.root, 'inbox');
            await inbox.removeItem('shared/blue/a');
            await inbox.removeItem('shared/blue/a');
            await inbox.setItem('shared/blue/a', 'write only');
        });
        assert.equal(await page.evaluate(() => window.source.getItem('shared/blue/a')), 'write only');

        const database = await allowed.evaluate(async () => {
            await window.connect('indexed-db', 'records');
            window.db = window.runtime.getCemApplicationIndexedDatabase(window.root, 'records');
            const put = key => ({ type: 'put', store: 'drafts', key, value: { state: 'ready', edited: true } });
            await window.db.write([put('shared/blue/a')]);
            const atomic = await window.result(() => window.db.write([put('shared/blue/a'), put('shared/red/b')]));
            return {
                atomic, records: await window.db.scan('drafts'), index: await window.db.scanIndex('drafts', 'state', 'ready'),
                unknown: await window.result(() => window.db.scan('audit')),
                forbidden: await window.result(() => window.db.get('drafts', 'shared/red/b')),
                maintenance: 'upgrade' in window.db || 'delegate' in window.db,
            };
        });
        const rows = [['shared/blue/a', { state: 'ready', edited: true }]];
        assert.deepEqual(database, { atomic: 'NotAllowedError', records: rows, index: rows,
            unknown: 'NotAllowedError', forbidden: 'NotAllowedError', maintenance: false });
        assert.deepEqual(await page.evaluate(() => window.db.get('drafts', 'shared/blue/a')), rows[0][1]);
        await page.evaluate(() => {
            const proto = IDBObjectStore.prototype, put = proto.put;
            proto.put = function(value, key) {
                const request = put.call(this, value, key);
                if (key === 'shared/blue/a') request.addEventListener('success', () => {
                    proto.put = put;
                    window.upstream.revoke();
                });
                return request;
            };
        });
        assert.equal(await allowed.evaluate(() => window.result(() => window.db.write([
            { type: 'put', store: 'drafts', key: 'shared/blue/a', value: 'must roll back' },
        ]))), 'InvalidStateError');
        assert.deepEqual(await page.evaluate(async () => {
            window.runtime.grantCemApplicationIndexedDatabase(window.owner, window.owner, window.sourceDatabase);
            const fresh = window.runtime.getCemApplicationIndexedDatabase(window.owner, 'db-source');
            return fresh.get('drafts', 'shared/blue/a');
        }), rows[0][1]);
        await allowed.evaluate(() => window.store.subscribe(change => window.changes.push(change.newValue)));
        await page.evaluate(async () => {
            window.lease.revoke();
            await window.source.setItem('shared/blue/a', 'after revoke');
        });
        assert.deepEqual(await allowed.evaluate(() => window.changes), ['first host write', 'second host write']);
        // A stale handle cannot be silently rebound to the new provider generation.
        assert.deepEqual(await allowed.evaluate(() => Promise.all([
            window.result(() => window.db.scan('drafts')),
            window.result(() => window.store.setItem('shared/blue/a', 'stale')),
        ])), ['InvalidStateError', 'InvalidStateError']);
        assert.equal(await page.evaluate(() => window.source.getItem('shared/blue/a')), 'after revoke');

        await page.evaluate(async () => {
            const target = document.getElementById('allowed');
            window.lease = window.offer(window.named);
            await new Promise(resolve => { target.addEventListener('load', resolve, { once: true }); target.src += 'reloaded'; });
        });
        await loadClient(allowed);
        assert.equal(await allowed.evaluate(() =>
            window.result(() => window.connect('named-store', 'drafts', AbortSignal.timeout(300)))), 'InvalidStateError');
        await allowed.evaluate(() => { window.pendingConnection = window.connect('named-store', 'drafts'); });
        await page.evaluate(() => { window.lease = window.offer({ ...window.named, write: false }); });
        await allowed.evaluate(async () => {
            window.namedConnection = await window.pendingConnection;
            window.store = window.runtime.getCemApplicationSharedStore(window.root, 'drafts');
        });
        assert.equal(await allowed.evaluate(() => window.store.getItem('shared/blue/a')), 'after revoke');
        assert.equal(await allowed.evaluate(() =>
            window.result(() => window.store.setItem('shared/blue/a', 'read-only write'))), 'NotAllowedError');
        assert.equal(await allowed.evaluate(() => window.result(() => window.store.getItem('x'.repeat(262_145)))), 'TypeError');
        await page.evaluate(() => new Promise(resolve => {
            const target = document.getElementById('allowed');
            target.addEventListener('load', resolve, { once: true });
            target.remove();
            window.owner.append(target);
        }));
        const moved = frame('allowed');
        await loadClient(moved);
        assert.equal(await moved.evaluate(() =>
            window.result(() => window.connect('named-store', 'drafts', AbortSignal.timeout(300)))), 'InvalidStateError');
    } finally {
        await page.close();
        host.close();
        guest.close();
        foreign.close();
    }
}
