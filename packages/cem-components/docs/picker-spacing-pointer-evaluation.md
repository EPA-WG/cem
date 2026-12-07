# Date, time and range spacing/pointer evaluation

This 2026-12-07 MW-10 batch adds dedicated text-spacing and pointer fixtures for
`cem-datepicker`, `cem-timepicker` and `cem-slider`, covering each property page
and gallery. The completed matrix passes 1,008 conditions per runner: six pages, two
browsers, two widths (1280px/320px), two pointer profiles, seven theme/system-scheme
combinations and three densities. This is automated emulation evidence, not
physical-device or assistive-technology acceptance.

## Interaction coverage

Text-spacing uses the existing calibrated override and family keyboard routes.
Date/time routes type and restore native values, open via ArrowDown, cancel a
draft, commit via keyboard, verify focus return/form values, and reset. The new
open-state callback measures calendar/dialog and time-popup text while spacing
remains active. Range routes retain ArrowRight/Home/End, paired non-crossing,
form-value and reset checks. Every route restores the original visible controls'
styles and geometry after removing the override.

Pointer routes use native clicks/taps to edit picker inputs, invoke toggles,
cancel with Escape, select a date or time, apply calendar drafts, verify native
focus return/form values, and reset. Open surfaces must fit the viewport; their
controls enter the target-spacing inventory. No sample gains test-only markup.

Sliders intentionally have pointer-inert tracks and pointer-active native thumbs.
The first pilot incorrectly targeted a track location. The corrected fixture
locates the thumb center from the native value and canonical square hit height,
then requires a trusted pointerdown on the intended native input. Mouse routes
also require native focus and a drag-induced value change. Chromium touch taps
do not necessarily assign keyboard focus, so touch routes verify the trusted tap
and form/reset behavior without assuming focus or claiming touch dragging. Range
keyboard value changes and reset remain covered under both profiles by the
text-spacing runner. No input value is assigned by script.

The general rectangle collector excludes pointer-inert range inputs rather than
counting an entire transparent track as a target. Thumb dimensions and native hit
routing are recorded separately in pointer `checks.rangeThumb` entries. These
are representative form states, not an exhaustive spacing proof across all paired
thumb values; coincident values and physical touch/pen dragging require separate
acceptance.

## Approved demo-owned slider width

At 320px in the gallery's native form example, the paired slider initially had
only 66.828125px of width with two 48px native thumb hit areas. The end thumb
intercepted a click at the start thumb's center. Native hit-testing confirmed the
start thumb had only a narrow exposed strip. The owner approved demo-owned full
width rather than changing the canonical paired-slider minimum.

Shared demo CSS now supplies `.demo-full-width`. Slider gallery source examples
use this class on a wrapper with the existing wrapping `.demo-control-group`;
the native form also takes full width. The slider itself already owns
`inline-size: 100%`. At the same failing configuration it now receives 238px,
while both thumb hit areas remain exactly 48px. Native form semantics, DOM order,
application sizing, supplemental tooltips and super-compact token floors remain
unchanged. No runtime or canonical component file is modified.

Modern Web Guidance: `form-factor-adaptation` requires enough room so “extended
hit areas do not overlap each other”; the demo wrapper fixes the available width
instead of changing canonical target sizes. `forms` recommends “single-column
layouts for scanning”; full-width examples retain source/keyboard order. Generic
guide target minima do not override the owner's explicit super-compact policy.

## Pilot evidence and reproduction

- The initial 18-condition Chromium/coarse/320px text-spacing pilot passes.
- After width repair, the 36-condition Chromium coarse-pointer pilot passes on
  all six pages at both widths.
- The repaired slider pointer pilot passes 48 conditions across both browsers,
  both pointer profiles, both widths and all three Light-theme densities.
- The repaired slider text-spacing pilot passes 12 Light/fine/320px conditions
  across both browsers and densities.
- Declarative verification and modified-runner syntax checks pass.

The first full spacing attempts were stopped before the layout edit. They are
superseded by the `picker-spacing-final-*` reports; do not combine them with the
final matrix. Failed track-click/focus assumptions and the original narrow-gallery
hit diagnostic remain local diagnostic evidence, not accepted interaction runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/picker-pointer --pickers
node tools/cem-components/text-reflow-probes.mjs dist/reports/picker-spacing-1280 cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider,cem-slider-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/picker-spacing-320 cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider,cem-slider-gallery --spacing-interactions --width=320
```

Final pointer reports are split at `dist/reports/picker-pointer-{chromium,firefox}`;
spacing reports are `dist/reports/picker-spacing-final-{1280,320}`. Pilots are
`picker-pointer-final-pilot`, `picker-slider-repaired-pilot` and
`picker-slider-spacing-pilot` under the same report directory.

## Completed pointer matrix

All **1,008** exact planned pointer conditions pass (504 per browser), including
**336** super-compact configurations. The inventory records **34,272** closed
targets, **672** open states and **17,136** open targets. All open states fit the
viewport. The separate **504** native thumb hits reach the intended input;
all thumb diameters match canonical tokens, including **168** super-compact
observations at the existing thumb size and zero coupling floor.

Remaining spacing candidates are observations, not unique controls or automatic
conformance failures:

| Closed-page candidate category | Observations |
| --- | ---: |
| Datepicker property controls | 504 |
| Datepicker gallery controls | 2,240 |
| Timepicker property controls | 504 |
| Timepicker gallery controls | 56 |
| Slider property controls | 686 |
| Slider gallery controls (rectangle inventory, excluding native thumbs) | 0 |
| Links across the six pages | 2,352 |

The **3,990** non-link closed candidates point to demo-owned property-field gaps,
datepicker gallery grouping, and timepicker Submit/Reset adjacency. Review those
before changing canonical control sizes. The **560** open candidates are canonical
super-compact time-option rows; retain them separately. Thumb-area adjacency and
coincident paired values remain outside the general rectangle collector's proof.

## Completed text-spacing matrix and next work

All **1,008** exact planned text-spacing conditions pass, including **336**
super-compact configurations. All **42,336** baseline control observations restore
exactly after the overrides are removed. The **672** open-state observations and
all closed states have no document overflow or non-source text clipping/edge
overflow. Source-code scrolling remains separately classified.

Dedicated spacing/target measurements now reach **38 of 122 page compositions**;
**84 remain** outside these matrices. This does not close MW-10, physical input
acceptance, or the earlier native textarea editing failure.

Next review the 3,990 demo-owned closed non-link spacing candidates, preserving
canonical time rows and super-compact sizing. Classify link rows and native-thumb
adjacency separately. Then extend the matrices to nav, tabs, stepper and tree
property/gallery pages. Clear context after this batch is committed and pushed,
before the next review; read this report, the active TODO and `CLAUDE.md` first.
