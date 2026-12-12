import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium, firefox } from 'playwright';

// Diagnostic: records failures as evidence; never converts them into acceptance passes.
const root = resolve(import.meta.dirname, '../..');
const output = resolve(process.argv[2]);
await mkdir(output); // Refuse to replace retained reports.
const retainedPath = 'dist/reports/index-review-fragments-composed-storage-capture-firefox/failure.json';
const hash = async () => createHash('sha256').update(await readFile(resolve(root, retainedPath))).digest('hex');
const retainedHash = await hash();
const baseline = '14769dfc^';
let composition = 'current';
const mime = { '.html': 'text/html', '.xhtml': 'application/xhtml+xml', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
    const path = resolve(root, '.' + new URL(req.url, 'http://localhost').pathname);
    if (!path.startsWith(root + '/')) return res.writeHead(403).end();
    if (req.url === '/storage-empty.html') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Storage peer</title>');
    try {
        const relative = path.slice(root.length + 1);
        const historical = composition === 'prior' && ['cem-gallery-page.xhtml', 'cem-gallery-nav.xhtml'].some(name => relative === `packages/cem-components/playgrounds/${name}`);
        const body = historical ? execFileSync('git', ['show', `${baseline}:${relative}`], { cwd: root }) : await readFile(path);
        res.writeHead(200, { 'content-type': mime[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const rows = [];
const snapshot = page => page.evaluate(() => ({
    stored: localStorage.getItem('cem-playground-theme'),
    page: document.querySelector('cem-gallery-page')?.getAttribute('data-theme'),
    switch: document.querySelector('cem-gallery-page cem-theme-switch')?.getAttribute('value'),
    methods: ['setItem', 'removeItem', 'clear'].map(name => ({ name,
        matchesPrototype: localStorage[name] === Storage.prototype[name],
        own: Object.hasOwn(localStorage, name), storedMethod: localStorage.getItem(name) })),
    events: window.storageProbeEvents,
}));
const observe = async page => {
    await page.evaluate(async () => {
        for (let round = 0; round < 3; round++) {
            await Promise.all([...document.querySelectorAll('template[data-cem-island="instance"]')].map(node => window.cemPlaygroundRuntime.whenRenderSettled(node.parentElement)));
            await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        }
    });
    // Bounded observation window, not a replacement for the retained 30s failure.
    await page.waitForTimeout(1500);
    return snapshot(page);
};
try {
    for (const [engine, driver] of Object.entries({ chromium, firefox })) {
        const browser = await driver.launch();
        try {
            if (process.argv.includes('--primitive-only')) {
                const context = await browser.newContext();
                const page = await context.newPage(); await page.goto(`${origin}/storage-empty.html`);
                const primitive = await page.evaluate(() => {
                    const storage = localStorage, original = storage.setItem;
                    let calls = 0;
                    const wrapper = function(key, value) { original.call(storage, key, value); calls++; };
                    storage.setItem = wrapper;
                    storage.setItem('probe', 'assigned');
                    const assigned = { installed: storage.setItem === wrapper, calls, storedMethod: storage.getItem('setItem'), value: storage.getItem('probe') };
                    let defineError = null;
                    try { Object.defineProperty(storage, 'setItem', { configurable: true, writable: true, value: wrapper }); }
                    catch (error) { defineError = String(error); }
                    storage.setItem('probe', 'defined');
                    const defined = { installed: storage.setItem === wrapper, calls, storedMethod: storage.getItem('setItem'), value: storage.getItem('probe'), defineError };
                    const prototypeOriginal = Storage.prototype.setItem;
                    let localCalls = 0;
                    let prototype;
                    try {
                        Storage.prototype.setItem = function(key, value) {
                            const result = prototypeOriginal.call(this, key, value);
                            if (this === storage) localCalls++;
                            return result;
                        };
                        // Firefox retained its native instance method; Chromium's own wrapper
                        // is removed so this isolates prototype behavior in both engines.
                        if (Object.hasOwn(storage, 'setItem')) delete storage.setItem;
                        storage.setItem('probe', 'prototype');
                        sessionStorage.setItem('probe', 'session');
                        let invalidReceiverThrows = false;
                        try { Storage.prototype.setItem.call({}, 'probe', 'invalid'); }
                        catch { invalidReceiverThrows = true; }
                        prototype = { localCalls, value: storage.getItem('probe'), sessionValue: sessionStorage.getItem('probe'), invalidReceiverThrows };
                    } finally { Storage.prototype.setItem = prototypeOriginal; }
                    return { assigned, defined, prototype };
                });
                rows.push({ engine, version: browser.version(), primitive });
                console.log(JSON.stringify(rows.at(-1))); await context.close();
            }
            for (composition of process.argv.includes('--primitive-only') ? [] : ['current', 'prior']) {
                const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
                await context.route(/^https?:\/\/(?!127\.0\.0\.1:)/, route => route.abort());
                await context.addInitScript(() => {
                    window.storageProbeEvents = [];
                    for (const type of ['storage', 'cem-local-storage']) addEventListener(type, event => {
                        window.storageProbeEvents.push({ type, key: event.key ?? event.detail?.key, value: event.newValue ?? event.detail?.value });
                    });
                });
                const page = await context.newPage(), errors = [];
                page.on('pageerror', error => errors.push(String(error)));
                const row = { engine, version: browser.version(), composition, errors }; rows.push(row);
                await page.goto(`${origin}/packages/cem-components/playgrounds/index.html`);
                await page.locator('main a').first().waitFor();
                await page.waitForLoadState('networkidle');
                row.initial = await observe(page);
                await page.evaluate(() => localStorage.setItem('cem-playground-theme', 'cem-theme-dark'));
                row.samePage = await observe(page);
                const peer = await context.newPage(); await peer.goto(`${origin}/storage-empty.html`);
                await peer.evaluate(() => localStorage.setItem('cem-playground-theme', 'cem-theme-contrast-dark'));
                await page.waitForFunction(() => document.querySelector('cem-gallery-page')?.getAttribute('data-theme') === 'cem-theme-contrast-dark');
                row.crossTab = await observe(page);
                await peer.close(); await page.bringToFront();
                await page.locator('cem-gallery-page cem-theme-switch [part=trigger] > button').click();
                await page.locator('cem-gallery-page cem-theme-switch [value="cem-theme-light"] > button').click();
                await page.waitForFunction(() => document.querySelector('cem-gallery-page')?.getAttribute('data-theme') === 'cem-theme-light');
                row.nativeMenu = await observe(page);
                assert.equal(row.samePage.stored, 'cem-theme-dark');
                if (process.argv.includes('--expect-publication')) {
                    assert.equal(row.samePage.page, 'cem-theme-dark');
                    assert.equal(row.samePage.switch, 'cem-theme-dark');
                    assert.ok(row.initial.methods.every(method => method.storedMethod === null));
                }
                assert.equal(row.crossTab.switch, 'cem-theme-contrast-dark');
                assert.equal(row.nativeMenu.stored, 'cem-theme-light');
                assert.equal(row.nativeMenu.switch, 'cem-theme-light');
                console.log(JSON.stringify({ engine, composition, samePage: row.samePage.page, crossTab: row.crossTab.page, nativeMenu: row.nativeMenu.page, methods: row.initial.methods }));
                await context.close();
            }
        } finally { await browser.close(); }
    }
} finally {
    assert.equal(await hash(), retainedHash);
    await writeFile(resolve(output, 'observations.json'), JSON.stringify({ baseline, retainedPath, retainedHash, rows }, null, 2) + '\n');
    server.close();
}
