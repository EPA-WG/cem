# MW-10 dialog and tooltip spacing/pointer evaluation

This batch covers the property and gallery pages for `cem-dialog`,
`cem-dialog-shell` and `cem-tooltip`. It follows the
[field/choice pointer matrix](field-choice-pointer-matrix.md). Production markup,
component styling, supplemental-tooltip policy and super-compact sizing are
unchanged.

## Probe changes

The existing keyboard family probes now expose an optional open-state observation
hook. Text-spacing checks sample the open dialog/tooltip as well as the closed
page, assert applied spacing, document width and non-source text clipping, then
verify restoration of authored declarations and control geometry. Empty and
absent inline style attributes are equivalent; temporary tooltip anchor cleanup
can leave an empty attribute without changing any declaration.

The text measurement calibration now distinguishes native top-layer content from
ordinary DOM clipping. Modal/popover surfaces escape clipping by ancestors above
the surface, while their own internal clipping remains detectable. Intervening
scrollports limit the visible text fragments tested against more distant clipping
ancestors; scroll-reachable content is not classified as permanently clipped.
Positive and negative calibration examples cover both cases. Source/code clipping
remains separately reported, not silently discarded.

The `--surfaces` pointer family uses native clicks or emulated taps. Property
pages exercise nonmodal open, native editing/restoration, close, Escape and focus
return. Gallery dialog checks exercise modal autofocus, required validation,
native typing, submit result, cancel/reset and Escape. Open dialog target geometry
is scoped to the actual native owner. Tooltip checks retain authored descriptions,
measure visible bounds, verify fine-pointer hover persistence and Escape focus,
and verify coarse taps focus the trigger without opening help. Keyboard modality
after touch is checked explicitly as a separate tooltip route.

## Reproduce

Use existing component/theme/runtime builds. Do not rebuild during a matrix run.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-pointer --surfaces
node tools/cem-components/text-reflow-probes.mjs dist/reports/surface-spacing-1280 cem-dialog,cem-dialog-gallery,cem-dialog-shell,cem-dialog-shell-gallery,cem-tooltip,cem-tooltip-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/surface-spacing-320 cem-dialog,cem-dialog-gallery,cem-dialog-shell,cem-dialog-shell-gallery,cem-tooltip,cem-tooltip-gallery --spacing-interactions --width=320
```

Each matrix plans 1,008 conditions: six pages × two browsers × two pointer
profiles × two widths × seven theme/system-scheme combinations × three densities.
Both pointer profiles are exercised with keyboard input in the spacing matrix;
they are not substituted for the separate native click/tap matrix. Runs may be
split with `--browser=chromium` / `--browser=firefox`. All runs are fail-fast.

## Results (2026-12-06)

All six final matrix processes exit successfully. Chromium 148.0.7778.96 and
Firefox 150.0.2 each pass 504 text-spacing and 504 pointer conditions.

| Evidence | Count | Outcome |
| --- | ---: | --- |
| Text-spacing conditions | 1,008 | Pass, including open and closed text measurements |
| Open spacing observations | 1,008 | No example/documentation clipping or text-edge failures |
| Restored control observations | 35,112 | Authored declarations and baseline geometry restored |
| Pointer conditions | 1,008 | Native click/tap routes pass |
| Closed-page target observations | 33,432 | No document-width overflow |
| Open dialog observations / targets | 672 / 1,680 | No document-width overflow |
| Tooltip bound observations | 336 | Fully contained in the viewport |
| Super-compact conditions per matrix | 336 | Zero canonical floors retained |

Spacing candidates are **retained findings**, not interaction failures or automatic
conformance verdicts. Closed-page measurements contain 2,856 target observations
with conflicts: 1,652 property-field inputs, 756 links, 168 tooltip launchers,
168 authored gallery buttons and 112 dialog launchers. Open dialog measurements
retain 112 close-button candidates at the nonmodal body/control boundary.
Repeated observations across configurations are not distinct physical controls.

Raw reports are `dist/reports/surface-pointer-{chromium,firefox}` and
`dist/reports/surface-spacing-{chromium,firefox}-{1280,320}-final`, with
`observations.json` and `summary.json`. Independent auditing confirms the planned
unique configurations, interaction records, open-state counts, widths, spacing
restoration and super-compact floors. The declarative gate passes from cache;
all modified runner modules pass syntax checks and the diff check passes.

Explicit spacing and target geometry now cover 26 of 122 playground pages;
96 remain outside the dedicated matrices. Representative spacing interactions
cover the 22 field/choice and surface pages. MW-10 remains open for remaining
families and target-spacing review.

## Acceptance boundaries

This is representative interaction and rectangular geometry evidence, not WCAG
conformance, complete property-value coverage or physical-touch acceptance. Fine
and coarse input are emulated separately, not as hybrid devices. Fixed theme rows
in galleries retain their own authored theme boundaries. Source/code scroll
regions remain distinct from example/documentation text. Existing supplemental
naming and nested-menu checks are not replaced by these representative routes.
The separate Chromium field/choice native center-tap typing failure remains open
for physical-device confirmation; this batch does not resolve it.

## Measurement regression and retained startup observation

The original five-state Light/fine reflow sample passes all 120 repeated
conditions in Chromium and Firefox, using the updated measurement calibration
(`dist/reports/surface-measurement-regression-repeat`). The first sequence
recorded 48 Chromium conditions, then timed out waiting for the open-menu page's
initial visible control, before measurement. That failure remains in
`/tmp/surface-measurement-regression.log` and its partial observations under
`dist/reports/surface-measurement-regression`. The isolated open-menu rerun passes
24 conditions across both browsers (`dist/reports/surface-measurement-open-regression`).
No startup repair or guarantee against recurrence is claimed. Capture readiness
and page errors if that timeout recurs; it did not reproduce in the complete
repeat. It is separate from the requested surface matrices.

## Next work

Review the recorded surface target-spacing candidates before the next family.
Start with demo-owned property-field and authored-launcher separation, preserving
control dimensions and zero super-compact floors. The nonmodal dialog's body/close
boundary needs ownership review before any canonical spacing change. Then add
fieldset, list and suggestions property/gallery spacing/pointer fixtures. Physical
touch and assistive-technology acceptance remain separate MW-11 work.


The subsequent [demo-gap ownership review](surface-gap-review.md) clears all
2,100 closed non-link conflict observations with shared demo classes, preserving
super-compact control heights. Inline links and the canonical template-body /
close boundary remain separate findings; the latter needs an ownership decision.
