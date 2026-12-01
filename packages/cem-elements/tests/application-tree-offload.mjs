import assert from 'node:assert/strict';

export async function verifyApplicationTreeOffload(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/tree-offload');
        const { app } = await mountEditor(page, mode, 'workspace');
        const evidence = await app.evaluate(async (root, mode) => {
            const api = await import('/runtime/index.js');
            const native = await import('/runtime/lib/internal/runtime-support/native-runtime.js');
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            await native.default();
            const doc = root.ownerDocument;
            const host = doc.defaultView.top;
            const shell = host.document.querySelector('#workspace');
            const placement = root.parentElement;
            const manager = api.createCemApplicationCommandManager(shell);
            const profile = { definition: 'workspace.draft', version: '1', localKeys: ['draft'], location: true,
                allow: () => true, allowOffload: () => true };
            const storage = api.getCemApplicationStorage;
            const resources = node => applicationResources(node);
            const rejected = async callback => { try { await callback(); return false; } catch { return true; } };
            const boundary = (into, name) => {
                const child = into.ownerDocument.createElement('cem-application');
                child.id = name;
                return into.appendChild(child);
            };
            const embed = async (into, id) => {
                if (mode === 'light' || id === 'parked') return boundary(into, id);
                const frame = into.ownerDocument.createElement('iframe');
                frame.src = 'about:blank';
                const loaded = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
                into.append(frame);
                await loaded;
                return boundary(frame.contentDocument.body, id);
            };
            const registry = new WeakMap(), publications = new WeakMap();
            const makeRuntime = async targetDocument => {
                if (registry.has(targetDocument)) return registry.get(targetDocument);
                const scope = api.createCemDeclarationScope({ document: targetDocument });
                const runtime = new api.CemElementRuntime({ declarationScope: scope,
                    applicationCheckpointPublication: element => publications.get(element.closest('cem-application')) });
                const declaration = targetDocument.createElement('cem-element');
                declaration.setAttribute('tag', 'tree-draft-view');
                declaration.innerHTML = '<template type="text/cem-ml">{attribute @name=draft | Empty}{p | {$draft}}</template>';
                // Keep declarations in the test host, outside the application-owned view.
                const outsideApp = targetDocument === doc ? placement : targetDocument.body;
                outsideApp.append(declaration);
                runtime.registerDeclaration(declaration);
                await runtime.whenDeclarationSettled(declaration);
                registry.set(targetDocument, runtime);
                return runtime;
            };
            const enroll = node => {
                const coordinator = new api.CemCheckpointPublicationCoordinator({
                    runtimeId: crypto.randomUUID(), generation: 1, policyStamp: 'tree-test', application: node,
                    allowOwner: () => true, seal: native.sealCommittedCheckpoint,
                });
                publications.set(node, coordinator);
                return coordinator;
            };
            const render = async (node, draft) => {
                const runtime = await makeRuntime(node.ownerDocument);
                const view = node.ownerDocument.createElement('tree-draft-view');
                view.setAttribute('draft', draft);
                node.append(view);
                await runtime.whenRenderSettled(view);
                if (view.querySelector('p')?.textContent !== draft) throw Error('Wrong owner draft ' + view.outerHTML);
                return { runtime, view };
            };
            const capture = async ({ published, view, runtime }) => {
                for (let attempt = 0;; attempt++) {
                    await runtime.whenRenderSettled(view);
                    try { await published.capture(); return; }
                    catch (error) {
                        if (attempt >= 50 || !/unavailable|stale/.test(String(error))) throw error;
                        await new Promise(resolve => setTimeout(resolve, 20));
                    }
                }
            };

            const outer = manager.register('tree', root, profile);
            const branch = await embed(root, 'branch');
            const inner = api.createCemApplicationCommandManager(root);
            const middle = inner.register('editor', branch, profile);
            const leaf = await embed(branch, 'leaf');
            const branchManager = api.createCemApplicationCommandManager(branch);
            const grand = branchManager.register('editor', leaf, profile);
            const parked = await embed(root, 'parked');
            const parkedRegistration = inner.register('parked', parked, profile);
            const peer = boundary(placement, 'peer');
            const peerRegistration = manager.register('peer', peer);
            const peerView = await render(peer, 'Unrelated app');
            const grant = { scope: 'notes', storeId: 'notes', kind: 'session', read: true, write: true };
            api.grantCemApplicationSharedStore(shell, leaf, grant);
            const oldStore = api.getCemApplicationSharedStore(leaf, 'notes');
            await oldStore.setItem('note', 'Retained provider state');
            let leafCalls = 0, peerCalls = 0;
            grand.exportCommand('probe', {}, () => { leafCalls++; return 'succeeded'; });
            peerRegistration.exportCommand('probe', {}, () => { peerCalls++; return 'succeeded'; });
            const oldCommand = grand.childCommand('probe'), peerCommand = peerRegistration.childCommand('probe');
            if ((await oldCommand.invoke()).status !== 'succeeded') throw Error('Original command failed');
            manager.manage('app.activate', 'tree');
            inner.manage('app.activate', 'editor');

            const appNodes = [root, branch, leaf, parked];
            const names = appNodes.map(node => node.id);
            const original = [];
            const oldPrivate = [];
            for (const [index, node] of appNodes.entries()) {
                const published = enroll(node);
                oldPrivate.push(storage(node));
                storage(node).setItem('draft', 'captured-' + node.id);
                resources(node).location.write('history.replaceState', '/draft-' + node.id);
                original.push({ published, ...await render(node, 'Owner ' + names[index]) });
            }
            const grantMap = new Map(appNodes.map((node, index) => [node, original[index].published]));
            const partial = new Map(grantMap);
            partial.delete(leaf);
            let unexpectedHandoffs = 0;
            const unexpected = () => { unexpectedHandoffs++; return true; };
            const missing = await rejected(() => manager.offloadTree('tree', partial, unexpected));
            for (const member of [original[0], original[1], original[3]]) await capture(member);
            const unpublished = await rejected(() => manager.offloadTree('tree', grantMap, unexpected));
            await capture(original[2]);
            const unmanaged = boundary(branch, 'unmanaged');
            const unregistered = await rejected(() => manager.offloadTree('tree', grantMap, unexpected));
            unmanaged.remove();
            const effect = original[2].published.operation(original[2].runtime.readInstanceSnapshot(original[2].view).instanceId);
            await capture(original[2]);
            const unsettled = await rejected(() => manager.offloadTree('tree', grantMap, unexpected));
            effect.acknowledge();
            await capture(original[2]);
            inner.manage('app.pause', 'parked');

            const refused = await rejected(() => manager.offloadTree('tree', grantMap, () => false));
            const stale = await rejected(() => manager.offloadTree('tree', grantMap, async () => {
                original[2].view.setAttribute('draft', 'Edited during handoff');
                await original[2].runtime.whenRenderSettled(original[2].view);
                return true;
            }));
            const intact = appNodes.every(node => node.isConnected) && (await oldCommand.invoke()).status === 'succeeded' &&
                await oldStore.getItem('note') === 'Retained provider state';
            await capture(original[2]);
            const oldFrames = mode === 'iframe' ? [branch, leaf].map(node => node.ownerDocument.defaultView.frameElement) : [];
            let liveHandoff = false;
            await manager.offloadTree('tree', grantMap, async artifact => {
                host.treeOffloadArtifact = host.structuredClone(artifact);
                liveHandoff = appNodes.every(node => node.isConnected) &&
                    original.every(item => !item.published.inspectRecovery().disposed);
                peerView.view.setAttribute('draft', 'Sibling edited during handoff');
                await peerView.runtime.whenRenderSettled(peerView.view);
                return (await peerCommand.invoke()).status === 'succeeded';
            });
            const artifact = host.treeOffloadArtifact;
            const retired = appNodes.every(node => !node.isConnected) &&
                oldFrames.every(frame => !frame.isConnected) &&
                original.every(item => item.published.inspectRecovery().disposed) &&
                await rejected(() => oldStore.getItem('note')) && (await oldCommand.invoke()).status === 'unavailable' &&
                (await Promise.all(oldPrivate.map(handle => rejected(() => handle.getItem('draft'))))).every(Boolean) &&
                manager.activeInstanceId === undefined && inner.activeInstanceId === undefined;
            const sidebar = peer.isConnected && peerView.view.querySelector('p')?.textContent === 'Sibling edited during handoff' &&
                (await peerCommand.invoke()).status === 'succeeded';

            // A surviving host updates the same physical keys while their app is offloaded.
            const disk = host.localStorage;
            const keys = names.map(name => Object.keys(disk).find(key => disk.getItem(key) === 'captured-' + name));
            if (keys.some(key => !key)) throw Error('Host could not find private fixture keys');
            keys.forEach((key, index) => disk.setItem(key, 'prior-' + names[index]));
            const priorPrivateState = () => keys.every((key, index) => disk.getItem(key) === 'prior-' + names[index]);
            const newRoot = () => boundary(placement, root.id);
            let stagedCalls = 0, hidden = true, freshStoreWasAbsent = false;
            const renders = new Map();
            let uninstallFailure, previousWritesLanded = false;
            const mount = (failure = '') => async (entry, parent, provided) => {
                stagedCalls++;
                const target = provided ?? await embed(parent, entry.authoredId);
                enroll(target);
                hidden &&= await rejected(() => storage(target).getItem('draft'));
                return { boundary: target, profile, async prepare(owners) {
                    if (owners.length !== 1) throw Error('Wrong owner count');
                    if (entry.authoredId === 'leaf') {
                        freshStoreWasAbsent = await rejected(() => api.getCemApplicationSharedStore(target, 'notes').getItem('note'));
                        api.grantCemApplicationSharedStore(shell, target, { ...grant, write: false });
                        hidden &&= await rejected(() => api.getCemApplicationSharedStore(target, 'notes').getItem('note'));
                        if (failure === 'storage') {
                            const proto = target.ownerDocument.defaultView.Storage.prototype;
                            const originalSet = proto.setItem;
                            proto.setItem = function(key, value) {
                                if (value === 'captured-leaf') {
                                    previousWritesLanded = [0, 1].every(index => disk.getItem(keys[index]) === 'captured-' + names[index]);
                                    throw new DOMException('Fixture quota', 'QuotaExceededError');
                                }
                                return originalSet.call(this, key, value);
                            };
                            uninstallFailure = () => { proto.setItem = originalSet; };
                        }
                    }
                    const source = target.ownerDocument.createElement('template');
                    source.innerHTML = owners[0].island;
                    const draft = source.content.firstElementChild.content
                        .querySelector('cem-attributes\\:attribute[name="draft"]').getAttribute('value');
                    const rendered = await render(target, draft);
                    renders.set(entry.authoredId, { ...rendered, target });
                    if (failure === 'coverage' && entry.authoredId === 'parked') return new Map();
                    return new Map([[owners[0].receipt.instanceId, rendered.view]]);
                } };
            };
            const damaged = structuredClone(artifact);
            damaged.entries[2].parent = 0;
            const first = newRoot();
            const corrupt = await rejected(() => manager.restoreOffloadedTree('tree', first, damaged, mount()));
            const badManifestWasInert = corrupt && first.isConnected && stagedCalls === 0;
            const incompleteRestore = await rejected(() => manager.restoreOffloadedTree('tree', first, artifact, mount('coverage')));
            const failedCoverage = incompleteRestore && !first.isConnected && priorPrivateState();
            renders.clear();
            const second = newRoot();
            const failedStorage = await rejected(() => manager.restoreOffloadedTree('tree', second, artifact, mount('storage')));
            uninstallFailure?.();
            const rolledBack = failedStorage && previousWritesLanded && !second.isConnected && priorPrivateState();
            renders.clear();
            const fresh = newRoot();
            const restored = await manager.restoreOffloadedTree('tree', fresh, artifact, mount());
            const freshNodes = names.map(name => renders.get(name).target);
            const freshPrivate = freshNodes.slice(0, 3).map(node =>
                [storage(node).getItem('draft'), new URL(resources(node).location.href).pathname]);
            const freshLeaf = freshNodes[2];
            const freshStore = api.getCemApplicationSharedStore(freshLeaf, 'notes');
            const narrow = await freshStore.getItem('note') === 'Retained provider state' &&
                await rejected(() => freshStore.setItem('note', 'read only'));
            const freshRegistration = restored.get(freshLeaf);
            const noOldEndpoint = (await freshRegistration.childCommand('probe').invoke()).status === 'unavailable';
            let freshCalls = 0;
            freshRegistration.exportCommand('probe', {}, () => { freshCalls++; return 'succeeded'; });
            const freshRoute = (await freshRegistration.childCommand('probe').invoke()).status === 'succeeded';
            const restoredOwners = names.map(name => renders.get(name).view.querySelector('p').textContent);
            const identities = [outer, middle, grand, parkedRegistration].every((item, index) =>
                restored.get(freshNodes[index]).identity.instanceId === item.identity.instanceId);
            const freshManager = api.createCemApplicationCommandManager(fresh);
            const noActive = manager.activeInstanceId === undefined && freshManager.activeInstanceId === undefined;
            const stayedPaused = await rejected(() => storage(freshNodes[3]).getItem('draft')) &&
                freshManager.manage('app.start', 'parked') && storage(freshNodes[3]).getItem('draft') === 'captured-parked';
            return { missing, unpublished, unregistered, unsettled, refused, stale, intact, liveHandoff, retired, sidebar,
                unexpectedHandoffs, badManifestWasInert, failedCoverage, rolledBack, hidden, freshStoreWasAbsent, narrow,
                freshPrivate, restoredOwners, identities, noActive, stayedPaused, leafCalls, peerCalls, noOldEndpoint, freshRoute, freshCalls,
                iframeDepth: mode === 'iframe' ? freshLeaf.ownerDocument.defaultView.frameElement.ownerDocument.defaultView.frameElement !== null : true,
            };
        }, mode);
        assert.deepEqual(evidence, {
            missing: true, unpublished: true, unregistered: true, unsettled: true, refused: true, stale: true, intact: true,
            liveHandoff: true, retired: true, sidebar: true, unexpectedHandoffs: 0, badManifestWasInert: true,
            failedCoverage: true, rolledBack: true, hidden: true, freshStoreWasAbsent: true, narrow: true,
            freshPrivate: [['captured-editor', '/draft-editor'], ['captured-branch', '/draft-branch'], ['captured-leaf', '/draft-leaf']],
            restoredOwners: ['Owner editor', 'Owner branch', 'Edited during handoff', 'Owner parked'],
            identities: true, noActive: true, stayedPaused: true, leafCalls: 2, peerCalls: 2, noOldEndpoint: true, freshRoute: true, freshCalls: 1, iframeDepth: true,
        });
    } finally {
        await page.close();
    }
}
