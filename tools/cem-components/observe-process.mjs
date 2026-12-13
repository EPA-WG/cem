// Keep child process outcomes separate from an enclosing shell/tool outcome.
import { spawn } from 'node:child_process';
import { mkdirSync, openSync, closeSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { constants } from 'node:os';

export async function observeProcess(output, command, args) {
    const directory = resolve(output);
    mkdirSync(directory); // A fresh directory preserves earlier failure evidence.
    const started = Date.now();
    const record = { command, args, observerPid: process.pid, started: new Date(started).toISOString() };
    const save = () => writeFileSync(resolve(directory, 'process.json'), JSON.stringify(record, null, 2) + '\n');
    const stdout = openSync(resolve(directory, 'stdout.log'), 'wx');
    const stderr = openSync(resolve(directory, 'stderr.log'), 'wx');
    try {
        save();
        const child = spawn(command, args, { stdio: ['ignore', stdout, stderr] });
        record.childPid = child.pid ?? null;
        save();
        child.on('error', error => { record.error = { code: error.code, message: error.message }; save(); });
        child.on('exit', (code, signal) => {
            record.exit = { code, signal, elapsedMs: Date.now() - started };
            save();
        });
        await new Promise(done => child.on('close', (code, signal) => {
            record.close = { code, signal, elapsedMs: Date.now() - started };
            save();
            done();
        }));
        return record;
    } finally {
        closeSync(stdout);
        closeSync(stderr);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    const [output, command, ...args] = process.argv.slice(2);
    if (!output || !command) throw new Error('Usage: node observe-process.mjs <fresh-output> <command> [arguments...]');
    const record = await observeProcess(output, command, args);
    console.log(JSON.stringify(record));
    process.exitCode = record.error ? 1 : record.close.code ?? (record.close.signal ? 128 + constants.signals[record.close.signal] : 1);
}
