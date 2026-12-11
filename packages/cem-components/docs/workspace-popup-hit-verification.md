# Workspace popup hit-testing

This separately labelled diagnostic checks the workspace property page's layout,
appearance, direction and fit popups. No production markup, CSS, canonical row,
selection handling, tooltip, density or input-delay rule changes. The existing
raw editing matrices are not rerun or replaced.

## Method

The diagnostic follows the same nine choice transitions as the retained pointer
fixture: browser/project/workbench, flush/surface, rtl/ltr and fill/content.
For each open state it retains the complete rectangular spacing measurement,
then examines every pair involving a popup option. Canonical option-row pairs
remain separate from popup/background pairs.

For every positive-area intersection between measured target/label rectangles,
it samples the center and four interior points using `document.elementFromPoint`.
Pairs whose rectangles do not intersect remain **proximity-only** findings;
the 24px spacing-circle calculation can flag them without physical overlap.
Sampling is not a claim about every pixel, rounded corner or device touch area.

Every option must own its visible center. Native coordinate click/emulated tap
selects the intended option, using a sampled background-overlap point when
available and its center otherwise. A captured trusted click must reach that
option, the bound host value must change, the popup must close, and focus must
return to its trigger. Separate reopenings check Escape/focus return and native
outside dismissal without changing the selected value. Outside points avoid
inputs, labels, links and other controls. The projected editor's node and value
must remain unchanged; the fixture never sets selection ranges or edits text.

The Light/320px Chromium pilot passed six conditions before overlap-point
activation was added. The full diagnostic includes that additional activation
check and completes 168 conditions: two engines × two widths × two pointer profiles
× seven theme/system-scheme combinations × three densities. The gallery has no
workspace property selects and is outside this diagnostic's scope.

## Results

All **168 conditions pass**, including 56 super-compact. All four processes exit
successfully. The full diagnostic covers **1,512 popup states** and **3,528 option
centers**, with no center owned by another surface. All **9,270 sampled overlap
points** are owned by the popup. These are repeated samples across areas and
configurations, not unique pixels.

All **1,120 popup/background pairs** have positive rectangle overlap. All **672
canonical row pairs** are proximity-only; their actual rectangles do not overlap.
Native selection succeeds **364 times from background-overlap points** and
**1,148 times from option centers**. Each of the 1,512 selections is followed by
successful Escape/focus-return and outside-dismissal checks. Editor value and
node identity remain unchanged in all 168 conditions.

Every one of the **1,512 diagnostic pair sets exactly matches** its retained
post-gap counterpart. For the **1,179 states available in both pre-gap and
post-gap runs**, canonical row pairs stay **516 → 516**, while popup/background
pairs change **1,078 → 861**. Pair sets are identical in 834 of those states.
The additional 333 post-gap states have no successful pre-gap counterpart; do
not compare the full 1,120 post-gap background total directly with 1,078.

No hit-routing repair is indicated by the sampled points or native activations.
This does not close canonical spacing exceptions or editing failures. The audit,
three negative calibrations, two fixture/output guards, syntax and diff checks
pass. All **101 retained JSON evidence files** match their pre-run hashes.

## Evidence and reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/workspace-popup-hit-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/workspace-popup-hit-$browser-$width \
  --workspaces --pages=cem-workspace --workspace-popup-hits \
  --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/workspace-popup-hit-logs/workspace-popup-hit-$browser-$width.exit
```

The option requires the workspace property fixture and a distinct
`workspace-popup-hit` output path. Normal pointer timing and fixture dispatch
remain unchanged when the option is absent. Failure records retain partial
popup samples and the existing input-event trace.

```sh
node tools/cem-components/verify-workspace-popup-hits.mjs
```

The audit validates the full unique configuration set, native input, dismissal,
editor preservation and complete sampling of raw popup pairs. It compares paired
states from pre-gap to post-gap and from post-gap to this diagnostic, rather than
comparing totals from runs with different returned-state counts. It also checks
the pre-run hashes of 101 earlier workspace JSON evidence files. Negative
calibration rejects a wrong option-center owner, a background hit at a claimed
popup overlap, and an untrusted click. Reports retain raw geometry; there is no
candidate-removal filter or conformance claim.

## Remaining boundaries

Canonical super-compact row-spacing candidates remain open in the MW-10 ledger;
correct hit dispatch does not make them meet a spacing criterion. Preserve the
explicit zero zone/guard/halo policy pending any separately authorized decision.
Physical touch and assistive-technology acceptance remain MW-11 work.

The 79 original workspace editing failures and 17 post-gap coarse-gallery
failures remain unresolved. This diagnostic does not type into the editor or
attempt caret recovery. The [native diagnosis](workspace-coarse-touch-diagnosis.md) reproduces them without
CEM; the approved [deliberate-touch profile](workspace-deliberate-touch-verification.md)
remains separate. Next, add explicit spacing/pointer checks for the playground
index and reconcile the MW-10 ledger.
