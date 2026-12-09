# Complete option, option-group and theme-switch matrices

This fresh rerun follows the [original partial evaluation](choice-theme-spacing-pointer-evaluation.md)
and [approved focus repair/settlement diagnosis](theme-switch-followup.md).
Original raw failures, interrupted report files and recovered prefixes remain
unchanged. Pointer and keyboard/text-spacing evidence remain independent.

## Scope and preservation

Both matrices complete **1,008 conditions**: six property/gallery pages, Chromium and
Firefox, 1280px/320px, fine/coarse input, seven theme/system combinations and three
densities. The repaired gallery uses its demo-owned focus-reveal wrapper; the
pointer fixture uses ordered parent-to-child public render settlement after
observing the reflected theme. No diagnostic HTML override, parallel-settlement
mode, timeout increase or input retry is used.

This rerun changes report publication and documentation only. Component/runtime
behavior, demo markup, shared CSS, supplemental tooltips and canonical density
policy remain unchanged from the approved repair checkpoint. Existing spacing
assertions verify exact style/control restoration, including super-compact.
Remote fonts/network requests remain blocked. Emulated coarse input does not
establish physical-touch, virtual-keyboard or spoken assistive-technology behavior.

## Report publication and reproduction

Both runners now await temporary-file write followed by rename in their own output
directory. An interrupted rewrite leaves the prior complete report intact. The
helper does not change assertions, measured states or input timing. A leftover
`.tmp` file is not accepted as a completed report. Each runner owns its directory
and serializes writes; concurrent writers to the same output are unsupported.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-theme-complete-pointer --choice-themes --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-complete-spacing-1280 cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-complete-spacing-320 cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=320
```

Actual browser/width batches use fresh
`choice-theme-complete-{pointer,spacing}-{browser}-{width}` directories under
`dist/reports/`. The aggregate is `choice-theme-complete-verification.json`.
Collection retains failed conditions and reloads only before the next condition;
a later pass never overwrites a failure into success.

## Results

All eight browser/width batches exit 0. Chromium **148.0.7778.96** and Firefox
**150.0.2** each pass both widths and input profiles.

| Evidence | Complete result |
| --- | ---: |
| Pointer conditions | 1,008 passed; 0 failed |
| Text-spacing/keyboard conditions | 1,008 passed |
| Exact control restorations | 16,632; 0 changed |
| Super-compact conditions | 336 per matrix |
| Closed pointer target observations | 18,312 |
| Changed pointer states / target observations | 11,928 / 324,240 |
| Text-spacing changed states | 10,752 |

Cardinality verification confirms all 1,008 configurations exactly once per
matrix, with no missing combinations. Theme/system pairs are Light/light,
Dark/dark, Contrast Light/light, Contrast Dark/dark, Projector/light and
Native/light plus Native/dark. Evidence is also summarized in
`dist/reports/choice-theme-complete-cardinality.json`.

The pointer spacing inventory remains for ownership review:

| Target category | Closed candidates | Changed-state candidates |
| --- | ---: | ---: |
| Fields | 280 | 2,016 |
| Links | 1,764 | 16,128 |
| Icon buttons | 0 | 2,352 |
| Theme switches | 0 | 1,064 |

These are repeated target observations with conflicts, not unique target pairs
or defects. Changed-state inventory includes menu/background intersections;
classify their active surfaces separately before proposing a repair.

The declarative architecture Nx gate passes (cached), modified modules pass
syntax checks, and `git diff --check` passes. Dedicated registration remains
**110/122 pages**; the remaining 12 are not registered in these family matrices.
This fresh acceptance does not reclassify original failures or close unrelated
Firefox native-select and Chromium rapid-tap editing failures.

## Next

The subsequent [demo-gap review](choice-theme-demo-gap-review.md) repairs the
demo-owned fields and utility rows. The [complete repair rerun](choice-theme-gap-complete-matrices.md)
passes both 1,008-condition matrices with exact restoration and super-compact
dimensions preserved. Keep separate ownership for
consuming-owner targets and menu/background intersections. Rectangular spacing
candidates are repeated observations, not unique defects or automatic conformance
judgments. Then add action, icon-button and menu-item property-page checks.
Preserve the earlier Firefox native-select and Chromium rapid-tap editing failures,
independent keyboard evidence and physical-device confirmation boundary.
Clear context after commit/push; resume from this report and `docs/todo.md`.
