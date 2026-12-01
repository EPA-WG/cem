import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const tags = ['cem-action', 'cem-icon-button', 'cem-menu-item'];
const menu = '<button id="file" popovertarget="commands">File</button><div popover id="commands"><button id="save" command="--file.save-as">Save As</button></div>';

export async function renderControlPage(cli, repo, temp) {
    const input = path.join(temp, 'control.html'), output = path.join(temp, 'control-ssr.html');
    // The canonical SSR profile accepts inline, behavior-free declarations. The
    // application owns dispatch for the rendered control before and after hydration.
    const declaration = '<cem-element tag="resource-toolbar-action" version="1.0.0"><template type="text/cem-ml" id="resource-toolbar-action">'
        + '{button @part=control @type=button @command={datadom.attributes.command} | {$datadom.attributes.label}}</template></cem-element>';
    await writeFile(input, '<!doctype html><html><head><title>Command controls</title></head><body>' + menu + declaration
        + '<cem-application id="ssr-editor"><main><textarea aria-label="Draft"></textarea>'
        + '<div popover id="help">Help</div><resource-toolbar-action command="--file.save-as" label="Save As"></resource-toolbar-action></main></cem-application></body></html>');
    execFileSync(cli, ['transform', input, '--template', path.join(repo, 'packages/cem_ml_transform_cem_ql/templates/ssr-page.cemt'),
        '--template-content-type', 'text/cem-ml', '--template-entrypoint', 'ssr:render-page', '--to-content-type', 'text/html', '--out', output,
        ...['page-url=http://localhost/controls', 'consumer-versions=resource-toolbar-action=1.0.0', 'max-depth=8',
            'max-instances=8', 'max-render-passes=8', 'max-resources=16', 'max-bytes=1048576', 'wall-ms=60000', 'cpu-ms=10000'].flatMap(v => ['--param', v])]);
    const html = await readFile(output, 'utf8');
    assert.ok(html.includes('data-cem-ssr-profile') && html.includes('<button'), 'canonical SSR emits a bound control');
    return html;
}

export async function verifyResourceControls(page, mode, xml, base) {
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + (mode === 'light' ? '/controls' : '/'));
    if (mode === 'iframe') await page.evaluate(() => new Promise(resolve => {
        const frame = document.createElement('iframe');
        frame.onload = resolve;
        frame.src = '/controls';
        document.body.append(frame);
    }));
    const frame = mode === 'light' ? page.mainFrame() : page.frames().find(f => f.parentFrame());
    await page.evaluate(async ({ mode, xml }) => {
        const { connectCemApplicationCommand, CemCheckpointPublicationCoordinator } = await import('/runtime/index.js');
        const doc = mode === 'light' ? document : document.querySelector('iframe').contentDocument;
        const root = doc.querySelector('main'), view = doc.defaultView;
        const menuItem = document.querySelector('#save');
        menuItem.removeAttribute('command-id');
        menuItem.setAttribute('command', '--file.save-as');
        const authority = { runtimeId: 'controls', generation: 1, policyStamp: 'granted' };
        const journal = new CemCheckpointPublicationCoordinator({ ...authority, seal: s => s, allowOwner: () => true });
        journal.register('editor', () => 'editor');
        const app = connectCemApplicationCommand({ manifest: new DOMParser().parseFromString(xml, 'application/xml').querySelector('manifest'),
            commandId: 'file.save-as', shortcutProfile: 'editor.windows', menuButton: document.querySelector('#file'), menuItem,
            journal, journalAuthority: () => authority });
        const log = window.commands = { writes: [], results: [], errors: [], pins: 0, popup: false };
        root.addEventListener('cem-command-error', event => log.errors.push(event.detail.code), true);
        const handler = doc.createElement('cem-command-handler');
        handler.id = 'save-document';
        handler.setAttribute('name', 'file.save-as');
        root.append(handler);
        log.native = [];
        root.addEventListener('command', event => log.native.push(event.command), true);
        const lease = app.register({ root, handler, instanceId: 'editor',
            pinDocument() { log.pins++; return { id: 'doc', revision: '1', content: 'Draft' }; },
            requiresUserActivation: true,
            async write({ operationId }) {
                log.writes.push({ operationId, active: view.navigator.userActivation.isActive });
                if (log.popup) {
                    const opened = view.open('about:blank', '_blank');
                    if (!opened) throw Error('Activation-gated popup was refused');
                    opened.close();
                }
                return { operationId, outcome: 'acknowledged' };
            },
            result(result) { log.results.push(result); },
        });
        lease.grant(true);
    }, { mode, xml });

    const retained = await frame.evaluate(async tags => {
        const { CemElementRuntime } = await import('/runtime/index.js');
        const host = document.querySelector('resource-toolbar-action'), original = host.querySelector('button');
        if (original?.getAttribute('command') !== '--file.save-as') throw Error('SSR binding missing');
        const runtime = new CemElementRuntime({ processingWorkerFactory() { throw Error('Use main-thread test renderer'); } });
        runtime.install(window);
        const declaration = document.querySelector('[tag="resource-toolbar-action"]');
        runtime.registerDeclaration(declaration);
        await runtime.whenDeclarationSettled(declaration);
        await runtime.whenRenderSettled(host);
        const retained = original === host.querySelector('button');
        for (const tag of ['cem-icon', ...tags]) {
            const source = await (await fetch('/components/' + tag + '/' + tag + '.xhtml')).text();
            const parsed = document.createElement('template');
            parsed.innerHTML = source.trim();
            const decl = parsed.content.firstElementChild;
            decl.hidden = true;
            document.body.prepend(decl);
            await runtime.whenDeclarationSettled(decl);
            const errors = runtime.diagnosticsFor(decl).filter(d => ['error', 'fatal'].includes(d.severity));
            if (errors.length) throw Error(JSON.stringify(errors));
        }
        window.controlVariant = async (tag, attributes) => {
            let control = document.querySelector('main > ' + tag);
            if (!control) {
                control = document.createElement(tag);
                control.setAttribute('label', 'Save As');
            }
            for (const name of ['command', 'command-id', 'commandfor']) control.removeAttribute(name);
            for (const [name, value] of Object.entries(attributes)) control.setAttribute(name, value);
            if (!control.isConnected) document.querySelector('main').append(control);
            await runtime.whenRenderSettled(control);
            return runtime.diagnosticsFor(control).map(d => d.code);
        };
        host.setAttribute('label', 'Save this draft');
        await runtime.whenRenderSettled(host);
        if (host.querySelector('button').textContent.trim() !== 'Save this draft') throw Error('Bound control did not rerender');
        return retained;
    }, tags);
    assert.ok(retained, 'hydration retains the actual server-rendered button');
    const log = () => page.evaluate(() => window.commands);
    const focused = locator => locator.evaluate(el => el.ownerDocument.hasFocus() && el.ownerDocument.activeElement === el);
    const task = frame.getByRole('dialog');
    const draft = frame.getByRole('textbox', { name: 'Draft' });
    const set = (tag, attrs) => frame.evaluate(([tag, attrs]) => window.controlVariant(tag, attrs), [tag, attrs]);
    const files = () => task.getByRole('textbox').fill('test.txt');
    const format = () => task.getByRole('combobox').selectOption('text/markdown');
    const accept = () => task.locator('[submit-role=accept]').click();
    const assertTaskFocus = async () => {
        await task.waitFor();
        assert.ok(await task.evaluate(d => d.ownerDocument.hasFocus() && d.contains(d.ownerDocument.activeElement)));
    };
    assert.deepEqual([...(await log()).writes, ...(await log()).results], []);
    assert.equal((await log()).pins, 0);
    assert.equal(await task.count(), 0);
    const hydrated = frame.locator('resource-toolbar-action > button');
    await hydrated.press('Enter');
    await assertTaskFocus();
    await page.keyboard.press('Escape');
    assert.ok(await focused(hydrated));

    for (const tag of tags) {
        const button = frame.locator(tag + ' > button');
        for (const attrs of [{ command: '--file.save-as' }, { 'command-id': 'file.save-as', commandfor: 'save-document' }]) {
            const [name, value] = Object.entries(attrs)[0];
            const before = await log();
            await set(tag, attrs);
            assert.equal(await button.getAttribute(name), value);
            assert.equal(await button.getAttribute('commandfor'), attrs.commandfor ?? null);
            assert.deepEqual(await log(), before, 'binding and rerender do not invoke');
            await button.press(name === 'command' ? 'Enter' : 'Space');
            await assertTaskFocus();
            await files(); await format(); await accept();
            const after = await log();
            assert.equal(after.writes.length, before.writes.length + 1);
            assert.equal(after.results.length, before.results.length + 1);
            assert.equal(after.results.at(-1).status, 'succeeded');
            assert.deepEqual(after.native, before.native);
            assert.ok(await focused(button));
        }
        const before = await log();
        const diagnostics = await set(tag, { command: '--file.save-as', 'command-id': 'file.save-as' });
        assert.ok(diagnostics.includes('cem.command.conflicting-binding'));
        assert.ok(await button.isDisabled());
        await button.dispatchEvent('click');
        assert.equal(await task.count(), 0);
        assert.deepEqual((await log()).errors, [...before.errors, 'cem.command.conflicting-binding']);
        await set(tag, { command: 'show-popover', commandfor: 'help' });
        await button.press('Enter');
        await frame.locator('#help:popover-open').waitFor();
        await page.keyboard.press('Escape');
        await set(tag, { command: '--native-preview', commandfor: 'help' });
        await button.click();
        assert.deepEqual((await log()).native, [...before.native, 'show-popover', '--native-preview']);
        await set(tag, { command: '--file.save-as', commandfor: 'help' });
        await button.click();
        assert.equal(await task.count(), 0);
        assert.deepEqual((await log()).native, [...before.native, 'show-popover', '--native-preview']);
        assert.equal((await log()).results.length, before.results.length);
        assert.equal((await log()).writes.length, before.writes.length);
    }

    // Keep the key held across cancellation. A second trusted keydown is a repeat,
    // even with no pending invocation to suppress it through the single-flight gate.
    await draft.focus();
    await page.keyboard.down('Control'); await page.keyboard.down('Shift'); await page.keyboard.down('s');
    await assertTaskFocus();
    await page.keyboard.press('Escape');
    assert.ok(await focused(draft));
    const beforeRepeat = await log();
    await page.keyboard.down('s');
    await page.keyboard.up('s'); await page.keyboard.up('Shift'); await page.keyboard.up('Control');
    assert.equal(await task.count(), 0);
    assert.deepEqual(await log(), beforeRepeat);

    const file = page.locator('#file');
    await file.press('Enter');
    await page.locator('#save').press('Enter');
    await assertTaskFocus();
    assert.equal(await page.locator('#commands:popover-open').count(), 0);
    await files(); await format();
    const beforePicker = await log();
    await page.evaluate(() => { window.commands.popup = true; });
    const opened = page.context().waitForEvent('page', { timeout: 10000 });
    await accept();
    await opened;
    assert.ok(await focused(file));
    assert.equal((await log()).writes.length, beforePicker.writes.length + 1);
    assert.equal((await log()).results.at(-1).status, 'succeeded');
    assert.ok((await log()).writes.every(w => w.active));

    await hydrated.press('Enter');
    await assertTaskFocus();
    await file.focus();
    assert.ok(await focused(file), 'outside control received focus before cancellation');
    await task.locator('[submit-role=cancel]').evaluate(button => button.form.requestSubmit(button));
    assert.equal(await task.count(), 0);
    assert.ok(await focused(file), 'closing the task preserves newer outside focus');

    await draft.press('Control+Shift+s');
    await assertTaskFocus();
    await files(); await format();
    // Consume activation in the owner window before programmatic final submit.
    await frame.evaluate(() => {
        const win = window.open('about:blank', '_blank');
        win.close();
        if (navigator.userActivation.isActive) throw Error('Activation was not consumed');
        const button = document.querySelector('dialog [submit-role=accept]');
        button.form.requestSubmit(button);
    });
    const denied = await log();
    assert.equal(denied.results.at(-1).code, 'activation-unavailable');
    assert.equal(denied.results.at(-1).status, 'unavailable');
    assert.equal(denied.writes.length, beforePicker.writes.length + 1);
    assert.deepEqual(errors, []);
}
