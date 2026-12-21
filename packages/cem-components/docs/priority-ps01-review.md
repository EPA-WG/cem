# Priority PS-01 acceptance review

**2026-12-21 · PS-01 failed. PS-02 remains blocked.** The
[contract](../../../docs/cem-paired-selection-contract.md#what-counts-as-ready)
allows a hidden peer to lag until exposure. It requires the active list
to show the current value before the next interaction. In the latest
fixture, users could Tab away from a list or continue after a cancelled
close while the previous option still had the selected outline and ARIA
state. Correct event delivery and eventual convergence do not satisfy
that requirement.

This is a read-only review of recorded trials. The different experiments
use different scheduling and guard combinations. No single candidate
has demonstrated the whole contract.

## Where the latest keyboard route fails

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

## Contract coverage by experiment

| Requirement | Evidence and remaining limits |
| --- | --- |
| Ordinary pilot and same-value suppression | [24/24 stale opening frames](priority-chooser-pilot.md) and [40/40 lost rapid returns to the starting value](priority-second-edits.md) remain open. All 40 rapid third choices and 80 synchronized edits succeeded. Trusted delivery alone did not guarantee publication. |
| Earliest permitted update and first frame | [Original PS-01](priority-task-feasibility.md) covered both browsers and widths with mouse, emulated touch and keyboard. Control passed 0/212 rapid and 0/212 synchronized. The queued candidate passed 114/212 and 207/212. Of 212 rapid opening frames, 167 were current and 45 had no usable pre-edit sample. **43 trusted actions beat both task and modal**, including 37 without injected delay. The scheduling stop still applies. |
| Values, input and dismissal | The original pointer matrix crossed six ordered changes with all three next choices. Keyboard covered eight Home/End combinations. Rapid and synchronized routes used Done or Escape, reverse edits and reopening. [Normal returns](priority-keyboard-changes.md) add arrow-key evidence. The latest guarded keyboard route covers Low/High, changes, repeats and Escape. Mouse, touch, Done, Normal returns and third choices remain unverified together with these guards. |
| Immediate reopening and delayed work | The [guarded boundary](priority-modal-boundaries.md) passed 211/212 rapid runs with settled reopening and 66/212 with immediate reopening. The [selection-only fixture](priority-selection-only.md) reached 195/212 immediate passes with five interaction failures and 12 unreached chooser holds. All 72 requested 100 ms owner, surface and chooser holds ran in its separate settled-reopen comparisons. Keep missing holds open. The [processing shortcut](priority-processing.md) passed 264/264 in Chromium touch at 320 only. |
| Return, cancellation and stale work | The latest fixture covers two Escape returns, vetoes, reverse navigation, guarded requests and scalar reads, marker corrections and late patches. The [shared refocus guard](priority-refocus.md#shared-runtime) preserved 248 observed launcher returns. Eight sequences never reached return. Binding validation, generation changes, cancelled opening and lifecycle guarantees remain behind PS-02 approval. |
| Visible and accessible selection | [Eight stationary samples](priority-task-feasibility.md#separate-presentation-evidence) compared Light and forced colors at 320. Chromium included accessibility-tree checks. Firefox snapshots were DOM-derived. Active focus and hover paint, forced-color outlines, accessible names and tree state across rapid boundaries, and spoken acceptance remain separate checks. |
| Presentation baseline | The pilot's 68 settled profiles and 204 unchanged original option geometries remain the comparison baseline. They cannot certify a compiled opt-in. Preserve all densities, supplemental tooltips, native selection, 192 spacing candidates and the [56 separate multi-selection losses](selection-chooser-paired-verification.md). |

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

All 5,708 earlier files and 64 latest evidence files matched the saved
SHA-256 manifests. The [exposure report](../../../tools/cem-components/priority-exposure-report.mjs)
keeps missing geometry distinct from measured visibility.

## Decision before further experiments

The existing isolated exception covers modal entry and return. The new
failure occurs on the **active list before the next key**. Decide whether
to test updating only that list's retained selection markers at local
selection commit in a disposable page. Compare against unchanged timing
at Tab, Escape, consecutive option keys and the post-veto key. Keep
native delivery, ordinary render batching, queued peer updates and all
guards intact. This would extend the timing experiment beyond modal
boundaries. It has no approval yet. The independent rapid-launch failure
and [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
remain in force.
