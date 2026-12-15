# Guarded shared reset verification (MV-06)

Verified 2026-12-13 under the separately approved guarded reset policy in the
[typed multi-value contract](../../../docs/cem-typed-multi-value-contract.md).
**MV-06 passes its bounded Chromium checks.** The original three failing stories
and all intermediate failures remain retained, separate from the passing run.
At this checkpoint MV-07 and MV-08 were outstanding. See the subsequent
[MV-07 verification](typed-selection-checkpoint-verification.md).

## Behavior and ownership

The shared runtime now defers explicit native-form reset bindings to its existing
asynchronous render task. It copies the scalar/native event value at dispatch,
then checks final cancellation, connection, binding and scope ownership before
publication. A canceled proposal does not supersede an earlier valid update.
Later edits win; changes nested inside that same native reset event precede its
default action. Reset proposals are released on completion, disconnection and
scope disposal. Flush cleanup preserves newly queued reentrant proposals.

The browser reset algorithm fires a bubbling, cancelable event before resetting
associated controls; a canceled event stops that default action. See the
[HTML reset algorithm](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#resetting-a-form).
A document capture observer records trusted reset events without preventing,
redispatching or changing controls. Pending typed captures watch the real native
form association, including external native selects and the admitted capability's
ElementInternals form. Completed uncanceled resets retire older captures, including
captures made inside reset listeners. Changed form association invalidates capture.
Released witnesses no longer retain events. The same-realm registry uses weak
form/document ownership and keeps no runtime callback in the document listener.

Synthetic events do not prove native reset. They can still invoke an explicitly
authored reset binding after dispatch if uncanceled; this does not invent a
native default action. Native option defaults, local reset/restore, repeated
FormData entries and the absence of reset-generated input/change remain intact.
No component-local JavaScript, native value format, styles, token dimensions,
dense examples, tooltips or native text-selection behavior changed.

## Discriminating checks

The shared interaction/reset file now has 14 stories. Worker and forced-fallback
cases cover pending capture versus completed/canceled reset, paired shared-state
reset, a later edit, completed/canceled reset order in both directions, and
changes nested inside reset dispatch. Existing cases retain changed defaults,
silent setters, direct restore callbacks, required validity, repeated form entries,
control identity, focus, range anchor and outside-editor text selection.

Additional cases cover owner/form removal and reinsertion, scope disposal,
synthetic reset acceptance/cancellation, native external form association, capture
before/during/after reset, reassociation, and scalar attribute-binding publication.
The canonical select story uses actual browser keyboard and pointer input at
normal and super-compact densities, now including native reset-button clicks
with and without late cancellation. It checks that reset emits no input/change.

These tests do not add Firefox, Safari, physical touch, assistive-technology,
all-theme or operating-system autofill acceptance. Direct FACE restore-callback
invocation is distinct from a browser-history restore journey. MV-06 still
refused typed checkpoints. Paired demo acceptance remains MV-08.

## Evidence and verification

Raw outputs live in `dist/reports/typed-multivalue-reset-01/`; observer records
retain exact commands, arguments and process outcomes.

| Run | Result and interpretation |
| --- | --- |
| `browser-first` | 8/8 pass, including the three original MV-06 failures. |
| `browser-extended` | 10/12 pass; both new nested-reset ordering cases fail. The nested change stamp incorrectly suppressed the completed reset. |
| `browser-ordered` | 12/12 pass after associating nested writes with their active native reset receipt. |
| `typecheck-first` | Prepared scalar value was typed too broadly; retained compiler failure. Corrected to the existing TemplateValue contract. |
| `browser-guards`, `browser-final` | 33/34 and 56/57 pass respectively; scalar fixture text projection fails. |
| `scalar-fixture`, `scalar-diagnosis` | Retained fixture failure and diagnostic: a scalar string reused a form-owned state slice, which CEM populates with a form record. Moving the output did not repair that invalid fixture assumption. |
| `scalar-attribute` | 1 selected story passes using the existing scalar attribute-binding contract; 13 filtered, not claimed as passes. |
| `browser-accepted` | **57/57 pass**, six files: 14 interaction/reset, 7 typed-input, 9 capture, 2 event-batching, 2 form-event and 23 canonical select stories. |
| `typecheck-accepted` | `yarn nx run cem-elements:typecheck` passes. |
| `declarative` | `yarn nx run @epa-wg/cem-components:verify-declarative` passes. |
| `preservation.json` | All 2,168 prior evidence hashes and 543 historical hashes match. All 233 pre-existing dirty files besides the shared todo are byte-identical. |

The original MV-05/MV-06 failures remain in
`dist/reports/typed-multivalue-interaction-01/browser-first` and the
[historical interaction report](typed-selection-interaction-verification.md).
They were neither skipped nor converted to expected failures. Retained native
editing/coarse-input failures and separate keyboard evidence are unchanged.
No Rust/native codec semantics changed; this task makes no new native build or
WASM size claim. The passing browser target uses the existing build prerequisites.

The scalar fixture correction changes only the fixture, not form-state mirroring.
Shared behavior lives in `form-reset-publication.ts`, with scheduling in
`cem-elements.ts` and capture guards in `native-string-capture.ts`; the
choice-select provider contributes only its actual form owner. CEM theme
principles remain intact: no geometry, token defaults or density gates changed.

## Next at the MV-06 checkpoint

Implement MV-07 native checkpoint admission and fresh-runtime resume for typed
request/presence/replay state, preserving old non-opt-in compatibility and current
refusals until verified. Then integrate and verify the separate chooser in MV-08.
Clear context after this checkpoint is committed and pushed; use the active todo
and this report rather than rerunning completed matrices without a new cause.
