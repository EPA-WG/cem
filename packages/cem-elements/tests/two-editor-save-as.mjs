import { verifyCommandLocalePublication } from './command-locale-publication.mjs';
import { verifyApplicationDataCommands } from './application-data-commands.mjs';
import { verifyLocaleAccessibility } from './locale-accessibility.mjs';
import { verifyCrossApplication } from './cross-application-commands.mjs';
import { verifyHostReceipts } from './host-receipts.mjs';
import { verifyDestinationOutcomes } from './destination-outcomes.mjs';
import { verifyNonmodalParameters } from './nonmodal-parameters.mjs';
import { renderControlPage, verifyResourceControls } from './resource-bound-controls.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox } from 'playwright';

const repo = fileURLToPath(new URL('../../../', import.meta.url));
const dist = path.join(repo, 'packages/cem-elements/dist');
const temp = await mkdtemp(path.join(tmpdir(), 'cem-two-editor-'));
const host = await readFile(new URL('./two-editor-host.mjs', import.meta.url));
const shell = '<!doctype html><meta charset=utf-8><cem-application id=shell><button id=file text-key="file.menu" popovertarget="commands">File</button>'
    + '<div popover id=commands><button id=save command-id="file.save-as"></button></div></cem-application>'
    + '<style>iframe,section {display:block;width:600px;height:240px}dialog{margin:0}</style>';
const frame = '<!doctype html><meta charset=utf-8><main></main><script type=module>import {editor} from "/fixture.mjs";window.makeEditor=editor</script>';
let controlPage;
const server = createServer(async (req, res) => {
    try {
        const url = new URL(req.url, 'http://localhost').pathname;
        if (url === '/controls') { res.setHeader('Content-Type', 'text/html'); res.end(controlPage); return; }
        const component = /^\/(?:components\/)?(cem-action|cem-icon|cem-icon-button|cem-menu-item)\/\1\.xhtml$/.exec(url);
        if (component) {
            res.setHeader('Content-Type', 'application/xhtml+xml');
            res.end(await readFile(path.join(repo, 'packages/cem-components/src/components', component[1], component[1] + '.xhtml')));
            return;
        }
        if (url === '/' || url === '/editor.html') { res.setHeader('Content-Type', 'text/html'); res.end(url === '/' ? shell : frame); return; }
        res.setHeader('Content-Type', url.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        if (url === '/file-host.mjs') { res.end(await readFile(new URL('./document-file-host.mjs', import.meta.url))); return; }
        if (url === '/fixture.mjs') { res.end(host); return; }
        assert.ok(url.startsWith('/runtime/'));
        const file = path.resolve(dist, url.slice('/runtime/'.length));
        assert.ok(file.startsWith(dist + path.sep));
        res.end(await readFile(file));
    } catch { res.writeHead(404).end(); }
});
const xmlPath = path.join(temp, 'manifest.xml');
try {
    const cli = path.join(repo, 'dist/target/cem_ml_cli/debug/cem-ml' + (process.platform === 'win32' ? '.exe' : ''));
    execFileSync(cli, ['convert', path.join(repo, 'packages/cem-components/docs/examples/file-save-as.v1.cem'),
        '--from-format', 'cem', '--schema', 'https://cem.dev/ns/cem-ml/1', '--to-format', 'xml',
        '--out', xmlPath, '--report', path.join(temp, 'convert.json'), '--output-color-type', 'none']);
    const commandsPath = path.join(temp, 'application-data-commands.xml');
    execFileSync(cli, ['convert', fileURLToPath(new URL('./application-data-commands.cem', import.meta.url)),
        '--from-format', 'cem', '--schema', 'https://cem.dev/ns/cem-ml/1', '--to-format', 'xml',
        '--out', commandsPath, '--report', path.join(temp, 'application-data-commands-report.json'), '--output-color-type', 'none']);
    const commandsXML = await readFile(commandsPath, 'utf8');
    controlPage = await renderControlPage(cli, repo, temp);
    const xml = await readFile(xmlPath, 'utf8');
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    for (const engine of [chromium, firefox]) {
        const browser = await engine.launch();
        try {
            for (const mode of ['light', 'iframe']) {
                for (const scenario of ['save', 'revoke', 'late-receipt', 'host-receipts', 'cross-application', 'locale-accessibility', 'application-data-commands', 'duplicate-handler', 'context-menu', 'projected-editor', 'resource-controls', 'command-locale-publication', 'parameter-forms', 'definition-form', 'unsupported-parameter',
                    'destination-desktop-custom', 'destination-desktop-generated', 'destination-browser-custom', 'destination-browser-generated']) {
                    const page = await browser.newPage();
                    try {
                        if (scenario === 'application-data-commands') await verifyApplicationDataCommands(page, mode, commandsXML, 'http://127.0.0.1:' + server.address().port);
                        else if (scenario === 'command-locale-publication') await verifyCommandLocalePublication(page, mode, xml, 'http://127.0.0.1:' + server.address().port);
                        else if (scenario === 'resource-controls') await verifyResourceControls(page, mode, xml, 'http://127.0.0.1:' + server.address().port);
                        else await run(page, engine.name(), mode, scenario, xml);
                    }
                    finally { await page.close(); }
                    console.log(engine.name(), mode, scenario, 'passed');
                }
            }
        } finally { await browser.close(); }
    }
} finally {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    await rm(temp, { recursive: true, force: true });
}

async function run(page, browser, mode, scenario, xml) {
    page.setDefaultTimeout(10000);
    const errors = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    const destination = [browser, mode, scenario, 'private-destination.txt'].join('-');
    await page.exposeFunction('commitTestFile', async request => {
        writes.push(request);
        const expected = scenario === 'duplicate-handler' ? request.document.id + '-' + destination : destination;
        if (scenario === 'host-receipts') assert.ok(['saved', 'uncertain', 'lost'].some(label => expected + '-' + label === request.parameters.filePath));
        else assert.equal(request.parameters.filePath, expected);
        await writeFile(path.join(temp, request.parameters.filePath), request.document.content, { flag: 'wx' });
    });
    await page.addInitScript(() => {
        const projections = [];
        document.addEventListener('formdata', event => projections.push([...event.formData.entries()]));
        document.addEventListener('input', event => projections.push({ data: event.data, value: event.target.value }));
        document.addEventListener('keydown', event => { if (event.key.toLowerCase() === 's') window.keyClaimed = event.defaultPrevented; });
        window.projections = projections;
    });
    if (scenario === 'duplicate-handler') await page.addInitScript(() => {
        window.saveCalls = { forms: 0, pickers: 0 };
        const createElement = Document.prototype.createElement;
        Document.prototype.createElement = function (...args) {
            if (args[0] === 'dialog') window.saveCalls.forms++;
            return createElement.apply(this, args);
        };
        window.showSaveFilePicker = async () => { window.saveCalls.pickers++; };
    });
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(async ([mode, xml, scenario]) => {
        window.fixture = await (await import('/fixture.mjs')).start(mode, xml, scenario);
    }, [mode, xml, scenario]);
    const scope = id => mode === 'light' ? page.locator('#' + id) : page.frameLocator('#' + id);
    const draft = id => scope(id).getByRole('textbox', { name: 'Draft' });
    const editorFrame = async id => mode === 'light' ? page : (await (await page.locator('#' + id).elementHandle()).contentFrame());
    const a = await editorFrame('A'), b = await editorFrame('B');
    const dialog = id => scope(id).getByRole('dialog');
    const pathInput = dialog('A').getByRole('textbox');
    const open = async () => {
        await draft('A').focus();
        await page.locator('#file').click();
        // A host menu pins its content owner even if focus is subsequently moved.
        await draft('B').focus();
        assert.equal(await page.locator('#save').isEnabled(), true);
        await page.locator('#save').click();
        assert.equal(await dialog('A').isVisible(), true);
    };
    const inspect = () => page.evaluate(() => window.fixture.inspect());
    async function privateChannels() {
        const state = await inspect();
        const projections = await Promise.all([a, b, page].map(frame => frame.evaluate(() => window.projections)));
        assert.ok(!JSON.stringify([state, projections, errors]).includes(destination), 'private destination escaped the form');
        return state;
    }
    async function shortcut(frame, id, claimed) {
        await draft(id).focus();
        await frame.evaluate(() => { window.keyClaimed = null; });
        await page.keyboard.press('Control+Shift+s');
        assert.equal(await frame.evaluate(() => window.keyClaimed), claimed);
    }
    if (scenario === 'locale-accessibility') {
        await verifyLocaleAccessibility({ page, draft, dialog, destination });
        assert.equal(writes.length, 1);
        assert.equal(await readFile(path.join(temp, destination), 'utf8'), 'A initial draft');
        assert.deepEqual(errors, []);
        return;
    }
    if (scenario === 'cross-application') {
        await verifyCrossApplication({ page, draft, dialog, destination, writes });
        assert.equal(await readFile(path.join(temp, destination), 'utf8'), 'B initial draft');
        assert.deepEqual(errors, []);
        return;
    }
    if (scenario === 'host-receipts') {
        await verifyHostReceipts({ page, mode, xml, draft, dialog, inspect, errors, destination });
        assert.deepEqual(writes.map(write => write.parameters.filePath), ['saved', 'uncertain', 'lost'].map(label => destination + '-' + label));
        for (const write of writes) assert.equal(await readFile(path.join(temp, write.parameters.filePath), 'utf8'), write.document.content);
        return;
    }
    if (scenario.startsWith('destination-')) {
        await verifyDestinationOutcomes({ page, scenario, draft, dialog, destination, writes, errors });
        if (!scenario.includes('browser')) assert.equal(await readFile(path.join(temp, destination), 'utf8'), writes[0].document.content);
        return;
    }
    if (['parameter-forms', 'definition-form', 'unsupported-parameter'].includes(scenario)) {
        await verifyNonmodalParameters({ page, scenario, draft, dialog, inspect, destination, writes });
        if (scenario === 'parameter-forms') assert.equal(await readFile(path.join(temp, destination), 'utf8'), 'A initial draft');
        assert.deepEqual(errors, []);
        return;
    }
    if (scenario === 'projected-editor') {
        const routing = () => page.evaluate(() => window.fixture.routing());
        const save = page.locator('#save');
        const layout = scope('A').locator('cem-application').filter({ hasText: 'Layout tools' });
        assert.equal(await layout.getByRole('textbox', { name: 'Draft' }).count(), 1);
        assert.equal(await layout.locator(':scope > cem-command-handler[name="file.save-as"]').count(), 1);
        async function submit() {
            await pathInput.fill(destination);
            await dialog('A').getByRole('combobox').selectOption('text/markdown');
            await dialog('A').locator('[submit-role=accept]').click();
        }
        async function waitForResults(count) {
            await page.waitForFunction(async n => (await window.fixture.routing()).menuResults.length === n, count);
            return routing();
        }

        // Prove that the outer handler is available, then disable only the logical editor.
        await layout.getByRole('button', { name: 'Layout tools' }).focus();
        await page.locator('#file').click();
        assert.ok(await save.isEnabled());
        await page.keyboard.press('Escape');
        await page.evaluate(() => window.fixture.grant('A', false));
        await shortcut(a, 'A', false);
        await page.locator('#file').click();
        assert.ok(await save.isDisabled());
        await save.dispatchEvent('click');
        assert.equal(await dialog('A').count() + await dialog('B').count(), 0);
        assert.deepEqual((await routing()).menuResults, []);
        await page.evaluate(() => window.fixture.grant('A', true));

        // The shared File menu captures A's document before selection switches to B.
        await draft('A').focus();
        const [pinned] = await page.evaluate(() => window.fixture.documents('A'));
        await page.locator('#file').click();
        await draft('B').focus();
        await draft('A').evaluate(field => {
            field.value = 'Newer revision';
            field.dispatchEvent(new Event('input', { bubbles: true }));
        });
        assert.equal((await page.evaluate(() => window.fixture.documents('A')))[0].content, 'Newer revision');
        assert.ok(await draft('B').evaluate(field => field.ownerDocument.hasFocus() && field.ownerDocument.activeElement === field));
        await save.click();
        assert.equal(await layout.getByRole('dialog').count(), 0);
        assert.equal(await dialog('B').count(), 0);
        await submit();
        const success = await waitForResults(1);
        const [{ invocationId }] = success.menuResults;
        assert.deepEqual(success.menuResults, [{ invocationId, status: 'succeeded' }]);
        const identity = { invocationId, commandId: 'file.save-as' };
        assert.deepEqual(success.ownerSlice, [
            { ...identity, phase: 'request' }, { ...identity, phase: 'start' },
            { ...identity, phase: 'result', status: 'succeeded' },
        ]);
        assert.deepEqual(writes.map(write => write.document), [pinned]);
        assert.equal(await readFile(path.join(temp, destination), 'utf8'), pinned.content);

        // Refusal after parameter resolution is terminal and produces no start.
        await page.evaluate(() => window.fixture.allowOwner(false));
        await open();
        await submit();
        const refusal = await waitForResults(2);
        const refused = refusal.menuResults[1];
        assert.deepEqual(refused, { invocationId: refused.invocationId, status: 'cancelled' });
        assert.deepEqual(refusal.ownerSlice, [...success.ownerSlice,
            { ...refused, commandId: 'file.save-as', phase: 'result' }]);

        // Change only the logical owner. The mounted editor and the form stay in place.
        await page.evaluate(() => window.fixture.allowOwner(true));
        await open();
        await pathInput.fill(destination);
        await page.evaluate(() => window.fixture.transferProjection());
        await submit();
        const stale = await waitForResults(3);
        assert.deepEqual(stale.menuResults[2], { invocationId: stale.menuResults[2].invocationId, status: 'unavailable' });
        assert.equal(new Set(stale.menuResults.map(r => r.invocationId)).size, 3);
        assert.deepEqual(stale.ownerSlice, refusal.ownerSlice);
        assert.equal(stale.ownerGuards, 2);
        assert.deepEqual([stale.layoutGuards, stale.layoutClaims, stale.layoutResults, stale.layoutSlice, stale.captured],
            [0, 0, [], [], []]);
        const state = await privateChannels();
        assert.deepEqual(state.results, stale.menuResults.map(result => ({ id: 'A', generation: 1, ...result })));
        assert.equal(state.checkpoint.receipt.operations.length, 1);

        // A fresh invocation from the very same rendered field now reaches its new owner.
        await open();
        assert.equal(await layout.getByRole('dialog').count(), 1);
        await submit();
        const fresh = await waitForResults(4);
        const rebound = fresh.menuResults[3];
        assert.equal(rebound.status, 'cancelled');
        assert.deepEqual(fresh.layoutResults, [rebound]);
        assert.deepEqual(fresh.layoutSlice, [{ ...rebound, commandId: 'file.save-as', phase: 'result' }]);
        assert.deepEqual([fresh.ownerGuards, fresh.layoutGuards, fresh.layoutClaims, writes.length], [2, 1, 0, 1]);
        assert.deepEqual(errors, []);
        return;
    }
    if (scenario === 'context-menu') {
        const first = draft('B').nth(0), second = draft('B').nth(1);
        const focusedInA = () => draft('A').evaluate(field =>
            field.ownerDocument.hasFocus() && field.ownerDocument.activeElement === field);
        const selected = 'Clicked draft B-2';
        await first.fill('Other document B');
        await second.fill(selected);
        await draft('A').fill('Focused draft A');
        for (const id of ['A', 'B']) {
            assert.equal(await scope(id).locator('cem-command-handler[id="document-save"][name="file.save-as"]').count(), 1);
        }
        assert.equal(await page.locator('#save').getAttribute('commandfor'), 'document-save');
        const localHandler = scope('B').locator('cem-command-handler');
        await localHandler.evaluate(handler => { handler.id = 'retired-save'; });
        await second.click({ button: 'right' });
        await page.locator('#commands:popover-open').waitFor();
        assert.ok(await focusedInA());
        assert.ok(await page.locator('#save').isDisabled(), "A's same-ID handler cannot satisfy B's missing binding");
        await page.locator('#save').dispatchEvent('click');
        assert.equal(await dialog('A').count() + await dialog('B').count(), 0);
        assert.equal(writes.length, 0);
        await localHandler.evaluate(handler => { handler.id = 'document-save'; });
        assert.ok(await focusedInA());
        await second.click({ button: 'right' });
        await page.locator('#commands:popover-open').waitFor();
        assert.ok(await focusedInA(), 'opening the context menu must preserve keyboard focus in A');

        // Change the model while the menu is open, without moving focus.
        await second.evaluate(field => {
            field.value = 'Newer revision B-2';
            field.dispatchEvent(new Event('input', { bubbles: true }));
        });
        assert.deepEqual((await page.evaluate(() => window.fixture.documents('B')))[1],
            { id: 'B-2', revision: '3', content: 'Newer revision B-2' });
        assert.ok(await focusedInA());
        await page.locator('#save').click();
        assert.equal(await dialog('A').count(), 0);
        await dialog('B').getByRole('textbox').fill(destination);
        await dialog('B').getByRole('combobox').selectOption('text/markdown');
        await draft('A').focus();
        assert.ok(await focusedInA());
        await dialog('B').locator('[submit-role=accept]').evaluate(button => button.form.requestSubmit(button));
        assert.ok(await focusedInA());
        await page.waitForFunction(async () => (await window.fixture.inspect()).results.length === 1);
        const state = await inspect();
        assert.deepEqual(state.results.map(({ id, status }) => [id, status]), [['B', 'succeeded']]);
        assert.equal(state.checkpoint.receipt.operations.length, 1);
        assert.deepEqual(writes.map(request => request.document), [{ id: 'B-2', revision: '2', content: selected }]);
        assert.equal(await readFile(path.join(temp, destination), 'utf8'), selected);
        assert.equal(await draft('A').inputValue(), 'Focused draft A');
        assert.equal(await first.inputValue(), 'Other document B');
        assert.equal(await second.inputValue(), 'Newer revision B-2');
        assert.deepEqual(errors, []);
        return;
    }
    if (scenario === 'duplicate-handler') {
        const counts = frame => frame.evaluate(() => window.saveCalls);
        await shortcut(a, 'A', false);
        await page.locator('#file').click();
        assert.equal(await page.locator('#save').isDisabled(), true);
        await page.keyboard.press('Escape');
        const rejected = await inspect();
        assert.deepEqual(rejected.results.map(({ id, status, code }) => ({ id, status, code })),
            [{ id: 'A', status: 'unavailable', code: 'duplicate-handler' }]);
        assert.equal(rejected.checkpoint.receipt.operations.length, 0);
        assert.equal(writes.length, 0);
        for (const frame of [a, b, page]) assert.deepEqual(await counts(frame), { forms: 0, pickers: 0 });

        // B can save while A is invalid. Re-registering A with one handler admits A too.
        for (const id of ['B', 'A']) {
            if (id === 'A') await page.evaluate(() => window.fixture.replace('A'));
            const frame = await editorFrame(id);
            const before = await counts(frame);
            await shortcut(frame, id, true);
            await dialog(id).getByRole('textbox').fill(id + '-' + destination);
            await dialog(id).getByRole('combobox').selectOption('text/markdown');
            await dialog(id).locator('[submit-role=accept]').click();
            await page.waitForFunction(async id => (await window.fixture.inspect()).results
                .some(result => result.id === id && result.status === 'succeeded'), id);
            assert.deepEqual(await counts(frame), { forms: before.forms + 1, pickers: before.pickers + 1 });
            assert.equal(await readFile(path.join(temp, id + '-' + destination), 'utf8'), id + ' initial draft');
        }
        assert.deepEqual(writes.map(request => request.document.id), ['B', 'A']);
        assert.deepEqual(errors, []);
        return;
    }
    await draft('A').fill('Pinned draft A');
    await draft('B').fill('Distinct draft B');
    await open();
    await pathInput.fill(destination);
    await dialog('A').getByRole('combobox').selectOption('text/markdown');
    await draft('B').fill('B edited during A’s form');
    assert.equal(await dialog('A').isVisible(), true);
    await draft('A').fill('A edited after pin');
    await pathInput.focus();
    assert.deepEqual(await pathInput.evaluate(input => [...new FormData(input.form)]), []);
    const editing = await privateChannels();
    assert.deepEqual(Object.keys(editing.snapshots.A.snapshot.formData), ['draft']);
    assert.deepEqual(Object.keys(editing.snapshots.A.snapshot.validationState), ['draft']);
    assert.equal(editing.snapshots.A.snapshot.formData.draft.body, 'A edited after pin');
    assert.ok(JSON.stringify(editing.snapshots.B.snapshot.eventPayloads).includes('B edited during'));

    if (scenario !== 'late-receipt') {
        await page.evaluate(() => window.fixture.beginFrench());
        if (scenario === 'revoke') {
            assert.equal(await page.locator('#save').textContent(), 'Save As…');
            await page.evaluate(() => window.fixture.grant('A', false));
            assert.equal(await dialog('A').count(), 0);
            await draft('A').focus(); await page.locator('#file').click();
            assert.equal(await page.locator('#save').isDisabled(), true);
            await page.locator('#save').dispatchEvent('click');
            await page.keyboard.press('Escape');
            await shortcut(a, 'A', false);
        }
        await page.evaluate(() => window.fixture.apply());
        await page.waitForFunction(() => document.querySelector('#file').textContent === 'Fichier');
        if (scenario === 'save') {
            assert.ok(await dialog('A').locator('[submit-role=accept]').isDisabled());
            assert.equal(await pathInput.inputValue(), destination);
            assert.equal(await pathInput.evaluate(input => input.ownerDocument.activeElement === input), true);
            assert.equal(await dialog('A').getAttribute('aria-label'), 'Enregistrer sous');
            assert.equal(await page.locator('#save').textContent(), 'Enregistrer le document sous…');
            await shortcut(b, 'B', false);
            assert.equal(await page.locator('#save').getAttribute('aria-keyshortcuts'), null);
        }
        await page.evaluate(() => window.fixture.confirm());
        if (scenario === 'revoke') {
            await shortcut(a, 'A', false);
            await page.locator('#file').click(); assert.equal(await page.locator('#save').isDisabled(), true);
            await page.locator('#save').dispatchEvent('click');
            const state = await privateChannels();
            assert.deepEqual([writes.length, state.checkpoint.receipt.operations.length, state.results.length], [0, 0, 0]);
            assert.deepEqual(errors, []);
            return;
        }
        assert.equal(await page.locator('#save').getAttribute('aria-keyshortcuts'), 'Control+Shift+S');
        await shortcut(b, 'B', true);
        // Cancel B's independent invocation. The private form opened for A stays live.
        await dialog('B').getByRole('button', { name: 'Annuler' }).click();
    } else await page.evaluate(() => window.fixture.holdReceipt());
    await dialog('A').locator('[submit-role=accept]').click();
    await page.waitForFunction(async () => (await window.fixture.inspect()).writes.length === 1);
    if (scenario === 'late-receipt') {
        assert.equal((await inspect()).checkpoint.receipt.operations[0].outcome, 'unknown');
        await page.evaluate(() => window.fixture.replace('A'));
        await page.evaluate(() => window.fixture.releaseReceipt());
    }
    await page.waitForFunction(async () => (await window.fixture.inspect()).checkpoint.receipt.operations[0]?.outcome === 'acknowledged');
    const state = await inspect();
    assert.ok(!JSON.stringify([state, errors]).includes(destination));
    assert.equal(state.checkpoint.receipt.operations.length, 1);
    assert.equal(state.writes.length, 1); assert.equal(writes.length, 1);
    assert.deepEqual(writes[0].document, { id: 'A', revision: '2', content: 'Pinned draft A' });
    assert.equal(writes[0].parameters.contentType, 'text/markdown');
    assert.equal(await readFile(path.join(temp, destination), 'utf8'), 'Pinned draft A');
    assert.equal(await draft('B').inputValue(), 'B edited during A’s form');
    if (scenario === 'save') {
        assert.deepEqual(state.results.map(({ id, status }) => [id, status]), [['B', 'cancelled'], ['A', 'succeeded']]);
        assert.equal(state.lastContentType, 'text/markdown');
        assert.deepEqual(Object.values(state.store), ['text/markdown']);
        assert.ok(!Object.hasOwn(state.store, 'lastContentType'), 'host preference uses the application partition');
        await privateChannels();
    } else assert.deepEqual(state.results, []);
    assert.deepEqual(errors, []);
}
