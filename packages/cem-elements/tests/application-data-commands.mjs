import assert from 'node:assert/strict';

export async function verifyApplicationDataCommands(page, mode, xml, origin) {
    await page.goto(origin);
    await page.evaluate(async ({ mode, xml }) => {
        const { bindCemApplicationDataCommands: bind, getCemApplicationStorage: storage, grantCemApplicationSharedStore: share,
            getCemApplicationSharedStore: named, grantCemApplicationIndexedDatabase: grantDb, getCemApplicationIndexedDatabase: database,
            grantCemApplicationCache: grantCache, getCemApplicationCache: cache, grantCemApplicationCookieJar: grantCookie,
            seedCemApplicationCookie: seed } = await import('/runtime/index.js');
        const shell = document.querySelector('#shell');
        let doc = document;
        if (mode === 'iframe') {
            const frame = document.createElement('iframe');
            await new Promise(resolve => { frame.onload = resolve; frame.src = '/editor.html'; shell.append(frame); });
            doc = frame.contentDocument;
        }
        const owner = doc.createElement('cem-application');
        owner.id = 'data-editor';
        (mode === 'iframe' ? doc.querySelector('main') : shell).append(owner);
        function policy(root, markup, options = {}) {
            const node = root.ownerDocument.createElement('browser-policy');
            for (const [name, value] of Object.entries(options)) node.setAttribute(name, value);
            node.innerHTML = markup;
            root.append(node);
        }
        policy(shell, `
          <export api="named-store" to="data-editor" scope="workspace">
            <allow key-mask="drafts/**" operations="read set"></allow>
          </export>
          <export api="cookies" to="data-editor" scope="ui-cookies">
            <allow host="api.example.com" path="/projects/**" cookie-scope="host-only" name="ui-theme" operations="read"></allow>
          </export>`);
        policy(owner, `
          <filter api="named-store">
            <allow key-mask="drafts/blue/**" operations="read set"></allow>
            <allow key-mask="outside/**" operations="read set"></allow>
          </filter>
          <filter api="indexed-db">
            <allow database="notes" store="drafts" key-type="number" key="42" operations="put get"></allow>
          </filter>
          <filter api="cache-storage">
            <allow cache="assets" scheme="https" host="api.example.com" path="/projects/blue/**" method="GET" operations="put match"></allow>
          </filter>
          <filter api="cookies">
            <allow host="api.example.com" path="/projects/blue/**" cookie-scope="host-only" name="ui-theme" operations="read"></allow>
          </filter>`, { cookies: 'shared', scope: 'ui-cookies' });
        const source = { storeId: 'drafts', kind: 'session', scope: 'source', read: true, write: true };
        share(shell, shell, source);
        const shared = share(shell, owner, { ...source, scope: 'workspace' });
        await named(shell, 'source').setItem('drafts/blue/private', 'SECRET-DRAFT');
        const dbGrant = { scope: 'records', database: 'notes', stores: ['drafts'] };
        let dbLease = grantDb(owner, owner, dbGrant);
        grantCache(owner, owner, { cache: 'assets', scope: 'media' });
        grantCookie(shell, owner, { jarId: 'settings', scope: 'ui-cookies' });
        seed(shell, 'settings', { name: 'ui-theme', domain: 'api.example.com', path: '/projects/blue', hostOnly: true, value: 'SECRET-COOKIE' });

        const parsed = new DOMParser().parseFromString(xml, 'application/xml');
        const declaration = parsed.querySelector('application-commands');
        const view = doc.createElement('div');
        view.id = 'data-command-view';
        view.innerHTML = parsed.querySelector('controls').innerHTML;
        owner.append(view);
        const rejected = [];
        for (const patch of [
            root => root.querySelector('api-call').setAttribute('operation', 'clear'),
            root => root.querySelector('api-call').setAttribute('api', 'network'),
            root => root.querySelector('api-call').setAttribute('key-param', 'missing'),
            root => root.append(root.firstElementChild.cloneNode(true)),
        ]) {
            const copy = declaration.cloneNode(true);
            patch(copy);
            try { bind(owner, view, copy, { result() {} }); rejected.push(false); }
            catch (error) { rejected.push(error.name === 'TypeError'); }
        }
        const results = [];
        const state = { epoch: 1, running: () => true };
        const unbind = bind(owner, view, declaration, { admission: state, result: entry => results.push(entry) });
        declaration.querySelector('api-call').setAttribute('key', 'forged-after-bind');
        const proto = doc.defaultView.IDBObjectStore.prototype;
        const put = proto.put;
        let revokeOnChange = false;
        proto.put = function(value, key) {
            const operation = put.call(this, value, key);
            if (revokeOnChange && key === 42) operation.addEventListener('success', () => dbLease.revoke(), { once: true });
            return operation;
        };
        window.testDataCommands = {
            results, rejected,
            withdraw() { shared.revoke(); },
            fenceDatabase() { revokeOnChange = true; },
            nested() {
                const child = doc.createElement('cem-application');
                view.append(child);
                const form = view.querySelector('form').cloneNode(true);
                child.append(form);
                // Let the parent command listener see the event, then suppress the native navigation.
                owner.addEventListener('submit', event => event.preventDefault(), { once: true });
                form.dispatchEvent(new doc.defaultView.Event('submit', { bubbles: true, cancelable: true }));
                child.remove();
            },
            async values() {
                if (revokeOnChange) {
                    proto.put = put; revokeOnChange = false;
                    dbLease = grantDb(owner, owner, dbGrant);
                }
                return {
                    local: storage(owner).getItem('drafts/local'),
                    session: storage(owner, 'session').getItem('drafts/session'),
                    hostLocal: storage(shell).getItem('drafts/local'),
                    forged: storage(owner).getItem('forged-after-bind'),
                    shared: await named(shell, 'source').getItem('drafts/blue/a'),
                    database: await database(owner, 'records').get('drafts', 42),
                    cache: await (await cache(owner, 'media').match({ url: 'https://api.example.com/projects/blue/a' })).text(),
                };
            },
            unbind,
        };
    }, { mode, xml });
    const scope = mode === 'iframe' ? page.frameLocator('iframe') : page;
    const expected = [];
    async function submit(command, fields, status) {
        const form = scope.locator('form[host-command="' + command + '"]');
        for (const [name, value] of Object.entries(fields)) await form.locator('[name="' + name + '"]').fill(value);
        await form.getByRole('button').click();
        expected.push(status);
        await page.waitForFunction(count => window.testDataCommands.results.length >= count, expected.length);
        const actual = await page.evaluate(() => window.testDataCommands.results);
        assert.deepEqual(actual.map(entry => entry.status), expected);
        assert.equal(new Set(actual.map(entry => entry.invocationId)).size, expected.length);
        for (const entry of actual) assert.deepEqual(Object.keys(entry).sort(), ['invocationId', 'status']);
    }
    const blue = 'https://api.example.com/projects/blue/a';
    await submit('local.save', { value: 'local draft' }, 'succeeded');
    await submit('session.save', { value: 'session draft' }, 'succeeded');
    await submit('shared.save', { key: 'drafts/blue/a', value: 'shared draft' }, 'succeeded');
    await submit('shared.save', { key: 'drafts/red/a', value: 'denied' }, 'unavailable');
    await submit('shared.save', { key: 'outside/a', value: 'denied' }, 'unavailable');
    await submit('shared.read', { key: 'drafts/blue/private' }, 'succeeded');
    await submit('shared.read', { key: 'drafts/blue/absent' }, 'succeeded');
    await submit('database.save', { key: '42', value: 'true' }, 'succeeded');
    await submit('database.save', { key: '41', value: 'false' }, 'unavailable');
    await submit('database.save', { key: '42', value: '0' }, 'unavailable');
    await submit('cookie.read', { url: blue }, 'succeeded');
    await submit('cookie.read', { url: blue.replace('/blue/', '/red/') }, 'unavailable');
    await submit('cache.save', { url: blue, value: 'cached body' }, 'succeeded');
    await page.evaluate(() => window.testDataCommands.fenceDatabase());
    await submit('database.save', { key: '42', value: 'false' }, 'unavailable');
    await page.evaluate(() => { window.testDataCommands.withdraw(); window.testDataCommands.nested(); });
    await submit('shared.save', { key: 'drafts/blue/a', value: 'revoked' }, 'unavailable');
    assert.deepEqual(await page.evaluate(() => window.testDataCommands.rejected), [true, true, true, true]);
    assert.deepEqual(await page.evaluate(() => window.testDataCommands.values()), {
        local: 'local draft', session: 'session draft', hostLocal: null, forged: null, shared: 'shared draft', database: true, cache: 'cached body',
    });
    await page.evaluate(() => window.testDataCommands.unbind());
}
