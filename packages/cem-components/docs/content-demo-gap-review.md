# Card, badge and alert demo-spacing review

This follow-up reviews the 532 property-control and 1,512 utility-link candidate
observations from the [content-family matrices](content-spacing-pointer-evaluation.md).
Counts are repeated configurations, not unique controls or conformance findings.

## Demo-owned layout

All three property pages use the existing `property-fields-host` class. Its
shared grid reaches the generated inner wrapper, providing `--cem-gap-group`
between adjacent fields. The outer property grid alone did not separate those
siblings. Badge and alert tone choices use the existing `property-options`
column wrapper and gap; fieldsets, legends, native radio names, bindings and
option order are preserved.

All six utility-link paragraphs use `demo-link-group`, with shared wrapping and
gaps replacing middle-dot separators. Anchor text, hrefs and order are unchanged.
The three links are Full examples and variation matrix, Property playground and
Automated stories. Each contributed 504 baseline closed observations, or 252
per page. None of these candidates is a sentence-embedded reference; a paragraph
parent does not make utility navigation an inline-prose exception. No separate
Related lists occur in this inventory.

No component declarations, theme tokens, shared CSS, tooltip behavior or
canonical target minimums change. Other radio groups had no measured conflicts
and retain their existing layout. Card's projected Note editor and passive
badge/alert payloads retain their ownership and semantics.

Modern Web Guidance's `form-factor-adaptation` guide recommends letting rows
wrap (`flex-wrap: wrap`) to fit small containers. Its `accessibility` guide
requires a logical tab order. The existing shared layout classes preserve DOM
order and native interaction; no focus or keyboard handlers are added. The
user's explicit super-compact policy is preserved rather than replacing its
minimums with generic target-size advice.

## Verification

The pointer runner now rejects non-link and grouped-utility spacing candidates
in closed and changed states. Existing card editing/busy retention, badge/alert
content and tone choices, explicit alert urgency and passive gallery inspections
remain intact. Text-spacing routes retain keyboard input, focus checks and exact
restoration assertions. No fixture-only markup attributes are introduced.

Each matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities (1,008 conditions).
Remote fonts remain blocked consistently with the baseline runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/content-gap-pointer --content
node tools/cem-components/text-reflow-probes.mjs dist/reports/content-gap-spacing-1280 cem-card,cem-card-gallery,cem-badge,cem-badge-gallery,cem-alert,cem-alert-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/content-gap-spacing-320 cem-card,cem-card-gallery,cem-badge,cem-badge-gallery,cem-alert,cem-alert-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/content-gap-{pointer,spacing}-{browser}-{width}`; compare with
`dist/reports/content-{pointer,spacing}-{browser}-{width}` for the baseline.

## Verified results

Both **1,008-condition matrices pass**. Text-spacing checks complete **12,096
exact restorations** and **1,680 state observations**, with no documentation or
example clipping, text-edge overflow or document overflow. Each matrix includes
336 super-compact page conditions. The 336 badge/alert gallery pointer conditions
remain explicitly passive inspections, not activation evidence.


The **1,008-condition pointer matrix passes**, with **1,680 changed-state
observations**. All **2,044 targeted closed observations are cleared**: 532
property controls and 1,512 utility links. The corresponding **3,836 changed-state
observations** also clear. No spacing candidates remain in either inventory.

Target counts remain **12,096 closed** and **23,688 in changed states**. All
canonical density floors pass. All **2,464 closed-state and 5,320 changed-state
super-compact native-control widths and heights are unchanged** against the
baseline. The tone wrappers change placement without stretching native controls.
The narrow-screen pointer pilot passes 72 conditions. Six-page anchor identity,
modified-tool syntax, diff and Nx declarative architecture checks pass.

## Handoff and limits

Next extend checks to progress and progress-spinner property/gallery pages.
Dedicated coverage remains 70 of 122 compositions, with 52 remaining.
Retain the raw Firefox native-select tap→Home/Enter failure and separate passing
keyboard evidence: this batch neither reruns nor closes that route. Earlier
Chromium native-editing, canonical paginator spacing and inline-prose candidates
remain separate. Automated geometry and emulated pointers do not establish
physical-device, spoken-AT or WCAG conformance acceptance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
