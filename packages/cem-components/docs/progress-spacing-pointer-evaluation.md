# Progress and progress-spinner text-spacing/pointer evaluation

This batch adds dedicated checks for four progress/progress-spinner property
and gallery pages. Component declarations, demo layouts, theme tokens,
supplemental tooltips and super-compact sizing are unchanged.

## Routes and assertions

Property routes select determinate mode through native radios, edit value from
25 to 50 and maximum from 100 to 200 through native textboxes, verify normalized
positions after each change, and restore the authored values and indeterminate
mode. Pointer routes use click/emulated tap followed by native typing and blur;
text-spacing routes retain keyboard selection, editing and focus checks.
Each route measures determinate, changed-value and changed-maximum states.

Gallery routes inspect six authored range examples: missing, empty, invalid,
upper-clamped, lower-clamped and custom range. They also inspect the spinner's
Task context description. These are explicitly passive semantic/geometry
inspections, not activation evidence. Progress remains outside the tab order.

Both routes share the existing progress semantic assertions, extracted into a
test helper. Native label/value/max/position and indeterminate state must agree,
and the visible root must have positive dimensions and fit horizontally. The
spinner's decorative SVG remains hidden from assistive technology and
non-focusable; its dash representation matches the normalized value, with a
static arc under the runner's reduced-motion setting. Descriptions resolve to
the authored context. These assertions do not establish spoken-AT behavior.

The existing browser distinction is preserved: Firefox treats empty/invalid
native linear progress values as unknown, while the shared spinner normalizes
them to zero. This is separate from the retained raw Firefox native-select
failure and does not change that failure's status.

## Reproduction

Each matrix includes four pages, Chromium/Firefox, 1280px/320px widths,
fine/coarse pointer profiles, seven theme/system-scheme combinations and three
densities: 672 conditions. Native theme covers both schemes. Remote fonts remain
blocked consistently with prior family runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/progress-pointer --progress
node tools/cem-components/text-reflow-probes.mjs dist/reports/progress-spacing-1280 cem-progress,cem-progress-gallery,cem-progress-spinner,cem-progress-spinner-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/progress-spacing-320 cem-progress,cem-progress-gallery,cem-progress-spinner,cem-progress-spinner-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/progress-{pointer,spacing}-{browser}-{width}`. Text-spacing runs
check overrides, clipping, text edges, document overflow and exact restoration.
Pointer measurements retain candidate ownership and canonical density floors.
No fixture-only identifiers or attributes are added to demos.

## Verified results and inventory

Both **672-condition matrices pass**, including 224 super-compact page
conditions each. Text-spacing runs complete **6,888 exact restorations** and
**1,344 state observations**, without documentation/example clipping, text-edge
overflow or document overflow. Pointer runs also record **1,344 state
observations**. The **336 gallery conditions** are explicitly passive inspections.

Pointer inventories contain **6,888 closed targets** and **17,304 changed-state
targets**, with canonical density floors verified throughout. All **84
super-compact native-control widths/heights** compared with the Light/320px
pointer pilot are unchanged. The pointer pilot passes 48 conditions and the
Chromium Light/fine/320px text-spacing pilot passes 12. Modified-module syntax,
diff and Nx declarative architecture checks pass.

| Candidate observations | Closed | Pointer states |
| --- | ---: | ---: |
| Progress property fields | 224 | 672 |
| Progress mode radios | 56 | 168 |
| Spinner property fields | 252 | 756 |
| Spinner mode radios | 56 | 168 |
| Utility-navigation links across four pages | 1,008 | 2,016 |

The **588 property-control candidates** comprise 476 field and 112 mode-radio
observations. Label, class, value and max each contribute 56 per property page;
the spinner's describedby field contributes another 28. Each mode option adds
28 observations per page. Review generated property-wrapper gaps and mode-option
layout using shared demo classes first.

All **1,008 closed link candidates** are utility navigation: Full examples and
variation matrix, Property playground and Automated stories contribute 336 each.
Each page contributes 252 observations. The reciprocal component reference in
the description is sentence-embedded but has no recorded conflicts; it remains
in its sentence. No separate Related lists occur in this inventory. Counts are
repeated observations, not unique controls or automatic conformance failures.

## Limits and next work

Review demo-owned property-field gaps and classify utility navigation separately
from sentence-embedded references before changing canonical controls. Continue
with skeleton, recovery-status and toast after that review. Dedicated coverage
reaches 74 of 122 page compositions, with 48 remaining.

Preserve the raw Firefox native-select tap→Home/Enter failure and its separate
passing keyboard evidence; this batch neither reruns nor closes it. Earlier
Chromium native-editing, canonical paginator spacing, inline-prose exception
candidates and physical-device/AT acceptance remain open. Automated rectangles
and emulated pointer input do not establish WCAG conformance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
