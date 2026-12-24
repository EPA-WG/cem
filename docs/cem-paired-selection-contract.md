# Paired single selection for Priority

**Design proposal, 2026-12-15.** The required behavior is decided. Before
either list accepts an interaction, its live selection, visible marker and
ARIA selection must agree with the owner's latest choice. The opt-in syntax
and implementation remain unapproved. [PS-01 failed](../packages/cem-components/docs/priority-task-feasibility.md)
when trusted input arrived before the queued update. The [isolated
exception](../packages/cem-components/docs/priority-modal-boundaries.md)
still missed rapid input on reopening. PS-02 is blocked.
The [PS-01 evidence review](../packages/cem-components/docs/priority-ps01-review.md)
separates hidden chooser lag, controlled return results and rapid
delivery failures. All 32 uninterrupted clicks in the
[immediate reopening comparison](../packages/cem-components/docs/priority-low-reopen.md)
missed the chooser even though first focus later showed the correct value.
The [Priority pilot](../packages/cem-components/docs/priority-chooser-pilot.md)
still runs with ordinary bindings. The owner [paused paired implementation
and fixture runs](../packages/cem-components/docs/priority-ps01-review.md#paired-work-paused)
with the original failures and target-size finding open.

## What counts as ready

Suppose the original shows Normal. Choose High, immediately open Larger
priority choices, then choose Normal. The first exposed chooser state must
show High. The second action must reach Normal and publish one change back
to Normal. On closing, the original must already show Normal when it becomes
interactive. Reopening must still show Normal.

For the **same owner revision and retained list**, require all three checks
together at each boundary below.

| Check | Required observation |
| --- | --- |
| Live | The host value, selected index, selected values and the selection used to suppress unchanged edits identify the same single enabled option as the scalar slice. |
| Visible | That row is in view and has the canonical selected treatment. The prior row has lost it. Check actual paint with focus and hover, including the forced-color outline. |
| Accessible | Exactly one option in that listbox has `aria-selected="true"`. Its identity and accessible name match the chosen row. The listbox exposes that selection to the accessibility tree. |

On entry, initialize the active descendant to the selected row. Preserve
[select navigation](../packages/cem-components/docs/select-contract.md)
afterwards. Hover, focus, `data-active` and `aria-activedescendant` alone
cannot establish selection. A hidden or inert peer can lag until it is
needed. Its state must be ready **before** exposing it. Inspect the prepared
state before native focus, then verify the first visible frame and the state
at input. A later passing sample cannot repair a failed earlier boundary.

The [sequencing experiment](../packages/cem-components/docs/priority-sequencing.md)
retained 112 edits with a silent live-value handoff. The previous row was
still selected in the DOM on 24/24 initial frames and at 56/56 rapid second
edits. Those observations establish a failure even without pixel or spoken
output measurements. Waiting for all three renders missed 24/24 rapid mouse
hits. Both strategies fail this contract.

## Proposed author opt-in

Use one literal `selection-pair` binding on each of three participants in
the same authored CEM-ML template. The name resolves to a scalar slice in
that template's owning instance. Here is the proposed change to the
[existing Priority example](../packages/cem-components/playgrounds/cem-select.html)
with options and presentation attributes omitted. This syntax is illustrative
and has no runtime support today.

```text
{slice @name=priority | normal}
{cem-select @selection-pair=priority @size=4
    @value="{$datadom.slices.priority}"
    @slice=priority @slice-event=change @slice-value="$target.value" | …}
{div @data-cem-density=normal |
    {cem-dialog @selection-pair=priority @mode=modal
        @slice=priority @slice-event=change @slice-value="$target.value" |
        {cem-select @selection-pair=priority @size=3
            @value="{$datadom.slices.priority}" | …}
    }
}
```

- Resolve by author instance, slice identity and current binding generation.
  The declaration adapter must retain that identity across body projection.
  Use explicit capability registrations. Never infer a pair from labels,
  IDs, equal values, a document search or matching names in different owners.
- Admit exactly one original persistent single listbox, one modal surface
  and one eager, retained single listbox in that surface. Both lists bind
  directly to the named scalar. Only the original and the modal's registered
  child may originate writes through the two existing change bindings.
  Capture the child's change once through the surface. Ignore unrelated
  bubbling changes for this binding.
- Limit the pilot to editable, ungrouped, static lists outside forms with
  identical ordered, unique string values, labels and enabled choices.
  Require the same initial default and a valid current value. Reject partial
  or duplicate registrations, alternate writers, computed expressions,
  deferred bodies, extra pairs on the same slice and unsupported modes.
- Report invalid declarations at binding time where possible. On invalid
  preparation, keep the dialog closed, clear busy state and use the existing
  `interaction-open-failed` path. Leave the original usable. Never silently
  open an unpaired fallback. Unmarked declarations keep existing behavior.

## Revision and interaction boundaries

The owner captures the scalar value and revision during the existing change
event. That captured state governs admission even while attributes still
reflect the previous render. Track the owner, binding generation, invocation
and revision together. No public setter, synthetic event or extra slice
write is required for synchronization.

1. **Prepare while closed.** Validate and index the retained option nodes
   before the launcher is needed. Preserve cancellable `cem-before-open`
   and the [native preparation lifecycle](cem-interaction-design.md).
   While pending, keep focus on the collapsed launcher and preserve busy
   reporting. Recheck the current revision after preparation and immediately
   before opening. A completed owner render alone proves nothing about the
   dialog or list.
2. **Enter.** Make the chooser ready for that revision before `showModal()`
   can move focus. Expose only the ready native modal. Report `cem-open`
   on actual opening. The first rapid pointer or key action following the
   launcher must reach the intended chooser target. Background hits, ignored
   input, a temporary blocking overlay and replayed events all fail, even
   when the final value happens to match.
3. **Edit.** Compare against the admitted choice. A different choice commits
   immediately through the usual single `input` then `change` sequence.
   Choosing the current value emits neither. Preserve that distinction for
   pointer and keyboard input. Before another interaction, the active list
   must represent the latest captured revision. Do not delay capture until
   close or merge separate user edits into one publication.
4. **Return.** Keep the original current while it is inert. Reconcile its
   live state and rendered selection even when the final slice equals its
   initial value and no attribute changes. Require agreement before native
   closure exposes the original. Done and Escape retain committed edits.
   Preserve cancellable `cem-before-close`, actual `cem-close` and
   [return focus to the invoker](../packages/cem-components/docs/dialog-contract.md).
   A cancelled close leaves the current modal usable. Test immediate reverse
   navigation and reopening without a settlement wait. Never trap a user in
   the dialog to obtain agreement. If closure can expose a stale original,
   record a failed return and stop adoption.
5. **Invalidate stale work.** Recheck identity and revision after every
   asynchronous step. Superseded results cannot apply, show, close, clear a
   newer busy state or take focus. Recompute from the current capture when
   only the revision changes. Abort pending work on cancellation, replacement
   or disconnect. Discard registrations on teardown and revalidate on
   reconnect. Never checkpoint live references or pending invocations.

### Scheduling constraint

Keep [event render batching](event-render-batching.md). Listeners capture
state immediately. Bubbling, nested events and microtask follow-ups finish
before a single queued render per affected instance. No synchronous render,
microtask-only flush, fixed delay or global settlement barrier is authorized.

For the first probe, have scalar capture invalidate both registered lists
for the new revision. Let each list read that revision directly in its
queued render task, independently of the slower owner → dialog → child
attribute path. Reuse the prevalidated rows to reconcile live selection,
ARIA and existing selected styling together. Check the revision again at
native admission. Track which revision each list applied. Discard older
echoes and treat an equal current echo as silent, preserving node identity,
focus and scroll. Keep runtime coordination generic and
[declarative](declarative-ui-principle.md).

The earlier `pair` experiment queued a full chooser render through its
value setter and missed all 24 rapid mouse hits. PS-01 must distinguish
time spent waiting for a task from time spent rendering. Use a disposable
page to measure the earliest permitted task with only the retained rows to
update. Record when the next input reaches the page relative to that task
and native opening, including cases where it arrives first.

**Stop if the next trusted input can outrun that task.** A pending launcher
does not protect the background. A test must demonstrate both correct hit
delivery and first-frame agreement under delayed rendering. Any change to
batching, native opening or input handling requires a separate decision.

## Verification and adoption

| Step | Evidence required to proceed |
| --- | --- |
| PS-01 | Test-only feasibility with the existing pilot and an isolated candidate. Record the failing control and candidate separately. Hold back owner, surface and peer work individually. Trace revision, target, native modality, focus, live selection and option markers at entry, first frame, before each edit, on return and on reopen. |
| PS-02 | After implementation approval, test binding validation, two owners with equal names, unrelated events, stale completions, cancelled open and close, replacement, disconnect and reconnect. Prove normal dialogs, unpaired lists and event batching retain their behavior. |
| PS-03 | Verify the compiled opt-in on Priority only. Repeat the interaction matrix, visual and accessibility checks, theme and density comparisons and focused regressions before considering any wider use. |

For PS-01 and PS-03 keep rapid and synchronized outcomes separate. Run
Chromium and Firefox with browser-driven mouse, emulated touch and keyboard input.
Use 320 and 1280 CSS pixels. Include every starting value, returns to the
start, third choices, same-choice controls, Home/End, immediate Done/Escape
and edits back on the original. Record trusted input targets and count
published events independently. Never insert a wait, retry or screenshot
between actions in a rapid run. Use separate visual and accessibility runs
for observations that perturb timing. Record first-frame DOM evidence,
paint, accessibility-tree evidence and manual spoken acceptance separately.

Preserve the normal-density chooser, all dense originals including
super-compact, CEM theme tokens, native text selection, supplemental tooltips
and keyboard focus. Compare the pilot's 68 settled profiles and 204 original
option geometries. Keep the [24 stale openings](../packages/cem-components/docs/priority-chooser-pilot.md),
[40 lost edits](../packages/cem-components/docs/priority-second-edits.md),
isolated failures, 192 spacing candidates and [56 multiple-selection losses](../packages/cem-components/docs/selection-chooser-paired-verification.md)
open with their raw evidence. This proposal grants no target-size exception
and makes no change to the [typed multi-value contract](cem-typed-multi-value-contract.md).
