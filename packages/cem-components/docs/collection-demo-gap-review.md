# Collection property-page gap review

This 2026-12-07 follow-up addresses the 756 non-link spacing-candidate
observations from the [collection matrix](collection-spacing-pointer-evaluation.md).
It changes the fieldset, list and suggestions property pages. Gallery markup,
canonical components, theme definitions, supplemental tooltips and select rows
are unchanged.

## Repair and ownership

The outer property host already had spacing, but its generated content wrapper
did not arrange the fields with gaps. All three pages now opt into the existing
`property-fields-host` class. Shared demo CSS makes that wrapper a grid using
`--cem-gap-group`, which the dimension contract assigns to distinct items within
a group. No new CSS rules or token overrides are introduced.

The suggestions page's five native fieldsets retain their legends, radio names,
values and event bindings. Their radio children now sit in the existing
`property-options` column layout. DOM order, native group semantics and the
fieldset's bubbling change handler remain intact. The gap separates controls;
canonical hit dimensions and the zero-floor super-compact policy are preserved.

The pointer runner now rejects closed non-link spacing conflicts on these three
property pages. It also activates the suggestions Field state radios with native
clicks/taps, checks readonly propagation, restores default, then performs the
existing filter/commit/form-value/reset route. The initial fixture queries assumed
the readonly editor retained combobox semantics and that the native input owned
the form name. Diagnostics on both committed and modified markup confirmed the
field remains present: readonly removes active suggestion semantics, and the name
belongs to the CEM field host. The corrected readonly assertion uses the visible
Letter label; default restoration still requires the active combobox. No product
behavior was changed to satisfy those assertions.

Modern Web Guidance: `forms` recommends “single-column layouts for scanning” and
preserving DOM/keyboard order. The shared grid/column classes follow that guidance
and retain native fieldsets/legends. Generic target-floor recommendations are
subject to the explicit canonical super-compact policy; this repair adds spacing,
not minimum sizes. The relevant dimension ownership is
[cem-dimension relationship gaps](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items).

## Verification scope and reproduction

Both matrices cover only the three changed property pages, across two browsers,
two widths, two pointer profiles, seven theme/system-scheme combinations and
three densities: 504 conditions per matrix. The unchanged galleries retain their
prior full-matrix evidence. The 18-condition Light/coarse geometry pilot and the
six-condition readonly/default pilot both pass.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/collection-gap-pointer --collections --pages=cem-fieldset,cem-list,cem-suggestions
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-gap-spacing-1280 cem-fieldset,cem-list,cem-suggestions --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-gap-spacing-320 cem-fieldset,cem-list,cem-suggestions --spacing-interactions --width=320
```

Text-spacing reports pass; pointer acceptance is incomplete. Reports are `dist/reports/collection-gap-verified-pointer-{chromium,firefox}`
and `dist/reports/collection-gap-spacing-{chromium,firefox}-{1280,320}`.

## Popup failure and ownership decision (historical)

The full Chromium pointer run passes 192 conditions before failing fieldset at
320px, coarse input, Dark, normal density. The Channel popup is 238 × 104px at
(41, 811.296875); its bottom is 915.296875px in a 900px viewport. An isolated
Light-to-Dark sequence reproduces the same failure. Five additional samples
200ms apart retain exactly those bounds, ruling out an early geometry reading.
The failure assertion remains intact.

The canonical select declaration positions its popup absolutely below the control
(`inset-block-start: 100%`). Its generic `choice-select` capability does not call
the shared popup geometry helper; the observed popup has no positioning style
attribute. The larger demo gaps expose this existing placement limitation near
the viewport bottom. This is separate from the native textarea editing failure.

The owner subsequently approved this action on 2026-12-07; see the
[shared geometry follow-up](choice-select-popup-geometry.md). The original
recommendation was: integrate existing shared
popup geometry with the generic choice-select lifecycle, preserving selection,
focus, dismissal and canonical row sizing. This changes application selects as
well as demos; the initial demo-gap commit therefore included no runtime or
canonical component change.
Then rerun the isolated failing sequence and the full changed-page pointer matrix
before starting datepicker/timepicker/slider. Do not report this batch as full
pointer acceptance.

Diagnostic evidence: `dist/reports/collection-gap-popup-replay/failure.json`,
`dist/reports/collection-gap-popup-diagnostic/failure.json` and the original
`collection-gap-verified-pointer-chromium/failure.json`.

## Completed interaction evidence

- Text-spacing: all **504** planned conditions pass, with **12,432** exact
  control-restoration observations and **336** open-state observations. No
  document overflow or non-source text clipping/edge overflow was found.
- Pointer: Firefox passes **252/252**; Chromium passes **192** before the
  failure above. **444** passing conditions include **147** native property-radio
  readonly/default round trips and **297** open states. The remaining Chromium
  conditions have not completed; no full pointer acceptance is claimed.
- Within those 444 passing conditions, all closed non-link spacing conflicts are
  cleared (686 corresponding baseline candidates). **2,760** compared
  super-compact native target heights and **149** open-target heights match the
  previous matrix, and the canonical zero coupling floor remains intact.
- The declarative verification target and modified-tool syntax checks pass.

The passing pointer subset retains 771 link candidates (258 prose links, 513
reference-row links) and 100 canonical open-row candidates. These are observation
counts, not unique controls. Prose links and reference-link rows must be reviewed
separately; reference rows are not automatically inline-text spacing exceptions.
Rectangular measurements and emulated touch do not establish WCAG or physical
mobile-device acceptance.

## Complete closed-page spacing verification

The independent geometry-only replay passes **504/504** conditions, measuring
**12,432** closed targets. All **756** baseline non-link spacing candidates are
cleared. All **3,136** compared super-compact native-control heights are unchanged,
and every super-compact target retains its zero coupling floor. There is no
page overflow. Evidence: `dist/reports/collection-gap-geometry`.

The full closed-page replay retains **1,008** link candidates: **336** prose-link
and **672** reference-row observations. The unchanged galleries retain their
previous evidence and separate findings. This closed-page result does not waive
the Chromium open-popup failure or complete pointer acceptance.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/collection-gap-geometry --collections --geometry-only --pages=cem-fieldset,cem-list,cem-suggestions
```

## Accepted geometry follow-up

The subsequent [shared choice-select geometry repair](choice-select-popup-geometry.md)
completes all 504 changed-page pointer and 504 text-spacing conditions. The pending
ownership decision and incomplete pointer acceptance described above are historical;
the follow-up preserves 3,136 super-compact control heights and 168 open-target
heights. Canonical row and link-spacing findings remain separate.

The [2026-12-11 ownership review](collection-picker-target-ownership-review.md)
classifies the complete property/gallery inventory: 672 sentence-link observations,
1,344 demo utility-link observations and 224 canonical select-row observations.
Classification is complete; utility-row repair and canonical acceptance remain open.
