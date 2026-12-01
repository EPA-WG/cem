import assert from 'node:assert/strict';

export async function verifyCommandLocalePublication(page, mode, xml, base) {
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + (mode === 'light' ? '/controls' : '/'));
    if (mode === 'iframe') await page.evaluate(() => new Promise(resolve => {
        const iframe = document.createElement('iframe');
        iframe.onload = resolve;
        iframe.src = '/controls';
        document.querySelector('#shell').append(iframe);
    }));
    const editor = mode === 'light' ? page.mainFrame() : page.frames().find(frame => frame.parentFrame());
    await page.evaluate(async ({ xml, mode }) => {
        const api = await import('/runtime/index.js');
        const documentEditor = mode === 'light' ? document : document.querySelector('iframe').contentDocument;
        const root = documentEditor.querySelector('#ssr-editor');
        const file = document.querySelector('#file'), menu = document.querySelector('#save');
        file.setAttribute('text-key', 'file.menu');
        const shell = document.querySelector('#shell') ?? document.body.appendChild(document.createElement('cem-application'));
        if (mode === 'light') shell.append(file, document.querySelector('#commands'), root);
        const source = new DOMParser().parseFromString(xml, 'application/xml').querySelector('manifest');
        const french = source.querySelector('shortcut-profile').cloneNode(true);
        french.id = 'editor.french';
        french.querySelector('binding').setAttribute('key', 'y');
        source.append(french);
        const messages = new Map();
        for (const group of source.querySelectorAll('resources')) {
            const lang = group.getAttribute('lang');
            messages.set(lang, JSON.stringify({ version: 1, lang, messages: Array.from(group.querySelectorAll('message'),
                node => ({ key: node.getAttribute('key'), text: node.textContent })) }));
        }
        const declaration = documentEditor.createElement('cem-localization');
        declaration.setAttribute('version', '1');
        declaration.setAttribute('default-lang', 'en');
        declaration.setAttribute('locate', 'en');
        declaration.innerHTML = '<catalog lang="en" src="catalog.en" type="application/json"></catalog>' +
            '<catalog lang="fr" src="catalog.fr" type="application/json"></catalog>';
        root.prepend(declaration);
        const host = root.querySelector('resource-toolbar-action'), original = host.querySelector('button');
        if (!host.querySelector('[data-cem-ssr-profile]')) throw Error('Expected a canonical SSR island');
        const manager = api.createCemApplicationCommandManager(shell);
        const registration = manager.register('editor', root);
        manager.manage('app.activate', 'editor');
        const state = { acks: [], events: [], reads: [], writes: [], errors: [], pins: 0, probes: 0 };
        registration.exportCommand('probe', {}, () => { state.probes++; return 'succeeded'; });
        const authority = { runtimeId: 'locale-test', generation: 1, policyStamp: 'verified' };
        const journal = new api.CemCheckpointPublicationCoordinator({ ...authority, seal: value => value, allowOwner: () => true });
        journal.register('editor', () => 'editor');
        const command = api.connectCemApplicationCommand({ manager, manifest: source, commandId: 'file.save-as',
            shortcutProfile: 'editor.windows', menuButton: file, menuItem: menu, journal, journalAuthority: () => authority });
        const grant = command.register({ root, instanceId: 'editor',
            localization: { shortcuts: { fr: 'editor.french' }, acknowledge(shortcut) {
                return new Promise((resolve, reject) => state.acks.push({ shortcut, resolve, reject }));
            } },
            pinDocument() { state.pins++; return { id: 'doc', revision: '1', content: 'Draft' }; },
            async write({ operationId, parameters }) {
                state.writes.push({ ...parameters });
                return { operationId, outcome: 'acknowledged' };
            },
        });
        grant.grant(true);
        grant.exportToMenu();
        let hydrated;
        const hydration = new Promise(resolve => { hydrated = resolve; });
        const locale = api.bindCemApplicationLocalization(root, {
            hydration,
            async load({ lang, src }) {
                state.reads.push(lang);
                return { sourceUri: 'memory:' + src, bytes: new TextEncoder().encode(messages.get(lang)) };
            },
            onError: code => state.errors.push(code),
        });
        root.addEventListener('cem-localechange', event => state.events.push(event.detail.lang));
        documentEditor.addEventListener('keydown', event => {
            if (event.ctrlKey && event.shiftKey && ['s', 'y'].includes(event.key.toLowerCase())) state.claimed = event.defaultPrevented;
        });
        window.localeCommand = {
            state,
            finishHydration() {
                if (original !== host.querySelector('button') || host.querySelector('[data-cem-ssr-profile]'))
                    throw Error('Canonical hydration must retain the server control');
                hydrated();
            },
            select(lang) { declaration.setAttribute('locate', lang); },
            ack(index) { state.acks[index].resolve(); },
            reject(index) { state.acks[index].reject(Error('cem.locale.acknowledgment')); },
            callback(index) {
                const { shortcut } = state.acks[index];
                return { accepted: shortcut.invoke(), retired: shortcut.signal.aborted, restoring: shortcut.restoring,
                    hint: shortcut.shortcut, generation: shortcut.generation };
            },
            grant: allowed => grant.grant(allowed),
            pause: () => manager.manage('app.pause', 'editor'),
            async resume() {
                manager.manage('app.activate', 'editor');
                return (await registration.childCommand('probe').invoke()).status;
            },
            async probe() { return (await registration.childCommand('probe').invoke()).status; },
            retire: () => grant.close(),
            dispose() { locale.dispose(); command.dispose(); },
        };
    }, { xml, mode });

    const call = (method, value) => page.evaluate(([method, value]) => window.localeCommand[method](value), [method, value]);
    const count = name => page.evaluate(name => window.localeCommand.state[name].length, name);
    const awaitAck = length => page.waitForFunction(length => window.localeCommand.state.acks.length === length, length);
    const toolbar = editor.locator('resource-toolbar-action > button');
    const draft = editor.getByRole('textbox', { name: 'Draft' });
    const dialog = editor.getByRole('dialog');
    const input = dialog.getByRole('textbox');
    const accept = dialog.locator('[submit-role=accept]');
    async function key(key, claimed) {
        await draft.focus();
        await page.evaluate(() => { window.localeCommand.state.claimed = null; });
        await page.keyboard.press('Control+Shift+' + key);
        assert.equal(await page.evaluate(() => window.localeCommand.state.claimed), claimed);
    }
    async function events(values) {
        await page.waitForFunction(count => window.localeCommand.state.events.length === count, values.length);
        assert.deepEqual(await page.evaluate(() => window.localeCommand.state.events), values);
    }

    await toolbar.click();
    await key('s', false);
    await key('y', false);
    assert.equal(await call('probe'), 'unavailable');
    assert.equal(await dialog.count(), 0);
    assert.equal(await count('acks'), 0);
    await editor.evaluate(async () => {
        const { CemElementRuntime } = await import('/runtime/index.js');
        const runtime = new CemElementRuntime({ processingWorkerFactory() { throw Error('Main-thread test renderer'); } });
        runtime.install(window);
        const declaration = document.querySelector('[tag="resource-toolbar-action"]');
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        await runtime.whenRenderSettled(document.querySelector('resource-toolbar-action'));
    });
    await call('finishHydration');
    await awaitAck(1);
    await key('s', false);
    assert.equal((await call('callback', 0)).accepted, false);
    assert.equal(await call('probe'), 'unavailable');
    await call('ack', 0);
    await events(['en']);
    assert.equal(await toolbar.getAttribute('aria-keyshortcuts'), 'Control+Shift+S');
    assert.equal(await call('probe'), 'succeeded');

    await toolbar.click();
    await dialog.waitFor();
    await input.fill('draft.txt');
    await dialog.getByRole('combobox').selectOption('text/markdown');
    await page.locator('#file').click();
    await input.focus();
    const originalInput = await input.elementHandle();
    await call('select', 'fr');
    await awaitAck(2);
    assert.equal(await input.evaluate(node => node === node.ownerDocument.activeElement), true);
    assert.equal(await input.inputValue(), 'draft.txt');
    assert.equal(await input.getAttribute('lang'), 'fr');
    assert.equal(await dialog.getAttribute('aria-label'), 'Enregistrer sous');
    assert.equal(await toolbar.textContent(), 'Enregistrer sous');
    assert.equal(await page.locator('#save').textContent(), 'Enregistrer sous…');
    assert.equal(await accept.isDisabled(), true);
    assert.equal(await toolbar.getAttribute('aria-keyshortcuts'), null);
    assert.equal((await call('callback', 0)).accepted, false);
    assert.equal((await call('callback', 1)).accepted, false);
    await dialog.locator('form').evaluate(form => form.requestSubmit(form.querySelector('[submit-role=accept]')));
    assert.equal(await count('writes'), 0);

    await call('select', 'en');
    await awaitAck(3);
    assert.equal((await call('callback', 1)).retired, true);
    await call('ack', 1);
    assert.equal(await accept.isDisabled(), true);
    assert.equal(await count('events'), 1);
    await call('ack', 2);
    await events(['en', 'en']);
    assert.equal(await accept.isEnabled(), true);
    assert.equal(await input.evaluate((node, original) => node === original, originalInput), true);
    assert.equal(await dialog.getByRole('combobox').inputValue(), 'text/markdown');

    await call('select', 'fr');
    await awaitAck(4);
    await call('reject', 3);
    await awaitAck(5);
    assert.equal((await call('callback', 4)).restoring, true);
    assert.equal(await accept.isDisabled(), true);
    assert.equal(await toolbar.textContent(), 'Save As');
    await call('ack', 4);
    await page.waitForFunction(() => window.localeCommand.state.errors.length === 1);
    assert.equal(await accept.isEnabled(), true);
    assert.equal(await count('events'), 2);
    assert.equal(await input.inputValue(), 'draft.txt');
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await draft.focus();
    assert.equal((await call('callback', 4)).accepted, true);
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });

    // Pause during an in-flight publication. The original callback cannot admit the new epoch.
    await call('select', 'en');
    await awaitAck(6);
    await call('pause');
    const pausedReads = await count('reads');
    await call('select', 'fr');
    await key('y', false);
    assert.equal(await count('reads'), pausedReads);
    assert.equal(await call('resume'), 'unavailable');
    await awaitAck(7);
    await call('ack', 5);
    assert.equal((await call('callback', 5)).retired, true);
    assert.equal(await call('probe'), 'unavailable');
    await key('s', false);
    await key('y', false);
    assert.equal(await dialog.count(), 0);
    await call('grant', false);
    await call('ack', 6);
    await events(['en', 'en', 'fr']);
    assert.equal(await toolbar.getAttribute('aria-keyshortcuts'), null);
    await key('y', false);
    assert.equal(await count('writes'), 0);
    await call('grant', true);
    assert.equal(await toolbar.getAttribute('aria-keyshortcuts'), 'Control+Shift+Y');
    await key('s', false);
    await key('y', true);
    await input.fill('resumed.txt');
    await dialog.getByRole('combobox').selectOption('text/plain');
    await accept.click();
    await dialog.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.localeCommand.state.writes),
        [{ filePath: 'resumed.txt', contentType: 'text/plain' }]);
    // A required projection that also refuses restoration leaves dispatch closed.
    await call('select', 'en');
    await awaitAck(8);
    await call('reject', 7);
    await awaitAck(9);
    await call('reject', 8);
    await page.waitForFunction(() => window.localeCommand.state.errors.length === 2);
    await key('y', false);
    await key('s', false);
    assert.equal(await call('probe'), 'unavailable');
    assert.equal(await count('events'), 3);
    await call('select', 'fr');
    await awaitAck(10);
    await call('ack', 9);
    await events(['en', 'en', 'fr', 'fr']);
    await page.locator('#file').focus();
    assert.equal((await call('callback', 9)).accepted, false);
    await draft.focus();
    assert.equal((await call('callback', 4)).accepted, false);
    assert.equal((await call('callback', 9)).accepted, true);
    await dialog.waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    assert.equal(await count('writes'), 1);
    await call('select', 'en');
    await awaitAck(11);
    await call('retire');
    await events(['en', 'en', 'fr', 'fr', 'en']);
    assert.equal((await call('callback', 10)).retired, true);
    assert.equal(await call('probe'), 'succeeded');
    await call('dispose');
    assert.deepEqual(errors, []);
}
