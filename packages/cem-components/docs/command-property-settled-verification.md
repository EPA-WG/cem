# Command-property settled geometry and full interaction verification

The separate `--settled-command-geometry` mode measures action, icon-button and
menu-item property pages after nested runtime rendering completes. It requires
`--command-properties --geometry-only`; it cannot change native pointer timing.
Programmatic label setup and synthetic bubbling radio changes isolate geometry.
These are not trusted-input acceptance checks.

Each condition retains immediate two-frame snapshots and separate settled
snapshots for the authored initial state, label edit, first alternate and restored
value of every authored radio group, and final label restoration. Three rounds
of `whenRenderSettled` on instance hosts followed by two animation frames include
nested projections, matching the calibrated transition diagnostic. Measurements
check document overflow, target separation, the requested content density, and
the zero super-compact coupling floor. Restorations compare preview and nested
icon attributes plus control width/height with the initial settled state. This
covers the same first-alternate transitions as the interaction fixtures, not
every possible radio value or combination. It does not compare against historical
geometry or establish cross-version invariance.

The independent pointer matrix retains its existing native input sequence,
assertions and immediate measurement timing. Keyboard/text-spacing evidence is
recorded separately. No component, tooltip, theme, density or demo CSS changes
are part of this work.

## Reproduction

Use Chromium and Firefox for `BROWSER`, and 1280 and 320 for `WIDTH`:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-settled-full-geometry-BROWSER --command-properties --geometry-only --settled-command-geometry --browser=BROWSER
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-settled-full-pointer-BROWSER-WIDTH --command-properties --collect-failures --browser=BROWSER --widths=WIDTH
node tools/cem-components/text-reflow-probes.mjs dist/reports/command-settled-full-spacing-BROWSER-WIDTH cem-action,cem-icon-button,cem-menu-item --spacing-interactions --width=WIDTH --browser=BROWSER
```

Each matrix plans 504 unique conditions: two engines × two widths × two input
profiles × three pages × seven theme/system combinations × three densities.
Each includes 168 super-compact conditions. External icon fonts remain blocked,
matching the retained baseline. Emulated coarse input does not establish
physical-touch or assistive-technology acceptance.

The geometry runner writes the current condition's snapshots before assertions
to `settled-current.json`, retaining evidence if an assertion fails. Completed
conditions are in `observations.json`; batch logs and actual exit statuses are in
`command-settled-full-logs`. Raw pointer failures are retained without retries.
The previous baseline, focused repair, four immediate height differences and
separate calibrated transition diagnostic remain under their original paths;
see [the gap repair](command-property-gap-repair.md).

A full geometry report exceeded V8's single-string limit during `JSON.stringify`.
The atomic array writer now serializes one condition at a time, and the resume
reader parses individual condition objects from the stream rather than building
one oversized JSON string. The failed
Chromium run and deliberately interrupted Firefox run remain under the original
`command-settled-full-geometry-BROWSER` paths. Resumed reports use
`command-settled-full-geometry-resumed-BROWSER` and load only completed conditions:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-settled-full-geometry-resumed-BROWSER --command-properties --geometry-only --settled-command-geometry --browser=BROWSER --resume-settled-geometry=dist/reports/command-settled-full-geometry-BROWSER/observations.json
```

Resume is restricted to this geometry mode and requires unique passed geometry
conditions. Use it only with unchanged fixtures and matrix settings. The runner
skips saved condition keys; incomplete/unwritten conditions run again. This does
not retry native failures. The initial resume boundaries were 210 Chromium and
84 Firefox conditions. Per-state snapshots and the prior 210/84-condition reports
remain intact. The final audit confirms those 294 saved records are unchanged
and all 3,864 alternate selections change the settled preview state; evidence is
`command-settled-resume-preservation.json`. Reader/writer checks cover empty arrays, nested objects, escaped text crossing
stream chunks, invalid/truncated input, and the complete 252-condition Chromium
report.

## Results

All three matrices complete **504 unique conditions**, including **168
super-compact conditions each**. Both resumed geometry batches, all four
keyboard/text-spacing batches and three pointer batches exit 0. The Chromium
320px pointer batch exits 1 with its retained native failures. The earlier report
serialization failure and interrupted geometry run remain separate.

| Evidence | Result |
| --- | --- |
| Settled geometry | 504 conditions; 9,240 state snapshots; zero spacing conflicts; all restoration/density assertions pass |
| Keyboard/text spacing | 504 passes; 37,800 exact control restorations; zero restoration differences; 8,736 changed states; 504 specimen checks |
| Native pointer | 484 passes, 20 retained failures; 8,216 returned changed states with zero spacing conflicts |

The 20 native failures are Chromium/320px coarse-input icon-button label
restoration: expected `Run command`, received `Pointer commandRun command`.
They cover all theme/density combinations except Light super-compact, which
passes in this run. That isolated pass does not resolve the earlier 21 failures,
which remain retained. Failed conditions do not return a complete changed-state
inventory. Keyboard passes and synthetic geometry do not replace native input
acceptance, and no caret workaround or acceptance timing change is introduced.

All **35,784 initial non-utility target dimensions** in the pointer rerun match
the original baseline, including **11,928 super-compact**. The comparison checks
728,616 returned changed-state dimensions, including 242,872 super-compact, and
retains **20 raw differences**, seven super-compact. These are icon-button image
source/direction transition observations. One newly passing condition has no
returned changed-state baseline because the original native condition failed;
its 26 states are retained but not compared. Utility-link dimensions remain
excluded from preservation comparisons because the approved demo change allows
wrapping; target identity/order stays checked.

The separate settled pass verifies restoration within each condition. It does
not establish historical cross-version invariance or rewrite the raw dimension
differences. Immediate and settled snapshots remain in every geometry record; **8,489**
snapshots differ between those phases. All 35,784 initial non-utility dimensions
in the separate geometry matrix also match the baseline, including 11,928
super-compact.
The earlier four differences, failed diagnostic calibrations and 12 calibrated
baseline/final comparisons remain in their original reports.

`dist/reports/command-settled-full-verification.json` records unique configuration
coverage, comparisons and immediate/settled differences.
`command-settled-full-exits.json` records final and superseded batch exits.
Individual report directories retain logs; native failures also retain assertions
and event traces. The architecture gate passes, module syntax checks pass,
invalid mode/resume combinations are rejected before browser launch, and
`git diff --check` passes. No production or demo sizing/style files changed.

## Next work

Add text-spacing and pointer interaction checks for menu property/gallery and
LTR/RTL navigation pages, followed by source-editor, workspace and playground
index. Registration remains **113/122 compositions**; this work completes an
existing family rather than adding registrations. Preserve supplemental tooltips,
super-compact zero floors, raw native failures and separate keyboard evidence.
Reconcile the remaining spacing/link exceptions before closing MW-10; physical
input and assistive-technology acceptance remain separate.
