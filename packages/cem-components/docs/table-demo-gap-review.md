# Table-family demo-spacing review

This follow-up addresses the 896 demo-control candidate observations from the
[table-family evaluation](table-spacing-pointer-evaluation.md). These are repeated
observations across configurations, not 896 unique controls or a conformance verdict.

## Ownership and repair

| Demo controls | Baseline observations | Repair |
| --- | ---: | --- |
| Table property label/class fields | 112 | Shared property-field group gaps |
| Sort-header property label/name/class fields | 168 | Shared property-field group gaps |
| Sort-header direction radios | 84 | Shared column-layout option gaps |
| Paginator property fields | 532 | Shared property-field group gaps |
| Total | 896 | Demo-owned layout |

All three property pages opt into the existing `property-fields-host` class,
which applies `--cem-gap-group` to the generated inner wrapper. The outer
property wrapper's gap previously did not separate its generated children.
Sort direction uses the existing `property-options` column wrapper, retaining
its fieldset, first-child legend, native radios, bindings and DOM order.
No new CSS or canonical component changes are required. Supplemental tooltips
and the zero minimums of super-compact density remain intact.

The `forms` guide recommends “single-column layouts for scanning”; the shared
classes preserve the relationship between visual and keyboard order. The user's
explicit super-compact policy takes precedence over generic target-size advice.

The pointer runner asserts that property fields/radios have no spacing
conflicts, while preserving canonical-control and link measurements. The
sort-header route additionally activates and restores its direction radios
before the existing native sort cycle and aria-sort checks.

## Firefox boundary

The user chose to retain the raw Firefox emulated-touch tap→Home/Enter failure
and separate passing keyboard evidence. The pointer fixture still asserts page
size 10; its failure is not changed into a pass by keyboard re-entry, forced
input or value assignment. The script-free native-select diagnostic and its
16 routes remain available. Closed-geometry supplements do not count as pointer
interaction acceptance. Physical native-picker acceptance remains open.

## Reproduction

The changed-page matrix has 504 conditions: three property pages, Chromium and
Firefox, 1280px and 320px, fine/coarse emulation, seven theme/system-scheme
combinations and three densities. Remote fonts remain blocked consistently.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/table-gap-pointer --tables --pages=cem-table,cem-sort-header,cem-paginator
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-gap-spacing-1280 cem-table,cem-sort-header,cem-paginator --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-gap-spacing-320 cem-table,cem-sort-header,cem-paginator --spacing-interactions --width=320
```

Runs are split under `dist/reports/table-gap-{pointer,spacing}-{browser}-{width}`.
Firefox coarse paginator inventories use `table-gap-geometry-firefox-{width}`
with `--geometry-only --pointer=coarse --pages=cem-paginator`. Compare native
super-compact heights against the original `table-pointer-*` reports and their
`table-pointer-geometry-firefox-*` supplements.

## Verified results

All **504 text-spacing conditions pass**, with **11,424 exact control
restorations** and **672 changed-state observations**. No documentation/example
text clipping, text-edge overflow or document overflow is reported. This includes
separate passing keyboard selection under Firefox coarse emulation.

Pointer checks record **462 passes**, **two raw failures** and **40 unreached
conditions**. Both failures are the retained Firefox/coarse/Light/normal
paginator tap→Home/Enter route, at 1280px and 320px: expected 10, received 25.
Independent geometry-only runs cover all 42 missing configurations, completing
**504 closed inventories** without claiming successful pointer selection.
Accepted pointer routes contain **588 changed-state observations**.

All **896 baseline demo-control candidates are cleared**, with zero property
field/radio candidates in closed or accepted changed states. Canonical density
floors still match every measured target. Against the original matrix,
**2,632 closed-state and 3,360 changed-state super-compact native-control heights
are unchanged**. The Chromium Light/320px pointer pilot passes 18 conditions;
the Firefox Light/fine/320px spacing pilot passes nine. Modified-tool syntax,
diff checks and the Nx declarative architecture gate pass.

The affected property pages retain 112 closed canonical paginator candidates
and 1,428 closed link observations; accepted changed states retain 168 canonical
paginator candidates and 1,680 links. The unchanged gallery inventory remains
in the original report. These are separate ownership reviews, not demo-field
regressions or automatic conformance failures.

## Remaining work

Keep the original 1,232 closed canonical sort-header/paginator candidates,
84 accepted changed-state paginator-gallery candidates and 2,856 closed link
observations separate from this demo-control repair. Review canonical ownership
and classify utility/related links before proposing changes or exemptions.
Then extend dedicated matrices to chip, app-bar and sheet; coverage remains
58 of 122 pages, with 64 outside dedicated matrices. Earlier native-editing,
physical-device and assistive-technology acceptance remain open.

After commit/push and completion of the matrices, clear context before the next
batch. Resume from this report, `docs/todo.md`, `CLAUDE.md` and the working tree;
retain both the raw Firefox failure and its separate keyboard evidence.

The subsequent [target ownership review](table-target-ownership-review.md)
classifies these remaining findings and defines the next demo-row/link repairs.
