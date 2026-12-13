import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';

const root = resolve(import.meta.dirname, '../..');
assert.ok(process.argv[2], 'Supply a fresh evidence directory');
const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(browserName));
await mkdir(output, { recursive: false });
const sourcePath = 'packages/cem-components/prototypes/selection-chooser.html';
const original = await readFile(resolve(root, sourcePath), 'utf8');
const kinds = ['scalar', 'collection', 'defaults', 'api'];
function variant(kind) {
    let source = original.replaceAll('@size=4 @value="{$datadom.slices.person}"', '@size=4 @multiple=true @value="{$datadom.slices.person}"');
    assert.equal(source.split('@multiple=true').length - 1, 2);
    if (kind !== 'scalar') source = source.replaceAll(' @value="{$datadom.slices.person}"', '');
    if (kind === 'collection') source = source.replaceAll('@slice-event=change @slice-value="$target.value"', '@slice-event=change @slice-value="$target.selectedValues"');
    if (kind === 'defaults') {
        source = source.replace('{slice @name=person | ada}', '{slice @name=person | ada}\n{slice @name=defaults | false}');
        source = source.replaceAll('{cem-option @value=ada @selected=true |', '{cem-option @value=ada @selected={if datadom.slices.defaults {null} else {true}} |');
        source = source.replaceAll('{cem-option @value=grace |', '{cem-option @value=grace @selected={if datadom.slices.defaults {true} else {null}} |');
        source = source.replace('{h2 | Person}', '{h2 | Person}\n  {cem-action @type=button @slice=defaults @slice-event=click @slice-value="true" | Set defaults to Grace}');
    }
    return source;
}
for (const kind of kinds) await writeFile(resolve(output, `${kind}.html`), variant(kind));
await writeFile(resolve(output, 'probe.mjs'), await readFile(new URL(import.meta.url)));
await writeFile(resolve(output, 'source.json'), JSON.stringify({ sourcePath, sha256: createHash('sha256').update(original).digest('hex'), testOnlyVariants: true }, null, 2));
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost'), file = resolve(root, '.' + url.pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const kind = url.searchParams.get('multiple-case');
        const bytes = file === resolve(root, sourcePath) && kinds.includes(kind) ? variant(kind) : await readFile(file);
        response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
    } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[browserName].launch(), observations = [];
try {
    for (const kind of kinds) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
        page.setDefaultTimeout(10000);
        const result = { browser: browserName, version: browser.version(), kind, states: [], errors: [], console: [] };
        page.on('pageerror', error => result.errors.push(String(error)));
        page.on('console', message => { if (['error', 'warning'].includes(message.type())) result.console.push(message.text()); });
        const dense = page.locator('cem-select[label="Dense person"]');
        const alternate = page.locator('cem-select[label="Larger person"]');
        const button = name => page.getByRole('button', { name, exact: true });
        const settle = async () => {
            await page.evaluate(async () => { for (const n of document.querySelectorAll('template[data-cem-island=instance]')) await window.cemPlaygroundRuntime.whenRenderSettled(n.parentElement); });
            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        };
        const read = async label => {
            await settle();
            const state = await page.evaluate(() => {
                const root = document.querySelector('template[data-cem-island=instance]').parentElement;
                const snapshot = window.cemPlaygroundRuntime.readInstanceSnapshot(root);
                const owners = [...document.querySelectorAll('cem-select')];
                return { slices: snapshot.slices, event: snapshot.eventPayloads.person,
                    controls: owners.map(n => ({ label: n.getAttribute('label'), value: n.value, selected: n.selectedValues,
                        authoredValue: n.getAttribute('value'), mode: n.type, zone: getComputedStyle(n).getPropertyValue('--cem-coupling-zone-min').trim(),
                        selectedRows: [...n.querySelectorAll('[role=option][aria-selected=true]')].map(o => o.textContent),
                        focused: n.contains(document.activeElement) })),
                    form: [...new FormData(document.querySelector('form[aria-label="Person form"]'))], events: window.multipleEvents };
            });
            result.states.push({ label, ...state }); return state;
        };
        try {
            await page.goto(`http://127.0.0.1:${server.address().port}/${sourcePath}?multiple-case=${kind}`);
            await expect(button('Choose person with larger controls')).toBeVisible({ timeout: 60000 }); await settle();
            await page.evaluate(() => {
                window.multipleEvents = [];
                for (const type of ['input', 'change', 'submit']) document.addEventListener(type, event => {
                    if (event.target.localName === 'cem-select' || type === 'submit') window.multipleEvents.push({ type, label: event.target.getAttribute('label'), value: event.target.value, selected: event.target.selectedValues, trusted: event.isTrusted });
                });
                window.retainedDense = document.querySelector('cem-select[label="Dense person"]');
                window.retainedDenseControl = window.retainedDense.querySelector('[role=listbox]');
            });
            const initial = await read('initial');
            assert.deepEqual(initial.controls.map(n => n.selected), [['ada'], ['ada']]);
            assert.deepEqual(initial.controls.map(n => n.zone), ['0px', '3rem']);
            if (kind === 'scalar' || kind === 'collection') {
                await dense.getByRole('option', { name: 'Grace Hopper', exact: true }).click();
                const changed = await read('dense toggles Grace');
                // This is a diagnostic finding, not a passing synchronization claim.
                result.synchronizationPassed = JSON.stringify(changed.controls[0].selected) === JSON.stringify(changed.controls[1].selected)
                    && JSON.stringify(changed.controls[0].selected) === JSON.stringify(['ada', 'grace']);
                assert.equal(result.synchronizationPassed, false);
                assert.deepEqual(changed.events.map(e => e.type), ['input', 'change']);
                assert.deepEqual(changed.events[1].selected, ['ada', 'grace']);
                assert.equal(changed.event.target.value, 'ada');
                assert.equal(Object.hasOwn(changed.event.target, 'selectedValues'), false);
                assert.equal(changed.slices.person, kind === 'scalar' ? 'ada' : null);
                assert.equal(changed.controls[0].focused, true);
                await button('Choose person with larger controls').click(); await settle();
                await alternate.getByRole('option', { name: 'Grace Hopper', exact: true }).click();
                await alternate.getByRole('option', { name: 'Ada Lovelace', exact: true }).click();
                const reverse = await read('alternate selects Grace only');
                result.reverseSynchronized = JSON.stringify(reverse.controls[0].selected) === JSON.stringify(reverse.controls[1].selected);
                await page.getByRole('dialog', { name: 'Larger person chooser', exact: true }).getByRole('button', { name: 'Done', exact: true }).click(); await settle();
                await expect(button('Choose person with larger controls')).toBeFocused();
                result.outcome = 'synchronization-gap-confirmed';
            } else if (kind === 'defaults') {
                await button('Set defaults to Grace').click();
                const changed = await read('authored defaults changed');
                assert.equal(changed.slices.defaults, true);
                assert.deepEqual(changed.controls.map(n => n.selected), [['ada'], ['ada']]);
                assert.deepEqual(changed.events, []);
                await button('Reset person').click();
                const reset = await read('native reset adopts new defaults');
                assert.deepEqual(reset.controls.map(n => n.selected), [['grace'], ['grace']]);
                assert.deepEqual(reset.events, []);
                result.outcome = 'defaults-are-not-live-selection-confirmed';
            } else {
                // Test-only public API evidence; this is not a UI synchronization workaround.
                await dense.evaluate(n => n.setSelectedValues(['grace', 'ada', 'blocked', 'ada']));
                const changed = await read('public API normalizes multi-value selection');
                assert.deepEqual(changed.controls.map(n => n.selected), [['ada', 'grace'], ['ada']]);
                assert.deepEqual(changed.form, [['person', 'ada'], ['person', 'grace']]);
                assert.deepEqual(changed.events, []);
                await dense.getByRole('listbox').press('Home');
                await dense.getByRole('listbox').press('Space');
                const keyboard = await read('native keyboard toggles active option');
                assert.deepEqual(keyboard.controls[0].selected, ['grace']);
                assert.equal(keyboard.controls[0].focused, true);
                await dense.evaluate(n => { n.selectedValues = []; });
                const empty = await read('public API clears selection');
                assert.deepEqual(empty.controls[0].selected, []); assert.deepEqual(empty.form, []);
                await button('Reset person').click();
                assert.deepEqual((await read('native reset')).controls.map(n => n.selected), [['ada'], ['ada']]);
                result.outcome = 'public-api-control-passed';
            }
            assert.equal(await dense.evaluate(n => n === window.retainedDense && n.querySelector('[role=listbox]') === window.retainedDenseControl), true);
            assert.deepEqual(result.errors, []);
            await page.screenshot({ path: resolve(output, `${kind}.png`), fullPage: true });
            observations.push(result); await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2));
            console.log(`${browserName} ${kind}: ${result.outcome}`);
        } catch (error) {
            await writeFile(resolve(output, 'failure.json'), JSON.stringify({ ...result, error: String(error.stack), html: await page.content() }, null, 2));
            await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }); throw error;
        } finally { await page.close(); }
    }
} finally { await browser.close(); await new Promise(done => server.close(done)); }
