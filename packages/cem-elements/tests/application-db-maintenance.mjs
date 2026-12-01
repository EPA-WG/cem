import assert from 'node:assert/strict';

export async function verifyDatabaseMaintenance(context, origin, mode, mountEditor) {
    const pages = await Promise.all([context.newPage(), context.newPage()]);
    try {
        const [owner, peer] = await Promise.all(pages.map(async page => {
            await page.goto(origin + '/database-maintenance');
            const { app } = await mountEditor(page, mode, 'DatabaseMaintenance');
            return app.evaluateHandle(async app => {
                const { grantCemApplicationIndexedDatabase: grant, getCemApplicationIndexedDatabase: get,
                    getCemApplicationIndexedDatabaseMaintenance: maintenance } = await import('/runtime/index.js');
                const window = app.ownerDocument.defaultView;
                const policy = app.ownerDocument.createElement('browser-policy');
                policy.innerHTML = '<filter api="indexed-db">' + ['notes', 'peer'].flatMap(database => ['records', 'audit'].map(store =>
                    `<allow database="${database}" store="${store}" operations="get put"></allow>`)).join('') + '</filter>';
                app.append(policy);
                const base = { database: 'notes', scope: 'work', stores: ['records'] };
                const upgraded = { stores: ['records', 'audit'], indexes: [{ store: 'records', name: 'by-kind', keyPath: 'kind' }] };
                let physical, openConnection;
                const handles = new Map(), admin = new Map();
                let blocked = 0, deletion;
                async function outcome(run) {
                    try { return { value: await run() }; }
                    catch (error) { return { error: error.name }; }
                }
                return {
                    bind(alias, next = false) {
                        grant(app, app, { ...base, ...(next ? upgraded : {}), scope: alias });
                        handles.set(alias, get(app, alias));
                    },
                    write(alias, value, store = 'records') {
                        return outcome(() => handles.get(alias).write([{ type: 'put', store, key: 'draft', value }]));
                    },
                    read(alias, store = 'records') {
                        return outcome(() => handles.get(alias).get(store, 'draft'));
                    },
                    async establish() {
                        const factory = window.indexedDB, open = factory.open;
                        factory.open = function(name, ...args) {
                            if (name.startsWith('cem.application.indexedDB/1:') && name.endsWith(',"notes"]')) physical = name;
                            return open.call(this, name, ...args);
                        };
                        try {
                            await this.write('first', { kind: 'letter', content: 'version-one' });
                        } finally { factory.open = open; }
                        grant(app, app, { ...base, database: 'peer', scope: 'peer' });
                        handles.set('peer', get(app, 'peer'));
                        await this.write('peer', 'peer-data');
                        if (!physical) throw Error('No native notes database was opened');
                    },
                    upgrade() {
                        return outcome(() => maintenance(app, 'notes', 'upgrade').upgrade(upgraded));
                    },
                    wrongRights() {
                        return Promise.all([
                            outcome(() => maintenance(app, 'notes', 'delete').upgrade(upgraded)),
                            outcome(() => maintenance(app, 'notes', 'upgrade').delete()),
                        ]);
                    },
                    rejectedUpgrade() {
                        return outcome(() => maintenance(app, 'notes', 'upgrade').upgrade({ stores: ['audit'] }));
                    },
                    async nativeVersion() {
                        const connection = await new Promise((resolve, reject) => {
                            const request = window.indexedDB.open(physical);
                            request.onsuccess = () => resolve(request.result);
                            request.onerror = () => reject(request.error);
                        });
                        const version = connection.version;
                        connection.close();
                        return version;
                    },
                    async block() {
                        openConnection = await new Promise((resolve, reject) => {
                            const request = window.indexedDB.open(physical);
                            request.onsuccess = () => resolve(request.result);
                            request.onerror = () => reject(request.error);
                        });
                    },
                    release() { openConnection.close(); },
                    remember(name) { admin.set(name, maintenance(app, 'notes', 'delete')); },
                    remove(name) { return outcome(() => admin.get(name).delete()); },
                    queueDeletion() {
                        deletion = outcome(() => maintenance(app, 'notes', 'delete').delete(() => { blocked++; }));
                    },
                    blocked() { return blocked; },
                    deleted() { return deletion; },
                    provision() { return outcome(() => maintenance(app, 'notes', 'upgrade').upgrade({ stores: ['records'] })); },
                };
            });
        }));
        const call = (side, method, ...args) => side.evaluate((driver, { method, args }) => driver[method](...args), { method, args });
        const no = { error: 'NotAllowedError' }, complete = { value: undefined };
        const original = { kind: 'letter', content: 'version-one' };
        await call(owner, 'bind', 'first');
        await call(owner, 'establish');
        await call(peer, 'bind', 'old-tab');
        assert.deepEqual(await call(peer, 'read', 'old-tab'), { value: original });
        assert.deepEqual(await call(owner, 'wrongRights'), [no, no]);
        await call(owner, 'remember', 'stale-admin');
        assert.deepEqual(await call(owner, 'upgrade'), complete);
        assert.equal(await call(owner, 'nativeVersion'), 2);
        assert.deepEqual(await call(peer, 'write', 'old-tab', 'stale tab'), no);
        assert.deepEqual(await call(owner, 'read', 'first'), no);
        assert.deepEqual(await call(owner, 'remove', 'stale-admin'), no);
        await call(peer, 'bind', 'upgraded', true);
        assert.deepEqual(await call(peer, 'read', 'upgraded'), { value: original });
        assert.deepEqual(await call(peer, 'write', 'upgraded', 'new store', 'audit'), complete);
        assert.deepEqual(await call(owner, 'rejectedUpgrade'), { error: 'Error' });
        assert.equal(await call(owner, 'nativeVersion'), 2);
        assert.deepEqual(await call(peer, 'read', 'upgraded'), no);
        await call(peer, 'bind', 'before-delete', true);
        assert.deepEqual(await call(peer, 'read', 'before-delete', 'audit'), { value: 'new store' });

        await call(owner, 'block');
        await call(owner, 'queueDeletion');
        try {
            const deadline = Date.now() + 10000;
            for (;;) {
                if (await call(owner, 'blocked')) break;
                if (Date.now() > deadline) throw Error('Native deletion did not report blocked');
                await new Promise(resolve => setTimeout(resolve, 40));
            }
            const settled = await owner.evaluate(driver => Promise.race([
                driver.deleted().then(() => true), new Promise(resolve => setTimeout(() => resolve(false), 60)),
            ]));
            assert.equal(settled, false);
            await call(peer, 'bind', 'during-delete', true);
            assert.deepEqual(await call(peer, 'read', 'during-delete'), no);
        } finally { await call(owner, 'release'); }
        assert.deepEqual(await call(owner, 'deleted'), complete);
        assert.deepEqual(await call(peer, 'read', 'before-delete'), no);
        await call(peer, 'bind', 'after-delete');
        assert.deepEqual(await call(peer, 'write', 'after-delete', 'implicit recreation'), no);
        assert.deepEqual(await call(owner, 'read', 'peer'), { value: 'peer-data' });
        await call(owner, 'remember', 'retired-admin');
        assert.deepEqual(await call(owner, 'provision'), complete);
        assert.deepEqual(await call(owner, 'remove', 'retired-admin'), no);
        assert.deepEqual(await call(peer, 'read', 'before-delete'), no);
        await call(peer, 'bind', 'fresh');
        assert.deepEqual(await call(peer, 'read', 'fresh'), complete);
        assert.deepEqual(await call(peer, 'write', 'fresh', 'fresh generation'), complete);
        assert.deepEqual(await call(peer, 'read', 'fresh'), { value: 'fresh generation' });
    } finally { await Promise.all(pages.map(page => page.close())); }
}
