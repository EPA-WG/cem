import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';

// Check possible alternatives on the original pages, without injecting any new controls.
const root = resolve(import.meta.dirname, '../..');
const [output, engine] = process.argv.slice(2);
assert.ok(output && ['chromium', 'firefox'].includes(engine));
await mkdir(output);
const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
const labelsOnly = process.argv.includes('--labels');
const pages = labelsOnly ? ['cem-select'] : ['cem-select', 'cem-timepicker', 'cem-timepicker-gallery'];
const documents = new Map(pages.map(fixture => {
    const path = 'packages/cem-components/playgrounds/' + fixture + '.html';
    return [resolve(root, path), execFileSync('git', ['show', revision + ':' + path], { cwd: root })];
}));
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const file = resolve(root, '.' + new URL(request.url, 'http://localhost').pathname);
    if (!file.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    try {
        const body = documents.get(file) ?? await readFile(file);
        response.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
});
const save = (name, data) => writeFile(resolve(output, name + '.json'), JSON.stringify(data, null, 2) + '\n');
const results = [];
const browser = await ({ chromium, firefox })[engine].launch();
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    for (const width of [320, 1280]) for (const hasTouch of [false, true]) for (const fixture of pages) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch, colorScheme: 'light' });
        const result = { revision, engine, version: browser.version(), width, hasTouch, fixture, states: [], errors: [] };
        page.on('pageerror', error => result.errors.push(error.message));
        const settle = async () => page.evaluate(async () => {
            for (const island of document.querySelectorAll('template[data-cem-island=instance]'))
                await window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement);
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        });
        const activate = async node => {
            await node.scrollIntoViewIfNeeded();
            await node[hasTouch ? 'tap' : 'click']();
            await settle();
        };
        const type = async (input, value) => {
            await activate(input);
            await expect(input).toBeFocused();
            await page.keyboard.press('Control+a');
            await page.keyboard.type(value);
            await page.keyboard.press('Tab');
            await settle();
        };
        const measure = async () => {
            const sample = await page.evaluate(measureTargetSpacing, { fixture, allContent: true });
            assert.equal(sample.media['pointer: coarse'], hasTouch);
            assert.equal(sample.rootFontSize, '16px');
            return sample.targets;
        };
        try {
            await page.goto('http://127.0.0.1:' + server.address().port + '/packages/cem-components/playgrounds/' + fixture + '.html');
            const root = page.locator('cem-gallery-page > [part=content]');
            await root.locator('main form, #forms [slot=demo] form').first().waitFor();
            await page.waitForLoadState('networkidle');
            await root.evaluate(n => { n.dataset.theme = 'cem-theme-light'; n.dataset.cemDensity = 'super-compact'; });
            await settle();
            if (fixture === 'cem-select') await selectRoutes({ page, root, result, activate, settle, type, measure });
            else await timeRoutes({ page, result, activate, type, measure });
            assert.deepEqual(result.errors, []);
            results.push(result);
            await save('observations', results);
            console.log(engine, fixture, width, hasTouch, result.states.length);
        } catch (error) {
            await save('failure', { ...result, error: error.stack, text: await page.locator('body').innerText() });
            throw error;
        } finally { await page.close(); }
    }
} finally { await browser.close(); server.close(); }

async function selectRoutes({ page, root, result, activate, settle, type, measure }) {
    const select = page.locator('#select-preview');
    const status = page.locator('#select-committed');
    const radio = name => page.getByRole('radio', { name, exact: true });
    const target = name => labelsOnly ? radio(name).locator('xpath=ancestor::label') : radio(name);
    await select.evaluate(node => {
        window.commits = [];
        for (const type of ['input', 'change']) node.addEventListener(type, event => {
            if (event.target === node) window.commits.push([type, node.value]);
        });
    });
    const record = async (step, expected) => {
        const state = await select.evaluate(node => ({
            value: node.value, entries: [...new FormData(node.form)], events: window.commits.splice(0),
        }));
        const observation = { step, ...state, status: await status.innerText() };
        assert.equal(state.value, expected);
        assert.deepEqual(state.entries, [['person', expected]]);
        return observation;
    };
    if (!labelsOnly) {
        const editor = page.getByRole('textbox', { name: 'Value', exact: true });
        const initial = await record('initial', 'ada');
        result.editor = [initial];
        for (const value of ['grace', 'ada']) {
            await type(editor, value);
            const edit = await record('edit Value', value);
            result.editor.push(edit);
            assert.deepEqual(edit.events, []);
            assert.equal(edit.status, initial.status);
        }
    }

    // Sample both the native circles and their associated labels. The wider
    // theme run activates label centers and checks the actual pointer target.
    const themes = labelsOnly ? ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'] : ['light'];
    const hit = async name => {
        const control = target(name);
        await control.evaluate(node => {
            window.radioHit = null;
            node.addEventListener('pointerdown', e => {
                window.radioHit = { trusted: e.isTrusted, input: e.target.matches('input'), pointer: e.pointerType };
            }, { once: true });
        });
        await activate(control);
        assert.deepEqual(await page.evaluate(() => window.radioHit),
            { trusted: true, input: !labelsOnly, pointer: result.hasTouch ? 'touch' : 'mouse' });
    };
    for (const theme of themes) {
        for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
            await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
            await root.evaluate((node, name) => { node.dataset.theme = 'cem-theme-' + name; }, theme);
            await settle();
            const threshold = (await measure()).filter(t => t.name === 'select-property-radio-threshold');
            await hit('Radios for up to seven choices');
            await expect(select.getByRole('radiogroup')).toBeVisible();
            await expect(radio('Grace Hopper')).toBeVisible();
            await expect(radio('Unavailable person')).toBeDisabled();
            const radios = (await measure()).filter(t => t.tag === 'cem-radio' && t.labels.some(l => /Ada Lovelace|Grace Hopper/.test(l)));
            const state = { theme, colorScheme, threshold, radios, edits: [] };
            result.states.push(state);
            assert.equal(threshold.length, 2);
            assert.equal(radios.length, 2);
            for (const t of [...threshold, ...radios]) {
                assert.equal(t.areas.length, 2);
                assert.equal(t.densityBoundary, 'super-compact');
                assert.deepEqual(t.spacingConflicts, []);
            }
            for (const [name, value] of [['Grace Hopper', 'grace'], ['Ada Lovelace', 'ada']]) {
                await hit(name);
                const edit = await record(name, value);
                state.edits.push(edit);
                assert.deepEqual(edit.events, [['input', value], ['change', value]]);
                assert.equal(edit.status, 'Last committed value: ' + value);
            }
            await hit('Off (dropdown)');
            await expect(select.getByRole('combobox')).toBeVisible();
            assert.deepEqual((await record('return to dropdown', 'ada')).events, []);
        }
    }
}

async function timeRoutes({ page, result, activate, type, measure }) {
    const gallery = result.fixture.endsWith('-gallery');
    const form = gallery ? page.locator('#forms [slot=demo] form') : page.locator('main form').first();
    const input = form.locator('cem-timepicker input[slot=input]');
    const toggle = form.locator('cem-timepicker button[slot=toggle]');
    const reset = form.getByRole('button', { name: gallery ? 'Reset' : 'Reset values', exact: true });
    const targets = (await measure()).filter(t => t.tag === 'cem-timepicker' && t.element === 'input'
        && t.name === 'Meeting time' && (!gallery || t.legend === 'Native form and reset'));
    assert.equal(targets.length, 1);
    result.editor = targets[0];
    assert.equal(result.editor.densityBoundary, 'super-compact');
    assert.deepEqual(result.editor.spacingConflicts, []);
    await input.evaluate(node => {
        window.edits = [];
        for (const type of ['input', 'change']) node.addEventListener(type, () => window.edits.push([type, node.value]));
    });
    const check = async (step, expected) => {
        const state = await input.evaluate(node => ({
            value: node.value, entries: [...new FormData(node.form)], valid: node.validity.valid, events: window.edits.splice(0),
        }));
        result.states.push({ step, ...state });
        assert.equal(state.value, expected);
        assert.equal(state.valid, true);
        assert.deepEqual(state.entries, [['meeting', expected]]);
        const changes = state.events.filter(([event]) => event === 'change');
        if (step === 'edit' || step === 'popup') assert.deepEqual(changes, [['change', expected]]);
        if (step === 'reset') assert.deepEqual(state.events, []);
    };
    await check('initial', '09:30');
    for (const value of ['09:00', '09:30', '10:00', '10:30', '11:00']) {
        for (const route of ['edit', 'popup']) {
            // Test the authored default as an actual change, as well as the
            // distinct native events when re-entering the current value.
            if (value === '09:30') {
                await type(input, value);
                await check('re-enter default', value);
                await type(input, '09:00');
                await check('prepare non-default', '09:00');
            }
            if (route === 'edit') await type(input, value);
            else {
                await activate(toggle);
                await activate(form.locator('[role=option][data-value="' + value + '"]'));
            }
            await check(route, value);
            await activate(reset);
            await check('reset', '09:30');
        }
    }
}
