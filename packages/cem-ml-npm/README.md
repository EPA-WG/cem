# `@epa-wg/cem-ml`

Low-level browser and Node WebAssembly deployment of the common Rust `cem_ml`
engine and its composed native CEM-QL adapters. One linked WASM binary retains
shared native owners across both query languages. This package intentionally owns no command parser, filesystem policy,
npm executable, or UI state.

## Debug-control and stripped profiles

`build` publishes the `debug-control` profile to `dist/`; `build:stripped` uses
`--no-default-features` and publishes to `dist-stripped/`. Both retain the core
operation, cancellation and subscription APIs. The stripped profile omits the
debugger bindings and implementations and refuses requests to activate them.
Each profile has its own ABI identity, factory pins and complete integrity list.

Both builds apply two pinned Binaryen `-Oz` pipelines after wasm-bindgen and
before computing integrity. The fixed pass count retains all features and exports
and the strict below-25-MiB gate. This takes longer than a single pipeline but
keeps the existing 30-minute optimizer deadline. Reports include the `passes`
setting and live in
`dist/reports/wasm-optimization/cem-ml-{default,stripped}.json` at the workspace
root. Compare matched source/toolchain cohorts at that same final stage. A
missing report, mismatched command declarations or old profile output requires
rebuilding the producers before drawing size conclusions.

For an artifact comparison after preparing both WASM packages and native CLIs:

```sh
yarn nx run-many --targets=build,build:stripped --projects=@epa-wg/cem-ml,cem_ml_cli --parallel=1 --skip-nx-cache
yarn nx run @epa-wg/cem-ml:verify:stripped --excludeTaskDependencies --skip-nx-cache
```

The leaf verifier retains its strict smaller-WASM/CLI assertions and checks
capabilities, public binding absence, command types, integrity, native symbols,
CLI refusal, Cargo features and unavailable Rust imports. The configured
`verify:stripped` dependency graph additionally runs native tests. Frozen
[historical CEMB fixtures](../cem_ml/tests/fixtures/cemb-legacy/README.md) pin
legacy compatibility and strict malformed-body refusals.
The [matched-profile investigation](../../docs/archive/todo-completed-stripped-wasm-size-2026-11-05.md)
records the measured stages and independent debugger-omission evidence.

Browser code imports the generated web loader:

```js
import init, { version } from '@epa-wg/cem-ml/wasm';

await init();
console.log(version());
```

Node hosts import the generated Node loader from the same subpath:

```js
import * as cemMl from '@epa-wg/cem-ml/wasm';

console.log(cemMl.version());
```

## Owned browser generations

`@epa-wg/cem-ml/wasm/factory` exports `createCemMlWasmGeneration()`. Each factory
owns its generated bindings, native memory, cached views and finalizers. It can
initialize from the adjacent WASM asset or explicit initialization bytes. Native
retirement preparation retains the original RAII permit; abort releases that
permit, while disposal checks the original current-owner callback before clearing
all memory/module/instance references. Native closure and census revisions still
apply. This is a low-level host API, with the same unmanaged boundary as raw
WASM exports. Browser command consumers should use the managed
[owned invocation binding](https://github.com/EPA-WG/cem/blob/develop/packages/cem-ml-cli-npm/README.md#recovery-group-enrollment),
which adds bounded admission, complete embedding ownership, group allocation and
explicit stable host rebinding.

`loadCemMlWasmModule()` from the same factory entry returns the cached immutable
compiled code for the adjacent installed asset. It accepts no URL or custom
input and owns no instance, memory or native resource. Trusted worker creators
may structured-clone that code to instantiate an independent runtime; native
ownership, admission and retirement remain per instance.

## Static CEM-ML HTML rendering

`renderCemMlToHtmlV1(requestJson)` exposes the common Rust parser and light-DOM
renderer to small browser components and richer preview hosts such as CEM
Studio. The versioned JSON request contains `source` and an optional
`sourceUrl`. Its response contains:

- `status`: `rendered`, `invalid`, or `error`;
- escaped/static `html` produced by the implementation interpreter;
- structured `diagnostics`; and
- `outputSpans` mapping generated UTF-8 byte ranges back through source-map
  stacks.

```js
const result = JSON.parse(cemMl.renderCemMlToHtmlV1(JSON.stringify({
    source: '{article @class=message | {strong | Hello}}',
    sourceUrl: 'memory:example.cem',
})));

if (result.status === 'rendered') preview.replaceChildren();
if (result.status === 'rendered') preview.innerHTML = result.html;
```

The API renders trusted CEM-ML. Hosts remain responsible for deciding whether
the resulting live markup may be injected and must treat any status other than
`rendered` as non-renderable.

## Bounded transform configuration authoring

`authorTransformConfigV1(requestJson)` describes or edits CEM-ML graph source
using the native AST and graph validator. A request contains `source` and an
optional `edit: { node, attribute, value }`. A null value removes an optional
attribute; empty text remains a literal. The response contains canonical `source`,
`nodes` with field metadata, and the validated `graph`, or an `error` string.
Description and unchanged edits retain exact source bytes. Changed edits use
the native canonical formatter and are validated before returning.

The bounded API supports scalar attributes on named nodes, at most 100 nodes and
1 MiB of UTF-8 source. IDs, topology creation, parameter maps, alias spellings and
expressions remain source-only. Literals containing both quote delimiters are
rejected. It does not resolve dependencies, execute graphs or persist edits.
Browser callers initialize the WASM loader before calling it, as with other APIs.

## Lossless source highlighting

`highlightSourceToHtmlV1(requestJson)` formats authored HTML and CEM-ML as
escaped semantic HTML without executing it or changing its source bytes. The
request contains `source`, `contentType`, and an optional `sourceUrl`. The
response includes `html`, parser `diagnostics`, and byte-addressed `spans`.
Roles such as `syntax.punctuation`, `syntax.name`, `syntax.attribute`,
`syntax.string`, and `syntax.comment` use the same formatter/colorizer contract
as native CEM-ML output.

```js
const source = '<button type="button">Save</button>';
const result = JSON.parse(cemMl.highlightSourceToHtmlV1(JSON.stringify({
    source,
    contentType: 'text/html',
})));

if (result.status === 'highlighted') {
  code.classList.add('cem-source-code');
  code.innerHTML = result.html;
}
```

The `html` fragment carries no per-token classes or attributes. It uses `b` for
tag/name, `var` for attribute/variable, `strong` for keyword, `i` for string,
`u` for number, `small` for comment, `samp` for source text, and `mark` for
error. Punctuation and raw source remain unwrapped. The parallel `spans` array
retains the exact semantic roles and byte ranges for non-HTML consumers.

The generated `executeCommandServiceV1` binding is the low-level asynchronous
bridge used by the universal CLI package. It accepts the canonical JSON
`CommandServiceRequestV1`, a common capability request, and five host callbacks:
current revision, resource read, transactional write preparation, commit, and
rollback. Callback request/response models remain Rust-owned JSON; publication
bytes are passed separately as a `Uint8Array`. Applications should normally use
the typed adapters from `@epa-wg/cem-ml-cli` rather than call this raw boundary.

The browser and Node declarations re-export the same generated command-service
types. `CommandServiceRequestV1`, `CommandServiceResultV1`, operation unions,
capability callback payloads, progress/control acknowledgements, and artifact
metadata are derived from their serde-annotated Rust declarations during every
package build. `CommandServiceHostCapabilitiesV1` describes typed adapter
callbacks, while the `*JsonCallbackV1` aliases describe the raw generated WASM
boundary. This keeps both runtime targets and the native wire contract on one
declaration source of truth.

Hosts may supply an optional progress callback to
`executeCommandServiceV1`; it receives monotonic Rust-owned lifecycle JSON.
`cancelCommandServiceV1(requestId, reason?)` cooperatively cancels the matching
active request and returns an idempotent control acknowledgement. Active request
ids are unique per runtime instance and are released on every terminal or early
failure path. Progress callbacks are observational and cannot change command
semantics.

The optional final `host_configuration_json` argument supplies trusted embedding
setup for that execution. Its generated `CommandHostConfigurationV1` contract
accepts `schemaPackageReplacementGrants`:

```js
const hostConfiguration = {
  schemaPackageReplacementGrants: [{
    packageId: 'vendor',
    expectedOrigin: { kind: 'manifest', uri: 'vendor://old/package.cem' },
    replacementManifestUri: 'vendor://new/package.cem',
  }],
};
// Pass JSON.stringify(hostConfiguration) after the optional progress callback.
```

Origins are exactly `builtin`, `untracked`, or `manifest` with its current URI.
Unknown fields/kinds, positional arrays and empty identities fail with
`cem.command.host_configuration_invalid` before host callbacks run. Omission
supplies no grants; setup is confined to the execution's fresh `EngineContext`.
Grants neither load manifests nor bypass the shared engine's exact ownership
checks. Command requests and run configs cannot create this authority. The
Node/browser worker clients forward their constructor-owned `hostConfiguration`
snapshot separately from command requests; caller mutation after startup does
not alter that snapshot.

Committed artifact handles remain request-scoped inside Rust.
`readCommandArtifactV1(requestId, handleId, offset, maxBytes)` returns a plain
record with canonical metadata JSON in `json` and an owned `Uint8Array` copy in
`bytes`; it never exposes a WASM memory view. Chunk sizes are bounded by the
runtime transfer limit. `disposeCommandArtifactV1` releases one handle, while
`disposeCommandArtifactsV1` releases the request's remaining handles; both are
idempotent. Reusing a request id invalidates its prior artifact generation before
the new command performs host I/O.

`runtime.json` describes the package ABI and common capability projections.
`integrity.json` records SHA-256 hashes for every generated runtime and
schema-package asset. Schema assets are addressable below
`@epa-wg/cem-ml/schema-packages/`.

The Nx `package` target also emits a version-qualified release-evidence set for
the fixed `cem-ml-platform` family: the npm tarball, capability and integrity
manifests, SPDX 2.3 SBOM, provenance, checksums, signing state, and one release
index entry. The target validates that set before it succeeds; aggregate
staging remains blocked until both npm deployments and all three native
deployments identify the same Cargo version and source commit.

The uncached Nx `sign` target records unsigned-local state by default. In a
protected release job, provide `CEM_ML_GITHUB_ATTESTATION_BUNDLE` (and set
`CEM_ML_RELEASE_SIGNING=required`) so it verifies the packed tarball with `gh`,
copies the bundle, and marks the signing record publication-ready.

## Optional native schema asset packs (prototype)

`yarn nx run @epa-wg/cem-ml:test:xslt-parser-contracts` builds the complete and
optional profiles and verifies XSLT import discovery, compilation and namespaced
component controls. The optional checks refuse missing/incomplete package
authority, admit original source bytes on two independent fresh WASM memories,
render through native modules, then refuse new compilation after owner disposal.
Parser contracts remain native and never enter component JSON options.

The default package retains its complete embedded schema catalog. An opt-in
prototype emits an immutable catalog index and original source bodies addressed
by SHA-256, outside the default package output:

```sh
node packages/cem-ml-npm/scripts/build-schema-assets.mjs
node packages/cem-ml-npm/scripts/build-schema-assets-wasm.mjs
node packages/cem-ml-npm/scripts/verify-schema-assets.mjs --wasm=packages/cem-ml-npm/dist-schema-assets-wasm/wasm/node/cem_ml.js
```

Run these from the repository root after the ordinary package build, using the
repository Rust/Node toolchains and matching `wasm-bindgen` CLI. The emitter
writes `dist-schema-assets/`; the optional `external-schema-assets` Cargo profile
(which enables `schema-asset-packs`) writes `dist-schema-assets-wasm/`. Both are separate from `dist/` and excluded
from the default npm tarball. Deploy every URL in the pack's `integrity.json`
for disconnected use. That inventory is a complete delivery list, not a trust
anchor: use the native-compiled bootstrap pin to authenticate `index.json`.
After intentionally changing catalog sources, regenerate the pack and copy its
native-generated `bootstrap.json` to
`packages/cem_ml/schema/schema-assets-bootstrap-v1.json` before rebuilding the
optional profile. Also regenerate the identity DTO catalog using the native emitter's
`--registry-out packages/cem_ml/schema/schema-assets-registry-v1.json` mode.
The optional build runs `--check-registry` against the complete native producer;
fixtures verify both the catalog and committed pin against original sources.

Only the optional profile exposes `schemaAssetPackBootstrapV1`,
`schemaAssetPackSummaryV1` and `schemaAssetPackImportV1`. These synchronous probes
accept bounded byte arrays, validate the native-pinned index, import original
sources natively and return scalar metadata. Each call drops its temporary store
and native owners; reimport in another physical WASM instance creates fresh
owners. Normal native admission and memory budgets apply. These exports provide
no checkpoint, retirement or credential authority.

The native per-consumer store bounds index bytes, source count, individual and
aggregate resident bytes. It checks package/version/path, MIME, UTF-8, byte length
and digest, and supports explicit resolver policy/cancellation. Missing/offline
or invalid inputs refuse without embedded fallback. The authoritative native
conversion reader likewise propagates pack failures; legacy reader behavior
remains available for existing consumers. JavaScript transports bytes and reads
named catalog/control metadata; source interpretation remains native.

The opt-in profile excludes original manifest, schema and artifact bodies for
CSV, Markdown, SCSS, XSLT and Relax NG. It retains the bootstrap package
dependency closure, including XPath and MathML, and all 32 package
identities as native-emitted metadata. Metadata provides discovery only: missing
optional input sources refuse with `cem.schema_asset.missing` before legacy
parser fallback. Bootstrap conversion registration skips those optional packages
until admission installs their native contracts. Admitted owners must supply original sources and exact
artifacts; absent formatter/colorizer bodies do not acquire an embedded fallback.
`schemaAssetEmbeddedSourcesV1` reports advisory embedding identities and counts.
The verifier checks actual body omission in the optional binary and retention in
the complete default binary, alongside independent-heap admission and execution.

The default release and Studio production deployment remain complete. Automatic
recovery stays disabled, and entered credentials still block recovery. Body
exclusion establishes no download, resident-memory or checkpoint savings by
itself: measure raw/gzip delivery, cold commands/editor latency, allocator
observations and linear-memory capacity separately. Build and verification
reports are written under `dist/reports/cem-ml-npm/`. See the
[Studio loading design](https://github.com/EPA-WG/cem/blob/develop/docs/cem-studio.md#checkpoint-capacity-and-optional-module-loading).

The shared `CemSchemaAssetPackLoader` in `@epa-wg/cem-elements` now acquires
these sources through the same stream-shaped HTTP transport used by declarative
resources. Supply an initialized optional runtime and its host admission fence;
the native-compiled bootstrap authenticates the downloaded catalog before
selection, and native admission/import runs again for cached sources. Neither
`bootstrap.json` nor `integrity.json` grants trust. Binary transport MIME is
allowed for digest-named static files; semantic source MIME remains pinned in
the native-authenticated index.

The optional ABI also provides `schemaAssetOwnerOpenV1`,
`schemaAssetOwnerAdmitV1`, `schemaAssetOwnerActivateV1` and
`schemaAssetOwnerDisposeV1`. One embedding-owned context per physical heap retains
the admitted pack and atomically published native package bindings. Opening
requires an explicit trusted command-host configuration; native exact replacement
grants remain mandatory. Ordinary command/resolver contexts and CSV resource
imports use that context. A nondiscardable `schema-package-owners` inventory root
blocks retirement while live, and raw native admission closure permits only
exact-owner cleanup. The shared loader exposes activation through the existing
declarative HTTP resource contract; templates cannot supply replacement grants.

`prepareFreshRuntime` accepts a distinct initialized heap, reimports retained
original bytes and recompiles/reactivates previously active packages without
carrying native handles or fetching again. Existing ownership, checkpoint,
credential and publication gates still govern replacement; both owners require
explicit cleanup. The production Studio worker understands an
explicit optional `schema-assets` inventory group; default builds omit that
group and continue using the complete embedded runtime. An opt-in Studio
deployment profile and coordinated package-owner handoff are separate next steps.

Run `yarn nx run cem-elements:verify:schema-assets --parallel=1` to build the
optional assets/profile, verify native emission and admission, run shared-loader
tests and verify cold offline delivery with the production Studio service worker.
The browser fixture disconnects its transport in addition to page offline
emulation and never opens saved projects or drafts.

## Unmanaged embedding boundary

This package exposes raw generated WASM. Calling these exports, retaining native
reference handles, reinitializing a module or instantiating it directly does not
enroll that heap in the managed `cem-elements` rendering or `cem-ml-cli` command
checkpoint domains. Native memory budgets still apply, but idle command/render
adapters are not proof of complete raw-heap ownership. Embedders must explicitly
account for every client/resource, or keep raw heaps outside replacement.
Managed command checkpoint witnesses always refuse replacement authority.


## Native resource inventory

`commandNativeResourceInventory()` returns explicit counter-only control JSON
for all 29 registries in the linked command/reference runtime. Live resources,
callbacks, commands (including before first poll) and reservations block an
inventory-backed acknowledgement. Rebuildable caches and terminal journals have
separate discardable counts. Native revisions detect same-count mutations.
`commandNativeMemoryIdentity()` exposes the actual `WebAssembly.Memory` identity
for trusted in-memory ownership bookkeeping; neither export grants replacement.

Use the shared CLI embedding-lease APIs for complete opt-in owner consent.
Unregistered raw callers remain unmanaged. The coordinated closure API below
adds native admission and fresh census validation; generation replacement and
semantic resume are still required before replacing a heap. See the [ownership contract](https://github.com/EPA-WG/cem/blob/develop/docs/committed-checkpoints.md#separate-command-heaps-and-the-unmanaged-boundary).


## Closing native admission

`closeCommandNativeAdmission()` permanently closes ordinary entrypoints in that
linked memory. Raw aliases follow the same native gate. Already admitted async
commands retain their entry permits before the first poll and through callback
waits. Disposal, cancellation, existing resource settlement, cache release and
bounded checkpoint controls remain available and advance the inventory revision.
The inventory now includes the native entry count as its twenty-ninth root.

`validateCommandNativeClosure(expectedRevision)` refuses open/busy admission,
live resources or stale/incomplete inventories. It checks a freshly collected
inventory and the exact revision under the native admission lock and returns
bounded control JSON. Busy entrypoints are refused before collection to avoid
reentrant borrowing. No JavaScript callback runs during collection/validation.

Use the CLI's coordinated ownership APIs to bind confirmation to complete current
original embedding leases. A scalar native record is never ownership or permission
to replace a heap; initialization and unregistered/direct-memory embedding remain
unsupported replacement boundaries. The [checkpoint contract](https://github.com/EPA-WG/cem/blob/develop/docs/committed-checkpoints.md#separate-command-heaps-and-the-unmanaged-boundary)
defines freshness, cleanup and the remaining replacement/resume work.


## Native retirement barrier

`prepareCommandNativeRetirement(expectedRevision)` checks a fresh complete idle
closed inventory under the admission lock. It returns an original generated
`CommandNativeRetirement` object holding a Rust RAII permit. While retained,
ordinary work and cleanup both refuse with `cem.runtime.retirement.pending`.
Its bounded `confirmation()` is evidence only; a copied scalar record cannot
release the barrier. Calling `free()` on the original object aborts preparation,
advances the inventory revision and restores cleanup under closed admission.

The shared CLI worker lifecycle privately holds this object while checking
current original embedding ownership and host checkpoint/journal handoff, then
terminates that exact worker. Do not manually free a permit while its generation
is being retired. Raw callers must opt into the complete ownership contract;
this low-level object alone grants no permission to terminate, replace or resume
a heap. Direct memory mutation and initialization remain unsupported boundaries.

The prepared retirement permit remains visible as one live `native-entries`
root until abort or physical worker termination; a held barrier never produces
a misleading empty resource census.

## Owned source-operation provenance

Native CEM-ML Parse/Inspect presentations retain typed writer spans with an
original-source witness through common command publication. A witness binds the
source URI, original bytes and final writer bytes; it is not serialized into the
result or used as an AST transport. Only named native boundaries with valid
original UTF-8 and output byte ranges become navigation references. Anonymous
IDs, formatter-module origins, foreign buffers and JSON source fields cannot
supply endpoints. Explicit JSON inspection and binary exports remain separate.

The common result exposes bounded `sourceMaps` references owned by the published
artifact, with an optional representative `outputRange`. Repeated native source
ranges are coalesced; counts disclose truncation, and each published output keeps
its primary reference within the negotiated cap. These ranges do not assert
linear character equality through formatting or escaping. Native CEM, XML, HTML, JSON, YAML, CSV, CSS, XPath and Markdown formatter
views bind their original source URI before package formatting. CEM-to-HTML/XML
conversion carries typed final writer bytes and spans through direct pipelines,
registered converters and native fallback. JSON/YAML conversion and CSV-to-XML
retain their original input identity. Markdown tokens with native source maps
also retain ranges when they lack an explicit output span. Generated layout
stays unmapped; an existing foreign/module boundary is never rebound to the
input. Terminal coloring and HTML escaping use actual final output byte ranges.
SCSS expansion keeps its dedicated module-origin frames: only a native frame
whose module URI matches the admitted input can supply that input's coordinates.
Foreign module offsets are never relabeled as root-input ranges.
Public/debug JSON fields never supply the writer witness.

Studio projects these references through its existing declarative results and
source-selection controls. Saved edits invalidate captured revisions; rerun
before following old links. Failed or stale publication exports no artifact
ownership. Entered Login passwords and one-time codes still block recovery until
cleared; automatic recovery stays disabled and the existing 4 MiB and node/time
limits are unchanged.

## Passive projection-source imports

The ordinary `native-projections` project now includes JSON-input Parse/Inspect
and CEM/HTML/XML conversions through the [shared native import contract](../../docs/cem-data-import-principle.md#passive-projection-source-imports).
DOM/AST retain passive common trees; events retain literal records. Source links
address the imported artifact, never reported source-map fields. Complete native
binary and sealed-envelope validation grants no runtime replay authority.
Studio binary files remain read-only with exact downloads; saved binary configurations use native admission. Existing
declarative controls, credential refusal and recovery budgets remain unchanged.

### Owned binary Studio commands

An explicit saved configuration can use a locally owned binary source after
native invocation admission validates its original bytes, declared/effective
identity and supported input codec. Informational `binaryInputs` facts bind the
input ID, URI, size and SHA-256; they contain no runtime handles and grant no
execution authority. Common operation preparation independently rechecks the
snapshot digest, scope, identity and full payload before execution. Unsupported
compiled identities, malformed bytes and text relabeling are refused.

A binary file selection has no implicit command or text editor. A selected
configuration exposes Run, Reload, exact downloads and existing results through
production declarative CEM controls. Source edits, ad-hoc Parse/Inspect, command
replacement and text-coordinate navigation are unavailable in that view; edit
the command resource through the project tree. External changes require reload,
and changes during execution mark results stale. Source byte counts refer to
actual bytes, never a decoded placeholder. All existing source/resource-set and
recovery budgets, credential refusals and timeouts remain unchanged.
