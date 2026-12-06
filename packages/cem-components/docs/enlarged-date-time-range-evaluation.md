# Enlarged-text batch: date, time and range controls

Date: 2026-12-05. Follow-up to the
[fieldset/list/suggestions batch](enlarged-next-family-evaluation.md).

## Scope and checks

The property playground and gallery for each of `cem-datepicker`, `cem-timepicker`
and `cem-slider` are now included in the native runner's `family` group.
Tests locate existing public input slots, labels and demo legends; no fixture-only
attributes or application behavior are added.

- Dates: native canonical text editing and blur, reset, keyboard calendar opening,
  roving-day focus, ArrowRight draft, Escape without commit, Enter selection and
  Tab to Apply, committed form value and focus return.
- Times: canonical text editing and reset, opening and moving through choices
  while retaining editor focus, Escape without commit, Enter commit, native form
  value and focus return.
- Ranges: single-value ArrowRight/Home/End, paired thumb navigation and non-crossing
  constraints, native pair form values and restoring authored values with reset.

The gallery form examples inherit the runner's theme. Fixed-theme variation
samples are not used to claim inherited theme coverage. Active/focus-visible
controls and picker surfaces must fit the viewport with one CSS pixel rounding
tolerance. The unchanged runner verifies native zoom calibration, document
reflow, super-compact zero floors and geometry after zoom reset.

## Findings and repair

The initial Light-only pilots completed 90 conditions with 11 failures: five each
in Chromium/Firefox page zoom and one in Firefox text-only resize. Range cases
passed. The failures exposed two related presentation gaps:

1. The calendar's modal dialog could fit the viewport while its focused day was
   below the visible scroll area. The controller explicitly prevented scrolling
   when moving focus. The shared calendar controller now permits native focus
   scrolling within its dialog.
2. Calendar and time surfaces still used independent CSS anchor positioning.
   Time popups could extend outside the viewport at 400% page zoom. Both semantic
   controllers now acquire the existing shared surface-geometry lease, fit the
   visible surface and release/reset their geometry with the surface lifecycle.

The declarations now use the existing private CSS anchor bridge. Their old
unconditional `position-area` rules otherwise continued to offset pixel fallback
coordinates, a stable error confirmed after 500 ms in an intermediate pilot.
The shared bridge retains native CSS anchoring when it fits and uses the existing
viewport-constrained fallback when needed.

Shared surface fitting honors private width/height caps as well as the viewport
limit. The calendar publishes its existing public-gutter-derived width cap through
`--_cem-popup-max-width`; the time popup uses the existing
`--_cem-popup-max-height` bridge. The time declaration derives that cap from
canonical list row height and popup row count, preserving inherited overrides.
No public token defaults or density floors are introduced. The calendar stays
modal; time choices retain the original editor and manual popover semantics.
Supplemental-tooltip policy is unchanged. The existing super-compact calendar
story caught the initial width-cap override; the repair preserves its public
gutter and inherited size checks without weakening assertions.

Two runtime stories exercise constrained calendar day scrolling and oversized
time-surface fitting/height caps, with geometry cleanup on close, in native and
fallback runtime modes. Existing lifecycle, component and tooltip tests also run.

## Results

All 630 native conditions pass: 252 Chromium page-zoom, 252 Firefox page-zoom
and 126 Firefox text-only resize conditions. Browsers were Chromium
148.0.7778.96 and Firefox 150.0.2.

- 2,940 fully visible focus observations and 420 contained picker surfaces.
- Zero document overflow and zero non-source text-clipping candidates.
- 210 super-compact zero-floor checks and 126 super-compact reset configurations;
  all measured control dimensions return to their baseline after zoom reset.
- All 69 focused browser stories pass across calendar/time input capabilities,
  surface geometry, native surface lifecycle, datepicker, timepicker, slider and
  supplemental tooltips, including the two new runtime regressions.
- `cem-elements:build` and `@epa-wg/cem-components:verify-declarative` pass.

There are 84 remaining HTML pages in the broader stressed-interaction inventory.
The recommended next batch is navigation/workflow: nav, tabs, stepper and tree.

## Reproduction and evidence

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-date-verified-firefox-page-2026-12-05 \
  firefox-page cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider,cem-slider-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. `--representative` selects the
Light-only pilot. Final runs cover all six themes (Native in both system color
schemes), all three densities, native 200%/400% page zoom and native Firefox
200% text-only resize.

Evidence under `dist/reports/`:

- `enlarged-date-pilot-{mode}`: initial failures.
- `enlarged-date-fixed-pilot-{mode}`: controller integration before declaration
  anchor-bridge repair; retained diagnostic failures are not final results.
- `enlarged-date-bridge-pilot-{mode}`: repaired picker pilots.
- `enlarged-date-verified-{mode}-2026-12-05`: final six-page matrix.

An early full run under `enlarged-date-final-{mode}-2026-12-05` was stopped
while restoring the inherited calendar width cap; it is not counted as final
coverage.

This does not close all calendar locales, pointer dragging, every state, text
spacing combinations, physical touch/pen, WebKit, IME or assistive-technology
acceptance. MW-10/MW-11 remain open.
