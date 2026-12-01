// Browser fixture. CEM owns the UI and dispatch. The host supplies documents, grants and a file service.
import { CemElementRuntime, exportDataIslandSnapshotForEdge, mountCemView, getCemApplicationStorage, createCemApplicationCommandManager, connectCemApplicationCommand, CemCheckpointPublicationCoordinator }
    from '/runtime/index.js';

let runtime;
export async function editor(parent, id, saved, services) {
    if (!runtime) {
        runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw Error('Main-thread test renderer'); } });
        const declaration = document.createElement('cem-element');
        declaration.setAttribute('tag', 'test-document-editor');
        const notify = services ? '<button type="button" host-command="notify">Notify container</button>' : '';
        declaration.innerHTML = '<template><article>' + notify + '<form name="draft"><textarea name="body" aria-label="Draft" host-command-input="edit" slice="edited" slice-event="change"></textarea></form></article></template>';
        document.body.prepend(declaration);
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
    }
    let content = saved?.content ?? id + ' initial draft', revision = Number(saved?.revision ?? 1);
    const view = mountCemView(runtime, { root: parent, tag: 'test-document-editor',
        commands: { ...(services && { notify: () => services.notify?.() }), edit({ value }) { content = value; revision++; } } });
    await view.whenSettled();
    const control = view.element.querySelector('textarea');
    control.value = content;
    return { element: view.element, root: view.element.querySelector('article'), pin: () => ({ id, revision: String(revision), content }), dispose: view.dispose,
        async observer(parent) {
            const tag = 'test-command-observer';
            if (!customElements.get(tag)) {
                const declaration = document.createElement('cem-element');
                declaration.setAttribute('tag', tag);
                declaration.innerHTML = '<template><output></output></template>';
                document.body.prepend(declaration);
                runtime.registerDeclaration(declaration);
                await runtime.whenDeclarationSettled(declaration);
            }
            const host = document.createElement('div');
            parent.append(host);
            const sink = mountCemView(runtime, { root: host, tag, state: { commandEvents: [] } });
            await sink.whenSettled();
            const events = [];
            return {
                observe(event) {
                    if (!Object.isFrozen(event)) throw Error('Mutable command projection');
                    events.push(event);
                    sink.update({ commandEvents: [...events] });
                },
                async read() {
                    await sink.whenSettled();
                    return runtime.readInstanceSnapshot(sink.element).slices.commandEvents;
                },
            };
        },
        exportSnapshot: () => exportDataIslandSnapshotForEdge(runtime.snapshotInstance(view.element), {
            fields: { slices: 'allow', formData: 'allow', validationState: 'allow', eventPayloads: 'allow', payload: 'allow' },
        }),
        inspect: () => ({ snapshot: runtime.readInstanceSnapshot(view.element), diagnostics: runtime.diagnosticsFor(view.element),
            errors: view.errors.map(error => error.message),
            island: view.element.querySelector('template[data-cem-island]').outerHTML }) };
}

export async function start(mode, xml, scenario) {
    const source = new DOMParser().parseFromString(xml, 'application/xml');
    const forms = ['parameter-forms', 'definition-form', 'unsupported-parameter'].includes(scenario);
    if (scenario === 'definition-form') {
        source.querySelector('manifest > command').setAttribute('parameter-dialog', 'preferred-form');
        source.querySelector('manifest > template').setAttribute('resource-id', 'preferred-form');
    }
    if (scenario === 'parameter-forms') source.querySelector('parameter[name="filePath"]').setAttribute('description-key', 'save.description');
    if (scenario === 'unsupported-parameter') source.querySelector('parameter[name="filePath"]').setAttribute('type', 'file-handle');
    if (scenario === 'late-receipt' || scenario === 'parameter-forms' || scenario === 'unsupported-parameter') source.querySelector('manifest > template').remove();
    if (scenario === 'locale-accessibility') {
        const english = source.querySelector('resources[lang="en"]');
        const french = source.querySelector('resources[lang="fr"]');
        const hebrew = french.cloneNode(true);
        english.setAttribute('dir', 'ltr');
        french.setAttribute('dir', 'ltr');
        hebrew.setAttribute('lang', 'he');
        hebrew.setAttribute('dir', 'rtl');
        hebrew.querySelector('[key="save.name"]').textContent = 'שמירת המסמך בשם';
        hebrew.querySelector('[key="save.menu"]').textContent = 'שמירת המסמך בשם חדש עם אפשרויות ייצוא נוספות';
        hebrew.querySelector('[key="file.menu"]').textContent = 'קובץ';
        french.querySelector('[key="save.menu"]').remove();
        const count = 1234;
        const label = english.querySelector('[key="save.menu"]');
        label.textContent = 'Open ' + new Intl.NumberFormat('de-DE').format(count) + ' files';
        label.setAttribute('accessible-text', 'Open ' + new Intl.NumberFormat('en').format(count) + ' files');
        french.after(hebrew);
    }
    const authority = { runtimeId: 'desktop', generation: 1, policyStamp: 'test-grants' };
    const journal = new CemCheckpointPublicationCoordinator({ ...authority, seal: text => text, allowOwner: () => true });
    const shell = document.querySelector('cem-application#shell');
    const files = scenario.startsWith('destination-') && (await import('/file-host.mjs')).documentFileHost(
        source.querySelector('manifest'), shell, scenario, journal, authority);
    const preferences = getCemApplicationStorage(shell);
    const menuButton = document.querySelector('#file'), menuItem = document.querySelector('#save');
    if (scenario === 'context-menu') menuItem.setAttribute('commandfor', 'document-save');
    const manager = scenario === 'cross-application' ? createCemApplicationCommandManager(shell) : undefined;
    const menuResults = [];
    let projection;
    const app = connectCemApplicationCommand({ manager, manifest: source.querySelector('manifest'), commandId: 'file.save-as',
        shortcutProfile: 'editor.windows', menuButton, menuItem, journal, menuResult: result => menuResults.push(result), journalAuthority: () => authority });
    const editors = new Map(), results = [], writes = [];
    let receiptGate, releaseReceipt, releasePreparation, releaseControls, localeDone, applied = false;
    const generations = { A: 0, B: 0 };
    const receipts = scenario === 'host-receipts' && receiptService(app, journal, editors, menuResults, results);
    async function mount(id, saved) {
        const generation = generations[id] = (generations[id] ?? 0) + 1, container = document.createElement(mode === 'iframe' ? 'iframe' : 'section');
        const boundary = document.createElement(manager && mode === 'iframe' ? 'div' : 'cem-application');
        boundary.id = 'editor-' + id;
        container.id = id; boundary.append(container); shell.append(boundary);
        let parent = container, makeEditor = editor;
        if (mode === 'iframe') {
            container.title = 'Editor ' + id;
            await new Promise(resolve => { container.onload = resolve; container.src = '/editor.html'; });
            parent = container.contentDocument.querySelector('main');
            makeEditor = container.contentWindow.makeEditor;
        }
        let application = boundary;
        if (manager && mode === 'iframe') {
            application = parent.ownerDocument.createElement('cem-application');
            application.id = boundary.id; boundary.removeAttribute('id');
            parent.append(application); parent = application;
        }
        if (manager && ['A', 'B'].includes(id)) {
            const policy = application.ownerDocument.createElement('browser-policy');
            policy.setAttribute('scope', 'workspace'); policy.setAttribute('local-storage', 'shared');
            application.prepend(policy);
        }
        const member = manager?.register(id, application);
        const services = member && { notify: undefined };
        const panels = [], contextDocuments = new Map();
        const doc = parent.ownerDocument;
        const projected = scenario === 'projected-editor' && id === 'A';
        const layout = projected && doc.createElement('cem-application');
        if (layout) parent.append(layout);
        const documentIds = scenario === 'context-menu' && id === 'B' ? ['B', 'B-2'] : [id];
        for (const documentId of documentIds) {
            const panel = doc.createElement('div');
            (layout || parent).append(panel);
            const view = await makeEditor(panel, documentId, saved, services);
            panels.push(view);
            contextDocuments.set(view.root, view.pin);
        }
        const [view] = panels;
        const root = projected ? doc.createElement('cem-application') : (scenario === 'context-menu' || forms) ? parent : view.root;
        if (projected) parent.append(root);
        let handler;
        if (scenario === 'context-menu' || projected) {
            handler = doc.createElement('cem-command-handler');
            handler.id = 'document-save';
            handler.setAttribute('name', 'file.save-as');
            handler.setAttribute('procedure', 'save-document');
            root.append(handler);
        }
        const checkpoint = journal.register(id, () => view.inspect().island);
        async function write(request) {
            if (scenario === 'duplicate-handler') await view.root.ownerDocument.defaultView.showSaveFilePicker();
            await window.commitTestFile(request);
            writes.push(request.operationId);
            await receiptGate;
            return { operationId: request.operationId, outcome: 'acknowledged' };
        }
        const endpoints = scenario === 'duplicate-handler'
            ? { handlers: id === 'A' && generation === 1 ? [write, request => write(request)] : [write] }
            : { write };
        let ownerHooks;
        if (projected) {
            const ownerSink = await view.observer(root), layoutSink = await view.observer(layout);
            const layoutHandler = handler.cloneNode();
            layoutHandler.removeAttribute('id');
            layout.append(layoutHandler);
            const layoutButton = doc.createElement('button');
            layoutButton.textContent = 'Layout tools';
            layout.append(layoutButton);
            const calls = { ownerGuards: 0, layoutGuards: 0, layoutClaims: 0, layoutResults: [], captured: [] };
            for (const type of ['cem-command', 'cem-command-start', 'cem-command-result']) {
                layout.addEventListener(type, event => { calls.captured.push(type); event.preventDefault(); }, true);
            }
            const layoutLease = app.register({ root: layout, instanceId: 'layout', handler: layoutHandler,
                pinDocument: () => ({ id: 'layout', revision: '1', content: 'Layout document' }),
                guard() { calls.layoutGuards++; return false; },
                observe: layoutSink.observe,
                write(request) { calls.layoutClaims++; return write(request); },
                result(value) { calls.layoutResults.push(value); },
            });
            layoutLease.grant(true);
            projection = { allowed: true, layoutLease, ownerSink, layoutSink, calls };
            ownerHooks = { observe: ownerSink.observe, guard() { calls.ownerGuards++; return projection.allowed; } };
        }
        const lease = app.register({ ...endpoints, ...ownerHooks, root, instanceId: id, pinDocument: view.pin,
            handler, contextDocuments: handler ? contextDocuments : undefined,
            menuLabels: id === 'A' && scenario !== 'locale-accessibility' ? { fr: source.querySelector('message-override').textContent } : undefined,
            preference: { parameter: 'contentType', read: () => preferences.getItem('lastContentType'),
                write: value => preferences.setItem('lastContentType', value) },
            ...(receipts && { write: receipts.write, observe: event => receipts.events.push({ id, generation, ...event }) }),
            ...(files && await files.mount(id, boundary, view, write)),
            result(value) { results.push({ id, generation, ...value }); },
        });
        lease.grant(true);
        if (projected) projection.release = lease.bindPlacement(view.element);
        editors.set(id, { view, panels, checkpoint, lease, boundary, application, member, services });
    }
    function unmount(id) {
        const { lease, checkpoint, panels, boundary } = editors.get(id);
        manager?.manage('app.close', id);
        lease.close(); checkpoint.remove(); panels.forEach(panel => panel.dispose()); boundary.remove();
        editors.delete(id);
    }
    await mount('A'); await mount('B');
    return {
        files, receipts, mount, unmount, menuResults,
        cross: manager && { manager, editors },
        allowOwner(allowed) { projection.allowed = allowed; },
        transferProjection() {
            projection.release();
            projection.release = projection.layoutLease.bindPlacement(editors.get('A').view.element);
        },
        async routing() {
            return { ...projection.calls, menuResults, ownerSlice: await projection.ownerSink.read(),
                layoutSlice: await projection.layoutSink.read() };
        },
        documents(id) { return editors.get(id).panels.map(panel => panel.pin()); },
        async inspect() {
            const snapshots = {};
            for (const [id, { view, checkpoint }] of editors) {
                snapshots[id] = view.inspect();
                if (files) snapshots[id].exported = view.exportSnapshot();
                const { dataRevision, templateArtifactId } = snapshots[id].snapshot;
                checkpoint.published({ instanceId: id, dataRevision, declarationIdentity: templateArtifactId });
            }
            await journal.capture();
            const checkpoint = JSON.parse(new TextDecoder().decode(journal.current().bytes));
            // The test inspects all physical entries to detect destination leaks.
            return { snapshots, results, menuResults, writes, checkpoint, ...(files && await files.publicState()), store: { ...localStorage },
                lastContentType: preferences.getItem('lastContentType'), applied };
        },
        beginFrench() { return this.beginLocale('fr'); },
        beginLocale(locale) {
            const ready = new Promise(resolve => { releasePreparation = resolve; });
            applied = false;
            localeDone = app.setLocale(locale, { ready, acknowledge: () => {
                applied = true; return new Promise(resolve => { releaseControls = resolve; });
            } });
        },
        apply() { releasePreparation(); },
        async confirm() { releaseControls(); await localeDone; if (files) await files.locale('fr'); },
        closeOwner(id) { editors.get(id).lease.close(); },
        grant(id, allowed) { editors.get(id).lease.grant(allowed); },
        holdReceipt() { receiptGate = new Promise(resolve => { releaseReceipt = resolve; }); },
        releaseReceipt() { releaseReceipt(); },
        async replace(id, saved) {
            unmount(id); await mount(id, saved);
        },
    };
}

// The file and its acknowledgment travel independently across the host service boundary.
function receiptService(app, journal, editors, menuResults, results) {
    const attempts = [], events = [], readers = new Map(), pending = new Map();
    let commit = true, confirmImmediately = false;
    return {
        events,
        prepare(apply, immediate) { commit = apply; confirmImmediately = immediate; },
        async write(request) {
            if (commit) await window.commitTestFile(request);
            attempts.push(request.operationId);
            if (confirmImmediately) {
                const receipt = { operationId: request.operationId, outcome: commit ? 'acknowledged' : 'not-applied' };
                app.reconcileWrite(receipt);
                return receipt;
            }
            const receipt = Promise.withResolvers();
            pending.set(request.operationId, receipt);
            return receipt.promise;
        },
        reply(operationId, outcome) {
            const delivery = pending.get(operationId);
            pending.delete(operationId);
            if (outcome === 'missing') delivery.reject(Error('Service receipt unavailable'));
            else delivery.resolve({ operationId, outcome });
        },
        confirm(operationId, outcome) { app.reconcileWrite({ operationId, outcome }); },
        grant(reader, id, operationId) { readers.set(reader, editors.get(id).lease.grantStatusRead(operationId)); },
        read(reader) { return readers.get(reader)?.read(); },
        revoke(reader) { readers.get(reader).revoke(); },
        state() { return { attempts, events, menuResults, results, seal: journal.current()?.receipt.commitSequence }; },
    };
}
