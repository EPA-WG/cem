# MW-10 fieldset, list and suggestions spacing/pointer pilot

The six property/gallery pages now have dedicated text-spacing and native
pointer fixtures. This is pilot evidence, not full-matrix acceptance. Production
markup, supplemental tooltips and super-compact sizing are unchanged.

## Fixtures

`--collections` selects the six pages in `target-spacing-probes.mjs`.
Fieldset checks edit the nested Email field, commit and restore Channel, measure
its popup, and check gallery form reset and disabled ownership. List checks use
native clicks/taps on Image and Document options, assert the disabled Archive
option and restore selection. Suggestions checks type a filter, measure the
popup, select Beta with a native pointer, verify the native form value and reset;
the gallery exercises both field attachment types.

Text-spacing checks reuse keyboard navigation and editing, observe open fieldset
and suggestions popups, verify spacing and text geometry, and restore baseline
styles and control dimensions. List-gallery readiness now accepts native selects
and links because that gallery has no button. Overflow diagnostics report
non-source edge owners. Pointer reports retain each open-state measurement,
including both suggestion attachments, while preserving the previous `open` field.

## Pilot findings (2026-12-06)

Chromium Light/fine at 320px passes nine spacing conditions: both fieldset pages
and the list property page, each in normal, compact and super-compact density.
The list gallery then fails in normal density: its public-attribute documentation
table widens the document to **367px**. An isolated rerun reproduces the finding.
The suggestions property page independently fails during its open-state check:
the Local suggestion profiles documentation table widens the document to **385px**.
The diagnostic edge owners are table captions and cells, not the popup.

No assertion is waived. A layout decision is pending: allow emergency wrapping
inside demo documentation-table cells (recommended), or provide horizontal table
scrollports. No production CSS repair is included in this checkpoint. The full
1,008-condition spacing and 1,008-condition pointer matrices remain pending;
registration does not raise the accepted 26-page coverage count.

Chromium Light/fine pointer input at 320px passes all 18 planned conditions,
with 471 closed-target observations and 82 observations with spacing conflicts.
These are retained geometric candidates, not automatic conformance failures.
The Chromium pilot predates the multiple-open-state report addition: both gallery
attachments have bounds checks, while `open` retains the last target measurement.

Firefox Light/coarse at 320px also passes all 18 conditions: 471 closed targets,
82 spacing-conflict candidates and 15 open observations containing 21 targets.
Its report includes both suggestion attachment measurements. All six
super-compact conditions in each pointer pilot retain zero canonical floors.
Evidence: `dist/reports/collection-pilot-firefox-coarse`.

## Reproduce and continue

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/collection-pointer --collections
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-spacing-320 cem-fieldset,cem-fieldset-gallery,cem-list,cem-list-gallery,cem-suggestions,cem-suggestions-gallery --spacing-interactions --width=320
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-spacing-1280 cem-fieldset,cem-fieldset-gallery,cem-list,cem-list-gallery,cem-suggestions,cem-suggestions-gallery --spacing-interactions --width=1280
```

Pilot reports: `collection-pilot2-pointer`, `collection-pilot2-spacing`,
`collection-list-diagnostic`, `collection-suggestions-spacing` and
`collection-suggestions-diagnostic` under `dist/reports`. Failed spacing runs
retain `observations.partial.json` and/or `interaction-failure.json`.
The declarative architecture gate passes from cache; modified modules pass syntax
checks and the diff check passes. Native touch is emulated, not physical-device
acceptance. Existing Chromium textarea center-tap acceptance remains separate.

After the table decision, repair the demos, repeat the pilots, complete both
full matrices and classify target-spacing candidates before advancing to the
date/time/range family. Clear context after that accepted checkpoint is committed
and pushed, using this record and `docs/todo.md` for handoff.
