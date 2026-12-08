# Skeleton, recovery-status and toast text-spacing/pointer evaluation

This batch adds dedicated checks for six skeleton/recovery-status/toast property
and gallery pages. Component declarations, demo layouts, theme tokens,
supplemental tooltips and super-compact sizing are unchanged.

## Routes and assertions

Skeleton and toast property routes use native radios to switch from fallback to
projected content, inspect the resulting text and restore the authored fallback.
The skeleton remains inert and hidden from accessibility APIs without a live
region; toast retains its polite status semantics. Passive content must have
positive dimensions, contain its text and introduce no interactive descendants
or tab stops. Galleries inspect both fallback and projected examples and report
passive semantic/geometry inspection, not pointer activation.

Recovery routes activate the native summary to open details, inspect all four
passive description paragraphs and close the disclosure again. The property
route changes state to observing while open, verifies updated status text and
retained disclosure state, then restores unconfigured. The gallery verifies the
projected label's separate accessible name. Status remains polite and atomic.
Pointer routes use native click/emulated tap; text-spacing routes retain Tab,
Enter/Space, radio-arrow and focus checks. These are DOM assertions, not spoken
assistive-technology evidence or recovery-authority tests.

Each skeleton/toast route measures projected content or the passive gallery.
Recovery measures the open disclosure and, on the property page, changed
metadata while open. Measurements retain all page targets for spacing review.
No fixture-only IDs or attributes are added to demos.

## Reproduction

Each matrix covers six pages, Chromium/Firefox, 1280px/320px widths, fine/coarse
pointer profiles, seven theme/system-scheme combinations and three densities:
1,008 conditions. Native theme includes both system schemes. Remote fonts remain
blocked consistently with prior family runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/feedback-pointer --feedback
node tools/cem-components/text-reflow-probes.mjs dist/reports/feedback-spacing-1280 cem-skeleton,cem-skeleton-gallery,cem-recovery-status,cem-recovery-status-gallery,cem-toast,cem-toast-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/feedback-spacing-320 cem-skeleton,cem-skeleton-gallery,cem-recovery-status,cem-recovery-status-gallery,cem-toast,cem-toast-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/feedback-{pointer,spacing}-{browser}-{width}`. Text-spacing runs
assert overrides, clipping, text edges, document overflow and exact restoration.
Pointer runs verify canonical density floors and retain candidate ownership.

## Verified results and inventory

Both **1,008-condition matrices pass**, including 336 super-compact page
conditions each. Text-spacing runs complete **13,440 exact restorations** and
**1,176 state observations**, without documentation/example clipping, text-edge
overflow or document overflow. Pointer runs also record **1,176 state
observations**. The 336 skeleton/toast gallery conditions are explicitly passive
inspections; recovery gallery routes activate a native disclosure.

Pointer inventories contain **15,960 closed targets** and **22,344 changed-state
targets**, with canonical density floors verified throughout. All **248
super-compact native-control widths/heights** compared with the Light/320px
pointer pilot are unchanged. The corrected pointer pilot passes 72 conditions;
Chromium Light/fine/320px text spacing passes 18. Modified-module syntax, diff
and Nx declarative architecture checks pass. The initial pointer helper's
single-element locator was corrected to inspect every recovery-description
paragraph before the passing runs; no production change was needed.

| Candidate observations | Closed | Pointer states |
| --- | ---: | ---: |
| Skeleton property fields | 112 | 112 |
| Recovery property fields | 336 | 672 |
| Recovery state/reason radios | 616 | 1,232 |
| Toast property fields | 112 | 112 |
| Utility-navigation links across six pages | 1,512 | 1,764 |
| Sentence-embedded toast references | 336 | 336 |

The **1,176 demo-control candidates** comprise 560 field and 616 radio
observations. Recovery contributes 112 state-radio and 504 reason-radio
observations, plus 336 fields. Review generated field-wrapper gaps and
state/reason option layout with shared demo classes first. The disclosure's
canonical summary has no recorded candidate conflicts.

All six utility groups contain Full examples and variation matrix, Property
playground and Automated stories, contributing 504 closed observations per link
name (252 per page). These **1,512 utility observations** should be reviewed with
shared wrapping/gaps. Toast's cem-alert/cem-progress references remain embedded
in explanatory sentences; their **336 observations** are separate inline-prose
exception candidates, not established conformance. Recovery's corresponding
prose references have no recorded conflicts. No separate Related lists occur.
Counts are repeated configurations, not unique controls or automatic failures.

## Limits and next work

Review demo-owned spacing and classify utility links separately from inline
references before changing canonical targets. Then extend checks to stack, grid
and divider property/gallery pages. Dedicated coverage reaches 80 of 122 page
compositions, with 42 remaining.

The raw Firefox native-select tap→Home/Enter failure and separate passing
keyboard evidence remain open; this batch neither reruns nor closes that route.
Earlier Chromium native-editing, canonical paginator spacing, inline-prose
exception candidates and physical-device/AT acceptance remain separate.
Automated rectangles and emulated pointer input do not establish WCAG conformance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
