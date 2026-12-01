import assert from 'node:assert/strict';
import { expect } from 'playwright/test';

export async function verifyApplicationProviderRestore(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    let version = 'original';
    const requests = [];
    try {
        await page.route(origin + '/offload-providers/*.json', route => {
            const path = new URL(route.request().url()).pathname;
            requests.push(path);
            return route.fulfill({ json: { title: version + (path.endsWith('public.json') ? ' catalog' : ' withdrawn') } });
        });
        await page.goto(origin + '/provider-restore');
        const { app, frame } = await mountEditor(page, mode, 'provider-workspace');
        await app.evaluate(async root => {
            const api = await import('/runtime/index.js');
            const native = await import('/runtime/lib/internal/runtime-support/native-runtime.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            await native.default();
            const doc = root.ownerDocument;
            const host = doc.defaultView.top;
            const container = host.document.querySelector('#provider-workspace');
            const shell = host.document.querySelector('#shell');
            const placement = root.parentElement;
            const policy = (node, content, scope) => {
                const element = node.ownerDocument.createElement('browser-policy');
                if (scope) element.setAttribute('scope', scope);
                element.innerHTML = content;
                return node.prepend(element);
            };
            const allow = file => '<allow transport="http" scheme="http" methods="GET" host="127.0.0.1" path="/offload-providers/' + file + '"></allow>';
            const publicRead = allow('public.json'), withdrawnRead = allow('withdrawn.json');
            const rules = publicRead + withdrawnRead;
            const exported = (id, delegate = false, scope = '') => '<export api="network" to="' + id +
                '" delegate="' + delegate + '"' + (scope ? ' scope="' + scope + '"' : '') + '>' + rules + '</export>';
            const storeExport = id => '<export api="local-storage" to="' + id +
                '" scope="workspace"><allow key="provider" operations="read set remove subscribe"></allow></export>';
            policy(shell, exported('provider-workspace', true));
            policy(container, exported('editor', false, 'workspace') + storeExport('editor') + storeExport('publisher'));
            const configure = (boundary, filters = '') => {
                boundary.setAttribute('shared', '');
                policy(boundary, filters, 'workspace');
            };
            configure(root, '<filter api="network">' + rules + '</filter>');
            const publisher = doc.createElement('cem-application');
            publisher.id = 'publisher';
            configure(publisher);
            placement.append(publisher);
            const ceiling = host.document.createElement('template');
            ceiling.innerHTML = exported('shell', true);
            api.grantCemApplicationNetwork(null, shell, ceiling.content.firstElementChild);
            api.grantCemApplicationNetwork(shell, container);
            const oldNetwork = api.grantCemApplicationNetwork(container, root);
            const store = { scope: 'workspace', groupId: 'provider-restore', 'local-storage': 'read-write' };
            api.grantCemApplicationBrowserServices(container, root, store);
            api.grantCemApplicationBrowserServices(container, publisher, store);
            const backing = api.getCemApplicationStorage(publisher);
            backing.setItem('provider', 'Initial provider value');
            const oldStorage = api.getCemApplicationStorage(root);
            const manager = api.createCemApplicationCommandManager(container);
            const profile = { definition: 'workspace.provider-form', version: '1', allow: () => true, allowOffload: () => true };
            const registration = manager.register('editor', root, profile);
            let commands = 0;
            registration.exportCommand('save', {}, () => { commands++; return 'succeeded'; });
            const retiredCommand = registration.childCommand('save');
            if ((await retiredCommand.invoke()).status !== 'succeeded') throw Error('Initial command was unavailable');
            const publications = new WeakMap();
            const enroll = application => {
                const coordinator = new api.CemCheckpointPublicationCoordinator({
                    runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'private', application,
                    allowOwner: () => true, seal: native.sealCommittedCheckpoint,
                });
                publications.set(application, coordinator);
                return coordinator;
            };
            const publication = enroll(root);
            const scope = api.createCemDeclarationScope({ document: doc });
            const runtime = new api.CemElementRuntime({ declarationScope: scope,
                applicationCheckpointPublication: element => publications.get(element.closest('cem-application')) });
            const declaration = doc.createElement('cem-element');
            declaration.setAttribute('tag', 'offload-provider-form');
            declaration.innerHTML = `<template type="text/cem-ml">
{slice @name=draft}
{http-request @slice=catalog @url="/offload-providers/public.json" @method=GET @content-type="application/json"}
{http-request @slice=withdrawn @url="/offload-providers/withdrawn.json" @method=GET @content-type="application/json"}
{local-storage @slice=stored @key=provider @type=text @live=true @value={datadom.slices.draft ?? "Initial provider value"}}
{input @aria-label="Draft" @value="{$datadom.slices.draft}" @slice=draft @slice-event=input @slice-value="$target.value"}
{output @id=provider-value | {$datadom.slices.stored}}
{output @id=catalog-state | {$datadom.slices.catalog.state}}
{output @id=catalog-value | {$datadom.slices.catalog.data.children.children.children.children.value}}
{output @id=withdrawn-state | {$datadom.slices.withdrawn.state}}
{output @id=withdrawn-value | {$datadom.slices.withdrawn.data.children.children.children.children.value}}
</template>`;
            placement.append(declaration);
            runtime.registerDeclaration(declaration);
            await runtime.whenDeclarationSettled(declaration);
            const original = root.appendChild(doc.createElement('offload-provider-form'));
            const denied = async callback => { try { await callback(); return false; } catch { return true; } };
            let inputEvents = 0;
            let stagedFenced = false;
            const offload = async () => {
                for (let attempt = 0;; attempt++) {
                    await runtime.whenRenderSettled(original);
                    try { await publication.capture(); break; }
                    catch (error) {
                        if (attempt >= 40 || !String(error).includes('cem.checkpoint.unavailable')) throw error;
                        await new Promise(resolve => setTimeout(resolve, 20));
                    }
                }
                await manager.offload('editor', publication, artifact => {
                    host.providerOffloadArtifact = host.structuredClone(artifact);
                    return true;
                });
                oldNetwork.revoke();
                backing.setItem('provider', 'Changed while offloaded');
            };
            const restore = async () => {
                const fresh = doc.createElement('cem-application');
                fresh.id = 'editor';
                configure(fresh, '<filter api="network">' + publicRead + '</filter>');
                placement.append(fresh);
                const currentPublication = enroll(fresh);
                await manager.restoreOffloaded('editor', fresh, host.providerOffloadArtifact, profile, async (_bytes, [source]) => {
                    api.grantCemApplicationNetwork(container, fresh);
                    api.grantCemApplicationBrowserServices(container, fresh, store);
                    const node = doc.createElement('offload-provider-form');
                    const providerSliceDenied = await denied(() => runtime.prepareOffloadedProviderControl(node, fresh, source, ['catalog']));
                    if (!providerSliceDenied) throw Error('Provider slice was accepted as a draft');
                    await runtime.prepareOffloadedProviderControl(node, fresh, source, ['draft']);
                    node.addEventListener('input', () => { inputEvents++; });
                    fresh.append(node);
                    await runtime.whenRenderSettled(node);
                    stagedFenced = !node.querySelector('input') && !manager.admission('editor', node).running() &&
                        !applicationResources(fresh).executionEpoch().current();
                    return new Map([[source.receipt.instanceId, node]]);
                });
                return {
                    stagedFenced, commands, inputEvents, oldRoute: (await retiredCommand.invoke()).status,
                    oldStorage: await denied(() => oldStorage.getItem('provider')), provider: backing.getItem('provider'),
                    newPublication: currentPublication !== publication,
                };
            };
            doc.defaultView.providerFixture = { offload, restore,
                read: () => [backing.getItem('provider'), commands, inputEvents],
                publish(value) { backing.setItem('provider', value); },
            };
        });
        const form = (mode === 'light' ? page : page.frameLocator('iframe[name="provider-workspace"]')).locator('offload-provider-form');
        await expect(form.locator('#catalog-value')).toHaveText('original catalog');
        await expect(form.locator('#withdrawn-value')).toHaveText('original withdrawn');
        await form.getByLabel('Draft').fill('Saved editable draft');
        await expect(form.locator('#provider-value')).toHaveText('Saved editable draft');
        assert.equal(await frame.evaluate(() => providerFixture.read()[0]), 'Saved editable draft');
        await frame.evaluate(() => providerFixture.offload());
        assert.equal(await form.count(), 0);
        const beforeRestore = requests.length;
        version = 'fresh';
        assert.deepEqual(await frame.evaluate(() => providerFixture.restore()), {
            stagedFenced: true, commands: 1, inputEvents: 0, oldRoute: 'unavailable', oldStorage: true,
            provider: 'Changed while offloaded', newPublication: true,
        });
        await expect(form.getByLabel('Draft')).toHaveValue('Saved editable draft');
        await expect(form.locator('#catalog-value')).toHaveText('fresh catalog');
        await expect(form.locator('#withdrawn-state')).toHaveText('failed');
        await expect(form.locator('#withdrawn-value')).toBeEmpty();
        await expect(form.locator('#provider-value')).toHaveText('Changed while offloaded');
        assert.deepEqual(requests.slice(beforeRestore), ['/offload-providers/public.json']);

        await frame.evaluate(() => providerFixture.publish('Current grant notification'));
        await expect(form.locator('#provider-value')).toHaveText('Current grant notification');
        await expect(form.getByLabel('Draft')).toHaveValue('Saved editable draft');
        assert.deepEqual(await frame.evaluate(() => providerFixture.read()), ['Current grant notification', 1, 0]);
        await form.getByLabel('Draft').evaluate(input => {
            input.value = 'Synthetic edit';
            input.dispatchEvent(new InputEvent('input', { bubbles: true }));
        });
        await expect(form.locator('#provider-value')).toHaveText('Current grant notification');
        assert.deepEqual(await frame.evaluate(() => providerFixture.read()), ['Current grant notification', 1, 1]);
        await form.evaluate(owner => {
            owner.addEventListener('input', event => {
                if (!event.isTrusted) return;
                event.target.value = 'Synthetic replacement';
                event.target.dispatchEvent(new InputEvent('input', { bubbles: true }));
            }, { once: true });
        });
        await form.getByLabel('Draft').fill('Superseded user edit');
        await expect(form.getByLabel('Draft')).toHaveValue('Synthetic replacement');
        assert.deepEqual(await frame.evaluate(() => providerFixture.read()), ['Current grant notification', 1, 3]);
        await form.getByLabel('Draft').fill('New user edit');
        await expect(form.locator('#provider-value')).toHaveText('New user edit');
        assert.deepEqual(await frame.evaluate(() => providerFixture.read()), ['New user edit', 1, 4]);
    } finally {
        await page.close();
    }
}
