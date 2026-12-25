# Priority PS-01 acceptance review

The [live example](mw-software-review.md#density-and-target-access) now
resizes a single list. The paired pilot remains at revision `b773f8e7`.

**PS-01 failed the delivery requirement. PS-02 remains blocked.**
This review covers the retained evidence through `46193d40`.
The [contract](../../../docs/cem-paired-selection-contract.md#what-counts-as-ready)
requires the next trusted input to reach the intended control with the
current selection already live, visible and accessible. A hidden peer
may lag until exposure. A missed action remains a failure even if both
lists agree at settlement.

## Paired work paused

The owner paused paired implementation and further paired fixture runs.
Keep the [ordinary Priority pilot](priority-chooser-pilot.md), dense original
and all raw failures. The target-size finding remains open.

Resume only on explicit direction. Any future timing review would need to
explain how the native dialog could open before the earliest next input
while preserving cancellation, native focus and event batching. The
[scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
still applies. No opt-in syntax, implementation or input change is approved.

## Evidence that determines the verdict

1. **Initial launch failed.** In the [queued candidate](priority-task-feasibility.md#rapid-candidate-results),
   43 of 212 rapid sequences delivered the next action before both the
   task and native opening. Of those, 37 had no injected delay. The opening
   frame sample was current in 167 trials and unavailable before the edit in 45.
   An unavailable frame cannot establish first-frame agreement.
2. **Immediate reopening failed independently.** After the original
   captured Low, [all 32 uninterrupted clicks](priority-low-reopen.md)
   arrived before reconciliation began. Sixteen hit the original list
   container, twelve a div and four the launcher. All 32 later showed
   Low at admission and first focus. Waiting for visibility or settling
   before reopening delivered 32/32 actions in each separate control.
   The first focus sample alone would miss every delivery failure.
3. **Delayed work remains unverified on immediate return.** The
   [selection-only comparison](priority-selection-only.md) passed
   195/212 immediate sequences. Five had interaction failures. In the
   other twelve the targeted chooser render never started in time for
   the requested hold. All 72 holds ran in the separate settled-reopen
   comparisons. Those cannot fill the twelve missing observations.

## What the later fixtures establish

These results apply to different disposable candidates. Counts overlap
across boundaries. No single candidate has demonstrated every requirement.

| Contract boundary | Evidence | Limit |
| --- | --- | --- |
| Enter and receive the first edit | [Launch keys](priority-launch-keys.md) delivered Home in 48 uninterrupted and 48 observed sequences. [Click markers](priority-click-markers.md) aligned all 48 rapid and 48 observed pointer launches. | Specific initial routes passed. Neither result resolves the earlier task race or the 32 immediate reopening misses. |
| Active selection before the next action | [Initial local markers](priority-initial-local.md) aligned the original in 192 keyboard sequences. [Active markers](priority-active-markers.md) corrected the sampled Tab, Escape and veto boundaries. [List-only reveal](priority-chooser-reveal.md) removed sampled clipping in 288 sequences. | Reveal still recorded ten first-focus selection mismatches and one at the first endpoint key. Geometry alone cannot establish current selection. |
| Change versus repeat | [Trusted clicks](priority-click-markers.md) aligned 288 changes and kept 64 repeats silent. Eight hidden originals still lagged at settlement. | Preserve hidden failures separately. An inert peer must agree before exposure. |
| Done, Escape and reverse navigation | [All 64 returns](priority-click-return.md) agreed before native launcher focus. [Late High protection](priority-high-protection.md) aligned all 96 return clicks across Normal, Low and High. | Later work can still change a live value or markers after focus. The [320px trace](priority-first-high.md) separated one scalar rollback from two late marker patches. |
| Superseded requests | The [dialog capture guard](priority-dialog-guard.md) retained all 64 Low edits. It rejected 31 older requests. One identical, already-consumed request bypassed the guard. | Keep 29 accepted older High reads matching revision 5 as strict failures. Equal values alone cannot establish revision safety. |
| Unstamped scalar after reverse focus | The [scalar handoff](priority-scalar-handoff.md) prevented the saved rollback in both engines. In the [controlled click comparison](priority-scalar-click.md), seven High clicks went silent with the handoff off. All 16 clicks published with it on. | The enabled arm rejected 12 reads. Four were superseded, plus two in the disabled arm. Setup waited for visibility and the test ended before reopening. This is controlled return evidence only. |
| Presentation and accessibility | The [presentation samples](priority-task-feasibility.md#separate-presentation-evidence) covered stationary Light and emulated forced colors at 320px. Chromium included tree checks. Firefox snapshots were DOM-derived. | Rapid first-frame paint, focus and hover treatment, forced-color outlines, accessible names and tree selection still need evidence together. Spoken acceptance remains separate. |

## Scope of any future verification

Only reopen feasibility work for a specific design that addresses the
delivery failure. Keep rapid and synchronized evidence separate. For
the same candidate, the [verification matrix](../../../docs/cem-paired-selection-contract.md#verification-and-adoption)
requires both browsers and widths, mouse, emulated touch and keyboard,
all starting choices, changes, repeats, third choices, cancellation,
immediate return and reopening. Record actual holds and first-frame
observations separately from later focus and settlement. Preserve all
prior controls and failures.

PS-02 covers binding validation, isolation across owners, unrelated
events, cancellation, replacement, disconnect and reconnect after
implementation approval. PS-03 covers the compiled opt-in and the
comparison against 68 settled profiles and 204 original option geometries.
Neither stage is authorized. Keep dense originals, super-compact sizing,
native selection, supplemental tooltips and the normal-density chooser.
The 192 spacing candidates and [56 multiple-selection losses](selection-chooser-paired-verification.md)
remain independent. No target-size exception follows.

## Historical keyboard baseline

The [chooser repeat fixture](priority-chooser-repeat.md) ran 240 sequences
in Chromium and Firefox, at 320 and 1280 CSS px, with ordinary and vetoed
closes and a fresh-page subset at 320. It starts recording after the
initial opening and a settlement wait. Reopening uses immediate Tab and
Enter, then waits for native visibility and focus before the chooser key.
It cannot establish rapid first-action delivery during preparation.

| Boundary | Observed state | Acceptance |
| --- | --- | --- |
| Initial chooser key | Live and selected markers agreed in 240/240. High extended 2 CSS px below the visible area in 26. | Exposed visibility failure even after waiting. |
| First dense edit, keyup | The closed chooser lagged in live value and markers in 240/240. | Hidden peer. Retain every strict `closed selection` failure. |
| Tab on original, then Enter on launcher | At **each** key, all 240 original lists had the new live value and the previous ARIA selection and computed outline. | Exposed failure at Tab while the original still had focus. The original remained visible through launcher activation. |
| Immediate reopening | Chooser live value and markers agreed in 240/240 at admission, first focus and the first chooser edit. The selected row was visible and outlined at focus and edit. | Pass at sampled boundaries only. Focus and shown events cannot establish first-frame paint. |
| First Escape in reopened chooser | All 120 changes still showed the previous ARIA selection and outline. All 120 repeats agreed. | Exposed failure before dismissal. |
| Same option key after veto, then second Escape | At each key, all 48 changed cases still showed the previous selection. All 48 repeat controls agreed. Both groups retained the current live value. | Exposed failure while the modal remains usable. These cases overlap the first Escape counts. |
| Original at admitted close and next dense key | Live value, selection markers, outline and visibility agreed at each of 480 closes and 480 reverse edits. Launcher returns and all 192 vetoes passed their route checks. | Sampled return passed. Entry and same-list failures remain. |
| First page sample after final dense key | The focused original agreed in 240/240. The closed chooser had 53 stale marker sets, including 23 stale live values. | Hidden lag. No subsequent opening was measured after this sample. |
| Ordered settlement | Both lists agreed in 240/240. All 120 final changes emitted once and all 120 repeats were silent. | Convergence passed. All ten strict runs still exited 1. |

Counts refer to observations at a boundary. They overlap across rows.
The trace records computed solid outlines, row bounds and DOM attributes.
It cannot establish how many frames were painted or what a screen reader
announced. The earlier [consecutive-key comparison](priority-consecutive.md)
also found stale markers at 106 of 528 delivered third keys.

## Other retained controls

The [ordinary pilot](priority-chooser-pilot.md) recorded 24 stale opening
frames and [40 lost rapid returns](priority-second-edits.md). The
[guarded modal boundary](priority-modal-boundaries.md) passed 211/212
rapid runs with settled reopening and 66/212 with immediate reopening.
The [processing shortcut](priority-processing.md) passed 264/264 at
320px in Chromium touch only. The [shared refocus repair](priority-refocus.md#shared-runtime)
preserved 248 observed launcher returns. Eight sequences never reached
return. These studies isolate different causes and cannot be pooled.

## Reproduce the review

Use the retained [keyboard evidence](priority-chooser-repeat.md#reproduction).
The first command checks the existing audit byte for byte. The second
reads the same traces and counts additional boundaries against the owner
revision and value without changing the verdicts.

```bash
set -o pipefail
d=dist/reports/priority-chooser-repeat-01
node tools/cem-components/priority-second-return-report.mjs "$d"/*/second-return.json | cmp - "$d/comparison.json"
node tools/cem-components/priority-exposure-report.mjs "$d"/*/second-return.json
```

The reconciliation checked 7,012 distinct files across 70 retained
Priority manifests. All hashes matched. The keyboard comparison and
the two reports below reproduced byte for byte. The latter two audits
intentionally exit 1 for retained failures. Compare their output with
the saved reports without overwriting them. No browser runs were added.

```bash
set -e
tmp=$(mktemp -d)
d=dist/reports/priority-low-reopen-01
node tools/cem-components/priority-low-reopen-report.mjs \
  "$d"/run*/pointer-launch.json "$d"/observed/*chromium*/pointer-launch.json \
  "$d"/isolated/*firefox*/pointer-launch.json >"$tmp/reopen.json" || test $? = 1
cmp "$tmp/reopen.json" "$d/audit.json"
d=dist/reports/priority-scalar-click-01/admitted
node tools/cem-components/priority-scalar-click-report.mjs \
  "$d"/*/*/pointer-launch.json >"$tmp/click.json" || test $? = 1
cmp "$tmp/click.json" "$d/audit.json"
```
