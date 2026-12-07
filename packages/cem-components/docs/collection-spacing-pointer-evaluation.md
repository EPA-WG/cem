# MW-10 fieldset, list and suggestions spacing/pointer evaluation

The six property/gallery pages now have dedicated text-spacing and native
pointer fixtures. Initial pilot and subsequent repair evidence are recorded
separately below. Canonical component markup, supplemental tooltips and
super-compact sizing are unchanged.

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

No assertion is waived. The initial layout decision was: allow emergency wrapping
inside demo documentation-table cells (recommended), or provide horizontal table
scrollports. That checkpoint did not include a CSS repair; both full
1,008-condition matrices remained pending. Registration alone did not increase
the then-current 26-page coverage count.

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

## Reproduce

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

The initial checkpoint required a table decision, repaired pilots and both full
matrices before advancing. The subsequent repair is recorded below; active
follow-ups remain in `docs/todo.md`.

## Approved repair and measurement calibration

The owner approved emergency wrapping on 2026-12-06. Five documentation tables
across the fieldset gallery, list gallery and both suggestions pages now opt into
`.demo-table`. Shared demo CSS applies `overflow-wrap: anywhere` only to their
header/data cells. Long attribute names can contribute smaller intrinsic widths;
native table layout, captions, header relationships and full text remain intact.
No component, runtime or theme definitions change.

The first repaired pilot cleared the list table overflow and exposed a fixture
false positive: suggestions announces result counts through an intentionally
visually hidden status. Measurement now records this text separately when an
ancestor uses the explicit absolute-positioned, at-most-1px, hidden-overflow and
`clip-path: inset(50%)` recipe. A small box or `role=status` alone is not exempt.
The calibration verifies a nested hidden announcement, a visibly clipped status
and other small clipped text; genuine clipping still fails. Native top-layer
escape and reachable-scrollport calibration remain in place. This classification
is measurement-only and does not change live-region or tooltip behavior.

Modern Web Guidance: `css-layout` says “Do NOT use `overflow: hidden` to mask
layout issues — fix them at the source.” The repair reduces cell min-content
pressure instead of clipping text. `responsive-table` semantic guidance is
retained; its stacked/truncated presentation is unnecessary for these two-column
documentation tables and the explicit owner choice of emergency wrapping.

The repaired Chromium Light/fine 320px suggestions pilot passes all six
conditions, nine open observations and 240 restored-control observations; nine
intentionally hidden announcements are reported separately. The original
five-state Light/fine reflow sample also passes all 120 conditions across Chromium
and Firefox with the updated measurement. Reports are
`dist/reports/collection-wrap-pilot2-spacing` and
`dist/reports/collection-wrap-measurement-regression`.

## Full pointer matrix (2026-12-06)

All **1,008 unique planned pointer conditions pass** in Chromium 148.0.7778.96
and Firefox 150.0.2: six pages × two engines × two pointer profiles × two widths
× seven theme/system-scheme combinations × three densities. The audit verifies
exact membership, no duplicates, no document overflow and all interaction outcomes.

- 26,376 closed-target observations.
- 840 open-state observations containing 1,176 targets; viewport bounds and
  document width checks pass.
- 336 super-compact conditions retain zero canonical floors, including open
  targets. All 244 comparable control heights from the earlier Light/320px
  Chromium-fine and Firefox-coarse pilots remain unchanged (0.1px tolerance).
- 2,772 closed spacing-conflict candidates remain: 2,016 inline links and 756
  property controls (84 fieldset, 280 list, 392 suggestions observations).
- 224 open select-row candidates remain under the unchanged canonical row policy.

Candidates are repeated geometric observations, not distinct controls or automatic
WCAG failures. Review demo-owned property spacing first; preserve canonical rows
and content-sized super-compact controls. Native list selection uses real option
clicks/taps; the geometry inventory measures the native select owner.

Fine-pointer evidence is in `collection-wrap-pointer-{chromium,firefox}` with
252 conditions per browser and `fine-checkpoint.json`. Those original all-profile
processes were intentionally stopped after the completed fine cases; their
subsequent page-closed messages are orchestration shutdowns. Coarse profiles ran
separately in `collection-wrap-pointer-{chromium,firefox}-coarse-{1280,320}`,
each exiting successfully with 126 conditions. The combined audit requires the
exact full 1,008-condition set; it does not treat an interrupted run as full
acceptance. To reproduce in separate batches, use `--browser`, `--pointer` and
`--widths` filters with `--collections`.

## Full text-spacing matrix and acceptance (2026-12-06)

All **1,008 unique planned text-spacing conditions pass**, with the same browser,
theme/scheme, density, width and pointer-profile dimensions as the pointer matrix.
Both pointer profiles use keyboard interaction here; native click/tap acceptance
is established separately above. All four final spacing processes exit successfully.

| Evidence | Count | Outcome |
| --- | ---: | --- |
| Spacing conditions | 1,008 | Exact planned set, no duplicates or missing conditions |
| Open spacing observations | 840 | No page overflow or example/documentation clipping or text-edge failures |
| Restored controls | 30,912 | Authored styles and baseline geometry restored |
| Intentionally hidden open announcements | 504 | Separately reported; visible clipping assertions retained |
| Super-compact spacing conditions | 336 | Zero canonical floor retained |
| Original measurement regression | 120 | Pass in Chromium and Firefox |

Closed spacing states also have no document overflow or example/documentation
clipping/text-edge failures. Source/code scroll regions remain separately reported.
Raw spacing evidence is in
`dist/reports/collection-wrap-spacing-{chromium,firefox}-{1280,320}`. The combined
audit checks the exact 1,008 configurations for each matrix, all restoration
records, open states and super-compact floors. The declarative gate passes from
cache, syntax checks pass and the diff check passes. No runtime/component rebuild
was needed for these demo CSS, HTML classes and measurement-only changes.

Explicit spacing and target geometry now cover **32 of 122 playground pages**;
90 remain outside the dedicated matrices. Representative spacing interaction
coverage reaches 28 field/choice, surface and collection pages. This is not
whole-library pointer acceptance: the separate field/choice native-editing
failure, physical-device/AT acceptance and remaining target-spacing candidates
stay open. Supplemental tooltip behavior and canonical sizing remain unchanged.

Next review demo-owned spacing on the three collection property pages, preserving
canonical select rows, then add datepicker/timepicker/slider spacing and pointer
fixtures. This completed, committed checkpoint is a suitable context-clear point;
use `docs/todo.md`, this record and `CLAUDE.md` for the next session.

## December 7 demo-gap follow-up

The [property-page gap review](collection-demo-gap-review.md) reuses shared demo
wrapper/column classes and passes all 504 changed-page text-spacing conditions.
Its pointer follow-up exposes a persistent choice-select popup overflow at 320px;
shared geometry ownership is pending. The earlier full-matrix pass above remains
historical evidence, not acceptance of the changed layout. Canonical select rows
and supplemental tooltips remain unchanged.

The owner subsequently approved shared choice-select geometry. Its
[repair and complete verification](choice-select-popup-geometry.md) pass all 504
changed-page pointer and 504 text-spacing conditions, resolving the popup failure
without changing super-compact heights or canonical row styling.
