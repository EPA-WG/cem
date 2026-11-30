// Browser fixture. CEM owns the UI and dispatch. The host supplies documents, grants and a file service.
import { CemElementRuntime, mountCemView, getCemApplicationStorage, connectCemApplicationCommand, CemCheckpointPublicationCoordinator }
    from '/runtime/index.js';

let runtime;
export async function editor(parent, id) {
    if (!runtime) {
        runtime = new CemElementRuntime({ processingWorkerFactory: () => { throw Error('Main-thread test renderer'); } });
        const declaration = document.createElement('cem-element');
        declaration.setAttribute('tag', 'test-document-editor');
        declaration.innerHTML = '<template><article><form name="draft"><textarea name="body" aria-label="Draft" host-command-input="edit" slice="edited" slice-event="change"></textarea></form></article></template>';
        document.body.prepend(declaration);
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
    }
    let content = id + ' initial draft', revision = 1;
    const view = mountCemView(runtime, { root: parent, tag: 'test-document-editor',
        commands: { edit({ value }) { content = value; revision++; } } });
    await view.whenSettled();
    const control = view.element.querySelector('textarea');
    control.value = content;
    return { root: view.element.querySelector('article'), pin: () => ({ id, revision: String(revision), content }), dispose: view.dispose,
        inspect: () => ({ snapshot: runtime.readInstanceSnapshot(view.element), diagnostics: runtime.diagnosticsFor(view.element),
            errors: view.errors.map(error => error.message),
            island: view.element.querySelector('template[data-cem-island]').outerHTML }) };
}

export async function start(mode, xml, scenario) {
    const source = new DOMParser().parseFromString(xml, 'application/xml');
    if (scenario === 'late-receipt') source.querySelector('manifest > template').remove();
    const authority = { runtimeId: 'desktop', generation: 1, policyStamp: 'test-grants' };
    const journal = new CemCheckpointPublicationCoordinator({ ...authority, seal: text => text, allowOwner: () => true });
    const shell = document.querySelector('cem-application#shell');
    const preferences = getCemApplicationStorage(shell);
    const menuButton = document.querySelector('#file'), menuItem = document.querySelector('#save');
    if (scenario === 'context-menu') menuItem.setAttribute('commandfor', 'document-save');
    const app = connectCemApplicationCommand({ manifest: source.querySelector('manifest'), commandId: 'file.save-as',
        shortcutProfile: 'editor.windows', menuButton, menuItem, journal, journalAuthority: () => authority });
    const editors = new Map(), results = [], writes = [];
    let receiptGate, releaseReceipt, releasePreparation, releaseControls, localeDone, applied = false;
    const generations = { A: 0, B: 0 };
    async function mount(id) {
        const generation = ++generations[id], container = document.createElement(mode === 'iframe' ? 'iframe' : 'section');
        const boundary = document.createElement('cem-application');
        boundary.id = 'editor-' + id;
        container.id = id; boundary.append(container); shell.append(boundary);
        let parent = container, makeEditor = editor;
        if (mode === 'iframe') {
            container.title = 'Editor ' + id;
            await new Promise(resolve => { container.onload = resolve; container.src = '/editor.html'; });
            parent = container.contentDocument.querySelector('main');
            makeEditor = container.contentWindow.makeEditor;
        }
        const panels = [], contextDocuments = new Map();
        const doc = parent.ownerDocument;
        const documentIds = scenario === 'context-menu' && id === 'B' ? ['B', 'B-2'] : [id];
        for (const documentId of documentIds) {
            const panel = doc.createElement('div');
            parent.append(panel);
            const view = await makeEditor(panel, documentId);
            panels.push(view);
            contextDocuments.set(view.root, view.pin);
        }
        const [view] = panels;
        const root = scenario === 'context-menu' ? parent : view.root;
        let handler;
        if (scenario === 'context-menu') {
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
        const lease = app.register({ ...endpoints, root, instanceId: id, pinDocument: view.pin,
            handler, contextDocuments: handler ? contextDocuments : undefined,
            menuLabels: id === 'A' ? { fr: source.querySelector('message-override').textContent } : undefined,
            preference: { parameter: 'contentType', read: () => preferences.getItem('lastContentType'),
                write: value => preferences.setItem('lastContentType', value) },
            result(value) { results.push({ id, generation, ...value }); },
        });
        lease.grant(true);
        editors.set(id, { view, panels, checkpoint, lease, boundary });
    }
    await mount('A'); await mount('B');
    return {
        documents(id) { return editors.get(id).panels.map(panel => panel.pin()); },
        async inspect() {
            const snapshots = {};
            for (const [id, { view, checkpoint }] of editors) {
                snapshots[id] = view.inspect();
                const { dataRevision, templateArtifactId } = snapshots[id].snapshot;
                checkpoint.published({ instanceId: id, dataRevision, declarationIdentity: templateArtifactId });
            }
            await journal.capture();
            const checkpoint = JSON.parse(new TextDecoder().decode(journal.current().bytes));
            // The test inspects all physical entries to detect destination leaks.
            return { snapshots, results, writes, checkpoint, store: { ...localStorage },
                lastContentType: preferences.getItem('lastContentType'), applied };
        },
        beginFrench() {
            const ready = new Promise(resolve => { releasePreparation = resolve; });
            applied = false;
            localeDone = app.setLocale('fr', { ready, acknowledge: () => {
                applied = true; return new Promise(resolve => { releaseControls = resolve; });
            } });
        },
        apply() { releasePreparation(); },
        confirm() { releaseControls(); return localeDone; },
        grant(id, allowed) { editors.get(id).lease.grant(allowed); },
        holdReceipt() { receiptGate = new Promise(resolve => { releaseReceipt = resolve; }); },
        releaseReceipt() { releaseReceipt(); },
        async replace(id) {
            const { lease, checkpoint, panels, boundary } = editors.get(id);
            lease.close(); checkpoint.remove(); panels.forEach(panel => panel.dispose()); boundary.remove();
            await mount(id);
        },
    };
}
