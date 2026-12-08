# Progress and progress-spinner demo-spacing review

This follow-up reviews the 588 demo-control and 1,008 utility-link candidate
observations from the [progress-family matrices](progress-spacing-pointer-evaluation.md).
Counts are repeated configuration observations, not unique controls or a
conformance verdict.

## Demo-owned repairs

Both property pages opt into `property-fields-host`. The shared grid reaches
the generated inner wrapper and separates adjacent fields with
`--cem-gap-group`; the existing outer grid did not reach these siblings.
The indeterminate/determinate radios use the existing `property-options` column
and gap. Fieldset, legend, radio names, values, bindings and option order remain
unchanged. Other property groups have no recorded conflicts and retain their
layout.

The four utility-link paragraphs use `demo-link-group`, replacing middle-dot
separators with the shared wrapping/gap layout. All anchor text, hrefs and order
are unchanged. Full examples and variation matrix, Property playground and
Automated stories each contributed 336 baseline closed observations (252 per
page across the three links). A paragraph parent does not make these utility
links sentence-embedded exceptions.

The reciprocal component reference in each description remains inside its
sentence. Those prose links have no recorded baseline conflicts. There are no
separate Related lists in this inventory.

Component declarations, theme tokens, shared CSS, tooltip behavior and canonical
target minimums are unchanged. The repair changes authored spacing only.
Modern Web Guidance's `form-factor-adaptation` guide recommends letting existing
rows wrap (`flex-wrap: wrap`); the shared link class follows that guidance while
preserving native link behavior. The user's super-compact policy takes priority
over generic minimum-target advice.

## Verification

Closed and changed-state pointer checks now reject demo-control and grouped
utility-link spacing candidates. Existing mode selection, numeric editing,
normalized range updates, description resolution, static reduced-motion graphic
checks and restoration assertions remain intact. Gallery checks remain passive
semantic/geometry evidence, not pointer activation. No fixture-only identifiers
are added to the demos.

Each matrix covers four pages, Chromium/Firefox, two widths, fine/coarse pointer
profiles, seven theme/system-scheme combinations and three densities: 672
conditions. Remote fonts remain blocked consistently with the baseline.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/progress-gap-pointer --progress
node tools/cem-components/text-reflow-probes.mjs dist/reports/progress-gap-spacing-1280 cem-progress,cem-progress-gallery,cem-progress-spinner,cem-progress-spinner-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/progress-gap-spacing-320 cem-progress,cem-progress-gallery,cem-progress-spinner,cem-progress-spinner-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/progress-gap-{pointer,spacing}-{browser}-{width}`. Compare against
`dist/reports/progress-{pointer,spacing}-{browser}-{width}` for the baseline.

## Verified results

Both **672-condition matrices pass**, including 224 super-compact page conditions
each. Text-spacing checks complete **6,888 exact restorations** and **1,344 state
observations**, without documentation/example clipping, text-edge overflow or
document overflow. The 336 gallery pointer conditions remain explicitly passive
inspections, not activation evidence.


The **672-condition pointer matrix passes**, with **1,344 changed-state
observations**. All **1,596 targeted closed candidates** clear: 588 demo controls
and 1,008 utility links. The corresponding **3,780 changed-state observations**
also clear. No spacing candidates remain, including the measured prose links.

Target counts remain **6,888 closed** and **17,304 in changed states**; all
canonical density floors pass. All **1,176 closed-state and 3,528 changed-state
super-compact native-control widths and heights are unchanged** against the
baseline. The mode-option columns change placement without stretching controls.
The narrow-screen pilot passes 48 conditions. Four-page anchor identity,
modified-tool syntax, diff and Nx declarative architecture checks pass.

## Handoff and limits

Next add skeleton, recovery-status and toast property/gallery text-spacing and
pointer checks. Dedicated coverage remains 74 of 122 page compositions, with
48 remaining.

Retain the raw Firefox native-select tap→Home/Enter failure and its separate
passing keyboard evidence; this batch neither reruns nor closes it. Earlier
Chromium native-editing, canonical paginator spacing and inline-prose exception
candidates remain separate. Automated geometry and emulated pointer input do not
establish physical-device, spoken-AT or WCAG conformance acceptance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
