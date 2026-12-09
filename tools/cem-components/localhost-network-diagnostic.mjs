import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const option = name => process.argv.find(value => value.startsWith(`--${name}=`))?.split('=')[1];
const seconds = Number(option('seconds') ?? 180), workers = Number(option('workers') ?? 2);
assert.ok(Number.isInteger(seconds) && seconds >= 5 && seconds <= 600);
assert.ok(Number.isInteger(workers) && workers >= 1 && workers <= 4);
const host = option('host') ?? '127.0.0.1', port = Number(option('port') ?? 0);
assert.ok(['127.0.0.1', '::1'].includes(host));
assert.ok(Number.isInteger(port) && port >= 0 && port <= 65535);
const output = resolve(process.argv[2] ?? 'dist/reports/localhost-network');
await mkdir(output, { recursive: true });
const started = Date.now(), now = () => ({ at: new Date().toISOString(), elapsedMs: Date.now() - started });
const initialNetwork = { addresses: JSON.parse(execFileSync('ip', ['-j','address'], { encoding: 'utf8' })),
    routes: JSON.parse(execFileSync('ip', ['-j','route','show','table','all'], { encoding: 'utf8' })) };
const networkEvents = [], requests = [], attempts = [], direct = [];
const monitor = spawn('ip', ['-ts','monitor','link','address','route'], { stdio: ['ignore','pipe','pipe'] });
await once(monitor, 'spawn');
monitor.stdout.on('data', chunk => networkEvents.push({ ...now(), text: chunk.toString() }));
monitor.stderr.on('data', chunk => networkEvents.push({ ...now(), error: chunk.toString() }));
let served = 0, aborted = 0;
const server = createServer((request, response) => {
    served++;
    request.on('aborted', () => aborted++);
    const path = new URL(request.url, 'http://localhost').pathname;
    const type = path === '/module.js' ? 'text/javascript' : path === '/style.css' ? 'text/css' : path === '/data' ? 'text/plain' : 'text/html';
    const body = path === '/module.js' ? 'await Promise.all(Array.from({length:8},(_,i)=>fetch(`/data?i=${i}`).then(r=>{if(!r.ok)throw Error(r.status);return r.text()})));window.probeReady=true;'
        : path === '/style.css' ? 'body{font-family:system-ui}' : path === '/data' ? 'local response'
        : '<!doctype html><title>Local network probe</title><link rel="stylesheet" href="/style.css"><script type="module" src="/module.js"></script><p>Local network probe</p>';
    const timer = setTimeout(() => { if (!response.destroyed) { response.writeHead(200, { 'content-type': type, 'cache-control':'no-store' }); response.end(body); } }, path === '/data' ? 150 : 50);
    response.on('close', () => clearTimeout(timer));
});
let browser;
let stopped = false;
const stop = () => { stopped = true; };
process.once('SIGINT', stop);
try {
    await new Promise((done, reject) => { server.once('error', reject); server.listen(port, host, done); });
    const origin = `http://${host === '::1' ? '[::1]' : host}:${server.address().port}`;
    browser = await chromium.launch({ args: [`--log-net-log=${resolve(output, 'netlog.json')}`] });
    const version = browser.version(), deadline = Date.now() + seconds * 1000;
    console.log(`Probe started: Chromium ${version}; ${workers} workers; ${seconds}s; ${origin}; ${output}`);
    const progress = setInterval(() => console.log(`Progress: ${attempts.length} browser attempts, ${attempts.filter(a=>!a.ok).length} failures, ${networkEvents.length} network event chunks`), 30000);
    try {
        await Promise.all([
            ...Array.from({ length: workers }, async (_, worker) => {
                const context = await browser.newContext();
                await context.route(url => ['http:', 'https:'].includes(url.protocol) && url.origin !== origin, route => route.abort());
                const page = await context.newPage();
                page.on('requestfailed', request => requests.push({ ...now(), worker, url: request.url(), type: request.resourceType(), failure: request.failure() }));
                page.on('pageerror', error => requests.push({ ...now(), worker, pageError: error.message }));
                while (!stopped && Date.now() < deadline) {
                    const attempt = { ...now(), worker };
                    try {
                        await page.goto(`${origin}/?iteration=${attempts.length}`, { timeout: 5000 });
                        await page.waitForFunction(() => window.probeReady === true, null, { timeout: 3000 });
                        attempt.ok = true;
                    } catch (error) { attempt.ok = false; attempt.error = error.message; }
                    attempts.push({ ...attempt, durationMs: Date.now() - started - attempt.elapsedMs });
                    await new Promise(done => setTimeout(done, 100));
                }
                await context.close();
            }),
            (async () => {
                while (!stopped && Date.now() < deadline) {
                    const attempt = now();
                    try { const response = await fetch(`${origin}/data`, { signal: AbortSignal.timeout(3000) }); attempt.ok = response.ok && await response.text() === 'local response'; }
                    catch (error) { attempt.ok = false; attempt.error = error.message; }
                    direct.push(attempt);
                    await new Promise(done => setTimeout(done, 350));
                }
            })(),
        ]);
    } finally { clearInterval(progress); }
    await browser.close(); browser = null;
    const netlog = JSON.parse(await readFile(resolve(output, 'netlog.json'), 'utf8'));
    const types = Object.fromEntries(Object.entries(netlog.constants.logEventTypes).map(([name,id])=>[id,name]));
    const networkChanges = netlog.events.filter(event => /NETWORK.*CHANG|DNS_CONFIG_CHANGED/.test(types[event.type] ?? '')).map(event => ({ ...event, name: types[event.type] }));
    const summary = { version, origin, seconds, workers, started: new Date(started).toISOString(),
        browserAttempts: attempts.length, browserFailures: attempts.filter(a=>!a.ok).length,
        directAttempts: direct.length, directFailures: direct.filter(a=>!a.ok).length,
        networkChangedRequests: requests.filter(r=>r.failure?.errorText==='net::ERR_NETWORK_CHANGED').length,
        networkEventChunks: networkEvents.length, netlogNetworkChanges: networkChanges.length, served, aborted };
    await writeFile(resolve(output, 'observations.json'), JSON.stringify({ summary, initialNetwork, networkEvents, networkChanges, timeTickOffset: netlog.constants.timeTickOffset, attempts, direct, requests }, null, 2)+'\n');
    await writeFile(resolve(output, 'summary.json'), JSON.stringify(summary,null,2)+'\n');
    console.log(JSON.stringify(summary));
} finally {
    process.off('SIGINT', stop);
    if (browser) await browser.close();
    monitor.kill('SIGTERM');
    await new Promise(done => server.close(done));
}
