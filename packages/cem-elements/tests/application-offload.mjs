import assert from 'node:assert/strict';

export async function verifyApplicationOffload(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/application-offload');
        const { app } = await mountEditor(page, mode, 'offload');
        const result = await app.evaluate(async root => {
            const api = await import('/runtime/index.js');
            const native = await import('/runtime/lib/internal/runtime-support/native-runtime.js');
            await native.default();
            const { applicationResources } = await import('/runtime/lib/application-resources.js');
            const doc = root.ownerDocument;
            const host = doc.defaultView.top;
            const container = host.document.querySelector('#offload');
            const manager = api.createCemApplicationCommandManager(container);
            const placement = root.parentElement;
            const boundary = id => Object.assign(doc.createElement('cem-application'), { id });
            const sibling = placement.appendChild(boundary('unrelated'));
            const siblingRegistration = manager.register('sibling', sibling);
            let allowOffload = true;
            const profile = { definition: 'workspace.editor', version: '1', localKeys: ['draft'],
                location: true, allow: () => true, allowOffload: () => allowOffload };
            const registration = manager.register('editor', root, profile);
            manager.manage('app.activate', 'editor');
            const publications = new WeakMap();
            const enroll = (application, generation) => {
                const coordinator = new api.CemCheckpointPublicationCoordinator({
                    runtimeId: 'offload', generation, policyStamp: 'private', application,
                    allowOwner: () => true, seal: native.sealCommittedCheckpoint,
                });
                publications.set(application, coordinator);
                return coordinator;
            };
            const publication = enroll(root, 1);
            const scope = api.createCemDeclarationScope({ document: doc });
            const runtime = new api.CemElementRuntime({ declarationScope: scope,
                applicationCheckpointPublication: element => publications.get(element.closest('cem-application')) });
            const mountOwner = (tag, target, value, id) => {
                const node = doc.createElement(tag);
                node.id = id;
                node.setAttribute('draft', value);
                return target.appendChild(node);
            };
            const declare = async (tag, ownerRuntime) => {
                const declaration = doc.createElement('div');
                declaration.setAttribute('tag', tag);
                const template = doc.createElement('template');
                template.type = 'text/cem-ml';
                template.textContent = '{attribute @name=draft | Empty}{p | {$draft}}';
                declaration.append(template);
                placement.append(declaration);
                ownerRuntime.registerDeclaration(declaration);
                await ownerRuntime.whenDeclarationSettled(declaration);
            };
            const denied = async run => { try { await run(); return false; } catch { return true; } };
            const out = (node, expected) => {
                if (node.querySelector('p')?.textContent !== expected) throw Error('Wrong rendered owner draft: ' + node.outerHTML);
                return true;
            };
            const capture = async (coordinator = publication) => {
                for (let attempt = 0; attempt < 60; attempt++) {
                    try { await coordinator.capture(); return; }
                    catch (error) {
                        if (!String(error).includes('cem.checkpoint.unavailable') || attempt === 59) throw error;
                        await new Promise(resolve => setTimeout(resolve, 20));
                    }
                }
            };
            await declare('offload-draft', runtime);
            const first = mountOwner('offload-draft', root, 'First editor draft', 'first');
            const second = mountOwner('offload-draft', root, 'Second editor draft', 'second');
            const peer = mountOwner('offload-draft', sibling, 'Sibling draft', 'peer');
            await Promise.all([first, second, peer].map(node => runtime.whenRenderSettled(node)));
            out(first, 'First editor draft');
            out(second, 'Second editor draft');
            out(peer, 'Sibling draft');
            let editorRuns = 0, peerRuns = 0;
            registration.exportCommand('probe', {}, () => { editorRuns++; return 'succeeded'; });
            siblingRegistration.exportCommand('probe', {}, () => { peerRuns++; return 'succeeded'; });
            const oldRoute = registration.childCommand('probe');
            const peerRoute = siblingRegistration.childCommand('probe');
            const local = api.getCemApplicationStorage(root);
            local.setItem('draft', 'Private app draft');
            applicationResources(root).location.write('history.replaceState', '/offloaded-draft');
            const store = { scope: 'shared', storeId: 'offload-test', kind: 'session', read: true, write: true };
            api.grantCemApplicationSharedStore(container, root, store);
            const oldGrant = api.getCemApplicationSharedStore(root, 'shared');
            await oldGrant.setItem('value', 'provider state');

            let handoffs = 0;
            const forbiddenHandoff = () => { handoffs++; return true; };
            const missing = await denied(() => manager.offload('editor', publication, forbiddenHandoff));
            await capture();
            const duplicateRuntime = new api.CemElementRuntime({ declarationScope: scope });
            await declare('unaccounted-draft', duplicateRuntime);
            const unaccounted = mountOwner('unaccounted-draft', root, 'Unaccounted', 'third');
            await duplicateRuntime.whenRenderSettled(unaccounted);
            const incomplete = await denied(() => manager.offload('editor', publication, forbiddenHandoff));
            unaccounted.remove();
            await capture();
            const effect = publication.operation(runtime.readInstanceSnapshot(second).instanceId);
            await capture();
            const unsettled = await denied(() => manager.offload('editor', publication, forbiddenHandoff));
            effect.acknowledge();
            await capture();
            const wholeHeap = await denied(() => publication.closeRenderingGeneration());
            allowOffload = false;
            const noConsent = await denied(() => manager.offload('editor', publication, forbiddenHandoff));
            allowOffload = true;
            const retainedBeforeFailure = publication.lastCommitted().receipt.commitSequence;
            const unavailableHost = await denied(() => manager.offload('editor', publication, () => false));
            const hostError = await denied(() => manager.offload('editor', publication, () => { throw Error('storage offline'); }));
            const liveAfterFailure = root.isConnected && (await oldRoute.invoke()).status === 'succeeded' &&
                local.getItem('draft') === 'Private app draft' &&
                publication.lastCommitted().receipt.commitSequence === retainedBeforeFailure;

            const changedDuringHandoff = await denied(() => manager.offload('editor', publication, async () => {
                first.setAttribute('draft', 'Current edited draft');
                await runtime.whenRenderSettled(first);
                return true;
            }));
            const stillLive = root.isConnected && out(first, 'Current edited draft');
            await capture();
            const privateChanged = await denied(() => manager.offload('editor', publication, () => {
                local.setItem('draft', 'Current private draft');
                return true;
            }));
            let acceptedWhileLive = false;
            await manager.offload('editor', publication, async artifact => {
                acceptedWhileLive = root.isConnected && first.isConnected && second.isConnected;
                // The receiving host owns an independent copy before replying.
                host.offloadArtifact = host.structuredClone(artifact);
                peer.setAttribute('draft', 'Sibling during handoff');
                await runtime.whenRenderSettled(peer);
                return (await peerRoute.invoke()).status === 'succeeded';
            });
            const detached = !root.isConnected && !first.isConnected && !second.isConnected &&
                !root.hasChildNodes() && publication.inspectRecovery().disposed && manager.activeInstanceId === undefined;
            const oldGrantRetired = await denied(() => oldGrant.getItem('value'));
            const oldRouteRetired = (await oldRoute.invoke()).status === 'unavailable';
            const oldPrivateRetired = await denied(() => local.getItem('draft'));
            peer.setAttribute('draft', 'Sibling after release');
            await runtime.whenRenderSettled(peer);
            const sharedRuntimeLive = out(peer, 'Sibling after release') && (await peerRoute.invoke()).status === 'succeeded';

            const snapshot = host.offloadArtifact;
            let restores = 0;
            const candidate = placement.appendChild(boundary('editor'));
            const damaged = structuredClone(snapshot);
            damaged.checkpoint[0] ^= 1;
            const corrupt = await denied(() => manager.restoreOffloaded('editor', candidate, damaged, profile, () => { restores++; }));
            const badMount = await denied(() => manager.restoreOffloaded('editor', candidate, snapshot, profile, () => {
                mountOwner('offload-draft', candidate, 'Partial restore', 'partial');
                throw Error('Mount failed');
            }));
            const failedMountRemoved = !candidate.isConnected;
            const incompleteMount = placement.appendChild(boundary('editor'));
            const missingRestoredOwner = await denied(() => manager.restoreOffloaded('editor', incompleteMount, snapshot, profile, () => new Map()));
            const fresh = placement.appendChild(boundary('editor'));
            const freshPublication = enroll(fresh, 2);
            const nodes = [];
            const restored = await manager.restoreOffloaded('editor', fresh, snapshot, profile, bytes => {
                restores++;
                // Definition-specific adapter: re-create the two known render
                // owners from their inert authored draft fields.
                const { owners, receipt } = JSON.parse(new TextDecoder().decode(bytes));
                if (receipt.owners.length !== 2 || owners.length !== 2) throw Error('Incomplete checkpoint');
                const input = doc.createElement('template');
                const attached = new Map();
                for (const { instanceId, island } of owners) {
                    input.innerHTML = island;
                    const fields = [...input.content.firstElementChild.content.querySelectorAll('cem-attributes\\:attribute')];
                    const read = name => fields.find(field => field.getAttribute('name') === name)?.getAttribute('value');
                    const id = read('id'), value = read('draft');
                    if (!['first', 'second'].includes(id) || value === undefined) throw Error('Unsupported editor owner');
                    const node = mountOwner('offload-draft', fresh, value, id);
                    nodes.push(node); attached.set(instanceId, node);
                }
                if (new Set(nodes.map(node => node.id)).size !== 2) throw Error('Duplicate owner');
                if (manager.admission('editor', nodes[0]).running() || applicationResources(fresh).executionEpoch().current()) throw Error('Restore was not fenced');
                return attached;
            });
            await Promise.all(nodes.map(node => runtime.whenRenderSettled(node)));
            const restoreDrafts = nodes.map(node => [node.id, node.querySelector('p')?.textContent]).sort();
            const noOldGrant = await denied(() => api.getCemApplicationSharedStore(fresh, 'shared').getItem('value'));
            api.grantCemApplicationSharedStore(container, fresh, { ...store, write: false });
            const renewed = api.getCemApplicationSharedStore(fresh, 'shared');
            const currentGrant = await renewed.getItem('value') === 'provider state' &&
                await denied(() => renewed.setItem('value', 'must not write'));
            const browserState = [api.getCemApplicationStorage(fresh).getItem('draft'),
                new URL(applicationResources(fresh).location.href).pathname];
            await capture(freshPublication);
            let secondHandoff = false;
            await manager.offload('editor', freshPublication, artifact => {
                host.nextOffloadArtifact = host.structuredClone(artifact);
                secondHandoff = true;
                return true;
            });
            const repeat = secondHandoff && !fresh.isConnected && peer.isConnected;
            return { missing, incomplete, unsettled, wholeHeap, noConsent, unavailableHost, hostError, liveAfterFailure,
                changedDuringHandoff, stillLive, privateChanged, handoffs, acceptedWhileLive, detached,
                oldGrantRetired, oldRouteRetired, oldPrivateRetired, sharedRuntimeLive, corrupt, badMount, failedMountRemoved, missingRestoredOwner, repeat,
                restores, restoreDrafts, noOldGrant, currentGrant, browserState, editorRuns, peerRuns,
                sameIdentity: restored.identity.instanceId === registration.identity.instanceId,
                active: manager.activeInstanceId !== undefined };
        });
        assert.deepEqual(result, {
            missing: true, incomplete: true, unsettled: true, wholeHeap: true, noConsent: true, unavailableHost: true,
            hostError: true, liveAfterFailure: true, changedDuringHandoff: true, stillLive: true, privateChanged: true,
            handoffs: 0, acceptedWhileLive: true, detached: true, oldGrantRetired: true, oldRouteRetired: true,
            oldPrivateRetired: true, sharedRuntimeLive: true, corrupt: true, badMount: true, failedMountRemoved: true, missingRestoredOwner: true, repeat: true,
            restores: 1, restoreDrafts: [['first', 'Current edited draft'], ['second', 'Second editor draft']],
            noOldGrant: true, currentGrant: true, browserState: ['Current private draft', '/offloaded-draft'],
            editorRuns: 1, peerRuns: 2, sameIdentity: true, active: false,
        });
    } finally {
        await page.close();
    }
}
