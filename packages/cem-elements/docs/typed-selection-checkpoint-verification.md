# Typed selection checkpoint and resume (MV-07)

Verified 2026-12-14 for native admission and Chromium worker and fallback
resume. The separate empty-password-field failure recorded below was repaired
after MV-07.

This work follows the [typed selection contract](../../../docs/cem-typed-multi-value-contract.md)
and [committed checkpoint policy](../../../docs/committed-checkpoints.md).
It covers explicit replacement of the native processing generation while the
original browser owners and controls remain connected. A copied island, generic
hydration, browser-history restoration and automatic application restart remain
outside that contract.

## Saved state

A multiple choice can have different live, default and authored selections.
For example, the parent requests Beta and Gamma, the control defaults to Alpha,
and a silent edit leaves only Gamma selected. The first fresh render must retain
Gamma. A changed nonempty replay token must still apply Beta and Gamma once.
Reset must still restore Alpha.

The optional `authoredSelection` field in the existing `choice-select` runtime
record holds the consumed native `selected-values` attribute capsule. It uses the
existing content hash, base64 CEMV artifact and root index. The existing
`valueRequest` holds the consumed token. Live selection, authored defaults,
active option, range anchor and focus retain their existing fields. The parent
continues to store event capture in its native slice envelope. No additional
selection array, codec, CEMV version or private runtime handle is serialized.

Field omission is the legacy and unbound case. An empty native reference is a
present clear request. One empty string is distinct from both. Explicit null,
duplicate fields, unknown capsule fields, a non-string token, a scalar conflict,
wrong mode, invalid hash/index/wrapper and non-string members refuse admission.
The old validator rejects the added field, so unsupported readers cannot silently
replay a request.

## Admission and lifecycle

The CEM-ML validator decodes the existing native capsule once. It checks the
artifact and its provenance with the shared checkpoint reader and reuses the
typed receiver's strict attribute and string expansion rules on that graph.
The existing 256 KiB combined source cap, 4,096-value and depth-64 checkpoint
ceilings and 512 KiB runtime envelope still apply. Lower runtime limits remain
in force at input and fresh render. No budget or privacy policy changed.

The browser checks the current projected binding against the independently
copied consumed request, including bytes, hash and root index. It checks mode,
scalar conflicts, the consumed token, edit and render revisions, pending model,
credential annotations and existing form ownership. Pending typed conversion
and queued reset publication prevent a ready checkpoint. The original retained
form adapter keeps the host and control identities, form and input revision
current through activation. A changed edit revision retires a prepared handoff
even if the visible set has returned to its old value.

The fresh processing host validates the sealed runtime state again. The
retained controller must match that state before activation. Fresh evaluation
uses the existing semantic equality and replay rules. It preserves native focus,
selection and form internals without a new input event or submission.

## Browser checks

The isolated scenarios in `checkpoint-publication.stories.ts` use the packaged
runtime, the canonical select declaration, a declarative parent binding and a
real native form. Each successful scenario closes and retires the original
generation, allocates a fresh one, resumes both owners, captures again and
retires the replacement generation.

- Worker and owned fallback preserve a live edit differing from the consumed
  request. The empty-request scenario verifies required validity on replay.
  All three check repeated FormData entries, retained nodes, event receipts,
  equal-token behavior, one-shot replay, removal, reattachment, fresh event
  capture and reset. Immediate checkpoint attempts during capture and reset fail.
- The focused fallback starts with Alpha active, Beta as range anchor and
  Gamma selected. The other runs preserve an outside editor's backward native
  selection. The keyboard events used to establish the anchor are synthetic.
- Guard scenarios refuse a credential annotation, changed bytes before
  preparation and after preparation, a late replay token, a late silent edit,
  an edit that returns to the saved set, disconnection and scope disposal.
  Refused handoffs preserve the live state.
- The earlier MV-04 temporary refusal assertion now checks a present empty
  capsule and omission on removal. Its [original verification](typed-selection-input-verification.md)
  remains historical evidence.

## Evidence

Observer output under `dist/reports/typed-multivalue-checkpoint-01/` retains
commands, process outcomes and logs. Historical and intermediate failures are
kept separately from acceptance.

- `native-red` reproduced the original format refusal. `native-regression`
  passed 53 tests. `native-final` passed 54 tests, including the shared budget,
  malformed/duplicate field and legacy omission cases. `native-formatted`
  passed the same 54 after rustfmt wrapped the deserializer signature.
- `previous-validator-package` paired the new browser adapter with the previous
  WASM validator for a compatibility probe. `previous-validator-browser` could
  not load Storybook while the markup package was rebuilding. No tests ran.
  `previous-validator-direct` reached the same isolated fixture in Chromium and
  confirmed explicit format refusal on both old native paths.
- `debug-fresh` and `debug-guards` exercised ten scenarios on isolated pre-optimization
  compiler output. `debug-focus` initially expected a silent setter to establish
  the range anchor. `debug-focus-receipts` recorded anchor 0 both before and
  after resume. `debug-focus-keyboard` passed with keyboard toggles establishing
  the distinct anchor and an explicit pre-capture assertion. `debug-roundtrip`
  rejected a late edit that restored the saved values. Diagnostic runs are
  separate from optimized-package verification.
- `wasm-build` produced the optimized 24,760,792-byte CEM-QL module.
  `runtime-build` packaged 14 runtime assets. The vendored module's SHA-256
  matches the build output. `optimized-direct` passed all eleven Chromium
  scenarios against that package in isolation.
- `markup-build` produced a 26,050,764-byte CEM-ML module. Both optimized
  modules passed the unchanged 26,214,400-byte limit and import/export checks.
  `typecheck` passed.
- `browser-checkpoint` recorded seven passing stories and the credential
  failure below. `browser-forms` ran the same seven form and choice stories
  separately. All passed, including three typed stories with eleven scenarios.
  The 99 other stories were filtered out. `browser-regression` passed all 57
  selection, capture, batching, form-event and canonical select stories,
  including normal and super-compact browser input checks.
- `declarative` passed from the Nx cache for 59 declarative components.
  `preservation.json` checks 2,215 prior evidence files, 543 historical files
  and 233 unrelated working files against their original hashes. The shared
  todo file is reviewed separately.

## Separate empty-credential failure

`EmptyCredentialControlsAndEnteredValueRefusal` reached the canonical password
field after the raw controls. Its first empty field capture returned
`cem.checkpoint.unavailable`. The [privacy policy](../../../docs/committed-checkpoints.md#credential-privacy-policy-for-live-login-recovery)
allows the provider's empty value and boolean disabled slices. The provider
also supplies a generated `formControlId` for label association.

`credential-baseline` reproduced the refusal on worker and fallback with
the pre-MV-07 browser sources at `c7ceb606` and the previous optimized
24,767,334-byte module. The field's ID matched its instance ID plus `-control`.
A read-only comparison omitting that single key from a copy of the provider
slices produced a valid fingerprint. No checkpoint was published from the copy.
MV-07 kept the credential allowlist intact. The subsequent
[credential checkpoint repair](../../cem-components/docs/selection-chooser-paired-verification.md#credential-checkpoint-guards)
admits only the exact generated ID for the same owner. These original failures
remain part of the record.

## Remaining scope

[MV-08](../../cem-components/docs/selection-chooser-paired-verification.md)
covers the separate paired chooser, rapid alternating edits, native
submission and reset ownership, narrow layouts, theme and forced-color profiles.
Dense originals and supplemental tooltips retain their existing styling and
behavior. This runtime work changes no theme token or density gate. It adds no
Firefox, hardware, OS autofill or assistive-technology acceptance. Retain the
earlier raw editing and pointer failures and independent keyboard evidence.
