# MW-10 field/choice target spacing and pointer pilot

Evaluated 2026-12-06 against the production baseline at `725ca2ef`.
This adds evaluation tooling, not production styles or behavior. Supplemental
tooltips and explicit super-compact sizes remain unchanged. **The full family
matrix remains open pending a spacing-policy decision.**

The [demo repair and native-editing diagnosis](target-spacing-demo-repair.md)
records the subsequently approved demo-gap scope and script-free reproduction.
The results below remain the original pilot snapshot.

## Reproduce

Use the existing theme, component and runtime builds:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-fields --fields
```

The full command schedules 2,688 conditions: 16 field/choice property/gallery
pages, Chromium/Firefox, fine/coarse emulation, 1280×900 and 320×900 viewports,
seven theme/system-scheme configurations and three densities. It has not yet
been accepted across that full matrix. A bounded pilot can select
`--browser=chromium --pointer=coarse --themes=light`; Firefox is selected with
`--browser=firefox`. `--pages=` accepts comma-separated family fixture names.
The original default five-state sample and its positional page filter remain
available without `--fields`.

## What the probes check

- The shared rectangular measurement now includes property controls and common native/role
  targets throughout the content region in family mode. It retains individual native-label
  rectangles, excludes hidden/inert/disabled targets, and records spacing-circle
  candidates separately from assertions. Property-group and label text identify
  each candidate without adding test-only markup.
- Canonical coupling values and actual pointer media are asserted. The existing
  bundle regression separately checks inherited floor overrides and label padding.
  Resolving a token is not proof that every raw projected control consumes it.
- Native browser clicks or emulated touchscreen taps focus/edit/restore a property
  text field and the representative field/textarea preview. Checkables are
  activated at a label-only point outside the input glyph, then reset through
  their native form action.
- Select/autocomplete checks open the list, record the active popup's target
  geometry, choose Grace, restore the original value and dismiss a reopened
  popup by activating the page heading. Only the active controlled popup is
  included in that separate geometry; unrelated inline listboxes remain part of
  the closed-page inventory.
- Each activation scrolls its target into view through the browser driver and
  records its viewport box and document scroll offset. This establishes pointer
  access after scrolling; it does not establish physical swipe behavior. Editing
  uses keyboard input after pointer focus, not a mobile virtual-keyboard test.
- Reports are persisted after each page. An interaction failure records its
  condition, stack, native-event trace and pre-interaction geometry in `failure.json`; only a normal
  completed run produces `summary.json`.

## Execution results

- The original full-theme sample passes **420 conditions / 16,968 target
  observations**, with zero recorded spacing conflicts. Every target name, tag
  and conflict-index list matches the accepted `target-composition-2026-12-04`
  report. The bundle floor/override and sort checks pass.
- The Firefox Light/coarse family pilot passes **96 conditions**, covering all
  16 pages at both widths and three densities, with **5,046 target observations,
  300 native tap activations and 24 open-popup observations**. Passing interaction
  assertions do not clear the spacing candidates recorded below.
- The Chromium Light/fine select/autocomplete subset passes **24 conditions**
  across both widths, all three densities and four property/gallery pages.
- The Chromium Light/coarse family run persists **60 completed conditions**
  before failing on `cem-textarea` at 320px/compact. The first 16 desktop pages
  and first four narrow pages passed. This is a partial run, not acceptance of
  the remaining narrow pages. The failure reproduces in isolated textarea runs.
- The declarative gate passes (Nx cache); all three probe modules pass Node
  syntax checks. No production CSS, declaration or runtime changes were made.

Local artifacts are `dist/reports/target-spacing-regression/`,
`target-fields-chromium-light/`, `target-fields-firefox-final/`,
`target-choices-chromium-fine/` and `target-textarea-trace-final/` under the same
report root. Earlier exploratory/interrupted pilots are superseded by these
named results; no successful full Chromium/coarse run is claimed.

### Reproducible Chromium editing failure

After the textarea property's `class` field is tapped, `End` and `x` reach that
same focused, connected, enabled, writable native input. The final trace records
no modifier keys and no cancellation after dispatch. Chromium emits keydown,
keypress and keyup for `x`, but no `beforeinput` or `input`, and the value remains
`field-example` instead of `field-examplex`. This repeats in isolated Light/coarse
runs at 320px/compact after the normal-density case; desktop cases pass.

The trace rules out an observed focus transfer or a JavaScript input-value
rollback in that sequence. It does not establish whether browser editing state,
input-driver behavior or a runtime interaction causes the missing native edit.
Keep the failing assertion. Diagnose this before accepting the full family
matrix; do not replace native typing with `fill()` or force focus as a bypass.

Reproduce with:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-textarea-repro --fields --browser=chromium --pointer=coarse --themes=light --pages=cem-textarea
```

## Findings and decision boundary

The expanded inventory exposes super-compact adjacency that the original
four-page sample did not cover. For example, the Chromium `cem-field` property
page puts the `class` and `form` controls on successive 19px rows with no vertical
gap. Their centered 24px spacing circles overlap by approximately 4.96px. Native
editing still works; successful activation does not remove the spacing candidate.

The property-field stack and some gallery form-action compositions are demo-owned.
Separately, select/autocomplete option rows are component-owned; their dense
super-compact layout must not be silently enlarged by a demo repair. Those two
owners need separate treatment. Keep candidates visible until the owner chooses
a remedy or explicitly records a constrained-density acceptance limitation.

Recommended next step: authorize demo-owned separation using existing semantic
spacing tokens, preserving control dimensions and zero super-compact floors.
Then review the canonical option-row policy separately before running and
accepting the complete family matrix. Do not assign a conformance exception from
rectangular geometry alone.

Firefox Light/coarse spacing candidates (target observations, not unique controls):

| Density | 1280px closed page | 320px closed page | Open popup, each width |
| --- | ---: | ---: | ---: |
| Normal | 0 | 44 | 0 |
| Compact | 0 | 44 | 0 |
| Super-compact | 124 | 220 | 4 |

The 44 normal/compact narrow candidates include 42 documentation links and two
raw autocomplete indicator radios with wrapping label fragments. The latter
need native-label hit-area review, not an inferred minimum-size failure from
the enclosing box. Super-compact candidates also include contiguous property
fields, form actions and dense options.

At 320px, the closed-page inventory also flags wrapped documentation links,
including “Full examples and variation matrix” beside “Automated stories”. These
have disconnected inline rectangles. The model's centered circle can fall in the
space between those rectangles, even over another link; this is not evidence of
actual overlapping native hit regions. Retain them for contextual inline-link
classification, separately from contiguous field/option-row adjacency.

## Limits

This remains an evaluation rather than a WCAG conformance declaration. Label
unions, rounded hit areas, overlap/occlusion, clipping and projected controls need
contextual review. The browser driver checks actionability for representative
activations, not every inventoried target. Generic contenteditable/source-viewer
surfaces are outside the target selector and need their own family inventory. Closed-page geometry includes offscreen
laid-out controls; the popup inventory is scoped to the active popup. External
font services are blocked. Loaded-font icon spacing, hybrid/unknown-device media,
physical touch, WebKit and assistive-technology acceptance remain separate work.

Modern Web Guidance's `form-factor-adaptation` guide informed the distinction
between visible control size and label hit area: “Leave enough space around
controls so extended hit areas do not overlap each other”. The project's
canonical density contract remains authoritative; the guide is not permission
to change super-compact sizing.
