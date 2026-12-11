# Workspace text-spacing and pointer verification

Dedicated fixtures now cover `cem-workspace` and `cem-workspace-gallery`.
Registration reaches **121/122 HTML playground pages**: the playground index is
the remaining composition. Registration is distinct from acceptance; raw native
input failures and spacing candidates remain recorded.

This change adds test tooling only. Native selection behavior, supplemental
tooltips, canonical sizing, demo markup and super-compact floors are unchanged.
The default pointer timing remains unchanged; the separate source-editor
600ms deliberate-touch profile is not applied to workspace tests.

## Coverage

Property-page checks exercise browser/project/workbench layouts, surface/flush
appearance, LTR/RTL direction, content/fill fit, workspace and region labels,
aria-label and hidden/restored state. Layout changes must retain the same native
textarea node and the expected visible regions. Choice popups are observed while
open; pointer checks require their bounds to fit the viewport.

Gallery checks cover all authored theme examples, bounded desktop and independent
project previews, folder-browser and flush/compact layouts, projected headings,
and the preview action. The preview button has no authored application command;
its native activation and focus are checked without claiming a new window opens.

Projected textareas receive native multiline input, deletion, undo/redo and
blur/return traversal. Source values and editing-node identity must survive and
restore. Property fields must restore their original bound labels. No fixture
sets DOM selection ranges or introduces caret memory.

Text-spacing checks apply the shared line/letter/word/paragraph overrides and
observe open and changed states, not just the initial page. They reject document
overflow, clipped example/documentation text and text outside its owner, then
verify exact control geometry/style restoration. Existing enlarged-text workspace
assertions remain active; the new observation callback defaults to a no-op.

Pointer geometry retains targets and associated label areas at initial and
changed states. Raw link and non-link candidates are counted separately for
later ownership review; none is filtered or declared conformant by this batch.

## Pilot

At 320px in Light, keyboard/text-spacing pilots pass **12/12 conditions** across
both browsers and all three densities. Pointer pilots record **18 passes and six
failures** across both browsers, densities and fine/coarse input profiles.

All six pilot failures are Chromium coarse input: three property-field restoration
failures and three gallery textarea replacement failures. Typed text is combined
with the previous value instead of replacing the expected selection. The report
retains these failures; similarity to earlier native editing findings is not proof
of an identical cause. No timing change, fixture retry or runtime workaround is
used to convert them into passes.

## Full matrices and evidence

Each full matrix completes **336 conditions**: two browsers × two widths × two pages
× two pointer profiles × seven theme/system-scheme combinations × three densities.
Pointer and keyboard evidence remain independent. Full pointer collection
continues after recording a failed condition and reloads before the next one;
failed conditions do not return completed changed-state arrays.

The raw pointer matrix completes all **336 conditions**, including 112
super-compact: **257 pass and 79 fail**. Firefox passes 168/168. Chromium passes
89/168: all 84 fine-pointer conditions and five coarse-input property conditions.
Its 79 coarse-input failures comprise 37 property-field restoration failures and
42 gallery textarea replacement failures. The failing field or gallery sample
varies by condition; the raw event traces and assertions remain available.

| Raw pointer batch | Passed | Failed |
| --- | ---: | ---: |
| Chromium, 1280px | 44 | 40 |
| Chromium, 320px | 45 | 39 |
| Firefox, 1280px | 84 | 0 |
| Firefox, 320px | 84 | 0 |

Successful pointer conditions return **8,521 changed-state observations**. The
79 failures leave **2,567 planned states unreturned**; these are not counted as
completed checks. All recorded document widths fit. Initial target candidates
number **1,302** (1,008 links, 294 non-links); completed changed states contain
**36,116** (25,686 links, 10,430 non-links). These are repeated target observations,
not unique controls or a conformance verdict. Ownership review remains open.

The independent keyboard/text-spacing matrix passes **336/336 conditions**,
including 112 super-compact. All **10,080 changed states** fit the document with
no clipped/out-of-owner example or documentation text. **5,712 control
restorations** report zero geometry/style differences. All four keyboard processes
exit successfully. These passes do not close the raw pointer failures.

The evidence audit passes: each matrix contains every planned configuration
exactly once, process exits match outcomes, and all **12 retained editor reports**
match their pre-run hashes. Probe syntax and diff whitespace checks also pass.

Reports are stored in `dist/reports/workspace-{pointer,spacing}-{browser}-{width}`.
The earlier narrow pilots retain distinct `workspace-*-pilot-*` directories.
`workspace-spacing-logs` retains exact commands, process exits, run logs and hashes
of 12 earlier raw pointer, keyboard and deliberate-touch editor reports.
`workspace-spacing-verification.json` audits the full configuration sets, outcomes,
restoration, returned/missing state counts and geometric findings independently.
Offline negative calibration rejects duplicate configurations and a failed row
whose original assertion is removed; the real evidence is not modified.

The evidence uses browser input emulation and fallback icon fonts. It is not a
physical-touch, assistive-technology, native-zoom or WebKit acceptance result.
Canonical-source code remains an intentional scroll region.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/workspace-spacing-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/workspace-pointer-$browser-$width \
  --workspaces --collect-failures --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/workspace-spacing-logs/workspace-pointer-$browser-$width.exit
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/workspace-spacing-$browser-$width \
  cem-workspace,cem-workspace-gallery --spacing-interactions \
  --browser=$browser --width=$width
printf '%s\n' "$?" > dist/reports/workspace-spacing-logs/workspace-spacing-$browser-$width.exit
```

After all four pairs complete, with the retained pre-run hash inventory:

```sh
node tools/cem-components/verify-workspace-spacing.mjs
```

## Next

The [ownership review](workspace-spacing-ownership-review.md) classifies workspace
demo spacing and utility links, keeping canonical rows and projected native
targets distinct. The [demo spacing repair](workspace-demo-spacing-repair.md)
applies the recommended wrappers. Verify popup hit-testing separately. Investigate workspace coarse-input failures
separately while retaining all raw outcomes and independent keyboard evidence.
Then extend explicit text-spacing/pointer checks to the playground index and
reconcile the MW-10 coverage ledger. MW-10 remains open.
