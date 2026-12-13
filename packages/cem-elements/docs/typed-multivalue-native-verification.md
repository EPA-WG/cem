# Typed multi-value native foundation (MV-01/MV-02)

Implemented 2026-12-13 under the adopted
[shared contract](../../../docs/cem-typed-multi-value-contract.md).
This delivers the Rust string-reference boundary and tests its existing native
transport. At this checkpoint, browser event capture and typed select write-back
were pending. Subsequent MV-03 capture work is recorded in the
[capture verification report](typed-multivalue-capture-verification.md); declarative
`selected-values` write-back remains MV-04 work.

## Implementation and ownership

`cem_ml::value::string_sequence::encode_utf16` constructs one CEMV v3 reference
root, including for zero members. It validates borrowed UTF-16 before conversion,
refuses unpaired surrogates, and preserves exact strings and order.
`decode_strings` validates the complete artifact, selects a root, optionally
unwraps an exact unqualified native attribute, and expands bounded references
and output occurrences into strings. Every terminal must be an atomic string.
No partial result is returned on refusal or cancellation.

Both functions use existing artifact limits and cancellation callbacks. The
receiver additionally bounds expanded output bytes. Native transport retains
its operation-control memory permits, released on refusal/cancellation or owner
drop. No graph format/version, parser, default limit or shared native codec was
changed. The constructor uses the existing empty datatype on reference records.

The browser fixtures are real native-generated `.cemv` files. Tests use the
existing processing host in worker and main-thread fallback modes, native slice
and constructed-attribute channels, and saved-state envelopes. JSON is used only
for the explicit envelope; CEMV bytes remain opaque. CEMT renders each member
through the native value path. Browser code never reconstructs a CEM graph from
DOM text or a JSON document. The new Rust helpers are not exposed as new WASM
entry points in this change; that adapter belongs with runtime capture/input.

## Verification and retained failures

Evidence root: `dist/reports/typed-multivalue-native-01/`. Each observed command
keeps stdout, stderr and its process outcome in a separate directory.

- `ml-red`: eight expected failures and one pass against the unimplemented
  boundary; `ml-green`: nine passes after implementation.
- `ql-transport`: retained compile failure from a test helper using the wrong
  render API; the fixture now uses compile plus native render-plan evaluation.
- `ql-transport-02`: three passes and one byte-round-trip failure. The constructor
  incorrectly inherited the atomic datatype on its reference root. Matching the
  existing native representation fixes the mismatch; the assertion is retained.
- `ql-transport-03`: all four transport tests pass and generate the fixtures.
- `native-regression`: **35/35 pass**, exit 0, including the nine core tests,
  four transport tests and 22 existing native value/control/storage/attribute
  regressions. Fixtures reproduce without the generation environment variable.
- `browser-transport`: both prerequisite WASM builds completed; two browser
  fixture failures retained. The tests expected a rejected promise for a wrong
  attribute name, but the established renderer returns a `cem.value.binding`
  error diagnostic. The fixture now asserts that exact diagnostic and does not
  publish the error plan. Owner-level invalid-input publication guards remain
  MV-04 work. Corrupt artifacts and lowered byte limits still reject.
- `browser-transport-02`: **2/2 Chromium stories pass**, worker and main-thread
  fallback, exit 0. All five prerequisite tasks pass/reuse their successful
  build outputs. The tests reach every fixture and refusal/recovery case in
  both modes. No budgets or runtime error semantics were changed.

The nine core tests cover empty versus one empty string, whitespace/comma/quote/
CRLF/non-BMP strings, duplicates and shared/output references, type/wrapper and
namespace refusal, malformed graphs, integrity/version errors, inherited limits,
expanded-output limits and cancellation without partial success. The four native
transport tests add native CEMT attribute round-trips, provenance-independent
semantic comparison, operation-control cleanup and reproducible fixtures.
Browser plays verify worker/fallback modes, saved envelopes, exact strings,
attribute-name/integrity/limit refusal, and successful transport after refusal.

To run the focused native regression:

```sh
cargo test -p cem-ml --test typed_string_sequence -p cem-ql --test typed_string_sequence_transport --test native_value_control --test native_json_storage --test named_attribute_constraints
```

To intentionally regenerate the checked-in native browser fixtures, set
`CEM_TYPED_STRING_FIXTURES` to the absolute path of
`packages/cem_ql/tests/fixtures/typed-string-sequence` and run
`cargo test -p cem-ql --test typed_string_sequence_transport`. An ordinary run
without that variable verifies byte-for-byte reproduction.

```sh
yarn nx run cem-elements:test packages/cem-elements/src/lib/typed-string-sequence.stories.ts
```

## Preservation and next boundary

No component declaration, shipped chooser, scalar binding, native selection,
tooltip or style changes. CEM theme tokens and explicit super-compact sizing
remain untouched. Historical raw failures and separate positive evidence remain
open in their original scopes. Unrelated OS text-scaling work remains separate. Hash verification retains all
2,042 prior chooser/paint artifacts and the separate 543-file historical manifest.
The 234 pre-existing dirty paths are preserved, with only task-owned todo edits
added to the shared checklist.

Next: MV-03/MV-04 native/WASM adapter and admitted event capture, event-burst
ordering, stale-publication refusal and typed `choice-select` input. Follow with
MV-05/MV-06 interaction/reset and MV-07 lifecycle/checkpoint checks before MV-08
chooser integration. Preserve fixed WASM budgets; stop if paired canceled-reset
behavior needs a separate generic reset-contract decision.
