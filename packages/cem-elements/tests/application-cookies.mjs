import assert from 'node:assert/strict';

export async function verifyApplicationCookies(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/cookie-policy-test');
        const { app } = await mountEditor(page, mode, 'CookieHost');
        const evidence = await app.evaluate(async app => {
            const { getCemApplicationCookieJar: getJar, grantCemApplicationCookieJar: grantJar, seedCemApplicationCookie: seed } =
                await import('/runtime/index.js');
            const parent = app.ownerDocument.defaultView.top.document.querySelector('#CookieHost');
            function policy(root, markup, shared = false) {
                const node = root.ownerDocument.createElement('browser-policy');
                if (shared) { node.setAttribute('cookies', 'shared'); node.setAttribute('scope', 'workspace'); }
                node.innerHTML = markup;
                root.append(node);
            }
            policy(parent, `
              <export api="cookies" to="editor" scope="workspace">
                <allow host="api.example.com" path="/projects/**" cookie-scope="host-only"
                    name-mask="ui-*" operations="read enumerate set remove subscribe"></allow>
                <allow host="api.example.com" path="/projects/**" cookie-scope="host-only"
                    name="submit" operations="set remove"></allow>
                <allow host="**.example.com" path="/projects/**" cookie-scope="domain"
                    name="group" operations="read enumerate set remove"></allow>
              </export>`);
            policy(app, `
              <filter api="cookies">
                <allow host="api.example.com" path="/projects/blue/**" cookie-scope="host-only"
                    name-mask="ui-*" operations="read enumerate set remove subscribe"></allow>
                <allow host="api.example.com" path="/projects/blue/**" cookie-scope="host-only"
                    name="submit" operations="set remove"></allow>
                <allow host="**.example.com" path="/projects/blue/**" cookie-scope="domain"
                    name="group" operations="read enumerate set remove"></allow>
              </filter>`, true);
            function result(run) {
                try { return { value: run() }; }
                catch (error) { return { error: error.name }; }
            }
            const settings = { jarId: 'first-partition', scope: 'workspace' };
            const url = 'https://api.example.com/projects/blue/screen';
            const base = { name: 'ui-theme', domain: 'api.example.com', path: '/projects/blue', hostOnly: true };
            const ungranted = result(() => getJar(app, 'workspace'));
            const upward = result(() => grantJar(app, parent, settings));
            const missingExport = result(() => grantJar(parent, app, { ...settings, scope: 'other' }));
            const lease = grantJar(parent, app, settings);
            const jar = getJar(app, 'workspace');
            const events = [];
            jar.subscribe(url, ({ type, cookie }) => events.push([type, cookie.name, cookie.value]));
            const secret = { ...base, name: 'ui-auth' };
            seed(parent, settings.jarId, { ...secret, value: 'token-secret' }, true);
            seed(parent, settings.jarId, { ...base, name: 'ui-expired', value: 'expired', expires: Date.now() - 1 });
            seed(parent, settings.jarId, { ...base, name: 'ui-red', path: '/projects/red', value: 'red' });
            seed(parent, settings.jarId, { ...base, name: 'ui-ancestor', path: '/projects', value: 'broad-ancestor' });
            seed(parent, 'separate-partition', { ...base, name: 'ui-isolated', value: 'other-jar' });
            const put = result(() => jar.set(url, { ...base, domain: 'API.EXAMPLE.COM', value: 'dark', secure: true }));
            const reading = jar.get(url, base).value;
            const overScope = [
                result(() => jar.set(url, { ...base, path: '/projects', value: 'bad' })),
                result(() => jar.set(url, { ...base, hostOnly: false, value: 'bad' })),
                result(() => jar.set(url, { ...base, domain: 'example.com', name: 'group', hostOnly: false, value: 'bad' })),
                result(() => jar.get('https://api.example.com/projects/blueprint', base)),
                result(() => jar.entries('https://evil.example.org/projects/blue/screen')),
                result(() => jar.get(url, { ...base, name: 'UI-THEME' })),
            ];
            const badPath = result(() => jar.entries('https://api.example.com/projects/blue/%2F'));
            const domain = { ...base, name: 'group', hostOnly: false };
            jar.set(url, { ...domain, value: 'group-value' });
            const subdomain = jar.get('https://mobile.api.example.com/projects/blue/screen', domain)?.value;
            const siblingHost = result(() => jar.get('https://foo.example.com/projects/blue/screen', domain));
            const http = jar.get(url.replace('https', 'http'), base);
            const form = { ...base, name: 'submit' };
            const opaque = [
                result(() => jar.set(url, { ...form, value: 'one' })),
                result(() => jar.set(url, { ...form, value: 'two' })),
                result(() => jar.remove(url, form)), result(() => jar.remove(url, form)),
            ];
            const writeOnly = result(() => jar.get(url, form));
            jar.set(url, { ...secret, value: 'replacement' });
            jar.remove(url, secret);
            const hidden = jar.get(url, secret);
            const names = jar.entries(url).map(cookie => cookie.name);
            await Promise.resolve();
            const initialEvents = events.slice();
            jar.set(url, { ...base, value: 'committed' });
            lease.revoke();
            await Promise.resolve();
            const revoked = result(() => jar.get(url, base));
            grantJar(parent, app, settings);
            const committed = getJar(app, 'workspace').get(url, base)?.value;

            const privateApp = parent.ownerDocument.createElement('cem-application');
            privateApp.id = 'private-cookie-app';
            parent.append(privateApp);
            policy(privateApp, `
              <filter api="cookies">
                <allow host="api.example.com" path="/projects/blue" cookie-scope="host-only"
                    name="ui-theme" operations="read set remove"></allow>
              </filter>`);
            grantJar(privateApp, privateApp, settings);
            const privateJar = getJar(privateApp, 'workspace');
            const isolated = privateJar.get('https://api.example.com/projects/blue', base);
            const exactPathWrite = result(() => privateJar.set('https://api.example.com/projects/blue', { ...base, value: 'bad' }));
            return { ungranted, upward, missingExport, put, reading, overScope, badPath, subdomain, siblingHost, http,
                opaque, writeOnly, hidden, names, initialEvents, events, revoked, committed, isolated, exactPathWrite,
                native: [app.ownerDocument.cookie, parent.ownerDocument.cookie] };
        });
        const denied = { error: 'NotAllowedError' }, voidResult = { value: undefined };
        assert.deepEqual(evidence, {
            ungranted: denied, upward: denied, missingExport: denied,
            put: voidResult, reading: 'dark', overScope: Array(6).fill(denied), badPath: { error: 'TypeError' },
            subdomain: 'group-value', siblingHost: denied, http: null, opaque: Array(4).fill(voidResult),
            writeOnly: denied, hidden: null, names: ['ui-theme', 'group'],
            initialEvents: [['set', 'ui-theme', 'dark']], events: [['set', 'ui-theme', 'dark']], revoked: denied,
            committed: 'committed', isolated: null, exactPathWrite: denied, native: ['', ''],
        });
    } finally { await page.close(); }
}
