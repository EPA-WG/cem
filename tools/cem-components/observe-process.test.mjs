import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const observer = fileURLToPath(new URL('./observe-process.mjs', import.meta.url));
test('observer retains success, numeric failure, signal and launch failure separately', { skip: process.platform === 'win32' }, async () => {
    const root = await mkdtemp(join(tmpdir(), 'cem-process-observer-'));
    try {
        for (const [name, command, args, expected] of [
            ['success', process.execPath, ['-e', 'console.log("complete"); console.error("diagnostic")'], { code: 0, signal: null, status: 0 }],
            ['failure', process.execPath, ['-e', 'process.exitCode = 7'], { code: 7, signal: null, status: 7 }],
            ['numeric-143', process.execPath, ['-e', 'process.exitCode = 143'], { code: 143, signal: null, status: 143 }],
            ['signal', process.execPath, ['-e', 'process.kill(process.pid, "SIGTERM")'], { code: null, signal: 'SIGTERM', status: 143 }],
            ['missing', join(root, 'absent-command'), [], { code: -2, signal: null, status: 1 }],
        ]) {
            const directory = join(root, name);
            const child = spawn(process.execPath, [observer, directory, command, ...args], { stdio: 'ignore' });
            const outcome = await new Promise((resolve, reject) => {
                child.on('error', reject); child.on('close', (code, signal) => resolve({ code, signal }));
            });
            assert.deepEqual(outcome, { code: expected.status, signal: null }, name);
            const report = JSON.parse(await readFile(join(directory, 'process.json'), 'utf8'));
            assert.equal(report.close.code, expected.code, name);
            assert.equal(report.close.signal, expected.signal, name);
            if (name === 'missing') { assert.equal(report.error.code, 'ENOENT'); assert.equal(report.exit, undefined); }
            else { assert.equal(report.exit.code, expected.code); assert.equal(report.exit.signal, expected.signal); }
            if (name === 'success') {
                assert.equal(await readFile(join(directory, 'stdout.log'), 'utf8'), 'complete\n');
                assert.equal(await readFile(join(directory, 'stderr.log'), 'utf8'), 'diagnostic\n');
            }
        }
        // Reproduce the evidence gap: a successful child does not prove its shell survived.
        const nestedOutput = join(root, 'nested-child');
        const shell = spawn(process.execPath, [observer, join(root, 'shell-after-child'), '/bin/bash', '-c',
            `"$1" "$2" "$3" "$1" -e 'console.log("Fixture teardown complete")'; kill -TERM "$$"`,
            'observer-regression', process.execPath, observer, nestedOutput], { stdio: 'ignore' });
        assert.equal(await new Promise(done => shell.on('close', done)), 143);
        const nested = JSON.parse(await readFile(join(nestedOutput, 'process.json'), 'utf8'));
        const outer = JSON.parse(await readFile(join(root, 'shell-after-child/process.json'), 'utf8'));
        assert.equal(nested.exit.code, 0);
        assert.equal(outer.exit.code, null);
        assert.equal(outer.exit.signal, 'SIGTERM');
        const retained = await readFile(join(root, 'success/process.json'), 'utf8');
        const duplicate = spawn(process.execPath, [observer, join(root, 'success'), process.execPath, '-e', 'process.exit(0)'], { stdio: 'ignore' });
        assert.equal(await new Promise(done => duplicate.on('close', done)), 1);
        assert.equal(await readFile(join(root, 'success/process.json'), 'utf8'), retained);
    } finally { await rm(root, { recursive: true, force: true }); }
});
