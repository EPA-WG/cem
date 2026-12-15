# Typed selection input (MV-04)

Implemented and verified 2026-12-13 under the adopted
[typed multi-value contract](../../../docs/cem-typed-multi-value-contract.md).
The dense examples and separate chooser remain unchanged. MV-05–MV-08 acceptance
is separate; the recorded browser execution is Chromium, not a cross-browser or
physical-input matrix.

## Ownership and publication

The WASM receiver `decodeNativeStringSequence` uses the existing native strict
string-reference decoder. It validates the actual attribute wrapper name, root,
whole graph, exact string terminals and inherited limits. It returns primitive
strings only at the explicit control-value boundary, without a JSON document or
browser-side CEMV decoder. Native admission/memory permits are scoped to the call;
there are no retained handles or artifact-version changes.

`choice-select` admits a native `selected-values` binding only in multiple mode,
and refuses a simultaneous authored scalar `value`, including an empty value.
A raw attribute string is not a collection codec. Parent frame preflight checks
the complete proposed host attribute set before any DOM/form publication; a
mode switch and binding removal are evaluated together. Direct host input is
validated by the shared asynchronous preparation hook before `beforeRender`.

The last consumed request remains an opaque native value. Exact expanded string
sequences determine equality before option filtering, independently of artifact
allocation/provenance. Changed input, initial attachment and reattachment apply
once. Unchanged input preserves live selection. A changed nonempty
`value-request` explicitly reapplies the request; refusal does not consume it.
The existing choice normalizer drops unknown/disabled values and duplicates and
exposes/submits in option order. Programmatic application emits no input/change.

Typed model changes are staged for the component's render and committed only
with its successful DOM frame. Validation failure leaves the previous control,
selection, validity and form contribution intact. Equal normalized echoes retain
the active option and range anchor and do not initiate scrolling or focus changes.
Pending local actions retain their existing reveal behavior. Neither path takes
focus from another control or alters its text selection.

Parent publication records local interaction revisions before asynchronous work.
A later local edit, including a silent API setter, rejects the older typed parent
frame; a newly authored request after that edit remains authoritative. Publication
also rechecks owner lifetime and host input changes. Diagnostics are bounded and
ordinary settlement resolves after refusal. Child witnesses use weak references.

At MV-04 typed selection checkpoints deliberately refused pending the native
request/presence/replay fields and resume acceptance. See the subsequent
[MV-07 record](typed-selection-checkpoint-verification.md). Existing non-opt-in
checkpoint state and scalar controls retain their paths. Local reset behavior is
unchanged; paired canceled reset remains a separate decision if generic reset
support proves insufficient.

## Evidence

Raw outputs: `dist/reports/typed-multivalue-input-01/`.

- `native-receiver`: 30 native receiver, value-contract, transport and control
  tests pass before the WASM receiver is added.
- `browser-red`, `browser-first` and `browser-fixture-comparisons`: retained
  failures. The fixture initially put conditional attribute instructions inside
  the choice's retained payload, so no typed host binding reached the receiver.
  These runs do **not** establish an MV-04 behavioral red baseline. The fixture
  now authors conditional host attributes directly, checks its initialization,
  and supplies both `control` and `listbox` parts for real keyboard handling.
- `browser-host-attributes`: 6/7 pass; the remaining echo assertion was blocked
  by that missing fixture `control` part. Its corrected test asserts keyboard
  movement before checking echo preservation and explicit replay.
- `browser-final`: **22/22** shared runtime stories pass, including seven MV-04
  scenarios and 15 existing capture/transport/batching/form-event regressions.
- `canonical-first`: **22/22** colocated canonical select stories pass, including
  typed replay, silent form entries, control identity, outside focus and native
  text-selection preservation. Existing scalar/mode interactions remain covered.
- `publication-focused`: **2/2** targeted choice checkpoint and atomic CSS/DOM
  publication regressions pass; 102 unrelated stories are intentionally skipped.
  `publication-regressions` is an interrupted run: Nx consumed the short `-t`
  filter, so it started an unintended wider scope. No acceptance is inferred
  from that incomplete run; the long Vitest filter was verified and forwarded.
- `typecheck-first`: a dependency-excluded check during native builds encounters
  temporarily absent generated WASM support declarations; retained, not a pass.
  `typecheck-after-ql` and dependency-inclusive `typecheck-final` pass.
- `declarative`: 59 canonical components, zero legacy implementations; pass.
- `wasm-build` / `markup-build`: standard Nx builds pass. CEM-QL is 24,767,334
  bytes; CEM-ML is **26,057,415 / 26,214,400** bytes. Fixed size ceilings, exports,
  build profiles and optimization passes are unchanged.
- `preservation.json`: all **2,109** prior evidence files and **543** historical
  files match retained hashes. The **233** unrelated dirty files other than the
  shared todo retain their initial bytes; todo is staged only for this task.

The seven MV-04 scenarios cover worker/fallback execution; empty versus one empty
string; binding removal/reattachment; reallocated equality; replay/retry;
wrong-type/scalar/mode/raw-input refusal; native wrapper/index/integrity/limit
refusals; normalization and ordered/duplicate request distinctions; normalized
acknowledgement; stale parent rejection; first-publication refusal; and explicit
checkpoint refusal while typed input is present. Full keyboard/range/reset and
typed resume matrices are deliberately not inferred from those focused checks.

The forms guidance was reviewed for native validity and form behavior. The
existing form adapter remains authoritative; no auto-submission, visual layout,
density or native-selection policy is introduced. CEM's adopted custom-control
and super-compact policies remain in force.

## Next at the MV-04 checkpoint

MV-05/MV-06 interaction and reset coverage, followed by MV-07 typed checkpoint/
lifecycle acceptance. MV-08 chooser integration follows those layers. Keep raw
pointer/editing failures, canonical target findings and device/AT acceptance open.
