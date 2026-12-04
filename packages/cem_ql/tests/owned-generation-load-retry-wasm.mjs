import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCemQlWasmGeneration } from '../dist/wasm/cem_ql_factory.js';

// Run in a separate process: the default code cache must begin empty.
const bytes = await readFile(new URL('../dist/wasm/cem_ql_bg.wasm', import.meta.url));
const fetchOriginal = globalThis.fetch;
let attempts = 0;
globalThis.fetch = async () => ++attempts === 1
    ? new Response('', { status: 503 })
    : new Response(bytes, { headers: { 'content-type': 'application/wasm' } });
try {
    const rejected = createCemQlWasmGeneration();
    await assert.rejects(rejected.initialize(), { message: 'cem.runtime.code.load' });
    assert.equal(attempts, 1);
    assert.equal(rejected.memory(), undefined);
    await assert.rejects(rejected.initialize(), /retired/);
    assert.equal(attempts, 1, 'retired owner must not retry the fetch');

    const retry = createCemQlWasmGeneration();
    await retry.initialize();
    assert.equal(attempts, 2);
    assert.ok(retry.memory() instanceof WebAssembly.Memory);
    const reused = createCemQlWasmGeneration();
    await reused.initialize();
    assert.equal(attempts, 2, 'successful retry must populate the shared code cache');
    assert.notEqual(retry.memory(), reused.memory());
    await assert.rejects(rejected.initialize(), /retired/);
    assert.equal(rejected.memory(), undefined, 'successful retry must not revive the failed owner');
    retry.dispose();
    reused.dispose();
    assert.equal(retry.memory(), undefined);
    assert.equal(reused.memory(), undefined);
} finally {
    globalThis.fetch = fetchOriginal;
}
console.log('Default module load retry: cold failure, retired owner, fresh-owner recovery and shared-code reuse passed.');
