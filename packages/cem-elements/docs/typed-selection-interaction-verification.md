# Typed selection interaction and reset (MV-05/MV-06)

Verified 2026-12-13 against the
[adopted contract](../../../docs/cem-typed-multi-value-contract.md).
**Historical checkpoint:** MV-05 passed its bounded Chromium checks. MV-06
then retained three failing stories across two reset-ordering/cancellation causes.
The approved repair and later passing results are recorded separately in the
[MV-06 reset verification](typed-selection-reset-verification.md). The failures
below remain historical evidence; this initial checkpoint changed no production
behavior or dense example.

## Passing scope

`native-selection-interaction.stories.ts` exercises the shared capability in
worker and forced fallback modes. The interaction cases check actual parent
capture/typed write-back, disabled-option skipping, Space toggle, Shift-End
range continuation, Ctrl/Cmd+A, repeated select-all, option clicks, event pairs,
form entries, control identity, focus and document scroll. The range case keeps
Alpha selected while the anchor is Charlie: an echo that resets the anchor to
Alpha would wrongly add Beta, so the assertion distinguishes preserved range
state from a visually equivalent selection.

Local reset/restore cases keep a constant typed request while resetting to
original and changed defaults, canceling a later reset, using silent setters,
and invoking the produced element's `formStateRestoreCallback` with FormData,
null and a string. Unrelated parent renders preserve the local result. Repeated
form entries, required validity, silence, control identity, outside editor focus
and its selection range pass. Direct restore-callback invocation is not an
operating-system autofill or browser-history journey.

The colocated canonical `TypedEchoKeyboardAndReset` story additionally uses the
native browser input driver in **normal and super-compact** density. Trusted
keyboard movement, range continuation, select-all and native option clicking
pass with the production declaration, followed by local reset and unchanged
parent input. CEM token definitions, canonical styles, supplemental tooltips,
dense originals and native text-selection behavior are unchanged. This is not a
new all-theme, coarse-pointer, Firefox or physical-device acceptance matrix.

## Retained failures and causes

### A pending capture undoes a completed local reset

Starting with Alpha, Space adds Beta and queues typed change capture. Calling
`form.reset()` before capture settlement immediately restores Alpha. After
settlement, selection becomes Alpha + Beta again, in both worker and fallback.
The expected post-settlement selection remains Alpha. The canceled version of
this sequence passes: Alpha + Beta correctly remains selected.

Capture admission currently guards connection/provider ownership, but a local
reset does not retire the earlier capture. The parent's snapshot occurs after
reset, so MV-04's older-*parent-frame* guard cannot distinguish this earlier
*event* value from a new request. Keep those two ordering boundaries separate.

### A paired reset binding publishes despite later cancellation

A form explicitly binds `slice-event="reset"` to a constructed native default
reference; its select and a separate non-form select consume the same typed
slice. An uncanceled reset synchronizes both to Alpha. Starting again at Beta,
a later bubbling listener calls `preventDefault()`. The browser cancels local
reset, but the declarative binding already published Alpha and both controls
change to Alpha after settlement. Expected: both remain Beta.

At this historical checkpoint, `writeSlicesFromEvent` wrote explicit reset-bound values immediately,
before later listeners determine cancellation. This is the generic reset
boundary that the adopted contract requires an owner decision to revise; it
cannot be repaired by a chooser-local JavaScript listener.

Recommendation at this historical checkpoint (subsequently approved): defer explicit form-reset binding
publication until dispatch finishes, skip canceled reset publications, and retire
older captures only for a completed reset. Preserve event ordering, owner/scope
lifetimes, native defaults and silence; do not add a reset-generated change event
or a second selection channel. The canceled path must also preserve the pending
valid change capture. Exact synthetic-event/lifecycle admission needs to remain
explicit in that follow-up, rather than treating every observed reset event as
proof that native controls reset.

## Evidence

Raw outputs: `dist/reports/typed-multivalue-interaction-01/`.

- `browser-first`: **5 pass / 3 fail**. Passing: worker/fallback interaction,
  worker/fallback local reset/restore, pending canceled reset. Failing: pending
  completed reset in both modes and late-canceled paired reset. Failure
  assertions remain intact; these are not expected-failure or skipped tests.
- `canonical-first`: **1 pass / 22 intentionally filtered**. The new browser
  journey executes both normal and super-compact density. Filtered stories are
  not newly counted passes.
- `declarative`: 59 canonical components and zero legacy implementations; pass.
- `preservation.json`: **2,157** prior evidence files and **543** historical files
  match their retained hashes. All **233** pre-existing dirty files other than
  the shared todo remain byte-identical; only this task's todo hunks are staged.
- Earlier MV-04/native/build evidence remains separate. No Rust/WASM or runtime
  production code changed, so no new native build or native acceptance is claimed.

## Next at that checkpoint

Resolve the reset contract decision, repair and rerun the failing sequences,
then complete MV-06 reset ordering. MV-07 typed checkpoint/resume support and
MV-08 chooser integration remain pending. Preserve raw pointer/editing failures,
canonical target findings and device/assistive-technology acceptance separately.
