# Canonical dialog body-to-close spacing

The user accepted canonical ownership on 2026-12-06 after the
[surface gap review](surface-gap-review.md). Both `cem-dialog` and
`cem-dialog-shell` now apply the inherited `--cem-gap-related` spacing to their
direct generated/projected close root. The root is a block-level, content-sized
flex row with a 100% maximum inline size. This separates it from preceding body
content without stretching its native control or setting a target floor.

The [2026-12-12 link ownership review](field-surface-link-ownership-review.md)
supersedes generic “inline-link” classification in this historical report.
Utility navigation and related-choice lists remain demo-owned repair work;
original measurements, native failures and canonical findings are retained.

## Ownership and lifecycle

The old eager-only `[part=body]` end margin is removed. Eager bodies retain their
wrapper; template bodies and materialized roots remain direct children of the
native owner. The shared materializer requires that structure, so this change
does not add a wrapper or alter runtime materialization/projection contracts.
No production JavaScript, new token or duplicate token default is introduced.

The direct-child selector covers generated buttons, projected native buttons and
shared control providers. Its specificity deliberately establishes the dialog's
outer close-row layout over a provider's ordinary inline-flex host layout; flex
formatting retains the provider's internal control arrangement. Hidden roots are
excluded. The native dialog's own display/open behavior remains untouched, as do
modality, Escape, validation, focus restoration and supplemental tooltip policy.
Authored body margins remain authored; the component does not reset them.

## Focused regression

The new colocated story fails against both old declarations. The final source
run passes all 23 dialog/dialog-shell/materialization stories in Chromium. The
two new story plays cover 216 combinations: two tags × three densities × three
presentations (nonmodal, modal, manual popover) × four body modes (eager body,
eager template, retained template, disposed template) × three close roots
(generated button, projected button, projected CEM action).

Each combination verifies canonical and inherited 20px gaps, no control-height
change when the gap changes, zero super-compact floors, hidden-root behavior,
closure/focus return, retained identity/value or disposed remount/reset. Existing
stories retain native form validation and return-value coverage. These colocated
runs use the configured Chromium Storybook runner; cross-browser playground
coverage below exercises representative authored routes, not every combination.

The full component build and its declarative, style, state-matrix and catalog
gates pass. Source probes load cross-component dependencies through the approved
shared Storybook loader. Earlier draft matrix runs were stopped before their
completion to include provider/hidden-root coverage; only final report directories
count toward acceptance.

## Reproduce

```sh
yarn nx run cem-elements:test packages/cem-components/src/components/cem-dialog/cem-dialog.stories.ts packages/cem-components/src/components/cem-dialog-shell/cem-dialog-shell.stories.ts packages/cem-elements/src/lib/surface-body.stories.ts
yarn nx run @epa-wg/cem-components:build
node tools/cem-components/target-spacing-probes.mjs dist/reports/dialog-boundary-pointer --surfaces
node tools/cem-components/text-reflow-probes.mjs dist/reports/dialog-boundary-spacing-1280 cem-dialog,cem-dialog-gallery,cem-dialog-shell,cem-dialog-shell-gallery,cem-tooltip,cem-tooltip-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/dialog-boundary-spacing-320 cem-dialog,cem-dialog-gallery,cem-dialog-shell,cem-dialog-shell-gallery,cem-tooltip,cem-tooltip-gallery --spacing-interactions --width=320
```

Run the build before the browser matrices. Pointer reports assert that the
canonical close target has no adjacent rectangular spacing conflicts, record its
computed start margin, and retain open-target geometry for baseline comparison.
Rectangular candidates are evidence, not a complete conformance verdict. Physical
touch, AT and the separate Chromium field/choice center-tap failure remain MW-11.


## Final matrix results

Chromium 148.0.7778.96 and Firefox 150.0.2 each pass 504 pointer and 504
text-spacing conditions, with both input profiles, 1280px/320px widths, seven
theme/system-scheme combinations and all three densities. All eight final
processes exit successfully.

- 672 open-dialog observations / 1,680 targets have zero spacing conflicts and
  no document-width overflow. The 112 prior close-button conflict observations
  are cleared in the corresponding full matrix.
- All 560 super-compact open-target heights match the pre-repair surface matrix
  within 0.1px. All 336 super-compact conditions in each matrix retain zero floors.
- 336 tooltip-bound observations pass with stable descriptions, native touch
  non-interception, hover behavior and Escape focus preservation.
- 1,008 open spacing observations have no non-source clipping or text-edge
  failures. All 35,112 sampled control restorations pass.
- 33,432 closed-page targets retain zero non-link spacing conflicts; the 756
  inline-link candidates remain classified separately.

The computed close margin matches the resolved inherited related-gap token in
every dialog observation. Compact coarse input retains the theme's normal 8px
related gap; compact fine input and super-compact use 4px. These are measured
results of existing token rules, not new component-local defaults.

Raw evidence: `dist/reports/dialog-boundary-final-pointer-{chromium,firefox}-{fine,coarse}/`
and `dist/reports/dialog-boundary-final-spacing-{chromium,firefox}-{1280,320}/`.
Each directory contains complete observations and summaries. Independent auditing
checks unique planned configurations, margins against inherited tokens, target
height baselines, spacing restoration and the closed/open candidate inventory.
Syntax and diff checks pass. No canonical spacing decision remains open.

Next: add explicit text-spacing and pointer/open-state checks for fieldset, list
and suggestions property/gallery pages. Dedicated geometry coverage remains
26 of 122 pages; this repair adds no new page family. MW-10 and physical-device
MW-11 acceptance remain open.
