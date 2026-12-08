# Table-family demo row and link layout repair

This follow-up applies the recommendations from the
[target ownership review](table-target-ownership-review.md). The 1,120
sort-header and 2,856 documentation-link candidate observations belong to demo
composition. Canonical paginator action spacing remains an unresolved finding.

## Demo-owned repairs

The sort-header gallery gives its projected header and data rows the same
`record-row` two-column grid already used by the bundle example. Equal flexible
columns and `--cem-gap-related` align the headers with their cells, including
inherited RTL. No fixed density is introduced. Canonical sort-header height,
padding and hit-area rules are unchanged; the authored row now distributes its
width between columns instead of stacking full-width buttons.

All six table-family pages move their Related lists out of the explanatory
paragraph and opt both Related and utility links into `demo-link-group`.
The shared flex/wrap rule uses `--cem-gap-group`. Middle-dot separators are
replaced by layout gaps; every anchor's href, text and order is preserved.
No global CSS, canonical target floor, native glyph size, supplemental tooltip
or super-compact minimum changes.

Modern Web Guidance's `form-factor-adaptation` guide recommends allowing rows
to wrap (`flex-wrap: wrap`) and keeping content available at 320px. The demo
repair uses those existing shared layout rules. The user's explicit
super-compact policy takes precedence over generic target-size advice.

## Regression coverage

The pointer runner asserts clear spacing for grouped documentation links and
sort-header gallery controls, while continuing to record canonical paginator
candidates. Changed-state checks repeat the link and header spacing assertions.
The gallery checks header/data column alignment, temporarily applies inherited
RTL and restores the original direction, and verifies that activating a peer
sort header clears the previous header before restoring both. The hidden-column
example intentionally lacks one visible header; it is excluded from two-column
alignment assertions, not hidden from geometry measurements.

The ownership-review tool accepts the newly separated Related marker while
retaining its historical inventory counts. It remains a baseline classifier,
not a report of candidate counts after this repair.

## Reproduction

Each matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
Remote fonts remain blocked consistently with the previous evaluations.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/table-layout-pointer --tables
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-layout-spacing-1280 cem-table,cem-table-gallery,cem-sort-header,cem-sort-header-gallery,cem-paginator,cem-paginator-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-layout-spacing-320 cem-table,cem-table-gallery,cem-sort-header,cem-sort-header-gallery,cem-paginator,cem-paginator-gallery --spacing-interactions --width=320
```

Reports are split by browser and width under
`dist/reports/table-layout-{pointer,spacing}-{browser}-{width}`. Independent
Firefox/coarse paginator property/gallery closed inventories use
`table-layout-geometry-firefox-{width}` with `--geometry-only`. These are
inventories, not successful pointer-selection evidence.

The raw Firefox tap→Home/Enter assertion is unchanged. It expects page size 10
and receives 25. Separate native keyboard selection is covered by text-spacing
routes; keyboard re-entry does not replace the failing pointer route. Physical
native-picker acceptance remains open.

## Verified results

All **1,008 text-spacing conditions pass**, with **24,864 exact control
restorations** and **1,344 changed-state observations**. Documentation/example
clipping, text-edge overflow and document overflow are absent. Keyboard page-size
selection passes separately, including Firefox coarse profiles.

Pointer/inspection records **924 passes**, **two raw Firefox failures** and
**82 unreached conditions**. Both failures remain coarse/Light/normal paginator
property cases, at 1280px and 320px, expected 10 versus received 25. The 924
passes include **168 explicitly passive table-gallery inspections**, not
activation of passive tables. Independent geometry covers the 84 missing
configurations and completes **1,008 closed inventories**. Accepted pointer
routes contain **1,176 changed-state observations**.

All **3,976 targeted baseline candidate observations are cleared**: 1,120
sort-header and 2,856 links. There are zero link/sort-header candidates in closed
and accepted changed states; the earlier property-field clearance also holds.
The only remaining candidates are canonical paginator actions: 112 closed
property observations, 168 changed property observations and 84 changed gallery
observations. These retain their separate acceptance status.

Against the latest pre-repair property and gallery reports, **4,816 closed-state
and 5,978 changed-state super-compact native-control heights are unchanged**.
Target counts, native element identities/names/labels/parts and density floors
are retained. Sort-header widths now follow authored columns. Anonymous wrapper
identifiers may change with source edits and are not stable target identities.
The six-page anchor comparison confirms unchanged hrefs, text and order.

The corrected Chromium Light/320px sort-gallery pointer pilot passes six
conditions, and the Firefox Light/fine/320px spacing pilot passes 18. The
initial column assertion was corrected to account for the deliberately hidden
header before the full matrices ran. Modified-tool syntax, ownership-inventory,
diff checks and the Nx declarative architecture gate pass.

## Remaining work

Preserve canonical super-compact paginator action spacing as an unresolved
finding: approximately 13.33px square actions and 4px gaps do not establish
spacing clearance. No conformance exception or canonical change is approved.
The original raw Firefox failure, earlier Chromium native-editing failure,
physical-device and assistive-technology work remain open.

Next extend dedicated text-spacing and pointer matrices to chip, app-bar and
sheet property/gallery pages. Coverage remains 58 of 122 pages, with 64 outside
the dedicated matrices. After commit/push and completed matrix runs, context
may be cleared; resume from this report, `docs/todo.md`, `CLAUDE.md` and the
working tree. Geometry and automated input do not establish WCAG conformance.
