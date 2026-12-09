# Stack, grid and divider text-spacing/pointer evaluation

This batch adds dedicated checks for six stack/grid/divider property and gallery
pages. Component declarations, demo layouts, theme tokens, supplemental tooltips
and super-compact sizing are unchanged.

## Routes and assertions

Stack and grid property routes select small and large gaps with native radios,
verify the projected attribute and layout, then restore the medium gap. Grid
additionally selects one column and restores automatic columns. Divider routes
select vertical orientation, decorative mode and inset independently, inspecting
each state and restoring the original horizontal/nondecorative/non-inset state.
Pointer routes use click/emulated tap; text-spacing routes retain keyboard
selection and focus assertions.

Shared test helpers preserve the existing enlarged-text assertions: stack/grid
roots and paragraphs contain text without unintended controls/tab stops, children
remain contained and ordered without overlap, stack uses a column flex layout,
and explicit grid columns match their computed track count. Divider checks
verify positive dimensions, parent containment, separator orientation or
explicit decorative hiding, and absence of a tab stop.

Galleries inspect authored gap, column, direction/hidden, orientation, spacing
and presence/state examples as applicable. These are passive semantic/geometry
inspections, not pointer activation. Changed-state measurements cover two stack
states, three grid states and three divider states; each gallery records one
whole-page inventory after inspecting its examples. No fixture-only markup
identifiers are introduced.

## Reproduction

Each matrix covers six pages, Chromium/Firefox, 1280px/320px widths, fine/coarse
pointer profiles, seven theme/system-scheme combinations and three densities:
1,008 conditions. Native theme includes both system schemes. Remote fonts remain
blocked consistently with earlier family runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/layout-pointer --layouts
node tools/cem-components/text-reflow-probes.mjs dist/reports/layout-spacing-1280 cem-stack,cem-stack-gallery,cem-grid,cem-grid-gallery,cem-divider,cem-divider-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/layout-spacing-320 cem-stack,cem-stack-gallery,cem-grid,cem-grid-gallery,cem-divider,cem-divider-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/layout-{pointer,spacing}-{browser}-{width}`. Text-spacing checks
verify overrides, clipping, text edges, document overflow and exact restoration.
Pointer inventories retain canonical density floors and spacing candidates for
ownership review.

## Verified results and inventory

Both **1,008-condition matrices pass**, including 336 super-compact page
conditions each. Text-spacing runs complete **11,088 exact restorations** and
**1,848 state observations**, without documentation/example clipping, text-edge
overflow or document overflow. Pointer runs also record **1,848 state
observations**; all **504 gallery conditions** are explicitly passive inspections.

Pointer inventories contain **11,088 closed targets** and **26,040 changed-state
targets**, with canonical density floors verified throughout. All **144
super-compact native-control widths/heights** compared with the Light/320px
pointer pilot are unchanged. The pointer pilot passes 72 conditions; Chromium
Light/fine/320px text spacing passes 18. Modified-module syntax, diff and Nx
declarative architecture checks pass.

| Candidate observations | Closed | Pointer states |
| --- | ---: | ---: |
| Divider property spacing radios | 56 | 168 |
| Utility-navigation links across six pages | 1,512 | 2,772 |

Divider's group and section spacing choices each contribute 28 closed
observations. Other property controls have no recorded conflicts. Review the
demo spacing-option layout with shared classes first; no canonical separator
or layout child appears as an interactive target candidate.

Full examples and variation matrix, Property playground and Automated stories
each contribute 504 closed link observations (252 per page across all three).
All recorded link candidates are utility navigation; none is sentence-embedded.
No separate Related lists occur in this inventory. Counts are repeated
configurations, not unique controls or automatic conformance failures.

Both initial Chromium pointer batches timed out waiting for content on the
coarse-pointer stack gallery. Partial evidence/logs are retained with
`-interrupted` suffixes. Both unchanged reruns pass. Because a similar load
timeout occurred in the previous family review, startup diagnosis remains an
explicit TODO: capture load/runtime errors before changing waits or adding
retries. The cause is not established, and this remains separate from both
interaction acceptance and the earlier Firefox native-select failure.

## Limits and next work

Review demo-owned spacing and classify utility links separately from inline
references before changing canonical targets. Then extend checks to text, icon
and avatar property/gallery pages. Dedicated coverage reaches 86 of 122 page
compositions, with 36 remaining.

Retain the raw Firefox native-select tap→Home/Enter failure and separate passing
keyboard evidence; this batch neither reruns nor closes that route. Earlier
Chromium native-editing, canonical paginator spacing, inline-prose exception
candidates and physical-device/AT acceptance remain separate. Automated geometry
and emulated pointers do not establish WCAG conformance or spoken-AT behavior.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
