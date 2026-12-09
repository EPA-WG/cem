import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, appendFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// Read-only companion to localhost-network-diagnostic.mjs. Each JSON line is
// persisted immediately. Do not change PowerShell execution policy or adapters.
const output = resolve(process.argv[2]);
const seconds = Number(process.argv[3] ?? 180);
assert.ok(Number.isInteger(seconds) && seconds >= 5 && seconds <= 600);
await mkdir(dirname(output), { recursive: true });
const run = promisify(execFile), deadline = Date.now() + seconds * 1000;
const command = `Get-NetIPInterface | Where-Object { $_.ConnectionState -eq 'Connected' } | ForEach-Object {
    [ordered]@{ index = $_.InterfaceIndex; alias = $_.InterfaceAlias;
    family = $_.AddressFamily.ToString(); metric = $_.InterfaceMetric;
    automaticMetric = $_.AutomaticMetric.ToString() }
} | ConvertTo-Json -Compress`;
let samples = 0;
while (Date.now() < deadline) {
    const sample = { startedAt: new Date().toISOString() };
    const { stdout } = await run('powershell.exe', ['-NoProfile', '-Command', command], { timeout: 15000 });
    sample.completedAt = new Date().toISOString();
    const values = JSON.parse(stdout);
    sample.interfaces = Array.isArray(values) ? values : values ? [values] : [];
    await appendFile(output, JSON.stringify(sample) + '\n');
    samples++;
    await new Promise(done => setTimeout(done, 700));
}
console.log(JSON.stringify({ output, samples }));
