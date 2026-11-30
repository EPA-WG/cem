// Privileged test host. Picker decisions are injected; handles, staging streams,
// store grants, nonmodal forms and download handoff use the browser's real APIs.
import { connectCemApplicationCommand, createCemBrowserSaveAs, createCemDownloadCopy,
    getCemApplicationSharedStore, grantCemApplicationSharedStore } from '/runtime/index.js';

export function documentFileHost(manifest, shell, scenario, journal, authority) {
    const browser = scenario.includes('browser'), commandId = 'file.download-copy';
    if (scenario.endsWith('generated')) manifest.querySelector('template').remove();
    let download;
    const observations = [], guards = [], downloadResults = [];
    const feedback = document.createElement('output');
    feedback.setAttribute('aria-label', 'Download status');
    shell.append(feedback);
    if (browser) {
        const name = manifest.querySelector('parameter[name="filePath"]');
        name.setAttribute('name', 'suggestedName');
        name.setAttribute('required', 'false');
        manifest.querySelector('input[name="filePath"]')?.setAttribute('name', 'suggestedName');
        for (const group of manifest.querySelectorAll('resources[lang]')) {
            group.querySelector('[key="save.filePath"]').textContent = group.getAttribute('lang') === 'fr' ? 'Nom suggéré' : 'Suggested name';
        }
        const copy = manifest.cloneNode(true);
        copy.querySelector('command').id = commandId;
        const binding = copy.querySelector('shortcut-profile binding');
        binding.setAttribute('command-id', commandId); binding.setAttribute('key', 'd');
        copy.querySelector('template')?.setAttribute('resource-id', commandId);
        copy.querySelector('deliver-result').setAttribute('fields', 'invocationId status code');
        for (const group of copy.querySelectorAll('resources[lang]')) {
            const label = group.getAttribute('lang') === 'fr' ? 'Télécharger une copie' : 'Download a copy';
            for (const key of ['save.name', 'save.menu', 'save.description', 'save.submit']) group.querySelector('[key="' + key + '"]').textContent = label;
        }
        const item = document.createElement('button');
        item.setAttribute('command-id', commandId);
        shell.querySelector('#commands').append(item);
        download = connectCemApplicationCommand({ manifest: copy, commandId, shortcutProfile: 'editor.windows',
            menuButton: shell.querySelector('#file'), menuItem: item, journal, journalAuthority: () => authority,
            menuResult(result) {
                downloadResults.push(result);
                feedback.textContent = result.code === 'download-requested' ? 'Download requested' : result.status;
            },
        });
    }

    const endpoints = new Map(), stores = new Map();
    let behavior = 'pick', release, waiting = false, storeWrite;
    async function hold() {
        waiting = true;
        await new Promise(resolve => { release = resolve; });
        waiting = false;
    }
    return {
        downloadResults,
        async mount(id, boundary, view, desktopWrite) {
            const doc = view.root.ownerDocument;
            const dir = browser && await doc.defaultView.navigator.storage.getDirectory();
            const requests = [];
            let desktopSaved;
            const service = browser && createCemBrowserSaveAs(async ({ suggestedName }) => {
                requests.push(suggestedName);
                if (!doc.defaultView.navigator.userActivation.isActive) throw Error('Missing test gesture');
                if (behavior === 'deny') throw new DOMException(suggestedName, 'NotAllowedError');
                if (behavior === 'dismiss') throw new DOMException(suggestedName, 'AbortError');
                const handle = await dir.getFileHandle('chosen-' + suggestedName, { create: true });
                if (behavior === 'hold' || behavior === 'fail-close') {
                    const open = handle.createWritable.bind(handle), fail = behavior === 'fail-close';
                    if (fail) {
                        const previous = await open();
                        await previous.write('Existing destination contents');
                        await previous.close();
                    }
                    handle.createWritable = async options => {
                        const stream = await open(options), close = stream.close.bind(stream);
                        stream.close = async () => {
                            if (fail) await stream.abort();
                            else await hold();
                            return close();
                        };
                        return stream;
                    };
                }
                return handle;
            });
            endpoints.set(id, {
                state() {
                    const saved = browser ? service.saved(id) : desktopSaved;
                    return { destination: browser ? saved?.handle.name : saved?.path, revision: saved?.revision,
                        dirty: saved?.revision !== view.pin().revision, requests: [...requests] };
                },
                async bytes(filename) {
                    const handle = await dir.getFileHandle(filename);
                    return (await handle.getFile()).text();
                },
            });
            grantCemApplicationSharedStore(shell, boundary, { scope: 'formats', storeId: 'formats', read: true, write: id === 'A' });
            const store = getCemApplicationSharedStore(boundary, 'formats');
            stores.set(id, store);
            if (id === 'A') await store.setItem('format', 'text/plain');
            const observe = event => observations.push({ id, ...event });
            const guard = identity => { guards.push({ id, ...identity }); return true; };
            if (download) {
                download.register({ root: view.root, instanceId: id, pinDocument: view.pin, observe, guard,
                    ...createCemDownloadCopy(doc) }).grant(true);
            }
            return {
                observe, guard, requiresUserActivation: browser,
                preference: { parameter: 'contentType', write(value) { storeWrite = store.setItem('format', value); } },
                write: browser ? service.write : async request => {
                    requests.push(request.parameters.filePath);
                    if (behavior === 'hold') await hold();
                    const receipt = await desktopWrite(request);
                    desktopSaved = { path: request.parameters.filePath, revision: request.document.revision };
                    return receipt;
                },
            };
        },
        async locale(lang) { if (download) await download.setLocale(lang); },
        async publicState() {
            await storeWrite;
            const shared = {};
            for (const [id, store] of stores) {
                shared[id] = Object.fromEntries(await Promise.all((await store.keys()).map(async key => [key, await store.getItem(key)])));
            }
            return { shared, observations, guards, downloadResults };
        },
        // The driver inspects service-private evidence separately from all public projections.
        state(id) { return endpoints.get(id).state(); },
        bytes(id, name) { return endpoints.get(id).bytes(name); },
        behave(next) { behavior = next; }, waiting() { return waiting; }, release() { release(); },
    };
}
