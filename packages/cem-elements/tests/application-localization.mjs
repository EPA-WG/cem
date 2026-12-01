import assert from 'node:assert/strict';

const languages = {
    en: [
        { key: 'files.open', kind: 'cardinal', selector: 'count', args: 'count:number', case: 'one', text: 'Open [[count]] file' },
        { key: 'files.open', kind: 'cardinal', selector: 'count', args: 'count:number', case: 'other', text: 'Open [[count]] files' },
        { key: 'file.menu', text: 'File' },
        { key: 'file.help', text: 'Read "names", even empty ones.' },
        { key: 'file.mode', kind: 'select', selector: 'mode', args: 'mode:string', case: 'edit', text: 'Edit' },
        { key: 'file.mode', kind: 'select', selector: 'mode', args: 'mode:string', case: 'other', text: 'Read' },
    ],
    fr: [{ key: 'file.menu', text: 'Fichier' }, { key: 'file.help', text: '' }],
    'fr-CA': [{ key: 'file.menu', text: 'Fichier CA' }],
    'zh-Hant': [{ key: 'file.menu', text: '檔案' }],
    he: [{ key: 'file.menu', text: 'קובץ' }],
};

const columns = { key: 'Message', text: 'Translation', kind: 'Kind', selector: 'Selector', args: 'Arguments', case: 'Case' };
const formats = ['text/cem-ml', 'application/json', 'application/yaml', 'text/csv'];
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
function source(type, lang, messages) {
    if (type === 'text/cem-ml') return '@doc cem-ml 1\n{resources @version=1 @lang=' + lang + ' |\n' + messages.map(({ text, ...fields }) =>
        '  {message ' + Object.entries(fields).map(([name, value]) => '@' + name + '=' + JSON.stringify(value)).join(' ') +
        (text ? ' | ' + text + '}' : '}')).join('\n') + '\n}';
    if (type === 'application/json') return JSON.stringify({ version: 1, lang, messages }, null, 2);
    if (type === 'application/yaml') return 'version: 1\nlang: ' + lang + '\nmessages:\n' + messages.map(row =>
        Object.entries(row).map(([name, value], index) => (index ? '    ' : '  - ') +
            name + ': ' + JSON.stringify(value)).join('\n')).join('\n');
    return Object.values(columns).join(',') + '\n' + messages.map(row =>
        Object.keys(columns).map(name => csvCell(row[name])).join(',')).join('\n') + '\n';
}

export async function verifyLocalization(context, origin, mode, mountEditor) {
    const page = await context.newPage();
    try {
        await page.goto(origin + '/application-localization');
        const { app } = await mountEditor(page, mode, 'Localization');
        const sources = Object.fromEntries(formats.map(type => [type, Object.fromEntries(
            Object.entries(languages).map(([lang, rows]) => [lang, source(type, lang, rows)]))]));
        const rejected = {
            duplicate: source('application/json', 'fr', [{ key: 'file.menu', text: 'First' }, { key: 'file.menu', text: 'Second' }]),
            placeholder: source('application/json', 'fr', [{ key: 'file.menu', text: '[[secret]]' }]),
            signature: source('application/json', 'fr', [{ key: 'file.menu', text: '[[extra]]', args: 'extra:string' }]),
            version: sources['application/json'].fr.replace('"version": 1', '"version": 2'),
            missing: source('application/json', 'en', languages.en.filter(row => row.key !== 'files.open')),
        };
        const parity = await app.evaluate(async (app, { sources, columns, rejected }) => {
            const { bindCemApplicationLocalization: bind } = await import('/runtime/index.js');
            window.localizationFixtures = [];
            function mount(type) {
                const root = app.appendChild(app.ownerDocument.createElement('cem-application'));
                root.innerHTML = `<cem-localization version="1" default-lang="en" locate="fr-CA" format-locale="de-DE"></cem-localization>
                    <button type="button" lang="en" dir="ltr" text-key="files.open" text-arg-count="1234" text-accessible aria-label="Open 1,234 files">Open 1.234 files</button>
                    <span lang="fr-CA" text-key="file.menu">Fichier CA</span><span text-key="file.help" text-optional></span>
                    <input value="draft"><cem-application id="foreign-child"><button text-key="other.key">Child text</button></cem-application>`;
                const declaration = root.firstElementChild;
                for (const lang of Object.keys(sources[type])) {
                    const catalog = declaration.appendChild(app.ownerDocument.createElement('catalog'));
                    for (const [name, value] of Object.entries({ lang, type, src: 'catalog-' + lang }))
                        catalog.setAttribute(name, value);
                    if (lang === 'fr-CA') catalog.setAttribute('fallback', 'fr');
                    if (lang === 'he') catalog.setAttribute('dir', 'rtl');
                    if (type === 'text/csv') for (const [name, value] of Object.entries(columns)) catalog.setAttribute('column-' + name, value);
                }
                const data = { ...sources[type] }, errors = [], reads = [], events = [];
                const state = { active: true, epoch: 1, running() { return this.active; } };
                const listeners = new Set();
                const notify = () => { for (const listener of listeners) listener(); };
                let delayed;
                const controller = bind(root, {
                    admission: state,
                    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
                    environment: () => ['unsupported', 'zh-Hant-HK-u-nu-hanidec', 'en'],
                    async load({ lang, src, type }, signal) {
                        if (src !== 'catalog-' + lang) throw Error('Unknown source');
                        reads.push(lang);
                        const snapshot = data[lang];
                        if (delayed && lang === delayed.lang) {
                            const wait = delayed;
                            delayed = undefined;
                            wait.started();
                            await wait.until;
                            wait.aborted = signal.aborted;
                        }
                        return { bytes: new TextEncoder().encode(snapshot), sourceUri: 'memory:' + type + '/' + lang };
                    },
                    onError: code => errors.push(code),
                });
                root.addEventListener('cem-localechange', event => events.push(event.detail.lang));
                const fixture = { root, declaration, data, errors, reads, events, state, controller, notify, rejected,
                    delay(lang) {
                        let release, started;
                        const installed = new Promise(resolve => { started = resolve; });
                        const until = new Promise(resolve => { release = resolve; });
                        delayed = { lang, release, until, started, installed, aborted: false };
                        return delayed;
                    },
                };
                window.localizationFixtures.push(fixture);
                return fixture;
            }
            const compare = [];
            for (const type of Object.keys(sources)) {
                const { root, controller, declaration, errors, reads } = mount(type);
                const button = root.querySelector('button'), ssrText = button.firstChild;
                const hydrated = await controller.ready;
                const fields = message => {
                    if (!message?.sourceKey || !message.line || !message.sourceUri.startsWith('memory:' + type))
                        throw Error('Missing native source provenance for ' + type + ' ' + JSON.stringify(message));
                    const { sourceKey, sourceUri, line, ...display } = message;
                    return display;
                };
                if (!hydrated) throw Error(type + ' did not hydrate ' + JSON.stringify(errors));
                const initial = {
                    catalogLoads: [...reads],
                    rootLang: root.lang,
                    retained: ssrText === button.firstChild,
                    name: button.getAttribute('aria-label'),
                    language: button.lang,
                    text: button.textContent,
                    hiddenHelp: fields(controller.resource('file.help')),
                    missing: controller.resource('file.unknown') === undefined,
                    one: fields(controller.resource('files.open', { count: 1 })),
                    zero: fields(controller.resource('files.open', { count: 0 })),
                    select: fields(controller.resource('file.mode', { mode: 'edit' })),
                    selectDefault: fields(controller.resource('file.mode', { mode: 'unknown' })),
                    textFrench: fields(controller.resource('file.menu')),
                    child: root.querySelector('#foreign-child button').textContent,
                };
                const located = await controller.locate('auto');
                const rtl = await controller.locate('he');
                const fallback = await controller.locate('zh-Hans-CN');
                const preferences = [located.lang, located.resource('file.menu').text, rtl.dir,
                    rtl.resource('file.menu').dir, fallback.lang, root.lang];
                located.close(); rtl.close(); fallback.close();
                compare.push({ initial, preferences, format: declaration.getAttribute('format-locale') });
            }
            return compare;
        }, { sources, columns, rejected });
        for (const result of parity) assert.deepEqual(result, parity[0]);
        assert.deepEqual(parity[0].preferences, ['zh-Hant', '檔案', 'rtl', 'rtl', 'en', 'fr-CA']);
        assert.equal(parity[0].initial.retained, true);
        assert.equal(parity[0].initial.text, 'Open 1.234 files');
        assert.equal(parity[0].initial.name, 'Open 1,234 files');
        assert.equal(parity[0].initial.language, 'en');
        assert.equal(parity[0].initial.textFrench.text, 'Fichier CA');
        assert.equal(parity[0].initial.child, 'Child text');
        assert.deepEqual(parity[0].initial.catalogLoads, ['fr-CA', 'fr', 'en']);
        assert.equal(parity[0].initial.hiddenHelp.text, '');
        assert.equal(parity[0].initial.hiddenHelp.lang, 'fr');
        assert.equal(parity[0].initial.missing, true);
        assert.equal(parity[0].initial.one.text, 'Open 1 file');
        assert.equal(parity[0].initial.zero.text, 'Open 0 files');
        assert.equal(parity[0].initial.select.text, 'Edit');
        assert.equal(parity[0].initial.selectDefault.text, 'Read');
        const lifecycle = await app.evaluate(async () => {
            const fixture = window.localizationFixtures[1];
            const { root, controller, declaration, reads, events, errors, state, notify, data, rejected } = fixture;
            const input = root.querySelector('input');
            input.focus(); input.value = 'edited';
            const publication = () => new Promise(resolve => root.addEventListener('cem-localechange',
                event => resolve(event.detail.lang), { once: true }));
            const delay = fixture.delay('fr');
            const stale = controller.refresh();
            await delay.installed;
            const current = publication();
            declaration.setAttribute('locate', 'he');
            const latest = await current;
            delay.release();
            const superseded = await stale;
            const invalid = [];
            const fr = data.fr, en = data.en;
            for (const key of ['duplicate', 'placeholder', 'signature', 'version', 'missing']) {
                data.fr = key === 'missing' ? fr : rejected[key];
                data.en = key === 'missing' ? rejected[key] : en;
                declaration.setAttribute('locate', 'fr');
                // Drain the attribute change before asking for the same revision explicitly.
                await Promise.resolve();
                invalid.push(await controller.refresh());
            }
            data.fr = fr; data.en = en;
            const coherent = [root.lang, root.dir, root.querySelector('span').textContent];
            const beforePause = [reads.length, events.length];
            state.active = false; state.epoch++; notify();
            declaration.setAttribute('locate', 'he');
            declaration.setAttribute('locate', 'fr');
            await new Promise(resolve => setTimeout(resolve, 25));
            const whilePaused = [reads.length, events.length];
            const resume = publication();
            state.active = true; state.epoch++; notify();
            const resumed = await resume;
            const preserved = [input.value, input.ownerDocument.activeElement === input];
            const eventLanguages = [...events];
            for (const item of window.localizationFixtures) item.controller.dispose();
            return { latest, superseded, aborted: delay.aborted, invalid, errors, coherent, beforePause, whilePaused,
                resumed, preserved, eventLanguages };
        });
        assert.deepEqual(lifecycle, {
            latest: 'he', superseded: false, aborted: true, invalid: [false, false, false, false, false],
            errors: ['cem.locale.invalid-catalog', 'cem.locale.invalid-catalog', 'cem.locale.incompatible-translation',
                'cem.locale.invalid-catalog', 'cem.locale.resource-missing'],
            coherent: ['he', 'rtl', 'קובץ'], beforePause: lifecycle.whilePaused, whilePaused: lifecycle.whilePaused, resumed: 'fr',
            preserved: ['edited', true], eventLanguages: ['fr-CA', 'he', 'fr'],
        });
    } finally { await page.close(); }
}
