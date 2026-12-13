import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
assert.ok(process.argv[2], 'Supply a fresh evidence directory');
const output = resolve(process.argv[2]), browserName = process.argv[3] ?? 'chromium';
assert.ok(['chromium', 'firefox'].includes(browserName));
await mkdir(output, { recursive: false });
const sourcePath = 'packages/cem-components/prototypes/selection-chooser.html';
const original = await readFile(resolve(root, sourcePath), 'utf8');
await writeFile(resolve(output, 'probe.mjs'), await readFile(new URL(import.meta.url)));
const cases = ['readonly', 'disabled', 'drafts', 'pattern', 'custom'];
const selectedCase = process.argv.find(s => s.startsWith('--case='))?.slice(7);
assert.ok(!selectedCase || cases.includes(selectedCase));
const ownershipCandidate = process.argv.includes('--ownership-candidate');
const baselinePath = process.argv.find(s => s.startsWith('--baseline='))?.slice(11);
assert.ok(!ownershipCandidate || baselinePath, 'Ownership candidate requires original-profile evidence');
const baselines = baselinePath ? JSON.parse(await readFile(resolve(baselinePath, 'observations.json'), 'utf8')) : [];
const profiles = [
    { theme: 'light', width: 1280, textSpacing: false, hasTouch: false, forcedColors: 'none' },
];
if (process.argv.includes('--matrix')) profiles.push(
    ...['light', 'dark', 'contrast-light'].map(theme => ({ theme, width: 320, textSpacing: true, hasTouch: false, forcedColors: 'none' })),
    { theme: 'light', width: 320, textSpacing: true, hasTouch: true, forcedColors: 'none' },
    ...['light', 'dark'].map(theme => ({ theme, width: 320, textSpacing: true, hasTouch: false, forcedColors: 'active' })),
);

function variant(kind) {
    let source = original;
    const host = '{cem-timepicker @min="09:00" @max="10:00" @interval=30';
    assert.equal(source.split(host).length - 1, 2, 'Prototype time routes changed');
    if (kind === 'disabled') source = source.replaceAll(host, `${host} @disabled=true`);
    if (['drafts', 'pattern'].includes(kind)) source = source.replaceAll(host, `${host} @required=true`);
    for (const id of ['dense-time', 'larger-time']) {
        const input = `{input @id=${id} @slot=input @type=text`;
        assert.equal(source.split(input).length - 1, 1);
        if (kind === 'readonly') source = source.replace(input, `${input} @readonly=true`);
        if (kind === 'pattern') source = source.replace(input, `${input} @pattern="09:[0-5][0-9]"`);
    }
    if (kind === 'custom') {
        const choices = '\n      {cem-option @value="09:00" @label="Start"}\n      {cem-option @value="09:15" @label="Quarter past"}\n      {cem-option @value="09:30" @label="Unavailable time" @disabled=true}\n      {cem-option @value="10:00" @label="Final time"}\n      {cem-option @value="10:30" @label="Outside bounds"}';
        for (const size of ['dense', 'larger']) {
            const toggle = `{button @slot=toggle @type=button @aria-label="Show ${size} times" | Choose}`;
            assert.equal(source.split(toggle).length - 1, 1);
            source = source.replace(toggle, toggle + choices);
        }
    }
    if (ownershipCandidate) {
        const boundary = source.indexOf('{section @aria-label="Time selection"');
        let time = source.slice(boundary);
        time = time.replace('{form @aria-label="Time form"', '{form @id=chooser-time-form @aria-label="Time form"');
        time = time.replace('   {div @data-cem-density=normal |', '  }\n   {div @data-cem-density=normal |');
        const tail = '    {div @class=demo-form-actions | {cem-action @type=reset | Reset time}{cem-action @type=submit | Submit time}}\n   }\n  }\n }';
        assert.ok(time.includes(tail));
        time = time.replace(tail, '    {div @class=demo-form-actions | {cem-action @type=reset @form=chooser-time-form | Reset time}{cem-action @type=submit @form=chooser-time-form | Submit time}}\n   }\n }');
        source = source.slice(0, boundary) + time;
    }
    return source;
}

for (const kind of selectedCase ? [selectedCase] : cases) await writeFile(resolve(output, `${kind}.html`), variant(kind));
await writeFile(resolve(output, 'source.json'), JSON.stringify({ sourcePath, sha256: createHash('sha256').update(original).digest('hex'), testOnlyVariants: true, ownershipCandidate }, null, 2));
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost'), file = resolve(root, '.' + url.pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const kind = url.searchParams.get('chooser-case');
        const bytes = file === resolve(root, sourcePath) && cases.includes(kind) ? variant(kind) : await readFile(file);
        response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
    } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await ({ chromium, firefox })[browserName].launch(), observations = [];
try {
    for (const [profileIndex, profile] of profiles.entries()) for (const kind of selectedCase ? [selectedCase] : cases) {
        const context = await browser.newContext({ viewport: { width: profile.width, height: 900 }, hasTouch: profile.hasTouch,
            colorScheme: profile.theme === 'dark' ? 'dark' : 'light', forcedColors: profile.forcedColors });
        context.setDefaultTimeout(10000);
        const page = await context.newPage(), errors = [], consoleMessages = [], steps = [], states = [], receipts = [];
        page.on('pageerror', error => errors.push(String(error)));
        page.on('console', message => { if (['warning', 'error'].includes(message.type())) consoleMessages.push({ type: message.type(), text: message.text() }); });
        const result = { browser: browserName, version: browser.version(), profileIndex, ...profile, kind, ownershipCandidate, steps, states, receipts, errors, consoleMessages };
        const settle = async () => {
            await page.evaluate(async () => { for (const island of document.querySelectorAll('template[data-cem-island=instance]')) await window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement); });
            await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        };
        const activate = async locator => { await locator.scrollIntoViewIfNeeded(); await locator[profile.hasTouch ? 'tap' : 'click'](); await settle(); };
        const button = name => page.getByRole('button', { name, exact: true });
        const dense = page.locator('#dense-time'), alternate = page.locator('#larger-time');
        const dialog = page.getByRole('dialog', { name: 'Larger time chooser', exact: true });
        const form = page.getByRole('form', { name: 'Time form', exact: true });
        const formData = () => form.evaluate(node => [...new FormData(node)]);
        const read = async label => {
            await settle();
            const state = await page.evaluate(() => ['dense-time', 'larger-time'].map(id => {
                const n = document.getElementById(id), s = getComputedStyle(n);
                return { id, value: n.value, disabled: n.disabled, readonly: n.readOnly, required: n.required, pattern: n.pattern,
                    willValidate: n.willValidate, valid: n.validity.valid, customError: n.validity.customError,
                    valueMissing: n.validity.valueMissing, patternMismatch: n.validity.patternMismatch,
                    message: n.validationMessage, expanded: n.getAttribute('aria-expanded'), invalid: n.getAttribute('aria-invalid'),
                    selection: [n.selectionStart, n.selectionEnd, n.selectionDirection], zone: s.getPropertyValue('--cem-coupling-zone-min').trim() };
            }));
            states.push({ label, state, data: await formData() }); return state;
        };
        const values = async expected => { await expect(dense).toHaveValue(expected); await expect(alternate).toHaveValue(expected); await settle(); };
        const edit = async (input, value) => { await activate(input); await page.keyboard.press('Control+a'); await page.keyboard.type(value); if (!value) await page.keyboard.press('Backspace'); await settle(); await values(value); };
        const open = async () => { await page.keyboard.press('Escape'); await activate(button('Choose time with larger controls')); await expect(dialog).toBeVisible(); };
        const close = async () => {
            const popup = dialog.locator('[popover]:popover-open');
            if (await popup.count()) {
                await page.keyboard.press('Escape'); await settle();
                await expect(popup).toHaveCount(0); await expect(dialog).toBeVisible();
            }
            await activate(dialog.getByRole('button', { name: 'Done', exact: true }));
            await expect(dialog).not.toBeVisible(); await expect(button('Choose time with larger controls')).toBeFocused();
        };
        const retain = async () => {
            await page.keyboard.press('Escape');
            const before = await dense.evaluate(n => { window.chooserRetainedInput = n; return [n.value, n.selectionStart, n.selectionEnd, n.selectionDirection]; });
            await open(); await close();
            assert.deepEqual(await dense.evaluate(n => [n.value, n.selectionStart, n.selectionEnd, n.selectionDirection]), before);
            assert.equal(await dense.evaluate(n => n === window.chooserRetainedInput), true);
            steps.push('unchanged chooser preserves dense native value, selection and identity');
        };
        const submit = async expected => {
            assert.deepEqual(await formData(), expected);
            const pending = page.waitForEvent('popup', { timeout: 10000 });
            await activate(button('Submit time')); const receipt = await pending;
            await receipt.waitForLoadState('domcontentloaded');
            assert.deepEqual([...new URL(receipt.url()).searchParams], expected); receipts.push({ method: 'GET', values: expected }); await receipt.close();
        };
        const blocked = async () => {
            await page.evaluate(() => { window.chooserEvents.length = 0; });
            const pages = context.pages().length;
            await activate(button('Submit time'));
            const events = await page.evaluate(() => window.chooserEvents);
            assert.ok(events.some(e => e.type === 'invalid' && e.id === 'dense-time'), JSON.stringify(events));
            assert.ok(!events.some(e => e.type === 'submit'), JSON.stringify(events));
            assert.equal(context.pages().length, pages);
            await expect(dense).toBeFocused();
            const controls = await form.evaluate(form => [...form.elements].filter(n => n.localName === 'input').map(n => ({
                id: n.id, name: n.name, value: n.value, willValidate: n.willValidate, valid: n.validity.valid,
                visible: n.checkVisibility(), dialogOpen: n.closest('dialog')?.open ?? null,
            })));
            assert.equal(controls.length, ownershipCandidate ? 1 : 2);
            states.push({ label: 'native submission blocked', events, controls });
            if (states.filter(s => s.label === 'native submission blocked').length === 1) {
                await page.screenshot({ path: resolve(output, `${profileIndex}-${kind}-invalid.png`), fullPage: true });
            }
        };
        const denseGeometry = () => page.locator('[data-cem-density=super-compact] :is(input,button,[role=option])').evaluateAll(nodes => nodes.map(n => {
            const r = n.getBoundingClientRect(), s = getComputedStyle(n); return { tag: n.localName, name: n.getAttribute('aria-label') ?? n.textContent, width: r.width, height: r.height,
                zone: s.getPropertyValue('--cem-coupling-zone-min').trim(), row: s.getPropertyValue('--cem-list-row-height').trim() };
        }));
        try {
            await context.route('**/selection-chooser.html*', async route => {
                if (new URL(route.request().url()).searchParams.has('chooser-case')) return route.continue();
                assert.equal(route.request().method(), 'GET');
                await route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Submission receipt</title>' });
            });
            await page.goto(`http://127.0.0.1:${server.address().port}/${sourcePath}?chooser-case=${kind}`);
            await expect(button('Choose time with larger controls')).toBeVisible({ timeout: 60000 });
            await page.evaluate(theme => { document.body.dataset.theme = `cem-theme-${theme}`; }, profile.theme);
            if (profile.textSpacing) await page.evaluate(installTextSpacing);
            await settle(); if (profile.textSpacing) assertSpacing(await page.evaluate(spacingSamples));
            result.theme = await page.evaluate(() => ({ name: document.body.dataset.theme, scheme: getComputedStyle(document.body).colorScheme,
                forced: matchMedia('(forced-colors: active)').matches, coarse: matchMedia('(pointer: coarse)').matches, touchPoints: navigator.maxTouchPoints }));
            assert.equal(result.theme.name, `cem-theme-${profile.theme}`); assert.equal(result.theme.forced, profile.forcedColors === 'active');
            assert.equal(result.theme.coarse, profile.hasTouch);
            if (profile.forcedColors === 'none') assert.equal(result.theme.scheme, profile.theme === 'dark' ? 'dark' : 'light');
            await page.evaluate(() => {
                window.chooserEvents = [];
                const owner = document.querySelector('section[aria-label="Time selection"]');
                for (const type of ['input', 'change', 'invalid', 'submit', 'pointerdown', 'click']) owner.addEventListener(type, event => {
                    window.chooserEvents.push({ type, id: event.target.id, value: event.target.value,
                        option: event.target.closest?.('[role=option]')?.dataset.value, pointerType: event.pointerType, trusted: event.isTrusted });
                }, true);
            });
            const baseline = await denseGeometry();
            result.initialDenseGeometry = baseline;
            result.initialCompositionGeometry = await page.locator('section[aria-label="Time selection"] :is(input,button)').evaluateAll(nodes => nodes.filter(n => n.checkVisibility()).map(n => ({
                tag: n.localName, id: n.id, name: n.getAttribute('aria-label') ?? n.textContent, rect: n.getBoundingClientRect().toJSON(),
            })));
            if (ownershipCandidate) {
                const reference = baselines.find(s => s.kind === kind && s.profileIndex === profileIndex);
                assert.ok(reference, 'Original profile missing');
                assert.deepEqual(baseline, reference.initialDenseGeometry);
                assert.deepEqual(result.initialCompositionGeometry, reference.initialCompositionGeometry, 'Form ownership candidate changed visible layout');
                assert.equal(await alternate.evaluate(n => n.form), null);
            }
            assert.ok(baseline.every(n => n.zone === '0px'));
            await values('09:00'); const initial = await read('initial');
            assert.equal(initial[0].zone, '0px'); assert.equal(initial[1].zone, '3rem');
            await retain();
            if (kind === 'readonly' || kind === 'disabled') {
                assert.ok(initial.every(n => !n.willValidate && n[kind === 'readonly' ? 'readonly' : 'disabled']));
                for (const route of ['dense', 'larger']) {
                    if (route === 'larger') await open();
                    const input = route === 'dense' ? dense : alternate, toggle = button(`Show ${route} times`);
                    if (kind === 'readonly') {
                        await activate(input); await page.keyboard.press('Control+a'); await page.keyboard.type('10:00');
                        await page.keyboard.press('ArrowDown'); await activate(toggle);
                    } else {
                        await expect(input).toBeDisabled(); await expect(toggle).toBeDisabled();
                        for (const target of [input, toggle]) {
                            await target.scrollIntoViewIfNeeded(); const rect = await target.boundingBox();
                            await page[profile.hasTouch ? 'touchscreen' : 'mouse'][profile.hasTouch ? 'tap' : 'click'](rect.x + rect.width / 2, rect.y + rect.height / 2);
                        }
                    }
                    await values('09:00'); await expect(input).toHaveAttribute('aria-expanded', 'false');
                    if (route === 'larger') await close();
                }
                assert.ok(!(await page.evaluate(() => window.chooserEvents)).some(e => ['input', 'change'].includes(e.type)));
                await submit(kind === 'disabled' ? [] : [['meeting', '09:00']]);
                steps.push('both locked routes reject editing/picker activation; native successful-control submission verified');
            } else if (kind === 'drafts' || kind === 'pattern') {
                const drafts = kind === 'drafts' ? ['9:', 'not a time', '25:00', '08:59', '10:01', ''] : ['10:00'];
                for (const draft of drafts) {
                    await edit(dense, draft); const state = await read(`draft ${JSON.stringify(draft)}`);
                    assert.ok(state.every(n => !n.valid));
                    assert.ok(state.every(n => kind === 'pattern' ? n.patternMismatch && !n.customError : draft === '' ? n.valueMissing : n.customError));
                    await retain(); await blocked(); await values(draft);
                }
                await open(); await edit(alternate, kind === 'drafts' ? '9:' : '10:00'); await close();
                await values(kind === 'drafts' ? '9:' : '10:00'); await blocked();
                await activate(button('Reset time')); await values('09:00');
                assert.ok((await read('native reset')).every(n => n.valid));
                await open(); await edit(alternate, '09:15'); await close();
                assert.ok((await read('valid off-interval draft')).every(n => n.valid));
                await submit([['meeting', '09:15']]);
                steps.push('invalid drafts retain exact text, block native submission, reset and recover through alternate editing');
            } else {
                for (const route of ['dense', 'larger']) {
                    if (route === 'larger') await open();
                    const input = route === 'dense' ? dense : alternate;
                    await activate(button(`Show ${route} times`));
                    const popup = page.locator(`#${await input.getAttribute('aria-controls')}`);
                    await expect(popup).toBeVisible();
                    const options = await popup.getByRole('option').evaluateAll(nodes => nodes.map(n => [n.dataset.value, n.textContent, n.getAttribute('aria-disabled')]));
                    assert.deepEqual(options, [['09:00','Start','false'],['09:15','Quarter past','false'],['09:30','Unavailable time','true'],['10:00','Final time','false'],['10:30','Outside bounds','true']]);
                    const before = await input.inputValue();
                    for (const name of ['Unavailable time', 'Outside bounds']) {
                        if (!(await popup.isVisible())) await activate(button(`Show ${route} times`));
                        const option = popup.getByRole('option', { name, exact: true });
                        await option.scrollIntoViewIfNeeded(); const rect = await option.boundingBox();
                        const point = [rect.x + rect.width / 2, rect.y + rect.height / 2];
                        const hit = await page.evaluate(([x,y]) => document.elementFromPoint(x,y)?.closest('[role=option]')?.dataset.value, point);
                        assert.equal(hit, await option.getAttribute('data-value'));
                        await page.evaluate(() => { window.chooserEvents.length = 0; });
                        const pages = context.pages().length;
                        await page[profile.hasTouch ? 'touchscreen' : 'mouse'][profile.hasTouch ? 'tap' : 'click'](...point); await settle();
                        await values(before);
                        const events = await page.evaluate(() => window.chooserEvents);
                        assert.ok(events.some(e => e.type === 'pointerdown' && e.option === hit && e.trusted && e.pointerType === (profile.hasTouch ? 'touch' : 'mouse')));
                        assert.ok(!events.some(e => ['input','change','submit'].includes(e.type)));
                        assert.equal(context.pages().length, pages);
                        states.push({ label: `disabled option ${route} ${name}`, hit, events, popupOpen: await popup.isVisible() });
                    }
                    if (!(await popup.isVisible())) await activate(button(`Show ${route} times`));
                    await activate(popup.getByRole('option', { name: 'Quarter past', exact: true })); await values('09:15');
                    await activate(button(`Show ${route} times`));
                    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); await settle(); await values('10:00');
                    if (route === 'larger') await close();
                }
                await edit(dense, '09:30'); assert.ok((await read('typed disabled-choice value')).every(n => n.valid));
                await page.keyboard.press('Escape'); await submit([['meeting','09:30']]);
                await edit(dense, '09:45'); assert.ok((await read('typed unlisted value')).every(n => n.valid));
                await page.keyboard.press('Escape'); await submit([['meeting','09:45']]);
                await edit(dense, ''); assert.ok((await read('optional empty')).every(n => n.valid));
                await page.keyboard.press('Escape'); await submit([['meeting','']]);
                steps.push('custom labels/values, disabled and bounded choices, keyboard skip, free typed values and optional empty submission');
            }
            await activate(button('Reset time')); await values('09:00'); await settle();
            assert.deepEqual(await denseGeometry(), baseline, 'dense target dimensions changed');
            assert.deepEqual(errors, []);
            await page.screenshot({ path: resolve(output, `${profileIndex}-${kind}.png`), fullPage: true });
            result.validationFocusWarnings = consoleMessages.filter(m => /invalid form control.*not focusable/i.test(m.text)).length;
            if (ownershipCandidate) assert.equal(result.validationFocusWarnings, 0);
            observations.push({ ...result, outcome: result.validationFocusWarnings ? 'assertions-passed-with-validation-finding' : 'passed' });
            await writeFile(resolve(output, 'observations.json'), JSON.stringify(observations, null, 2));
            console.log(`${browserName} profile=${profileIndex} ${kind}: passed`);
        } catch (error) {
            await writeFile(resolve(output, 'failure.json'), JSON.stringify({ ...result, outcome: 'failed', error: String(error.stack), html: await page.content(),
                diagnostics: await page.evaluate(() => [...document.querySelectorAll('template[data-cem-island=instance]')].map(n => ({ tag: n.parentElement.localName, errors: window.cemPlaygroundRuntime.diagnosticsFor(n.parentElement) })).filter(n => n.errors.length)) }, null, 2));
            await page.screenshot({ path: resolve(output, 'failure.png'), fullPage: true }); throw error;
        } finally { await context.close(); }
    }
} finally {
    await browser.close(); await new Promise(done => server.close(done));
}
