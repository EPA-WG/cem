# Typed multi-value event capture (MV-03)

Implemented and verified 2026-12-13, under the adopted
[typed multi-value contract](../../../docs/cem-typed-multi-value-contract.md).
MV-04 controlled selection input remains separate; this does not enable the
paired chooser or declarative `selected-values` write-back.

## Native boundary and event ownership

`encode_utf16_segments` validates flat UTF-16 units and explicit member lengths,
then uses the MV-01 constructor. Empty and single-empty values remain distinct;
malformed lengths and unpaired surrogates refuse before lossy conversion. The
`encodeNativeStringSequence` WASM adapter uses existing native admission/memory
permits and returns opaque CEMV v3 bytes without retaining handles. The inherited
native-value limits apply on both sides. No JSON document or DOM text is used to
reconstruct values, and no CEMV version or size budget changes.

The exact opt-in selector is `slice-value="$target.selectedValues"`. Native
multiple selects use native selected-options/value getters in option order,
including selected disabled options, following the
[HTML select model](https://html.spec.whatwg.org/multipage/form-elements.html#dom-select-selectedoptions).
The shared choice-select capability registers a transient provider for its
connection. Capture reads that provider's normalized state; a same-named public
getter, arbitrary form-associated custom element, single mode or descendant
event target cannot stand in for the admitted control.

Capture copies primitive strings into bounded UTF-16 buffers during the listener,
and copies ordinary scalar event metadata before awaiting conversion. Metadata
and value publish together only after native validation; a failed capture cannot
poison a future native render through invalid scalar metadata. It
never rereads live selection after awaiting native initialization. The result is
one direct-reference `nativeSlices` value, with a null scalar slice and no
invented `slice-value` wrapper or selected-values array in event metadata.

Per-owner ordering stamps each observed event's slice targets. A newer event
supersedes older pending conversion even if it fails. Event revisions still count
input/change separately and retain equal-value observations. Native/scalar event
writes share the supersession boundary. The existing render task waits for
capture settlement, rechecks work arriving at the settlement boundary, and
coalesces synchronous bubbling, nested dispatch and their microtasks. Conversion
results also wait for that task, so a result ready between listeners cannot escape later supersession. An error-only capture settles without
reconciling the live control. Capture invalidates an older in-flight render when
it starts.

Transient connection observers and binding/owner/scope cancellation retire
captures on removal, reinsert, rebind, disconnect and disposal. Conversion checks
ownership before entering WASM and publication checks again afterward. Errors
record a bounded diagnostic; they do not replace the last successful native
slice or emit replacement input/change events. Pending capture participates in
ordinary render settlement and checkpoint admission. MV-07 still owns full
selection checkpoint/resume acceptance.

## Evidence

Raw commands and process outcomes are retained under
`dist/reports/typed-multivalue-capture-01/`.

- `native-red`: the positive adapter test fails against the stub; the negative
  test passes because the stub refuses every request.
- `native-green`: two adapter tests and nine core tests pass.
- `native-regression`: **37/37 pass**, covering the adapter, core string values,
  native transport, memory control, storage and attribute regressions.
- `browser-first`: prerequisites stop before browser tests. The new adapter
  produces a 26,218,397-byte CEM-ML WASM, 3,997 bytes above the unchanged
  26,214,400-byte ceiling; the observer records exit 130. CEM-QL passes its gate.
- `native-shared-validator`: the first validator consolidation does not compile
  because a nested callback requires a sized type; the adapter callback fixes
  that without changing the public API.
- `native-shared-validator-fixed`: **53/53 pass**, adding native value-contract
  and attribute-value regressions to the preceding 37 tests.
- `typecheck-source`: the Nx runtime declaration/type check passes. Dependencies
  were excluded only to avoid duplicating the prerequisite builds already running
  in the browser command; this is not a WASM-build acceptance substitute.
- `browser-diagnostic`: an early dependency-excluded probe during optimization
  cannot import the generated `native-generation.js` support file. All three
  suites fail to load and no test runs. The normal build publishes that file
  after optimization; this probe is retained, not counted as product evidence.
- `browser-shared-validator`: all five prerequisites pass, including fixed WASM
  gates. Optimized CEM-ML is **26,136,670 bytes**, 77,730 below the strict
  26,214,400 ceiling; CEM-QL is **24,842,989 bytes**. Browser tests reach 13
  cases: seven pass, six fail at a new fixture's missing processing-host options
  argument, before their capture assertions.
- `browser-fixture-options`: **13/13 Chromium stories pass**, exit 0, after
  correcting that fixture call. All five prerequisites reuse successful builds.
- `browser-final`: 13/15 pass. Exact Unicode/CRLF/duplicate-string capture
  succeeds in both modes, but the fixture then selects both newly empty-valued
  options while expecting one. Moving the pre-existing single-empty assertion
  before the duplicate-value case preserves both exact assertions.
- `browser-exact-final`: **15/15 Chromium stories pass**, exit 0: nine capture,
  two retained native-transport, two scalar-event and two batching stories. Both
  worker and forced main-thread fallback reach the exact-string cases. All five
  prerequisites pass/reuse their successful outputs. No Firefox/device or full
  MV-04–MV-08 acceptance is claimed.

The size repair shares the substantial CEMV graph validator behind its existing
public callback API. It preserves validation order and cancellation, export and
feature inventories, release profile, two optimization passes and fixed budgets;
it does not remove runtime functionality to admit the new adapter.

The adapter tests cover member boundaries, exact text, empty selections, invalid
lengths, split/lone surrogates, limits and cancellation. Browser fixtures cover
worker/fallback transport, capability admission, synchronous copying, completion
order, later failure, equal revisions, nested bursts, reconnect and binding cancellation,
selection/focus preservation and saved native envelopes.

All 2,070 prior chooser/paint/native evidence files and the separate 543-file
historical manifest retain their hashes. The 234 pre-existing working-tree
changes are preserved; only the isolated task update overlaps `docs/todo.md`.
No dense example, component styling, theme token, tooltip or native selection
policy is changed. Earlier raw failures and separate positive evidence remain
open in their original scopes. Modern Web Guidance was searched for multiple
select capture and change events; its results concerned picker presentation or
validation and supplied no applicable implementation guide.

## Next

MV-04: typed selection input, semantic equality, explicit replay and invalid-input
publication guards. Then MV-05/MV-06 interaction/reset and MV-07 lifecycle/resume
before MV-08 chooser integration. Stop for a separate decision if paired canceled
reset needs a new generic reset contract.
