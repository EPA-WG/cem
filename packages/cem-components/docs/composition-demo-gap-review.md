# Chip, app-bar and sheet demo-spacing review

This follow-up reviews the 504 property-field, 56 sheet-gallery form-action and
1,596 link candidate observations from the
[composition-family matrices](composition-spacing-pointer-evaluation.md).
Counts are repeated configuration observations, not unique controls or a
conformance verdict.

## Demo-owned gaps

All three property pages opt into the existing `property-fields-host` class.
It applies `--cem-gap-group` to the generated inner wrapper, separating adjacent
fields without changing their native target dimensions. The existing outer
wrapper gap did not reach these generated siblings.

The sheet gallery's Native form ownership example wraps its Reset filters and
Apply filters actions in `demo-form-actions`. The shared flex/wrap rule and group
gap separate those two authored actions; the native form remains their owner.
No component, theme token, super-compact minimum, tooltip or shared CSS changes.
The repair does not reinterpret the actions as a canonical target-size failure.

The six utility-link paragraphs opt into `demo-link-group`. Middle-dot separators
are replaced by layout gaps. All anchor hrefs, text and relative order remain
unchanged; no prose links are moved out of their sentences. The earlier chip
inventory-table wrapping repair is retained.

Modern Web Guidance's `forms` guide recommends “single-column layouts for
scanning”; its DOM/keyboard-order guidance is preserved by the shared grid.
`form-factor-adaptation` recommends `flex-wrap: wrap` for rows that need to fit
small containers. The user's explicit super-compact policy overrides generic
minimum-target advice; this repair changes authored spacing only.

## Link classification

| Page | Sentence-embedded observations | Utility-navigation observations |
| --- | ---: | ---: |
| Chip property | 168 | 252 |
| Chip gallery | 168 | 252 |
| App-bar property | 0 | 252 |
| App-bar gallery | 0 | 252 |
| Sheet property | 0 | 168 |
| Sheet gallery | 0 | 84 |
| Total | 336 | 1,260 |

The chip references to cem-list and cem-checkbox are embedded in explanatory
sentences. Retain their 336 observations as inline-prose exception candidates,
not established conformance. App-bar's cem-action and sheet's cem-dialog/cem-field
references are also sentence-embedded, but have no recorded spacing conflicts.
There are no separate Related lists in this family.

Utility links are Full examples and variation matrix, Property playground and
Automated stories, where present. The sheet gallery's Property playground link
is measured but has no baseline conflict; only Automated stories contributes
its 84 observations. A paragraph parent does not make utility navigation an
inline-prose exception.

## Native form verification

The pointer runner rejects non-link and grouped-utility spacing candidates in
closed and changed states while continuing to record prose links. The new shared
sheet-form probe uses actual click/tap or keyboard input to edit the form field,
activate Reset filters and confirm the original value, then activate Apply
filters. It verifies a native submit event, the submitter's native type/form
ownership and the original query value in FormData. A test-only listener prevents
navigation and is removed afterward; it does not synthesize submission or change
production form behavior. No test identifiers are added to the demos.

Existing chip toggles, app-bar content selection and action activation, passive
heading inspections, sheet visibility/retained editing and form reset checks
remain intact. The table family's raw Firefox native-select failure and separate
passing keyboard evidence are unchanged and are not rerun or closed by this batch.

## Reproduction

Each matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
Remote fonts remain blocked consistently with the prior family runs.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/composition-gap-pointer --compositions
node tools/cem-components/text-reflow-probes.mjs dist/reports/composition-gap-spacing-1280 cem-chip,cem-chip-gallery,cem-app-bar,cem-app-bar-gallery,cem-sheet,cem-sheet-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/composition-gap-spacing-320 cem-chip,cem-chip-gallery,cem-app-bar,cem-app-bar-gallery,cem-sheet,cem-sheet-gallery --spacing-interactions --width=320
```

Full reports are split under
`dist/reports/composition-gap-{pointer,spacing}-{browser}-{width}`. Compare with
the original composition reports, substituting `composition-chip-repair-pointer`
for the chip gallery's pre-repair records, as described in the baseline report.

## Verified results

Both **1,008-condition matrices pass**, with **17,136 exact text-spacing control
restorations**, **1,344 text-spacing state observations** and **1,176 pointer
state observations**. The pointer total includes 168 explicitly passive app-bar
heading inspections. No documentation/example clipping, text-edge overflow or
document overflow is reported.

All **1,820 targeted closed candidate observations are cleared**: 504 property
fields, 56 form actions and 1,260 utility links. Non-link and grouped-link
candidates are zero in closed and changed states. The only remaining candidates
are **336 sentence-embedded chip references** in each inventory, retained for
separate exception review. Target counts remain 16,296 closed and 20,160 in
pointer states, with canonical density floors verified throughout.

All **3,752 closed-state and 4,816 changed-state super-compact native-control
heights are unchanged** against the latest baseline. Widths are also unchanged
except for the sheet gallery's two form actions: 112 closed and 224 changed-state
observations now use content width inside the wrapping action group rather than
stretching each action across the form. For example, Chromium's super-compact
Reset filters button changes from about 313.4px to 70.4px wide while staying
15px tall. This is an authored layout change; canonical size tokens, padding and
minimums are untouched. All other native-control widths match the baseline.

The final Chromium Light/320px pointer pilot passes 36 conditions and the
Firefox Light/fine/320px spacing pilot passes 18. Native reset/submit ownership
passes through both input routes in the full matrices. Six-page anchor identity,
modified-tool syntax, diff and Nx declarative architecture checks pass.

## Handoff and limits

Next extend dedicated checks to card, badge and alert property/gallery pages.
Coverage remains 64 of 122 pages, with 58 outside the dedicated matrices.
Keep the retained inline-prose observations, canonical paginator action-spacing
finding, Firefox native-select failure, Chromium native-editing failure and
physical-device/assistive-technology acceptance separate. Automated rectangles
and emulated pointer input do not establish WCAG conformance.

After commit/push and completed matrix runs, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
