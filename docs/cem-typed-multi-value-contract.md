# Shared typed multi-value selection contract

**Adopted 2026-12-13.** MV-01 through MV-08 have bounded verification below.
The owner authorized design after the
[multiple-selection assessment](../packages/cem-components/docs/selection-chooser-multiple-assessment.md).
This document governs the opt-in bindings. Existing scalar bindings retain
their behavior.

## Problem and scope

A multiple `cem-select` already maintains a set, exposes `selectedValues`, and
submits repeated native form entries. Its original declarative parent captured
only the first string through `$target.value`. Authored option `selected` flags
set reset defaults, not live selection. Pairing two controls therefore needs
both typed event capture and an explicit typed selection input.

The recommended first implementation admits capture from production
`choice-select` hosts in multiple mode and native `select[multiple]`. The first
write-back consumer is `choice-select` in multiple mode. Do not install new DOM
properties on native selects or interpret `selected-values` on arbitrary hosts.
The provider hook and native codec are shared runtime infrastructure; they do
not enable arbitrary property access or component-local JavaScript listeners.

Single selection, generic form serialization, tree selection, file lists,
checkbox-group aggregation, reset-event aggregation and native-select write-back
are outside this first adoption. Existing JS setters keep their current API.
There are no CSS, density, target-size, tooltip or text-selection changes.

## Adopted author-facing surface

| Surface | Meaning | Existing behavior retained |
| --- | --- | --- |
| `slice-value="$target.selectedValues"` | Reserved exact event selector: capture the admitted target's complete selection as a native string-sequence reference. | `$target.value`, aliases and default slice values remain scalar. No new arbitrary dotted-property evaluation. |
| Constructed native `selected-values` attribute on a multiple `choice-select` | Explicit request to replace live selection with a typed sequence. | Authored option `selected` continues to define reset defaults. |
| Existing `value-request` token | A changed nonempty token explicitly reapplies the current valid `selected-values`, even when its semantic value is unchanged. | Existing scalar replay is unchanged when no multi-value input is present. |

Use `change` for the ordinary committed-selection binding. `input` remains an
allowed explicit subscription; the runtime does not add automatic listeners or
turn input into change. Existing control dispatch order stays input then change.

The following CEM-ML binds both capture and write-back.

```cem
{cem-select @multiple=true @slice=people @slice-event=change
            @slice-value="$target.selectedValues" |
    {attribute @name=selected-values
               @value={dom:reference(datadom.slices.people.targets)}}
    {cem-option @value=ada @selected=true | Ada Lovelace}
    {cem-option @value=grace | Grace Hopper}
}
```

The owner initializes `people` with a native reference, for example
`dom:reference(("ada", "grace"))`, or uses `dom:reference(())` for an explicitly
empty selection. `.targets` accesses its ordered members. A second chooser binds
the same typed slice and captures its own changes. See the
[attendee prototype](../packages/cem-components/prototypes/selection-chooser.html)
for ownership, replay and native form composition.

**Receiver presence and conflicts:** a typed `selected-values` input is distinct
from no binding. Empty means clear; absence means no request. A raw DOM string,
including `selected-values="ada grace"`, is not a sequence codec. Reject it when
no authoritative native binding exists. Reject simultaneous authored `value` and
`selected-values`, even when either is empty, rather than inventing precedence.
Reject `selected-values` outside multiple mode. If switching to single mode,
remove the multi-value binding in the same publication. Removing a binding alone
retains live selection and releases control; it does not restore defaults.

These are opt-in rules. Existing pages that do not use the opt-in surface
must keep their present behavior and diagnostics.

## Value model and native boundary

A captured selection is **one native reference node whose ordered targets are
atomic strings**, including a reference with zero targets. This supplies a stable
artifact root for empty selection while retaining the existing CEM reference
semantics. Empty sequence and the single empty string are different values.

Whitespace, commas, quotes, line breaks and Unicode scalar values are exact;
there is no token splitting, trimming, JSON guessing, HTML parsing, implicit
`dom:text` conversion, or numeric/boolean coercion. Native receiver validation
may follow bounded references and output occurrences, but every terminal member
must be an atomic string. Element/text nodes, null, numbers, booleans, records,
arrays and malformed references are errors, not strings to coerce. Existing
public JS setters retain their existing coercion behavior; the new declarative
input is intentionally typed.

Capture reads the eligible control's live values synchronously while its event
is being handled. Browser primitives are an explicitly named **control-value
boundary**, not an imported document model. Add a narrow native constructor and
extractor for ordered string references: CEM-ML owns validation and CEMV graph
construction; CEM-QL consumes retained native values. The browser may hold a
short-lived copy of primitive strings at that boundary, but snapshots, workers
and durable state carry opaque artifacts, never a JS array-shaped document.
Do not serialize a graph to JSON and reparse it, or decode CEMV in JavaScript.
The exact native/wasm ABI spelling is an implementation detail, subject to
native tests; it must not add a second external-data parser.

Native strings require valid Unicode scalar sequences. The new boundary must
refuse an unpaired UTF-16 surrogate before lossy UTF-8 encoding; it must not
silently replace it. This refusal applies only to the opt-in typed channel and
must leave the control's original browser value and existing scalar API intact.

Reuse [CEMV/native transport](cemt-native-values.md#portable-artifacts-accepted-r08-transport):

- Store capture in `DataIslandSnapshot.nativeSlices`; its scalar `slices` entry
  stays null. The captured reference is a direct native root, without an invented
  `slice-value` attribute wrapper. Existing constructed-attribute events continue
  using their validated wrappers.
- Leave `SerializedEventTarget.value` and `SerializedEventPayload.sliceValue`
  compatible. Do not add a parallel `selectedValues` JSON array to event metadata.
  The destination native slice is the full selected value; existing event metadata
  retains target/type/revision. Reading `$event.target.selectedValues` is not an
  additional spelling in this first scope.
- Receive constructed `selected-values` through the native attribute channel.
  Validate/unwrap its actual attribute name before checking its reference value.
  Browser attribute text is a projection, never the authority.
- Reuse `cem-native-slices-v1` and native attribute envelopes. No new CEMV node kind
  or binary version is required by this design; any discovered need to change a
  version must be reviewed explicitly. Temporary handles stay local and are released.
- Honor existing inherited native-value ceilings (currently 16 MiB, 100,000 values,
  depth 128 by default) and any lower control/checkpoint limits. They are maxima,
  not a promise that every sequence fits every channel. Refuse rather than truncate.

See the [import boundary](cem-data-import-principle.md) and
[native slice lifecycle](cem-element-lifecycle-principle.md#native-slice-values).

## Capture, event ordering and settlement

Admission is by the runtime's registered capability/provider identity for
`choice-select`, or by a real native multiple select. `formAssociated=true` or
a same-named getter on an arbitrary custom element is not sufficient. A descendant
click is not retargeted into a selection event; the existing host-owned input or
change is the source. No fabricated trusted event or new commit event is emitted.
A native select's selected options are read in option order, without inventing
new disabled-selection filtering at capture. The custom select supplies its own
already-normalized public selection.

1. Resolve the exact target and subscription, synchronously copy selection and
   stamp the existing owner/connection generation plus event sequence.
2. Convert/validate through the native constructor. Repeated reads for the same
   event/target may share that immutable capture; do not reread live state after
   awaiting conversion. Disconnected/replaced ownership cannot publish later.
3. Serialize work for each owner/slice in observed event order. A later event wins
   even when its conversion finishes earlier; older work cannot resurrect stale
   selection after that later event succeeds or fails. Record diagnostics for a
   failed capture and retain the last successfully published slice.
4. Publish native slices and event revisions through the existing event/render
   batching path. Let synchronous bubbling and follow-up events finish before
   rendering. One completed event burst produces one final owner render; separately
   timed user actions remain separate bursts. Never render each item in a selection.
5. A capture failure does not roll back the user's native/control selection or
   emit replacement events. Settlement uses the existing diagnostic/error rules;
   no unhandled async rejection or permanently pending owner is acceptable.

A subscription to both input and change records both events in order. Equal
selections can reuse a validated native value, but may not erase an observed event
revision. Allocation identity/content hashes alone are insufficient for semantic
equality when equivalent values carry different provenance.

In the paired chooser the most recent complete selection is authoritative.
The owner does not infer toggle operations or merge sets across controls.
Before the next render, the other control can still show the previous selection.
A change there can therefore omit an earlier toggle. Verify convergence to the
last observed selection separately from the user's cumulative toggle intent.

## Application of a typed request

The receiver validates the whole request before changing selection, validity,
form contribution, focus or retained DOM. Missing input is never substituted for
invalid input. A failed update retains the last committed result and records a
bounded diagnostic; on first render, follow existing failed-render behavior rather
than publishing a partially initialized control.

Track the last **successfully consumed authored sequence**, binding presence and
request token independently from live selection and authored defaults. Compare
exact ordered string sequences after reference expansion, before option filtering;
reordered/duplicated authored input is a different request, even if normalization
produces the same set. Reallocated equal sequences are not fresh requests.

| Trigger | Action |
| --- | --- |
| First valid typed binding, or reattachment after its removal | Apply once; do not change reset defaults. |
| Different authored sequence | Apply once. |
| Same sequence, unchanged token, unrelated render | Preserve the current user/API/reset/restored selection. |
| Changed nonempty `value-request` with valid binding | Reapply once; advance token only with successful publication. |
| Binding removed | Keep live selection; stop tracking it as a controlled input. |
| User pointer/keyboard change | Keep existing immediate multi-select behavior and input/change pair; publish through opted-in parent binding. |
| Native form reset or state restore | Keep existing local reset/restore behavior, without input/change; equal old authored bindings do not immediately undo it. |
| Payload/options changed without a fresh selection request | Keep existing payload normalization and defaults rules; do not replay a stale request to newly added options. |

Normalization is owned by `choice-select`: retain enabled known options, remove
duplicates, and expose/submit in option order. Unknown/disabled members are dropped
as the existing setter does, not turned into validation errors. Empty stays empty;
no fallback choice is added. Required validity and repeated form entries remain
owned by the existing form adapter. Programmatic request application is silent.

Preserve the existing control node and document focus. Apply the existing setter's
active-option behavior only for an actual replacement. A mirrored request whose
normalized set already equals live selection is an acknowledgement: record the
request without resetting active descendant, range anchor or scrolling. An
explicit replay may use the existing replacement behavior. This prevents ordinary
parent echoes from interrupting Shift-range selection or keyboard movement.
Neither path may steal focus from a different control or touch text selection.

Capture/publication guards must also reject stale render plans prepared before a
newer local user edit. A newer explicit authored request remains authoritative;
a delayed old parent result must not overwrite that edit. Bind request revisions
to the existing owner publication/settlement rules, not a guessed delay.

## Reset, restoration and recovery boundaries

This contract does not redefine option defaults, make reset emit change, or
aggregate an entire form into a multi-value event. The dense form owner resets
locally as it does now. A paired chooser outside the form needs an explicit
parent-owned reset of its shared typed state; existing native constructed
`slice-value` values are the intended building block, not a new JS listener.

The owner approved guarded shared reset handling on 2026-12-13. Explicit
form-target reset bindings snapshot their value during dispatch and publish in
the existing asynchronous owner render task, after bubbling and cancellation.
Canceled proposals do not publish or supersede earlier valid edits. Connection,
binding and declaration-scope guards retire obsolete proposals. An edit after
`reset()` returns stays newer; a change dispatched inside that reset's listener
precedes its native default action.

Pending typed captures use actual native form association (including external
native selects and the admitted custom control's ElementInternals form). A
completed uncanceled native reset retires older captures, including captures
made during its dispatch. Canceled and synthetic reset events do not prove that
native controls reset. An uncanceled synthetic event can still invoke an explicit
authored reset binding after dispatch; it does not acquire a browser default action.
This is not form-wide event aggregation and does not change option defaults,
native selection, or reset's silence. The paired chooser explicitly binds
form reset to the shared empty default and replays it on both controls.

Saved native slices and attributes retain their CEMV values under the existing
admission and privacy rules. The optional `authoredSelection` field of the
`choice-select` capability stores its consumed native attribute capsule. This
uses the existing checkpoint artifact and root index. The existing `valueRequest`
holds the consumed token. Missing means unbound, including old checkpoints.
An empty reference is a present request to clear. Explicit null is invalid.
Older validators that do not recognize the field refuse the new typed state.

The [checkpoint contract](committed-checkpoints.md) requires native validation
at capture and on the fresh generation. A retained controller must match the
sealed bytes, original form owner, live selection and consumed request through
activation. This preserves edits, reset defaults, focus and active/range state
when the first fresh render receives an equal sequence. A new replay token
still applies the request once. The same retained-owner requirement applies
to an empty selection. Copying markup into another document does not authorize
recovery.

Do not mark a checkpoint ready while capture/publication is pending. Disconnect,
rebind, cancellation and scope disposal retire old captures/handles. Recovery
retains the latest admitted selection, native form state and focus under existing
policies; this design adds no automatic recovery or credential exception.

## Required fixture plan and implementation order

These are acceptance specifications. MV-01/MV-02 implementation evidence is
recorded in the [native verification report](../packages/cem-elements/docs/typed-multivalue-native-verification.md);
MV-03 native/WASM capture and ordered publication are verified in the
[capture report](../packages/cem-elements/docs/typed-multivalue-capture-verification.md).
MV-04 typed input, equality, replay and refusal are verified in the
[input report](../packages/cem-elements/docs/typed-selection-input-verification.md).
MV-05 passes bounded Chromium worker/fallback and canonical native-input checks.
MV-06 guarded reset handling passes the [reset verification](../packages/cem-elements/docs/typed-selection-reset-verification.md).
The original pending-capture/reset and canceled paired-reset failures remain in
the [historical interaction report](../packages/cem-elements/docs/typed-selection-interaction-verification.md).
MV-07 passes native admission and bounded Chromium worker/fallback
[checkpoint and resume verification](../packages/cem-elements/docs/typed-selection-checkpoint-verification.md).
MV-08 verifies [paired chooser integration](../packages/cem-components/docs/selection-chooser-paired-verification.md)
in Chromium and Firefox. Rapid cumulative toggles remain a separate failure.
Keep raw failures separate from subsequent passing results.

| ID | Layer | Required discriminating cases |
| --- | --- | --- |
| MV-01 | Native constructor/receiver | Empty vs one empty string; spaces/comma/quotes/newline/non-BMP text; ordered strings/repeated references; malformed graph, wrong type/wrapper and unpaired-surrogate refusal; no lossy conversion. |
| MV-02 | Native transport | Encode/decode through worker, fallback and saved envelopes; equivalent values with different provenance; inherited limits; cleanup on refusal/cancel; no DOM text or JSON reconstruction. |
| MV-03 | Runtime capture | Native multiple select and admitted choice-select; reject impostor getter, single mode and descendant target; capture before async work; input/change and nested burst ordering; later failure cannot publish an older event. |
| MV-04 | Controlled input | Changed/equal/reallocated sequences, empty/absent/removal/re-add, scalar conflict, mode transition, request replay and retry; invalid input leaves state intact; unknown/disabled/duplicate normalization. |
| MV-05 | Interaction preservation | Parent echo during keyboard/Shift range, Ctrl/Cmd+A, toggle and disabled skip; same node, active row/range anchor and focus; no extra events or document scroll. |
| MV-06 | Reset/restore | Local reset, canceled reset, defaults changes, pending event/reset ordering, silent JS setters and native state restore; unchanged authored input must not undo reset. Paired reset needs its separate owner proof. |
| MV-07 | Checkpoint/lifecycle | Old non-opt-in checkpoints, new typed state, field validation, generation changes, fresh-runtime resume, pending refusal and budget/credential boundaries. |
| MV-08 | Chooser integration | Only after lower layers pass: bidirectional add/remove/clear, rapid alternating edits, one dense form owner, external reset/submit, native form entries, both densities, narrow/text-spacing/theme/forced-color profiles. Keep original failed probe evidence separate. |

Native ownership belongs in `cem_ml` value construction/validation and `cem_ql`
native-value/render adapters. Browser capture/batching/native channel plumbing
belongs in `cem-elements`; `choice-select` consumes that shared input. The
`cem-select` XHTML declaration and normative documentation are updated only when
the approved behavior exists. Colocated select stories verify the consumer;
shared runtime stories verify capture/settlement. No implementation lives in the
chooser page or its test runner.

Rebuild affected native/WASM/runtime artifacts through the known Nx gates
after native semantics pass. Keep fixed WASM size budgets and existing style
failures separate.

## Adoption decision

Adopted 2026-12-13 as the basis for native fixtures and implementation, including
strict typed input/conflict refusal, change-triggered application, explicit replay
and echo preservation. Guarded shared reset handling was separately approved on 2026-12-13 and is
documented above. MV-08 retains the approved latest-complete-selection rule.

The [prior diagnostic outcomes](../packages/cem-components/docs/selection-chooser-multiple-assessment.md)
remain raw evidence of the earlier implementation. The chooser prototype
leaves canonical target, native editing and device acceptance open.

## Historical design verification

This proposal was checked against the source at `7e80ef5d`, the native-value and
lifecycle contracts, the select's request/reset/normalization logic, and the
retained eight-case browser assessment. No runtime or browser tests were rerun
for this documentation-only task; prior passing tests are not evidence that the
proposed APIs work. At that design checkpoint, all implementation fixtures remained outstanding.
Current implementation evidence is linked above.
Repository links and whitespace were checked. All 2,040 prior chooser/paint
artifacts and the separate 543-file historical manifest retain their hashes.
Shipped demos, probes, native selection, tooltips and existing dirty work are
unchanged by this design.
