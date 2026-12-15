import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { chromium, firefox, expect } from 'playwright/test';
import { measureTargetSpacing } from './target-spacing-measurement.mjs';
import { measureTextReflow } from './text-reflow-measurement.mjs';
import { installTextSpacing, spacingSamples, assertSpacing } from './text-spacing-interactions.mjs';

const root = resolve(import.meta.dirname, '../..');
const [output, engine, mode = 'light'] = process.argv.slice(2);
assert.ok(output && ['chromium', 'firefox'].includes(engine) && ['light', 'matrix', 'text'].includes(mode));
// Keep each page's complete theme sequence together when splitting long runs.
const widthFilter = process.argv.find(arg => arg.startsWith('--width='))?.slice('--width='.length);
const pointerFilter = process.argv.find(arg => arg.startsWith('--pointer='))?.slice('--pointer='.length);
const widths = mode === 'matrix' ? [320, 1280] : [320];
const pointers = mode === 'light' ? ['fine'] : ['fine', 'coarse'];
assert.ok(widthFilter === undefined || widths.includes(Number(widthFilter)));
assert.ok(pointerFilter === undefined || pointers.includes(pointerFilter));
await mkdir(output);
const original = new Map();
for (const name of ['cem-fieldset', 'cem-fieldset-gallery']) {
    const path = 'packages/cem-components/playgrounds/' + name + '.html';
    original.set(resolve(root, path), execFileSync('git', ['show', 'dd0970ba:' + path], { cwd: root }));
    await writeFile(resolve(output, name + '.html'), await readFile(resolve(root, path)));
}
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.json': 'application/json' };
const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const path = resolve(root, '.' + url.pathname);
    if (!path.startsWith(root + '/')) { response.writeHead(403).end(); return; }
    // Observe the actual same-page GET without replacing the current form.
    if (url.searchParams.has('channel')) { response.writeHead(204).end(); return; }
    try {
        const body = url.searchParams.has('baseline') && original.has(path) ? original.get(path) : await readFile(path);
        response.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end(); }
});
const save = (name, data) => writeFile(resolve(output, name + '.json'), JSON.stringify(data, null, 2) + '\n');
const themes = mode === 'matrix' ? ['light', 'dark', 'contrast-light', 'contrast-dark', 'projector', 'native'] : ['light'];
const results = [];
const browser = await ({ chromium, firefox })[engine].launch();
try {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    for (const width of widths) for (const pointer of pointers) {
        if (widthFilter && width !== Number(widthFilter) || pointerFilter && pointer !== pointerFilter) continue;
        const hasTouch = pointer === 'coarse';
        for (const gallery of [false, true]) {
            const fixture = gallery ? 'cem-fieldset-gallery' : 'cem-fieldset';
            const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch });
            page.setDefaultTimeout(10000);
            const url = 'http://127.0.0.1:' + server.address().port + '/packages/cem-components/playgrounds/' + fixture + '.html';
            const errors = [];
            page.on('pageerror', e => errors.push(e.message));
            const scope = page.locator(gallery ? 'cem-demo-element[legend="Native form ownership"] [slot=demo]' : 'main');
            const group = scope.locator('cem-fieldset:has(cem-text-field[name=email])');
            const dense = group.getByRole('combobox', { name: 'Channel', exact: true });
            const content = page.locator('cem-gallery-page > [part=content]');
            const settle = async () => page.evaluate(async () => {
                for (const island of document.querySelectorAll('template[data-cem-island=instance]'))
                    await window.cemPlaygroundRuntime.whenRenderSettled(island.parentElement);
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
            });
            const activate = async target => {
                await target.scrollIntoViewIfNeeded();
                await target[hasTouch ? 'tap' : 'click']();
                await settle();
            };
            const load = async link => {
                await page.goto(link);
                await expect(dense).toBeVisible({ timeout: 45000 });
                await page.waitForLoadState('networkidle');
                await content.evaluate(node => { node.dataset.cemDensity = 'super-compact'; node.dataset.theme = 'cem-theme-light'; });
                if (mode === 'text') await page.evaluate(installTextSpacing);
                await settle();
            };
            const dimensions = () => group.evaluate(node =>
                [...node.querySelectorAll('cem-text-field input, cem-select[name=channel] [role=combobox], cem-action button')].map(n => {
                    const box = n.getBoundingClientRect();
                    return [n.localName, box.width, box.height, getComputedStyle(n).getPropertyValue('--cem-coupling-zone-min').trim()];
                }));
            let result = { fixture, engine, width, hasTouch, mode };
            try {
                await load(url + '?baseline');
                const before = await dimensions();
                assert.equal(before.length, 3);
                await load(url);
                result.before = before;
                result.after = await dimensions();
                assert.equal(result.after.length, before.length);
                // Firefox reports fractional layout coordinates with tiny differences at different scroll offsets.
                for (const [i, [tag, width, height, zone]] of before.entries()) {
                    const actual = result.after[i];
                    assert.deepEqual([actual[0], actual[3]], [tag, zone]);
                    assert.ok(Math.abs(actual[1] - width) < 0.001 && Math.abs(actual[2] - height) < 0.001);
                }
                const comparison = result;
                for (const theme of themes) for (const colorScheme of theme === 'native' ? ['light', 'dark'] : [theme.includes('dark') ? 'dark' : 'light']) {
                    result = { ...comparison, theme, colorScheme, version: browser.version(), states: [] };
                    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
                    await content.evaluate((node, theme) => { node.dataset.theme = 'cem-theme-' + theme; }, theme);
                    await settle();
                    await verify({ page, group, scope, dense, gallery, result, activate, settle });
                    assert.deepEqual(errors, []);
                    results.push(result);
                    await save('observations', results);
                    console.log(engine, fixture, width, hasTouch, theme, colorScheme);
                }
            } catch (error) {
                await save('failure', { ...result, errors, error: error.stack, html: await group.first().evaluate(n => n.outerHTML).catch(() => '') });
                throw error;
            } finally { await page.close(); }
        }
    }
} finally { await browser.close(); server.close(); }

async function verify({ page, group, scope, dense, gallery, result, activate, settle }) {
    const input = group.locator('cem-text-field[name=email] input');
    const trigger = group.getByRole('button', { name: 'Larger channel choices' });
    const dialog = group.getByRole('dialog', { name: 'Choose a channel' });
    const option = name => group.getByRole('option', { name, exact: true });
    const sample = async (names, popupId = null) => {
        const data = await page.evaluate(measureTargetSpacing, { fixture: result.fixture, allContent: true, popupId });
        assert.equal(data.media['pointer: coarse'], result.hasTouch);
        assert.ok(data.pageWidth <= result.width + 1);
        const targets = data.targets.filter(t => names.includes(t.name) && t.densityBoundary === 'normal');
        assert.deepEqual(targets.map(t => t.name), names);
        for (const t of targets) {
            assert.equal(t.zone, '3rem');
            assert.equal(t.guard, '0.5rem');
            assert.ok(t.sizeCandidate);
        }
        return targets;
    };
    const layout = async () => {
        const evidence = await page.evaluate(measureTextReflow, { fixture: result.fixture, mode: result.mode });
        assert.ok(evidence.pageWidth <= result.width + 1);
        assert.equal(evidence.textEdgeCount, 0, JSON.stringify(evidence.textEdges));
        assert.equal(evidence.clippedTextCount, 0, JSON.stringify(evidence.clippedText));
        return evidence;
    };
    const check = async (label, channel, email, edit = null) => {
        await settle();
        const state = await group.evaluate(host => {
            const { editor, controls, events } = window.channelProbe;
            const runtime = window.cemPlaygroundRuntime;
            return {
                retained: host.querySelector('cem-text-field input') === editor && controls.every(c => host.contains(c)),
                values: controls.map(c => c.value), email: editor.value, range: [editor.selectionStart, editor.selectionEnd],
                entries: controls[0].form ? [...new FormData(controls[0].form)] : null,
                events: events.splice(0), diagnostics: [host, ...controls, host.closest('cem-element')].filter(Boolean)
                    .flatMap(c => runtime.hasDeclarationFor(c) ? runtime.diagnosticsFor(c).map(d => d.code) : []),
            };
        });
        result.states.push({ label, ...state });
        assert.equal(state.retained, true);
        assert.deepEqual(state.values, [channel, channel], label);
        assert.equal(state.email, email);
        assert.deepEqual(state.entries, gallery ? [['email', email], ['channel', channel]] : null);
        assert.deepEqual(state.events, edit === null ? [] : [[edit, 'input', channel], [edit, 'change', channel]]);
        assert.deepEqual(state.diagnostics, []);
        return state;
    };
    await group.evaluate(host => {
        const controls = [...host.querySelectorAll('cem-select')];
        if (controls.length !== 2 || controls[1].hasAttribute('name')) throw new Error('Expected one named Channel control and one unnamed peer');
        const events = [];
        window.channelProbe = { editor: host.querySelector('cem-text-field input'), controls, events };
        for (const type of ['input', 'change']) host.addEventListener(type, e => {
            if (controls.includes(e.target)) events.push([controls.indexOf(e.target), type, e.target.value]);
        });
    });
    const original = 'reader@example.test', edited = 'new-' + original;
    await check('initial', 'email', original);
    result.launcher = await sample(['Larger channel choices']);
    if (result.mode === 'text') result.closedLayout = await layout();
    await input.focus();
    await page.keyboard.press('Home');
    await page.keyboard.type('new-');
    await page.keyboard.press('Shift+Home');
    const selection = (await check('edit', 'email', edited)).range;
    assert.deepEqual(selection, [0, 4]);
    await activate(dense);
    const popup = await dense.getAttribute('aria-controls');
    const rows = (await page.evaluate(measureTargetSpacing, { fixture: result.fixture, allContent: true, popupId: popup })).targets;
    result.dense = rows;
    assert.deepEqual(rows.map(t => t.name), ['Email', 'Post']);
    assert.ok(rows.every(t => t.zone === '0px' && t.densityBoundary === 'super-compact'));
    await activate(option('Post'));
    await check('dense Post', 'post', edited, 0);
    const open = async () => {
        await activate(trigger);
        await expect(dialog).toBeVisible();
        assert.ok(await dialog.evaluate(node => node.matches(':modal') && node.contains(document.activeElement)));
    };
    const close = async done => {
        if (done) await activate(dialog.getByRole('button', { name: 'Done' }));
        else await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
    };
    await open();
    await expect(option('Post')).toHaveAttribute('aria-selected', 'true');
    result.large = await sample(['Email', 'Post', 'Done'], await dialog.getAttribute('id'));
    if (result.mode === 'text') {
        assertSpacing(await page.evaluate(spacingSamples));
        result.openLayout = await layout();
    }
    if (!result.hasTouch && result.width === 320 && result.theme === 'light')
        await page.screenshot({ path: resolve(output, result.fixture + '.png') });
    await activate(option('Email'));
    await check('larger Email', 'email', edited, 1);
    await close(true);
    await open();
    await activate(option('Post'));
    await close(false);
    const after = await check('larger Post, Escape', 'post', edited, 1);
    assert.deepEqual(after.range, selection);
    await input.focus();
    await page.keyboard.press('Control+z');
    await check('native undo', 'post', original);
    if (gallery) {
        const form = scope.locator('form');
        const reset = scope.getByRole('button', { name: 'Reset contact' });
        await input.focus();
        await page.keyboard.press('Home');
        await page.keyboard.type('new-');
        await check('before submit', 'post', edited);
        const pending = page.waitForRequest(request => request.isNavigationRequest() && request.url().includes('channel='));
        await activate(scope.getByRole('button', { name: 'Save contact' }));
        const request = await pending;
        assert.equal(request.method(), 'GET');
        result.submission = [...new URL(request.url()).searchParams];
        assert.deepEqual(result.submission, [['email', edited], ['channel', 'post']]);
        await form.evaluate(node => node.addEventListener('reset', e => e.preventDefault(), { once: true }));
        await activate(reset);
        await check('canceled reset', 'post', edited);
        await activate(reset);
    } else {
        const disabled = page.getByRole('group', { name: 'Disabled presence', exact: true });
        await activate(disabled.getByRole('radio', { name: 'present', exact: true }));
        await expect(input).toBeDisabled();
        await expect(trigger).toBeDisabled();
        await expect(dense).toBeDisabled();
        await activate(disabled.getByRole('radio', { name: 'absent', exact: true }));
        await check('re-enabled', 'post', original);
        await activate(dense);
        await activate(option('Email'));
    }
    await check('restored', 'email', original, gallery ? null : 0);
}
