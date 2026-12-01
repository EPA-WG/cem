import assert from 'node:assert/strict';

export async function verifyCrossApplication({ page, draft, dialog, destination, writes }) {
    const file = page.locator('#file'), save = page.locator('#save');
    const manage = (command, id) => page.evaluate(([command, id]) => window.fixture.cross.manager.manage(command, id), [command, id]);
    const cancel = id => dialog(id).locator('[submit-role=cancel]').click();
    const selected = () => page.evaluate(() => window.fixture.cross.manager.activeInstanceId);
    await manage('app.activate', 'A');
    await draft('B').focus();
    await file.click();
    assert.ok(await save.isDisabled());
    await page.keyboard.press('Escape');

    // Focus owns business shortcuts. MDI selection and its manager controls are separate.
    await draft('B').focus();
    await page.keyboard.press('Control+Shift+s');
    assert.ok(await dialog('B').isVisible());
    assert.equal(await dialog('A').count(), 0);
    await cancel('B');
    await draft('B').focus();
    assert.equal(await selected(), 'A');
    await manage('app.next');
    assert.equal(await selected(), 'B');
    await manage('app.previous');
    assert.equal(await selected(), 'A');
    assert.ok(await draft('B').evaluate(e => e.ownerDocument.activeElement === e && e.ownerDocument.hasFocus()));

    await page.evaluate(() => {
        const { editors } = window.fixture.cross;
        window.menuGrants = new Map([['B', editors.get('B').lease.exportToMenu()]]);
    });
    await file.click();
    assert.ok(await save.isDisabled(), 'an unexported selection cannot fall back to B');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.menuGrants.set('A', window.fixture.cross.editors.get('A').lease.exportToMenu()));
    await file.click();
    await manage('app.activate', 'B');
    await save.click();
    assert.ok(await dialog('A').isVisible(), 'selection at menu open pins A');
    await page.evaluate(() => window.menuGrants.get('A').revoke());
    assert.equal(await dialog('A').count(), 0);

    // commandfor explicitly targets B even with A selected and focused.
    await manage('app.activate', 'A');
    await draft('A').focus();
    await save.evaluate(item => item.setAttribute('commandfor', 'editor-B'));
    await file.click();
    await save.click();
    assert.equal(await dialog('A').count(), 0);
    await dialog('B').getByRole('textbox').fill(destination);
    await dialog('B').getByRole('combobox').selectOption('text/markdown');
    await dialog('B').locator('[submit-role=accept]').click();
    await page.waitForFunction(() => window.fixture.menuResults.at(-1)?.status === 'succeeded');
    assert.deepEqual(writes.map(w => w.document.id), ['B']);
    const saved = await page.evaluate(async () => {
        const { results, menuResults } = await window.fixture.inspect();
        return { owner: results.at(-1), caller: menuResults.at(-1) };
    });
    assert.notEqual(saved.owner.invocationId, saved.caller.invocationId);
    assert.deepEqual([saved.owner.id, saved.owner.status, saved.caller.status], ['B', 'succeeded', 'succeeded']);

    // Re-starting the same generation cannot revive an already-open menu or parameter task.
    await file.click();
    await manage('app.pause', 'B');
    await manage('app.start', 'B');
    assert.ok(await save.isDisabled());
    await save.dispatchEvent('click');
    assert.equal(await dialog('B').count(), 0);
    await page.keyboard.press('Escape');
    await file.click();
    await save.click();
    assert.ok(await dialog('B').isVisible());
    await manage('app.pause', 'B');
    assert.equal(await dialog('B').count(), 0);
    await draft('B').focus();
    await page.keyboard.press('Control+Shift+s');
    await manage('app.start', 'B');
    assert.equal(await dialog('B').count(), 0);
    await draft('B').focus();
    await page.keyboard.press('Control+Shift+s');
    await cancel('B');
    assert.deepEqual(writes.map(w => w.document.id), ['B']);

    // Configure only the trusted host. The capability installed in B's UI carries one route.
    await page.evaluate(async () => {
        const { manager, editors } = window.fixture.cross;
        const { getCemApplicationStorage: storage } = await import('/runtime/index.js');
        const { member: a } = editors.get('A'), { member: b, services } = editors.get('B');
        const calls = [], counts = { A: 0, B: 0 }, routes = {};
        const note = (name, call) => calls.push({ name, id: call.invocationId });
        for (const [id, member] of [['A', a], ['B', b]]) {
            member.exportCommand('edit.mark', { amount: 'number' }, call => {
                const state = storage(editors.get(id).application, 'session');
                note(id, call);
                counts[id] = Number(state.getItem('mark')) + call.parameters.amount;
                state.setItem('mark', String(counts[id]));
                return 'succeeded';
            });
            routes[id] = member.childCommand('edit.mark');
        }
        b.exportCommand('host.notify', {}, () => { throw Error('child shadow handler called'); });
        const schema = { message: 'string' };
        const grant = b.allowParentService('host.notify', schema, call => { note(call.parameters.message, call); return 'succeeded'; });
        routes.notify = b.parentService('host.notify');
        routes.other = a.parentService('host.notify');
        routes.write = b.parentService('context.write');
        routes.manage = b.parentService('app.activate');
        routes.sibling = b.parentService('edit.mark');
        b.allowParentService('host.forward', { target: 'string' }, async call => {
            note('forward', call);
            return (await call.forward(routes[call.parameters.target], { amount: 1 })).status;
        });
        routes.forward = b.parentService('host.forward');
        b.allowParentService('host.reenter', {}, async () => (await routes.B.invoke({ amount: 10 })).status);
        routes.reenter = b.parentService('host.reenter');
        b.allowParentService('host.wait', {}, async call => {
            note('pending', call);
            await new Promise(resolve => { window.releaseBridge = resolve; });
            if (call.current()) counts.B++;
            return 'succeeded';
        });
        routes.wait = b.parentService('host.wait');
        services.notify = async () => { window.notifyResult = await routes.notify.invoke({ message: 'from B' }); };
        window.bridge = { routes, calls, counts, grant, manager };
    });
    await draft('B').locator('xpath=ancestor::article').getByRole('button', { name: 'Notify container' }).click();
    await page.waitForFunction(() => !!window.notifyResult);
    const invoke = (name, args = {}) => page.evaluate(([name, args]) => window.bridge.routes[name].invoke(args), [name, args]);
    const counts = () => page.evaluate(() => window.bridge.counts);
    const first = await page.evaluate(() => ({ result: window.notifyResult, calls: window.bridge.calls }));
    assert.deepEqual(Object.keys(first.result).sort(), ['invocationId', 'status']);
    assert.equal(first.result.status, 'succeeded');
    assert.equal(first.calls[0].name, 'from B');
    assert.notEqual(first.calls[0].id, first.result.invocationId);

    for (const [name, args] of [['other', { message: 'secret' }], ['write', { locale: 'other' }],
        ['manage', { id: 'B' }], ['sibling', { amount: 20 }], ['notify', { message: 1 }], ['notify', { message: 'x', target: 'A' }]]) {
        assert.equal((await invoke(name, args)).status, 'unavailable');
    }
    assert.equal(await selected(), 'A');
    assert.equal(await page.evaluate(() => window.bridge.calls.length), 1);
    assert.equal((await invoke('A', { amount: 2 })).status, 'succeeded');
    assert.equal((await invoke('B', { amount: 3 })).status, 'succeeded');
    assert.equal((await invoke('forward', { target: 'A' })).status, 'succeeded', 'container-mediated sibling export');
    assert.equal((await invoke('forward', { target: 'B' })).status, 'unavailable', 'refuse B → container → B');
    assert.equal((await invoke('reenter')).status, 'unavailable');
    assert.deepEqual(await counts(), { A: 3, B: 3 });

    const sharing = await page.evaluate(async () => {
        const { getCemApplicationStorage: storage, grantCemApplicationBrowserServices: grant } = await import('/runtime/index.js');
        const { editors } = window.fixture.cross, container = document.querySelector('#shell');
        const a = editors.get('A').application, b = editors.get('B').application;
        function refused(fn) { try { fn(); return false; } catch (e) { return e.name === 'NotAllowedError'; } }
        const key = 'cross-app-proof';
        localStorage.setItem(key, 'browser');
        storage(container).setItem(key, 'container');
        const policy = { scope: 'workspace', groupId: 'editors', 'local-storage': 'read-write' };
        const self = refused(() => grant(b, b, policy)), upward = refused(() => grant(b, container, policy));
        const sibling = refused(() => grant(a, b, policy)), uninvited = refused(() => storage(b).getItem(key));
        const writer = grant(container, a, policy);
        const reader = grant(container, b, { ...policy, 'local-storage': 'read' });
        storage(a).setItem(key, 'shared');
        const read = storage(b).getItem(key), deniedWrite = refused(() => storage(b).setItem(key, 'overwrite'));
        storage(a, 'session').setItem(key, 'only A');
        const separate = storage(b, 'session').getItem(key);
        const extra = await editors.get('A').member.parentService('host.notify').invoke({ message: 'denied' });
        reader.revoke();
        const withdrawn = refused(() => storage(b).getItem(key));
        writer.revoke();
        return { self, upward, sibling, uninvited, read, deniedWrite, separate, extra: extra.status, withdrawn,
            container: storage(container).getItem(key), browser: localStorage.getItem(key) };
    });
    assert.deepEqual(sharing, { self: true, upward: true, sibling: true, uninvited: true, read: 'shared', deniedWrite: true,
        separate: null, extra: 'unavailable', withdrawn: true, container: 'container', browser: 'browser' });

    await page.evaluate(() => { window.pendingBridge = window.bridge.routes.wait.invoke(); });
    await page.waitForFunction(() => !!window.releaseBridge);
    await manage('app.pause', 'B');
    assert.equal((await invoke('B', { amount: 10 })).status, 'unavailable');
    await manage('app.activate', 'B');
    await page.evaluate(() => window.releaseBridge());
    assert.equal((await page.evaluate(() => window.pendingBridge)).status, 'unavailable');
    assert.equal((await invoke('B', { amount: 10 })).status, 'unavailable');
    assert.deepEqual(await counts(), { A: 3, B: 3 });
    await page.evaluate(() => {
        const member = window.fixture.cross.editors.get('B').member;
        window.bridge.routes.fresh = member.childCommand('edit.mark');
        window.bridge.routes.notify = member.parentService('host.notify');
        window.bridge.grant.revoke();
    });
    assert.equal((await invoke('notify', { message: 'revoked' })).status, 'unavailable');
    assert.equal((await invoke('fresh', { amount: 1 })).status, 'succeeded');

    await draft('B').evaluate(async field => {
        field.ownerDocument.defaultView.createNestedManager = (await import('/runtime/index.js')).createCemApplicationCommandManager;
    });
    const nested = await page.evaluate(async () => {
        const { manager, editors } = window.fixture.cross, parent = editors.get('B').application;
        const child = parent.ownerDocument.createElement('cem-application');
        parent.append(child);
        const inner = parent.ownerDocument.defaultView.createNestedManager(parent), member = inner.register('preview', child);
        let runs = 0;
        member.exportCommand('preview.show', {}, () => { runs++; return 'succeeded'; });
        const original = member.childCommand('preview.show');
        const initial = (await original.invoke()).status;
        manager.manage('app.pause', 'B');
        const start = inner.manage('app.activate', 'preview'), stopped = (await original.invoke()).status;
        manager.manage('app.start', 'B');
        const stale = (await original.invoke()).status, fresh = (await member.childCommand('preview.show').invoke()).status;
        inner.manage('app.close', 'preview'); child.remove();
        return { initial, start, stopped, stale, fresh, runs };
    });
    assert.deepEqual(nested, { initial: 'succeeded', start: false, stopped: 'unavailable', stale: 'unavailable', fresh: 'succeeded', runs: 2 });

    // A load preserves the saved text and revision. The clone starts with its own grants.
    await draft('B').click();
    await draft('B').fill('Restored editor text');
    await page.evaluate(async () => {
        const fixture = window.fixture;
        const member = fixture.cross.editors.get('B').member;
        window.beforeReload = member.childCommand('edit.mark');
        window.pendingLoad = member.parentService('host.wait').invoke();
        const [saved] = fixture.documents('B');
        await fixture.replace('B', saved);
        window.releaseBridge();
        const restored = fixture.cross.editors.get('B').member;
        window.beforeReadmission = restored.childCommand('edit.mark');
        restored.exportCommand('edit.mark', { amount: 'number' }, () => 'succeeded');
        restored.allowParentService('host.notify', { message: 'string' }, () => 'succeeded');
        await fixture.mount('C', saved);
    });
    assert.equal((await page.evaluate(() => window.pendingLoad)).status, 'unavailable');
    assert.equal((await page.evaluate(() => window.beforeReadmission.invoke({ amount: 1 }))).status, 'unavailable');
    assert.equal((await page.evaluate(() => window.beforeReload.invoke({ amount: 9 }))).status, 'unavailable');
    assert.equal((await invoke('fresh', { amount: 9 })).status, 'unavailable');
    assert.equal((await invoke('A', { amount: 1 })).status, 'succeeded');
    const restored = await page.evaluate(async () => {
        const { editors } = window.fixture.cross, { getCemApplicationStorage } = await import('/runtime/index.js');
        const lookup = async id => (await editors.get(id).member.childCommand('edit.mark').invoke({ amount: 1 })).status;
        const b = await lookup('B'), c = await lookup('C');
        const { member, application, view } = editors.get('C');
        const store = getCemApplicationStorage(application);
        const privateValue = store.getItem('cross-app-proof');
        member.exportCommand('edit.mark', { amount: 'number' }, () => { store.setItem('mark', 'clone'); return 'succeeded'; });
        const notify = id => editors.get(id).member.parentService('host.notify').invoke({ message: 'clone' });
        return { b, c, clone: await lookup('C'), data: view.pin().content, sameRevision: view.pin().revision === editors.get('B').view.pin().revision,
            sourceService: (await notify('B')).status, cloneService: (await notify('C')).status, privateValue, mark: store.getItem('mark') };
    });
    assert.deepEqual(restored, { b: 'succeeded', c: 'unavailable', clone: 'succeeded', data: 'Restored editor text', sameRevision: true,
        sourceService: 'succeeded', cloneService: 'unavailable', privateValue: null, mark: 'clone' });
    assert.deepEqual(await counts(), { A: 4, B: 4 });
    const detached = await page.evaluate(async () => {
        const fixture = window.fixture, clone = fixture.cross.editors.get('C');
        const old = clone.member.childCommand('edit.mark');
        clone.boundary.remove();
        const lost = (await old.invoke({ amount: 1 })).status;
        await fixture.replace('C');
        return [lost, (await old.invoke({ amount: 1 })).status];
    });
    assert.deepEqual(detached, ['unavailable', 'unavailable']);
    assert.equal(writes.length, 1);
}
