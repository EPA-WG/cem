import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createCemQlWasmGeneration } from '../dist/wasm/cem_ql_factory.js';

const bytes = await readFile(new URL('../dist/wasm/cem_ql_bg.wasm', import.meta.url));
const census = runtime => JSON.parse(runtime.call('commandNativeResourceInventory', []));

// Catalogs retain original source trees and must participate in the same census.
const localized = createCemQlWasmGeneration(); await localized.initialize(bytes);
const beforeCatalog = census(localized);
assert.deepEqual(beforeCatalog.registries.find(entry => entry.name === 'resource-catalogs'),
    { name: 'resource-catalogs', live: 0, discardable: 0 });
const catalog = localized.call('importResourceCatalogV1', [new TextEncoder().encode(
    '@doc cem-ml 1\n{resources @version=1 @lang=en | {message @key=hello | Hello}}'),
    'text/cem-ml', 'memory:retirement-catalog', 'en', '{}']);
const withCatalog = census(localized);
assert.ok(withCatalog.revision > beforeCatalog.revision);
assert.equal(withCatalog.registries.find(entry => entry.name === 'resource-catalogs').live, 1);
assert.equal(withCatalog.blockingResources, 1);
assert.throws(() => localized.dispose(), /resources|drained|retirement/);
assert.ok(localized.memory(), 'a live catalog must keep its original heap available for cleanup');
assert.equal(localized.call('disposeResourceCatalogV1', [catalog]), true);
const afterCatalog = census(localized);
assert.ok(afterCatalog.revision > withCatalog.revision);
assert.equal(afterCatalog.blockingResources, 0);
// No-op cleanup must invalidate census evidence even when the count stays zero.
assert.equal(localized.call('disposeResourceCatalogV1', [catalog]), false);
assert.throws(() => localized.prepareRetirement(afterCatalog.revision), /inventory-stale/);
localized.prepareRetirement(census(localized).revision);
localized.dispose();
assert.equal(localized.memory(), undefined);
console.log('Resource catalogs: complete census, blocking source ownership, cleanup revisions and retirement passed.');
