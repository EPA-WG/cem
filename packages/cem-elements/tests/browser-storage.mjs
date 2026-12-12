import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { transpileModule, ModuleKind, ScriptTarget } from 'typescript';
import { chromium, firefox } from 'playwright';

const output = resolve(process.argv[2]);
await mkdir(output, { recursive: false }); // Every run retains its own failures.
const sourcePath = 'packages/cem-elements/src/lib/internal/runtime-support/browser-storage.ts';
const source = process.argv.includes('--baseline') ? execFileSync('git', ['show', `b703f67b:${sourcePath}`], { encoding: 'utf8' }) : await readFile(sourcePath, 'utf8');
const javascript = transpileModule(source, { compilerOptions: { module: ModuleKind.ESNext, target: ScriptTarget.ES2022 } }).outputText;
const server = createServer((req, res) => {
    if (req.url.startsWith('/storage.js')) res.writeHead(200, { 'content-type': 'text/javascript' }).end(javascript);
    else res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Storage regression</title>');
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`, rows = [];
try {
    for (const [engine, driver] of Object.entries({ chromium, firefox })) {
        const browser = await driver.launch();
        try {
            for (const scenario of ['publication', 'lifecycle', 'immutable', 'replacement', 'coercion', 'unavailable', 'partial-immutable', 'chained-host', 'host-keys', 'retained-receiver', 'native-failure', 'method-pins', 'cross-session', 'cross-document']) {
                const context = await browser.newContext();
                const page = await context.newPage(); await page.goto(origin);
                const row = { engine, version: browser.version(), scenario }; rows.push(row);
                try {
                    row.result = await page.evaluate(async scenario => {
                        const { pageLocalStorage, privateStorage } = await import('/storage.js');
                        const check = (condition, message) => { if (!condition) throw Error(message); };
                        const methods = ['setItem', 'removeItem', 'clear'];
                        const original = methods.map(name => Object.getOwnPropertyDescriptor(Storage.prototype, name));
                        const store = pageLocalStorage(window);
                        let calls = 0, events = 0;
                        addEventListener('cem-local-storage', () => events++);
                        if (scenario === 'unavailable') {
                            Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
                            let refused = false; try { pageLocalStorage(window); } catch (e) { refused = e.name === 'SecurityError'; }
                            check(refused, 'blocked storage must retain its native refusal');
                            return { refused };
                        }
                        if (scenario === 'immutable') Object.freeze(Storage.prototype);
                        if (scenario === 'partial-immutable') Object.defineProperty(Storage.prototype, 'removeItem', { writable: false, configurable: false });
                        if (scenario === 'host-keys') for (const name of methods) localStorage.setItem(name, `user-${name}`);
                        const beforePin = store.pinMethods();
                        const sessionPin = privateStorage(window, 'session', 'pin-test', () => true).pinMethods();
                        const off = store.subscribe('key', () => calls++);
                        if (scenario === 'publication') {
                            check(methods.every(name => !Object.hasOwn(localStorage, name) && localStorage.getItem(name) === null), 'no method-name pollution');
                            localStorage.setItem('key', 'one'); check(calls === 1, 'direct set publishes once');
                            localStorage.removeItem('key'); check(calls === 2, 'direct remove publishes once');
                            localStorage.clear(); check(calls === 3, 'direct clear publishes once');
                            store.setItem('key', 'two'); check(calls === 4, 'runtime set not duplicated');
                            store.removeItem('key'); check(calls === 5, 'runtime remove not duplicated');
                            sessionStorage.setItem('key', 'session'); sessionStorage.removeItem('key'); sessionStorage.clear();
                            check(calls === 5 && events === 5, 'session does not notify local readers');
                            let privateCalls = 0;
                            const privateStore = privateStorage(window, 'local', 'test', () => true);
                            const privateOff = privateStore.subscribe('key', () => privateCalls++);
                            privateStore.setItem('key', 'private'); privateStore.removeItem('key');
                            check(privateCalls === 2 && events === 5, 'private writes stay private'); privateOff();
                            off(); localStorage.setItem('key', 'after'); check(calls === 5 && events === 5, 'unsubscribe stops publication');
                            return { calls, events, privateCalls };
                        }
                        if (scenario === 'lifecycle') {
                            const installed = methods.map(name => Storage.prototype[name]);
                            const second = (await import('/storage.js?copy=2')).pageLocalStorage(window);
                            let secondCalls = 0; const secondOff = second.subscribe('key', () => secondCalls++);
                            check(methods.every((name, i) => Storage.prototype[name] === installed[i]), 'copies share wrappers');
                            second.setItem('key', 'two'); check(calls === 1 && secondCalls === 1 && events === 1, 'copies publish only once');
                            off(); off(); localStorage.setItem('key', 'three');
                            check(calls === 1 && secondCalls === 2, 'idempotent unsubscribe keeps other owner');
                            secondOff(); check(methods.every((name, i) => Storage.prototype[name] === original[i].value), 'last owner restores methods');
                            const again = store.subscribe('key', () => calls++); localStorage.setItem('key', 'four');
                            check(calls === 2, 'resubscribe works'); again();
                            return { calls, secondCalls, events };
                        }
                        if (scenario === 'immutable' || scenario === 'partial-immutable') {
                            check(methods.every((name, i) => Storage.prototype[name] === original[i].value), 'immutable methods untouched');
                            store.setItem('key', 'fallback'); store.removeItem('key'); check(calls === 2, 'runtime fallback survives refusal');
                            off(); return { calls };
                        }
                        if (scenario === 'method-pins') {
                            check(beforePin() && sessionPin(), 'own interception preserves backing method authority');
                            const activePin = store.pinMethods(); off();
                            check(activePin(), 'parking subscription preserves method authority');
                            const again = store.subscribe('key', () => calls++);
                            check(activePin(), 'resumed subscription preserves method authority');
                            Storage.prototype.setItem = function(...args) { return Reflect.apply(original[0].value, this, args); };
                            check(!activePin(), 'host method replacement invalidates pinned authority');
                            again(); return { before: true, parked: true, resumed: true, hostRefused: true };
                        }
                        if (scenario === 'native-failure') {
                            let refused = false;
                            try { localStorage.setItem('key', 'x'.repeat(12 * 1024 * 1024)); }
                            catch (error) { refused = error.name === 'QuotaExceededError'; }
                            check(refused && calls === 0 && events === 0 && localStorage.getItem('key') === null, 'failed native writes do not publish');
                            off(); return { refused, calls, events };
                        }
                        if (scenario === 'cross-session') {
                            const frame = document.createElement('iframe'); document.body.append(frame);
                            await new Promise((done, reject) => {
                                const timeout = setTimeout(() => reject(Error('Native session event missing')), 5000);
                                addEventListener('storage', event => { if (event.storageArea === sessionStorage && event.key === 'key') { clearTimeout(timeout); done(); } }, { once: true });
                                frame.contentWindow.sessionStorage.setItem('key', 'session-peer');
                            });
                            check(calls === 0 && events === 0, 'native session events do not invalidate local storage');
                            off(); return { calls, events };
                        }
                        if (scenario === 'host-keys') {
                            check(methods.every(name => localStorage.getItem(name) === `user-${name}`), 'existing user method-name keys retained');
                            localStorage.setItem('key', 'one'); check(calls === 1, 'host keys do not prevent publication');
                            off(); return { calls };
                        }
                        if (scenario === 'chained-host') {
                            const intercepted = Storage.prototype.setItem;
                            const host = function(...args) { return Reflect.apply(intercepted, this, args); };
                            Storage.prototype.setItem = host; off();
                            const again = store.subscribe('key', () => calls++);
                            store.setItem('key', 'once'); check(calls === 1 && events === 1, 'host delegation does not duplicate');
                            again(); check(Storage.prototype.setItem === host, 'resubscription restores host delegate');
                            return { calls, events };
                        }
                        if (scenario === 'retained-receiver') {
                            const retained = localStorage;
                            Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
                            retained.setItem('key', 'retained');
                            check(retained.getItem('key') === 'retained' && events === 0, 'retained receiver preserves native behavior');
                            off(); return { events };
                        }
                        if (scenario === 'replacement') {
                            const host = function(...args) { return Reflect.apply(original[0].value, this, args); };
                            Storage.prototype.setItem = host;
                            store.setItem('key', 'fallback'); check(calls === 1, 'replaced method runtime fallback');
                            off(); check(Storage.prototype.setItem === host, 'cleanup preserves host replacement');
                            return { calls };
                        }
                        if (scenario === 'coercion') {
                            let keyReads = 0, valueReads = 0;
                            localStorage.setItem({ toString() { keyReads++; return 'key'; } }, { toString() { valueReads++; return 'value'; } });
                            check(keyReads === 1 && valueReads === 1 && calls === 1, 'single DOMString conversion');
                            let errors = 0;
                            for (const operation of [() => Storage.prototype.setItem.call({}, 'key', 'bad'), () => localStorage.setItem('key'), () => localStorage.setItem(Symbol(), 'bad'), () => localStorage.setItem('key', Symbol()), () => localStorage.removeItem(), () => Storage.prototype.clear.call({})]) {
                                try { operation(); } catch (e) { if (e instanceof TypeError) errors++; }
                            }
                            check(errors === 6 && calls === 1, 'native errors do not publish'); off();
                            return { keyReads, valueReads, errors, calls };
                        }
                        window.storageRegression = { store, off, count: () => calls };
                        return { ready: true };
                    }, scenario);
                    if (scenario === 'cross-document') {
                        const peer = await context.newPage(); await peer.goto(origin);
                        for (const operation of ['set', 'remove', 'set', 'clear']) {
                            await peer.evaluate(operation => {
                                if (operation === 'set') localStorage.setItem('key', 'peer');
                                else if (operation === 'remove') localStorage.removeItem('key');
                                else localStorage.clear();
                            }, operation);
                            const expected = (row.result.count ?? 0) + 1;
                            await page.waitForFunction(expected => window.storageRegression.count() === expected, expected);
                            row.result.count = expected;
                        }
                        await page.evaluate(() => window.storageRegression.off());
                    }
                    row.passed = true;
                } catch (error) { row.error = String(error); row.passed = false; }
                console.log(JSON.stringify(row)); await context.close();
            }
        } finally { await browser.close(); }
    }
} finally {
    await writeFile(resolve(output, 'results.json'), JSON.stringify(rows, null, 2) + '\n');
    server.close();
}
assert.ok(rows.length === 28 && rows.every(row => row.passed), 'Storage browser regressions failed; see retained results');
