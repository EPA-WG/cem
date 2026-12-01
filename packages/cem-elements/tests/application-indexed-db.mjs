import assert from 'node:assert/strict';

export async function verifyApplicationIndexedDatabase(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/database-policy-test');
        const { app } = await mountEditor(page, mode, 'DatabaseHost');
        const actual = await app.evaluate(async app => {
            const { getCemApplicationIndexedDatabase: database, grantCemApplicationIndexedDatabase: grant } =
                await import('/runtime/index.js');
            const parent = app.ownerDocument.defaultView.top.document.querySelector('#DatabaseHost');
            function policy(root, markup, shared = false) {
                const node = root.ownerDocument.createElement('browser-policy');
                if (shared) { node.setAttribute('indexed-db', 'shared'); node.setAttribute('scope', 'records'); }
                node.innerHTML = markup;
                root.append(node);
            }
            const full = '<allow database="workspace" store="drafts" operations="get put delete scan count clear"></allow>'
                + '<allow database="workspace" store="audit" operations="get put delete scan count clear"></allow>';
            policy(parent, `<filter api="indexed-db">${full}</filter>
                <export api="indexed-db" to="editor" scope="records">
                  <allow database="workspace" store="drafts" key-mask="drafts/**" operations="get put delete scan count"></allow>
                  <allow database="workspace" store="drafts" key-mask="inbox/**" operations="put delete"></allow>
                  <allow database="workspace" store="drafts" key-type="number" lower="10" upper="30" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="date" key="2026-11-30T00:00:00.000Z" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="binary" key="0aff" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="array" key='[["string","draft"],["number","1"]]' operations="get put scan count"></allow>
                </export>`);
            policy(app, `<filter api="indexed-db">
                  <allow database="workspace" store="drafts" key-mask="drafts/blue/**" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-mask="inbox/**" operations="put delete scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="number" lower="20" upper="40" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="date" key="2026-11-30T00:00:00.000Z" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="binary" key="0aff" operations="get put scan count"></allow>
                  <allow database="workspace" store="drafts" key-type="array" key='[["string","draft"],["number","1"]]' operations="get put scan count"></allow>
                </filter>`, true);
            async function result(run) {
                try { return { value: await run() }; }
                catch (error) { return { error: error.name }; }
            }
            const host = { database: 'workspace', scope: 'host', stores: ['drafts', 'audit'] };
            const settings = { ...host, scope: 'records' };
            const ungranted = await result(() => database(app, 'records'));
            const upward = await result(() => grant(app, parent, settings));
            grant(parent, parent, host);
            const source = database(parent, 'host');
            const lease = grant(parent, app, settings), child = database(app, 'records');
            const put = (key, value, store = 'drafts') => ({ type: 'put', store, key, value });
            const remove = key => ({ type: 'delete', store: 'drafts', key });
            const day = new Date('2026-11-30T00:00:00.000Z');
            const bytes = new Uint8Array([10, 255]);
            const tuple = ['draft', 1];
            await source.write([put('drafts/red/a', 'hidden'), put(10, 'parent-only'), put(33, 'child-only'),
                put('25', 'string'), put('drafts/blue/a', 'visible'), put('inbox/a', 'secret'), put('marker', 1, 'audit')]);
            await child.write([put(25, 'number'), put(day, 'date'), put(bytes, 'binary'), put(tuple, 'array')]);
            const opaque = [await child.write([put('inbox/a', 'replacement')]), await child.write([remove('inbox/a')]),
                await child.write([remove('inbox/a')])].map(value => value === undefined);
            await source.write([put('inbox/a', 'secret')]);
            const rows = await child.scan('drafts');
            const encoded = rows.map(([key, value]) => [
                Object.prototype.toString.call(key) === '[object ArrayBuffer]' ? Array.from(new Uint8Array(key)) :
                    Object.prototype.toString.call(key) === '[object Date]' ? key.toISOString() : key,
                value,
            ]);
            const visibleCount = await child.count('drafts');
            const restricted = [];
            for (const run of [() => child.get('drafts', '25'), () => child.get('drafts', 10), () => child.get('drafts', 33),
                () => child.get('drafts', 'inbox/a'), () => child.scan('audit'), () => child.write([remove('drafts/blue/a')]),
                () => child.write([{ type: 'clear', store: 'drafts' }]), () => child.write([put('drafts/blue/a', 'bad'), put('drafts/red/a', 'bad')])])
                restricted.push(await result(run));
            const atomic = [await source.get('drafts', 'drafts/blue/a'), await source.get('drafts', 'drafts/red/a')];

            // Revoke from inside the provider's success event, before the transaction can commit.
            const proto = parent.ownerDocument.defaultView.IDBObjectStore.prototype, nativePut = proto.put;
            let reachedCommit = false;
            proto.put = function(value, key) {
                const request = nativePut.call(this, value, key);
                if (key === 'drafts/blue/a') request.addEventListener('success', () => { reachedCommit = true; lease.revoke(); });
                return request;
            };
            let revoked;
            try { revoked = await result(() => child.write([put('drafts/blue/a', 'revoked'), put(25, 'also rolled back')])); }
            finally { proto.put = nativePut; }
            const stale = await result(() => child.scan('drafts'));
            const rolledBack = [await source.get('drafts', 'drafts/blue/a'), await source.get('drafts', 25)];
            const renewal = grant(parent, app, settings), fresh = database(app, 'records');
            await fresh.write([put('drafts/blue/a', 'committed')]);
            renewal.revoke();
            const committed = await source.get('drafts', 'drafts/blue/a');
            const self = await result(() => grant(app, app, settings));
            const readLease = grant(parent, app, settings), reading = database(app, 'records');
            const nativeGet = proto.get;
            proto.get = function(key) {
                const request = nativeGet.call(this, key);
                if (key === 25) request.addEventListener('success', () => readLease.revoke());
                return request;
            };
            let revokedRead;
            try { revokedRead = await result(() => reading.get('drafts', 25)); }
            finally { proto.get = nativeGet; }
            const privateApp = parent.ownerDocument.createElement('cem-application');
            privateApp.id = 'private-database';
            parent.append(privateApp);
            policy(privateApp, '<filter api="indexed-db">' + full + '</filter>');
            grant(privateApp, privateApp, host);
            const privateDb = database(privateApp, 'host');
            const beforePrivate = await privateDb.get('drafts', 25);
            await privateDb.write([put(25, 'private')]);
            const privateValues = [beforePrivate, await privateDb.get('drafts', 25), await source.get('drafts', 25)];
            const cleared = await source.write([{ type: 'clear', store: 'drafts' }]);
            const postClear = [cleared === undefined, await source.count('drafts'), await source.get('audit', 'marker')];
            return { ungranted, upward, opaque, encoded, visibleCount, restricted, atomic, reachedCommit, revoked, stale, rolledBack, committed, self, postClear, revokedRead, privateValues };
        });
        const denied = { error: 'NotAllowedError' };
        assert.deepEqual(actual, {
            ungranted: denied, upward: denied, opaque: [true, true, true],
            encoded: [[25, 'number'], ['2026-11-30T00:00:00.000Z', 'date'], ['drafts/blue/a', 'visible'],
                [[10, 255], 'binary'], [['draft', 1], 'array']],
            visibleCount: 5, restricted: Array(8).fill(denied), atomic: ['visible', 'hidden'],
            reachedCommit: true, revoked: denied, stale: denied, rolledBack: ['visible', 'number'], committed: 'committed', self: denied, postClear: [true, 0, 1], revokedRead: denied, privateValues: [undefined, 'private', 'number'],
        });
    } finally { await page.close(); }
}
