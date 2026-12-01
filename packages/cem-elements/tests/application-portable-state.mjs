import assert from 'node:assert/strict';

export async function verifyPortableApplication(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/portable-application');
        const { app } = await mountEditor(page, mode, 'portfolio');
        const evidence = await app.evaluate(async root => {
            const api = await import('/runtime/index.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            const doc = root.ownerDocument;
            const container = doc.defaultView.top.document.querySelector('#portfolio');
            const manager = api.createCemApplicationCommandManager(container);
            const journal = new api.CemCheckpointPublicationCoordinator({
                runtimeId: 'portfolio', generation: 1, policyStamp: 'portable', allowOwner: () => true, seal: input => input,
            });
            journal.register('source', () => 'source');
            let consent = true;
            const profile = {
                definition: 'workspace.editor', version: '1.0.0', localKeys: ['draft', 'empty', 'gone'], sessionKeys: ['working'],
                location: true, allow: () => consent, journal,
            };
            const source = manager.register('source', root, { ...profile, name: 'my-editor' });
            const original = source.identity;
            const local = node => api.getCemApplicationStorage(node);
            const session = node => api.getCemApplicationStorage(node, 'session');
            const location = node => applicationResources(node).location;
            const placement = root.parentElement;
            const create = id => {
                const node = doc.createElement('cem-application');
                node.id = id;
                placement.append(node);
                return node;
            };
            const denied = async run => { try { await run(); return false; } catch { return true; } };
            const locationPath = node => new URL(location(node).href).pathname;
            const state = node => [local(node).getItem('draft'), local(node).getItem('empty'), local(node).getItem('gone'),
                session(node).getItem('working'), locationPath(node)];

            const first = local(root);
            first.setItem('draft', 'original draft');
            first.setItem('empty', '');
            first.setItem('private', 'unselected-private-secret');
            session(root).setItem('working', 'session snapshot');
            location(root).write('history.replaceState', '/saved-draft');
            const store = { scope: 'shared', storeId: 'notes', kind: 'session', read: true, write: true };
            api.grantCemApplicationSharedStore(container, root, store);
            const oldShared = api.getCemApplicationSharedStore(root, 'shared');
            await oldShared.setItem('value', 'shared-elsewhere');

            let runs = 0, release;
            source.exportCommand('probe', {}, () => { runs++; return 'succeeded'; });
            source.exportCommand('pending', {}, () => new Promise(done => { release = done; }));
            const oldRoute = source.childCommand('probe');
            const held = source.childCommand('pending').invoke();
            const pendingRefusal = await denied(() => manager.save('source'));
            release('succeeded');
            await held;
            const operation = journal.operation('source');
            const unknownRefusal = await denied(() => manager.save('source'));
            operation.acknowledge();
            consent = false;
            const noConsent = await denied(() => manager.save('source'));
            consent = true;
            const nested = create('extra');
            root.append(nested);
            const childRefusal = await denied(() => manager.save('source'));
            nested.remove();
            const credentialed = new URL(location(root).href);
            credentialed.username = 'private';
            location(root).write('location.href', credentialed.href);
            const credentialRefusal = await denied(() => manager.save('source'));
            location(root).write('history.replaceState', new URL('/saved-draft', credentialed.origin).href);
            const artifact = await manager.save('source');
            const artifactText = new TextDecoder().decode(artifact);

            first.setItem('draft', 'edited');
            first.setItem('empty', 'edited empty');
            first.setItem('gone', 'created later');
            session(root).setItem('working', 'edited session');
            location(root).write('history.replaceState', '/edited-draft');
            const corrupt = artifact.slice();
            corrupt[0] ^= 255;
            const invalid = await denied(() => manager.load('source', corrupt));
            const originalAfterRefusal = first.getItem('draft');

            const proto = doc.defaultView.Storage.prototype;
            const write = proto.setItem;
            let failedWrite = false;
            proto.setItem = function(key, value) {
                if (key.endsWith(':empty') && value === '') {
                    failedWrite = true;
                    throw new DOMException('Fixture quota', 'QuotaExceededError');
                }
                return write.call(this, key, value);
            };
            let failedLoad;
            try { failedLoad = await denied(() => manager.load('source', artifact)); }
            finally { proto.setItem = write; }
            const rolledBack = [failedLoad, failedWrite, ...state(root)];
            await manager.load('source', artifact);
            const loaded = state(root);
            const retired = [
                await denied(() => first.setItem('draft', 'stale')),
                await denied(() => oldShared.getItem('value')),
                (await oldRoute.invoke()).status,
            ];
            const freshRoute = (await source.childCommand('probe').invoke()).status;
            const sharedAfterLoad = await api.getCemApplicationSharedStore(root, 'shared').getItem('value');

            const target = create('clone');
            const wrongVersion = await denied(() => manager.clone('clone', target, artifact, { ...profile, version: '2' }));
            const copy = await manager.clone('clone', target, artifact, profile);
            const cloned = state(target);
            const clonePrivate = local(target).getItem('private');
            const cloneShared = await denied(() => api.getCemApplicationSharedStore(target, 'shared'));
            const cloneOldCommand = (await copy.childCommand('probe').invoke()).status;
            local(target).setItem('draft', 'clone edit');
            session(target).setItem('working', 'clone session');
            location(target).write('history.replaceState', '/clone');
            const separated = [local(root).getItem('draft'), session(root).getItem('working'), locationPath(root)];

            const occupied = create('used-slot');
            local(occupied).setItem('unselected-key', 'occupied');
            const occupiedRefusal = await denied(() => manager.clone('occupied', occupied, artifact, profile));
            const occupiedValue = local(occupied).getItem('unselected-key');
            const samePartition = await denied(() => manager.clone('source-again', root, artifact, profile));
            const duplicate = await denied(() => manager.restore('duplicate', root, artifact, profile));
            const nameCollision = await denied(() => manager.register('other', create('other'), { ...profile, name: original.name }));
            const anotherContainer = create('other-container');
            const anotherRoot = doc.createElement('cem-application');
            anotherRoot.id = 'editor';
            anotherContainer.append(anotherRoot);
            const otherManager = api.createCemApplicationCommandManager(anotherContainer);
            const wrongOwner = await denied(() => otherManager.restore('source', anotherRoot, artifact, profile));

            const liveRoute = source.childCommand('probe');
            const liveStorage = local(root);
            const retiringCall = source.childCommand('pending').invoke();
            manager.manage('app.close', 'source');
            const unsettledAfterClose = await denied(() => manager.clone('busy-copy', create('busy-copy'), artifact, profile));
            const stoppedCall = (await retiringCall).status;
            release('succeeded');
            await Promise.resolve();
            const reusedRoot = await denied(() => manager.restore('source', root, artifact, profile));
            root.remove();
            const replacement = create('editor');
            const unresolved = journal.operation('source');
            const unresolvedRestore = await denied(() => manager.restore('source', replacement, artifact, profile));
            const unresolvedClone = await denied(() => manager.clone('unresolved', create('held-copy'), artifact, profile));
            unresolved.acknowledge();
            const restored = await manager.restore('source', replacement, artifact, profile);
            const restoredWithoutGrant = await denied(() => api.getCemApplicationSharedStore(replacement, 'shared'));
            return {
                pendingRefusal, unknownRefusal, noConsent, childRefusal, credentialRefusal, invalid, originalAfterRefusal, rolledBack, loaded,
                retired, freshRoute, sharedAfterLoad, wrongVersion, cloned, clonePrivate, cloneShared, cloneOldCommand, separated,
                occupiedRefusal, occupiedValue, samePartition, duplicate, nameCollision, wrongOwner, reusedRoot, unsettledAfterClose, stoppedCall, unresolvedRestore, unresolvedClone, restoredWithoutGrant, runs,
                binary: artifactText.startsWith('CEMV'), privateTextAbsent: !artifactText.includes('unselected-private-secret'),
                cloneIdentity: copy.identity.instanceId !== original.instanceId && copy.identity.name !== original.name,
                restoredIdentity: JSON.stringify(restored.identity) === JSON.stringify(original),
                restoredValues: state(replacement), restoredUnselected: local(replacement).getItem('private'),
                closedRoute: (await liveRoute.invoke()).status, closedStorage: await denied(() => liveStorage.getItem('draft')),
                archive: Array.from(artifact), original,
            };
        });
        const original = ['original draft', '', null, 'session snapshot', '/saved-draft'];
        const { archive, original: identity, ...results } = evidence;
        assert.deepEqual(results, {
            pendingRefusal: true, unknownRefusal: true, noConsent: true, childRefusal: true, credentialRefusal: true, invalid: true,
            originalAfterRefusal: 'edited', rolledBack: [true, true, 'edited', 'edited empty', 'created later', 'edited session', '/edited-draft'],
            loaded: original, retired: [true, true, 'unavailable'], freshRoute: 'succeeded', sharedAfterLoad: 'shared-elsewhere',
            wrongVersion: true, cloned: original, clonePrivate: null, cloneShared: true, cloneOldCommand: 'unavailable',
            separated: ['original draft', 'session snapshot', '/saved-draft'], occupiedRefusal: true, occupiedValue: 'occupied',
            samePartition: true, duplicate: true, nameCollision: true, wrongOwner: true, reusedRoot: true, unsettledAfterClose: true, stoppedCall: 'unavailable', unresolvedRestore: true, unresolvedClone: true, restoredWithoutGrant: true, runs: 1,
            binary: true, privateTextAbsent: true, cloneIdentity: true, restoredIdentity: true, restoredValues: original,
            restoredUnselected: 'unselected-private-secret', closedRoute: 'unavailable', closedStorage: true,
        });
        await page.reload();
        const { app: reloaded } = await mountEditor(page, mode, 'portfolio');
        assert.deepEqual(await reloaded.evaluate(async (root, archive) => {
            const { createCemApplicationCommandManager, getCemApplicationStorage } = await import('/runtime/index.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            const parent = root.ownerDocument.defaultView.top.document.querySelector('#portfolio');
            const manager = createCemApplicationCommandManager(parent);
            const saved = await manager.restore('source', root, new Uint8Array(archive), {
                definition: 'workspace.editor', version: '1.0.0', localKeys: ['draft', 'empty', 'gone'],
                sessionKeys: ['working'], location: true, allow: action => action === 'load',
            });
            return { identity: saved.identity, local: getCemApplicationStorage(root).getItem('draft'),
                session: getCemApplicationStorage(root, 'session').getItem('working'),
                url: new URL(applicationResources(root).location.href).pathname };
        }, archive), { identity, local: 'original draft', session: 'session snapshot', url: '/saved-draft' });
    } finally { await page.close(); }
}
