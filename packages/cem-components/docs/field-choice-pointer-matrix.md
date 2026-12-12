# MW-10 full-theme field/choice pointer matrix

This follows the [demo-gap repair and native-editing diagnosis](target-spacing-demo-repair.md).
The matrix extends native click/tap interactions and open-popup geometry across
all field/choice configurations. It does not change component behavior, canonical
rows, supplemental tooltips or super-compact sizing.

The [2026-12-12 link ownership review](field-surface-link-ownership-review.md)
supersedes generic “inline-link” classification in this historical report.
Utility navigation and related-choice lists remain demo-owned repair work;
original measurements, native failures and canonical findings are retained.

## Reproduce

With the existing component/theme/runtime builds:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/pointer-full --fields --collect-failures
```

For separate processes, add `--browser=chromium` or `--browser=firefox` and
`--pointer=fine` or `--pointer=coarse`, with a distinct output directory for each.
The complete plan has 2,688 conditions: 16 property/gallery pages, two browsers,
two pointer profiles, 1280px/320px widths, seven theme/system-scheme combinations
and three densities. Each browser/pointer process accounts for 672 conditions.

## Failure collection and acceptance

`--collect-failures` is explicit and restricted to field/choice interaction mode.
The default runner still stops at the first failure. Collection mode:

1. Retains the original failed assertion, event trace and measured geometry.
2. Gives each condition an explicit `outcome` of `passed` or `failed`.
3. Reloads the fixture before the next condition, restoring its authored state
   rather than carrying partially edited values, selection or open popups forward.
   Within a fixture, the next row records `reloadedAfterFailure: true`; a new
   fixture already starts with its normal fresh-document setup.
4. Does not retry the failed condition, replace a tap with a click, force focus,
   use `fill()` instead of typing, or classify a known failure as a pass.
5. Asserts that every planned condition produced an outcome. A completed run
   writes `failures.json` and still exits nonzero if any interaction failed.

`observations.json` contains complete target rectangles and interaction results;
`summary.json` keeps the outcome and compact counts. `failure.json` retains the
last failure; `failures.json` collects every failed condition from a completed
matrix. A summary file or complete condition count is not evidence that all
conditions passed. Setup errors, page errors and geometric/media assertions
remain fatal; collection mode catches interaction assertions only.

The pilot exercised the real Chromium textarea failure: six conditions were
recorded, one failed, the next condition ran after reload, and the process exited
with status 1. No production workaround was introduced.

## What these checks cover

The existing native pointer helper verifies representative property-field edits,
preview edits, label-only checkable activation, native form resets, choice opening,
option selection, value restoration and outside dismissal. Each activation uses
browser scrolling and native click/tap input, with recorded viewport rectangles.
Select/autocomplete pages also measure the active controlled popup before commit.
Closed-page geometry, requested pointer media, canonical coupling values and
absence of document-width overflow are asserted in each condition.

These checks use emulated coarse pointers, not physical touch devices or mobile
virtual keyboards. They do not establish hybrid-input behavior, complete hit-shape
or occlusion conformance, or every possible property value. Rectangular spacing
candidates remain findings, including intentionally preserved canonical option
rows and inline/disconnected link fragments. Open-popup measurement excludes
unrelated listboxes, hidden and disabled choices.

## Results (2026-12-06)

| Browser / pointer | Conditions | Passed | Failed | Process exit |
| --- | ---: | ---: | ---: | ---: |
| Chromium 148.0.7778.96 / fine | 672 | 672 | 0 | 0 |
| Chromium 148.0.7778.96 / coarse | 672 | 665 | 7 | 1 |
| Firefox 150.0.2 / fine | 672 | 672 | 0 | 0 |
| Firefox 150.0.2 / coarse | 672 | 672 | 0 | 0 |
| Total | 2,688 | 2,681 | 7 | — |

Every planned configuration has one outcome. The completed reports contain
141,288 closed-page target observations and 672 open-popup observations with
1,512 popup targets. No measured closed/open state overflows the document width.
All 896 super-compact conditions retain zero target floors. Open states retain
224 spacing-conflict candidates, all canonical select option rows; these are
not changed or reclassified as conforming. Closed-page candidate classification
remains as documented in the demo-gap repair.

Local raw evidence is under `dist/reports/pointer-full-chromium-fine`,
`dist/reports/pointer-full-chromium-coarse`,
`dist/reports/pointer-full-firefox-fine` and
`dist/reports/pointer-full-firefox-coarse`. Each contains `observations.json`,
`summary.json` and `failures.json`. The independent report audit verifies unique
configurations, outcome counts, interaction records, document widths, zero
super-compact floors, popup candidate ownership and post-failure reload results.
The declarative gate passes from cache; runner syntax and diff checks pass.

Collection is complete; field/choice native interaction acceptance remains open.
Next extend explicit text-spacing and pointer/open-state checks to the six
property/gallery pages for dialog, dialog-shell and tooltip. Physical-device
confirmation of the Chromium native-editing reproduction remains in MW-11 before
any shared caret recovery decision. This batch adds configuration/state coverage,
not new pages: explicit spacing and target geometry still cover 20 of 122 pages.

## Retained Chromium failures

The Chromium coarse-pointer process completes all 672 conditions and exits with
status 1: 665 pass and seven fail. Every failure is the textarea property page
at 320px. Each retains key events on the focused writable input but no
`beforeinput` or `input` event, matching the earlier native-editing diagnosis.
The immediately following condition passes after the recorded reload in all
seven cases. Reload success is not a passing retry of the failed condition.

| Theme / system scheme | Failed density |
| --- | --- |
| Light / light | Super-compact |
| Dark / dark | Super-compact |
| Contrast light / light | Super-compact |
| Contrast dark / dark | Compact |
| Presentation / light | Super-compact |
| Native / light | Super-compact |
| Native / dark | Compact |

These are observed configurations in this sequence, not estimates of real-world
failure rates or proof that other native-touch sequences are unaffected. The
script-free reproduction and physical-device confirmation boundary remain in
the prior diagnosis. No shared caret or focus workaround is introduced.
