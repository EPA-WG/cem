import assert from 'node:assert/strict';

export async function verifyStorageFilters(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/storage-filter-test');
        const { app } = await mountEditor(page, mode, 'Filtered');
        const result = await app.evaluate(async app => {
            const { getCemApplicationStorage: storage, getCemApplicationSharedStore: named,
                grantCemApplicationBrowserServices: grantBrowser, grantCemApplicationSharedStore: grantNamed } =
                await import('/runtime/index.js');
            const outer = app.ownerDocument.defaultView.top.document;
            const parent = outer.getElementById('Filtered');
            function policy(root, declarations, attributes = {}) {
                const node = root.ownerDocument.createElement('browser-policy');
                const template = root.ownerDocument.createElement('template');
                template.innerHTML = declarations;
                node.append(template.content);
                for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
                root.append(node);
            }
            policy(parent, `
              <export api="local-storage" to="editor" scope="work">
                <allow key-mask="drafts/**" operations="read set remove subscribe"></allow>
                <allow key="" operations="read set"></allow>
              </export>
              <export api="named-store" to="editor" scope="files" lifetime="session">
                <allow key-mask="drafts/**" operations="read set remove subscribe enumerate"></allow>
                <allow key-mask="inbox/*" operations="set remove"></allow>
              </export>
              <export api="named-store" to="editor" scope="whole" lifetime="session">
                <allow operations="read set clear enumerate"></allow>
              </export>
              <export api="named-store" to="editor" scope="durable" lifetime="local">
                <allow key-mask="drafts/**" operations="read set remove subscribe enumerate"></allow>
              </export>`);
            policy(app, `
              <filter api="local-storage">
                <allow key-mask="drafts/blue/**" operations="read set subscribe"></allow>
                <allow key="" operations="read set"></allow>
                <allow key="elsewhere" operations="read set"></allow>
              </filter>
              <filter api="session-storage">
                <allow key="*" operations="read set"></allow>
                <allow key-mask="prefs/*/literal" operations="read set"></allow>
              </filter>
              <filter api="named-store" scope="files">
                <allow key-mask="drafts/blue/**" operations="read set enumerate subscribe"></allow>
                <allow key-mask="inbox/*" operations="set remove"></allow>
              </filter>`, { scope: 'work', 'local-storage': 'shared' });
            const denial = async fn => { try { await fn(); return 'allowed'; } catch (error) { return error.name; } };
            const wrongScope = await denial(() => grantBrowser(parent, app, { scope: 'other', groupId: 'filters', 'local-storage': 'read-write' }));
            const browser = grantBrowser(parent, app, { scope: 'work', groupId: 'filters', 'local-storage': 'read-write' });
            const local = storage(app);
            const declaration = app.querySelector('[api="local-storage"]');
            declaration.querySelector('[key-mask]').setAttribute('key-mask', 'drafts/**');
            const localEvents = [];
            local.subscribe('drafts/blue/', () => localEvents.push(local.getItem('drafts/blue/')));
            local.setItem('drafts/blue/', 'leaf');
            local.setItem('drafts/blue', 'prefix');
            local.setItem('drafts/blue/../%2F', 'literal');
            local.setItem('', 'empty key');
            const localValues = ['drafts/blue/', 'drafts/blue', 'drafts/blue/../%2F', ''].map(key => local.getItem(key));
            const localDenied = await Promise.all([
                denial(() => local.setItem('drafts/blueprint/a', 'denied')),
                denial(() => local.getItem('elsewhere')),
                denial(() => local.removeItem('drafts/blue')),
                denial(() => local.subscribe('', () => {})),
            ]);
            browser.revoke();
            const staleLocal = await denial(() => local.getItem('drafts/blue'));
            const session = storage(app, 'session');
            session.setItem('*', 'literal star');
            session.setItem('prefs/%2F/literal', 'encoded key');
            const sessionValues = [session.getItem('*'), session.getItem('prefs/%2F/literal')];
            const sessionDenied = await Promise.all([
                denial(() => session.setItem('other', 'denied')),
                denial(() => session.setItem('prefs//literal', 'empty wildcard segment')),
            ]);

            const sourceGrant = { kind: 'session', storeId: 'test', scope: 'source', read: true, write: true };
            grantNamed(parent, parent, sourceGrant);
            const source = named(parent, 'source');
            const grant = grantNamed(parent, app, { ...sourceGrant, scope: 'files', subscribe: true,
                keys: ['drafts/blue/a', 'drafts/blue/b', 'drafts/red/a', 'inbox/a'] });
            const files = named(app, 'files');
            await source.setItem('inbox/a', 'preexisting');
            const received = [];
            await files.subscribe(change => received.push([change.type, change.key]));
            const existing = await files.setItem('inbox/a', 'replace');
            const removed = await files.removeItem('inbox/a');
            const absent = await files.removeItem('inbox/a');
            await source.setItem('drafts/red/a', 'hidden by filter');
            await source.setItem('drafts/blue/c', 'hidden by exact keys');
            await source.setItem('drafts/blue/a', 'visible');
            // Drain through a visible event without leaking either hidden publication.
            const keys = await files.keys();
            const visible = await files.getItem('drafts/blue/a');
            const namedDenied = await Promise.all([
                denial(() => files.getItem('inbox/a')),
                denial(() => files.setItem('inbox/a', 'x', 'unguessable')),
                denial(() => files.removeItem('drafts/blue/a')),
                denial(() => files.getItem('drafts/red/a')),
                denial(() => files.clear()),
            ]);
            const hiddenBefore = await source.getItem('drafts/red/a');
            // Both provider commit and notification dispatch are fenced by the grant.
            const queued = denial(() => files.setItem('drafts/blue/b', 'queued'));
            grant.revoke();
            const revoked = [await queued, await denial(() => files.keys()), await source.getItem('drafts/blue/b')];
            await source.setItem('drafts/blue/a', 'after revoke');

            const durableGrant = grantNamed(parent, app, { ...sourceGrant, scope: 'durable', kind: 'local', subscribe: true });
            const durable = named(app, 'durable');
            await durable.setItem('drafts/queued', 'old');
            const durableQueued = denial(() => durable.setItem('drafts/queued', 'stale'));
            durableGrant.revoke();
            const fenced = await durableQueued;
            grantNamed(parent, app, { ...sourceGrant, scope: 'durable', kind: 'local', subscribe: true });
            const fresh = named(app, 'durable');
            const durableValue = await fresh.getItem('drafts/queued');
            const durableClear = await denial(() => fresh.clear());
            grantNamed(parent, app, { ...sourceGrant, scope: 'whole' });
            const whole = named(app, 'whole');
            await whole.clear();
            const remaining = await source.keys();
            return { wrongScope, localValues, localEvents, localDenied, staleLocal, sessionValues, sessionDenied,
                redactions: [existing === undefined, removed === undefined, absent === undefined], keys, visible, namedDenied,
                hiddenBefore, received, revoked, fenced, durableValue, durableClear, remaining };
        });
        assert.deepEqual(result, {
            wrongScope: 'NotAllowedError', localValues: ['leaf', 'prefix', 'literal', 'empty key'], localEvents: ['leaf'],
            localDenied: Array(4).fill('NotAllowedError'), staleLocal: 'NotAllowedError',
            sessionValues: ['literal star', 'encoded key'], sessionDenied: Array(2).fill('NotAllowedError'),
            redactions: [true, true, true], keys: ['drafts/blue/a'], visible: 'visible', namedDenied: Array(5).fill('NotAllowedError'),
            hiddenBefore: 'hidden by filter', received: [['set', 'drafts/blue/a']], revoked: ['InvalidStateError', 'InvalidStateError', null],
            fenced: 'InvalidStateError', durableValue: 'old', durableClear: 'NotAllowedError', remaining: [],
        });
    } finally { await page.close(); }
}
