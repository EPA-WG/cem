# Workspace demo spacing repair

The property declaration now uses the existing `property-fields-host` class.
Both property/gallery utility paragraphs use `demo-link-group`, with only their
dot separators removed. Shared demo CSS supplies the spacing and wrapping.
Anchor contents, destinations and order remain unchanged, including self-links.
The component-description paragraph remains prose.

No canonical component, runtime, input timing, selection handling, tooltip or
density rule changes. In particular, the explicit super-compact zone/guard/halo
floors and canonical select rows are preserved. This implements the demo-only
portion of the [ownership review](workspace-spacing-ownership-review.md).

## Verification scope

The Light geometry pilot passes **48 conditions**: both browsers, both widths,
both input profiles, both pages and all three densities. Native control and
associated label dimensions match the retained initial baseline. No initial
non-link or utility-link spacing candidate remains; the three prose links remain
recorded at 320px.

Fresh full pointer and keyboard matrices each complete 336 conditions,
including 112 super-compact. They use separate `workspace-gap-*` report paths;
previous raw failures remain in their original directories. Pointer collection
retains failures and reloads before the next configuration. Keyboard evidence
is independent and does not close native pointer-editing failures.

The paired audit validates every unique configuration and process exit. It
compares native control/label dimensions, semantic target order and coupling
floors with the retained baseline. Changed-state dimensions are compared only
where both runs returned that state; absent baseline states are counted separately.
Prose and popup candidates remain recorded. The audit rejects residual demo
field-to-field or utility-link conflicts rather than filtering them out.

## Pointer results

The full raw pointer matrix completes **336 conditions**, including 112
super-compact: **319 pass / 17 fail**. Firefox passes all 168; Chromium records
78/84 wide and 73/84 narrow passes. All 17 failures are coarse-input gallery
textarea-value assertions. Every property condition passes in this run. The
prior **257 passes / 79 failures** remain unchanged, including the 37 earlier
property failures. The differing counts do not establish that native selection
is fixed: no input delay, caret recovery or selection mutation was added.

Successful conditions return **10,663 changed states**; **425 planned states**
are unreturned after failures. The audit pairs 8,521 changed states with the old
run and records 2,142 without a returned baseline counterpart. Across initial
and paired changed states, **101,171 target comparisons** preserve native control
and associated-label dimensions, semantic ordering and coupling floors.

No initial or completed changed state has a demo field-sibling or utility-link
spacing conflict. The initial **504** remaining candidates are prose links.
Changed states retain **15,807 prose-link** and **1,792 popup-related target**
candidates. The latter yield **672 canonical option-row pairs** (1,344 directed
edges) and **1,120 popup/background pairs** (1,652 directed edges). Keep them
separate for hit-testing; do not mark them conformant or filter them out.
Counts repeat targets across states and configurations. More successful changed
states than the baseline also means raw totals are not a like-for-like reduction
metric.

All **53 retained JSON evidence files** match pre-change hashes. Negative
calibration rejects changed control height, a utility-link conflict and duplicate
configuration evidence. The audit also checks live utility/prose anchors against
the ownership inventory, retaining their text, destination and order.

## Independent keyboard results

All **336 keyboard/text-spacing conditions pass**, including 112 super-compact.
The **10,080 changed states** have no document overflow or clipped/out-of-owner
example/documentation text. **5,712 control restorations** report no geometry or
style differences. All four keyboard processes exit successfully. These results
remain independent of the raw pointer failures.

The complete paired audit, its three negative calibrations, probe syntax and
diff whitespace checks pass. No canonical policy decision was needed for these
demo-only wrappers.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/workspace-gap-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/workspace-gap-pointer-$browser-$width \
  --workspaces --collect-failures --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/workspace-gap-logs/workspace-gap-pointer-$browser-$width.exit
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/workspace-gap-spacing-$browser-$width \
  cem-workspace,cem-workspace-gallery --spacing-interactions \
  --browser=$browser --width=$width
printf '%s\n' "$?" > dist/reports/workspace-gap-logs/workspace-gap-spacing-$browser-$width.exit
```

`dist/reports/workspace-gap-logs` retains exact command arguments, logs, exits and
a pre-change hash inventory of 53 earlier workspace JSON evidence files. To audit the complete retained batches, run:

```sh
node tools/cem-components/verify-workspace-demo-spacing.mjs
```

This writes `dist/reports/workspace-demo-spacing-verification.json`. The cached
Nx `@epa-wg/cem-components:verify-declarative` gate passes. These are emulated
browser-input and rectangular-geometry checks, not physical-touch, assistive-
technology or accessibility-conformance acceptance.

## Next

The [popup hit-testing diagnostic](workspace-popup-hit-verification.md) verifies
all retained post-gap pair sets with sampled hits, native activation and dismissal.
Keep canonical option-row spacing distinct from overlap with background
controls; rectangle overlap does not establish which surface receives input.
Stop before any canonical row, popup or application policy change. Diagnose
Chromium coarse-input editing independently, retaining the earlier raw failures.
Then add explicit spacing/pointer checks for the playground index (registration
remains 121/122) and reconcile MW-10.
