# Date, time and range demo gap review

This 2026-12-07 follow-up addresses the 3,990 closed non-link spacing-candidate
observations from the [picker matrix](picker-spacing-pointer-evaluation.md).
The changed pages are datepicker, timepicker and slider property playgrounds,
and the datepicker and timepicker galleries. The slider gallery retains its
previous approved full-width layout and matrix evidence.

## Demo ownership

The three property hosts now use the existing `property-fields-host` grid so
its generated wrapper separates fields with `--cem-gap-group`. Radio children
use the shared `property-options` column. Native fieldsets, legends, radio names,
DOM order and bubbling change handlers remain intact. The pointer fixture checks
an RTL/LTR radio round trip before the existing editor/picker/range routes.

The property pages opt into shared `.demo-sections` spacing using
`--cem-gap-section`. This separates the property demo from its external-form
example, following the [relationship-gap contract](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items). In super-compact mode the former 8px group gap placed two 15px-high
reset buttons only 23px apart at their centers. The section token supplies
12px, giving 27px center separation without enlarging either button.

Datepicker theme sections use `demo-control-group`, keeping the heading on its
own row and allowing examples to wrap with the existing group gap. Timepicker's
Submit/Reset actions use `demo-form-actions`. No component declaration, runtime,
theme token or supplemental tooltip is changed; no test-only sample attributes
are introduced. Application sizing and canonical super-compact floors are retained.

Modern Web Guidance: `forms` recommends “single-column layouts for scanning”;
shared field/radio columns keep the native semantic and keyboard order.
`form-factor-adaptation` says “extended hit areas do not overlap each other”;
demo-owned gaps separate controls without overriding canonical target sizes.
The owner's explicit super-compact policy takes precedence over generic guide
minimum-size recommendations.

## Verification scope

The pointer runner now rejects closed non-link spacing candidates for the picker
family. Link candidates remain separately classified, and open canonical
super-compact time-option rows are not included in that assertion. Pointer-inert
range tracks remain excluded from the rectangle collector; native thumb hit
routing and canonical diameter checks remain separate.

The Light/coarse Chromium pilot passes 36 conditions across all six picker pages,
both widths and three densities, with zero closed non-link candidates. Declarative
verification and modified-runner syntax checks pass. The 320px text-spacing
pilot passes 30 Light/fine conditions across both browsers and all densities;
342 pilot super-compact native-control heights match the prior matrix.

Full changed-page matrices cover five pages, two browsers, two widths, two pointer
profiles, seven theme/system-scheme combinations and three densities: 840
conditions per matrix. Pointer reports are split by browser at
`dist/reports/picker-gap-pointer-{chromium,firefox}`; spacing reports are
`dist/reports/picker-gap-spacing-{1280,320}`.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/picker-gap-pointer --pickers --pages=cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider
node tools/cem-components/text-reflow-probes.mjs dist/reports/picker-gap-spacing-1280 cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/picker-gap-spacing-320 cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider --spacing-interactions --width=320
```

Physical touch dragging, coincident paired-thumb values, spoken AT, reference-link
classification and canonical time-option spacing remain separate acceptance work.
These rectangle and emulated-input measurements are not a WCAG conformance claim.

## Completed text-spacing evidence

All **840** planned conditions pass, including **280** super-compact conditions.
All **37,128** baseline control observations restore exactly after removing the
overrides. All **672** open states and all closed states have no document overflow
or non-source clipping/text-edge overflow. Source-code scrolling remains separately
classified. Both Chromium and Firefox pass at 1280px and 320px with fine and
coarse pointer profiles, across all seven theme/system-scheme combinations.

## Completed pointer and baseline comparison

All **840** exact planned conditions pass (420 per browser), including **280**
super-compact conditions. The matrix measures **33,264** closed targets,
**672** open states and **17,136** open targets. All **3,990** baseline closed
non-link spacing candidates are cleared. All **9,520** compared super-compact
native-control heights and **5,712** open-target heights are unchanged. Every
super-compact closed target retains the canonical zero coupling floor.

All **504** property-radio RTL/LTR round trips pass. The slider property route
records **168** trusted native thumb hits, including **56** super-compact hits;
all thumb diameters match canonical tokens. Mouse drag, value bounds, form values
and reset remain verified; this is not a physical touch-drag acceptance claim.

The changed pages retain **2,016** closed link-candidate observations and **560**
canonical open time-option candidates. The unchanged slider gallery retains its
previous 336 link observations, so the six-page link inventory remains **2,352**.
Link rows and prose exemptions need separate classification. The general rectangle
inventory still excludes transparent range tracks and does not prove paired-thumb
adjacency at arbitrary or coincident values.

## Next work

Dedicated coverage remains **38 of 122 page compositions**; **84 remain** outside
the dedicated spacing/target matrices. Next extend text-spacing and pointer/open
checks to nav, tabs, stepper and tree property/gallery pages. Keep canonical
super-compact time rows, link classification, physical thumb dragging and the
prior field/choice native-editing failure open. Clear context after this gap-review
batch is committed and pushed; resume from this report, the active TODO and
`CLAUDE.md`.

The subsequent [navigation-family batch](navigation-spacing-pointer-evaluation.md)
completes both 1,344-condition matrices and raises dedicated coverage to 46/122.
Use that report and the active TODO as the current handoff.

The [2026-12-11 ownership review](collection-picker-target-ownership-review.md)
classifies all 2,352 link observations (840 sentence links and 1,512 utility links),
the 560 canonical time-option observations and separate native-thumb evidence.
Utility-row repair, canonical row acceptance and paired-thumb/physical-input
coverage remain open; use the active TODO for sequencing.
