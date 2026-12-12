import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox } from 'playwright';

// Diagnostic capture, not an acceptance pass for missing error publication.
const root = resolve(import.meta.dirname, '../../..'), output = resolve(process.argv[2]);
function assertObservable(rows) {
    assert.equal(rows.length, 16);
    for (const row of rows) {
        assert.ok(!row.error, row.error);
        const result = row.observation;
        for (const phase of ['initial', 'initialLate', 'update', 'updateLate']) {
            assert.ok(result[phase].diagnostics.some(d => d.severity === 'error'
                && `${d.code} ${d.message}`.includes('cem.choice.payload_contract')),
            `${row.engine}/${row.fallback}/${row.retainedCss}/${row.waiter}/${phase}: missing beforeRender diagnostic`);
        }
        assert.equal(result.initial.state, result.initialLate.state, 'initial outcome must not depend on waiter timing');
        assert.equal(result.update.state, result.updateLate.state, 'update outcome must not depend on waiter timing');
        assert.equal(result.events.filter(event => event.type === 'unhandledrejection').length, 0);
    }
}
// Evaluate the observability regression against an immutable saved capture.
if (process.argv.includes('--assert-observable-report')) {
    assertObservable(JSON.parse(await readFile(resolve(output, 'observations.json'), 'utf8')));
    process.exit(0);
}
await mkdir(output); // Never replace a retained run.
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css' };
const server = createServer(async (req, res) => {
    if (req.url === '/probe') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Before-render publication</title>');
    const file = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) return res.writeHead(403).end();
    try { const body = await readFile(file); res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`, rows = [];
try {
    for (const [engine, driver] of Object.entries({ chromium, firefox })) {
        const browser = await driver.launch();
        try {
            for (const fallback of [false, true]) for (const retainedCss of [false, true]) for (const waiter of ['early', 'late']) {
                const context = await browser.newContext();
                const page = await context.newPage(); const row = { engine, version: browser.version(), fallback, retainedCss, waiter, pageErrors: [] }; rows.push(row);
                page.on('pageerror', error => row.pageErrors.push(String(error)));
                try {
                    await page.goto(`${origin}/probe`);
                    row.observation = await page.evaluate(async ({ fallback, retainedCss, waiter }) => {
                        const { CemElementRuntime } = await import('/packages/cem-elements/dist/lib/cem-elements.js');
                        const { createCemDeclarationScope } = await import('/packages/cem-elements/dist/lib/declaration-scope.js');
                        const scope = createCemDeclarationScope({ document });
                        const runtime = new CemElementRuntime({ declarationScope: scope, retainedStylesheets: retainedCss ? {} : false,
                            ...(fallback ? { processingWorkerFactory: () => { throw Error('owned fallback'); } } : {}) });
                        runtime.install(window);
                        const events = [];
                        addEventListener('unhandledrejection', event => { events.push({ type: event.type, message: String(event.reason) }); });
                        addEventListener('error', event => { events.push({ type: event.type, message: event.message }); });
                        const delay = () => new Promise(done => setTimeout(done, 100));
                        const inspect = async host => {
                            let status;
                            try { await runtime.whenRenderSettled(host); status = { state: 'resolved' }; }
                            catch (error) { status = { state: 'rejected', error: String(error) }; }
                            return { ...status, diagnostics: runtime.diagnosticsFor(host), controls: host.querySelectorAll('button').length };
                        };
                        const declare = async (name, valid) => {
                            const declaration = document.createElement('div');
                            declaration.setAttribute('tag', name); declaration.setAttribute('capability', 'choice-select');
                            if (valid) {
                                declaration.setAttribute('payload-item', 'cem-option Q{http://www.w3.org/1999/xhtml}cem-option');
                                declaration.setAttribute('payload-topology', 'flat');
                            }
                            const template = document.createElement('template'); template.type = 'text/cem-ml';
                            template.content.textContent = '{button @type=button @part=control | Choice}'; declaration.append(template);
                            document.head.append(declaration); runtime.registerDeclaration(declaration); await runtime.whenDeclarationSettled(declaration);
                            const host = document.createElement(name); host.innerHTML = '<cem-option value="apple">Apple</cem-option>';
                            return { declaration, host };
                        };
                        const invalid = await declare('probe-invalid-choice', false);
                        const result = { events, declarationDiagnostics: runtime.diagnosticsFor(invalid.declaration) };
                        try {
                            document.body.append(invalid.host);
                            if (waiter === 'late') await delay();
                            result.initial = await inspect(invalid.host);
                            await delay(); result.initialLate = await inspect(invalid.host);
                            runtime.setInstanceSlices(invalid.host, { probe: 'update' });
                            if (waiter === 'late') await delay();
                            result.update = await inspect(invalid.host);
                            await delay(); result.updateLate = await inspect(invalid.host);
                            const valid = await declare('probe-valid-choice', true); document.body.append(valid.host);
                            result.valid = await inspect(valid.host);
                            return result;
                        } finally { invalid.host.remove(); scope.dispose(); }
                    }, { fallback, retainedCss, waiter });
                    assert.equal(row.observation.initial.controls, 0, 'missing payload must fail closed');
                    assert.equal(row.observation.update.controls, 0, 'retry must still fail closed');
                    assert.equal(row.observation.valid.controls, 1, 'valid payload control must render');
                    console.log(JSON.stringify({ engine, fallback, retainedCss, waiter, initial: row.observation.initial, late: row.observation.initialLate, update: row.observation.update, events: row.observation.events }));
                } catch (error) { row.error = String(error); console.log(JSON.stringify({ engine, fallback, retainedCss, waiter, error: row.error })); }
                await writeFile(resolve(output, 'observations.json'), JSON.stringify(rows, null, 2) + '\n');
                await context.close();
            }
        } finally { await browser.close(); }
    }
} finally { server.close(); }
assert.equal(rows.length, 16);
assert.ok(rows.every(row => !row.error), 'Probe infrastructure/control failure; see retained observations');

if (process.argv.includes('--assert-observable')) assertObservable(rows);
