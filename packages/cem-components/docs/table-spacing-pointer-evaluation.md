# Table-family text-spacing and pointer evaluation

This batch adds dedicated checks for table, sort-header and paginator
property/gallery pages. Canonical declarations, demo layouts, theme tokens,
supplemental tooltips and super-compact sizing are unchanged.

## Fixture routes

Table checks verify passive projected/native semantics: the property table keeps
four cells, and the RTL native gallery table retains a caption plus two column
and two row headers. The sampled table has no invented activation behavior or
focus stops. Content must fit its existing local layout. The property pointer
route round-trips the native direction radios; the passive gallery route reports
semantic/geometry inspection explicitly, rather than claiming click activation.

Sort-header routes exercise complete none/ascending/descending cycles, verify
`aria-sort`, and restore the initial direction. Keyboard activation uses
Enter/Space; pointer activation uses native clicks or emulated taps. Applications
retain ownership of row ordering; these checks validate the control state.

Paginator routes move next/previous and restore the page index, select page size
10 and restore 25 through the native select, and restore any initial index reset
by selection. The pointer route opens the native selector with click/tap, then
uses native keys to choose and commit. This is mixed native pointer/keyboard
input, not a claim about a physical mobile picker. Browser-managed option popups
are not DOM overlay geometry. The text-spacing route uses the existing keyboard
selection and focus checks.

Each table state is measured; sort routes measure the changed direction, and
paginator routes measure both the next page and changed page size. These are
changed-state observations, not necessarily open overlays. Whole-page spacing
candidates are retained for ownership review; no target floors are weakened.

## Reproduction

Each matrix comprises six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
The native theme uses both system light/dark schemes. Remote fonts are blocked
consistently with prior family batches.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/table-pointer --tables
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-spacing-1280 cem-table,cem-table-gallery,cem-sort-header,cem-sort-header-gallery,cem-paginator,cem-paginator-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/table-spacing-320 cem-table,cem-table-gallery,cem-sort-header,cem-sort-header-gallery,cem-paginator,cem-paginator-gallery --spacing-interactions --width=320
```

Reports are split by browser and width under
`dist/reports/table-{pointer,spacing}-{browser}-{width}`. The pointer runner uses
`--widths=1280|320`. Text-spacing checks validate the applied line/letter/word/
paragraph overrides, non-source clipping and document edges in changed states,
and exact baseline control style, typography and dimension restoration.

## Limits

This is automated geometry, native browser input and emulated-pointer evidence,
not physical-device, spoken-AT or WCAG conformance acceptance. Target rectangles
and spacing circles identify candidates, not automatic exemptions or failures.
Earlier canonical-row, inline-link and native-editing findings remain separate.

## Firefox native-select boundary

The Firefox 150.0.2 coarse-pointer pilot leaves page size at 25 after native tap,
Home and Enter. A standalone page with no CEM runtime, scripts, event handlers or
application CSS reproduces the same result on an ordinary `<select>`. Native
keyboard entry selects 10 correctly. Escape alone does not repair tap-to-key
selection; Escape followed by Tab/Shift+Tab re-entry does.

```sh
node tools/cem-components/native-select-touch-diagnostic.mjs dist/reports/table-native-select-diagnostic.json
```

The diagnostic records 16 browser/profile/route combinations. Only Firefox touch
emulation's pointer→Home/Enter and pointer→Escape/Home/Tab routes retain 25;
the other routes select 10. Chromium and Firefox fine-pointer selection work.
This establishes an emulation/browser boundary for this route, not a component
cause or a claim about physical touch devices.

The pointer fixture retains its original value assertion. No production
workaround, forced click, `selectOption` or synthetic value assignment is added.
The pending coverage decision is whether to retain the raw failure with separate
keyboard evidence (recommended) or permit native keyboard re-entry in the
pointer fixture. The latter would be a different tested interaction, not proof
that tap-to-key selection succeeds. The user asked to stop for such decisions.

Independent Firefox/coarse paginator closed-geometry runs are stored under
`dist/reports/table-pointer-geometry-firefox-{1280,320}` with `--geometry-only`.
They supply missing target inventories, not pointer interaction acceptance.

## Closed spacing inventory

The complete 1,008-condition closed inventory combines accepted interaction/
inspection records with 84 explicitly geometry-only Firefox/coarse paginator
records. It identifies the following repeated candidate observations:

| Ownership | Observations |
| --- | ---: |
| Table property fields | 112 |
| Sort-header property fields/radios | 252 |
| Paginator property fields | 532 |
| Canonical sort-header gallery controls | 1,120 |
| Canonical paginator property controls | 112 |
| Links across all six pages | 2,856 |

Review the **896 demo-owned control candidates** with shared demo gaps first.
Keep **1,232 canonical control candidates** and **2,856 links** separate before
proposing sizing changes or exemptions. The passive tables are not activation
targets. These counts do not describe unique controls or establish conformance.

The accepted pointer changed-state inventories also include 84 canonical
paginator-gallery candidate observations not present in the closed inventory.
Retain these separately in the canonical-control review; changed-state pointer
coverage remains incomplete for Firefox coarse paginator cases.

## Completed evidence and handoff

All **1,008 text-spacing conditions** pass, including **336** super-compact page
configurations, **24,864 control restorations** and **1,344 changed-state
observations**, without document overflow or non-source text clipping/edge
overflow. The Light/fine/320px text-spacing pilot passes all 36 conditions.

The pointer/inspection matrix records **924 unique passes**, **two failures**
and **82 conditions not reached** after those failures. Both failures are
Firefox/coarse/Light/normal paginator-property cases, at 1280px and 320px. The
missing conditions are limited to Firefox/coarse paginator property/gallery
routes. The 924 passes include 168 explicitly passive table-gallery inspections;
do not describe those as activated table controls. The coarse/Light pilot records
48 passes before the first Firefox native-select failure.

The independent 84-condition geometry-only supplement completes all **1,008
closed inventories**, containing **21,504 targets**. Accepted pointer runs
contain **1,176 changed-state observations** and **26,166 changed-state targets**.
Their density checks include **15,890 super-compact target observations**;
all **218** super-compact native-control heights compared with the pilot are
unchanged. Canonical sources and all demo CSS remain unchanged. Modified-tool
syntax checks, diff checks and the Nx declarative architecture gate pass.

Dedicated spacing/target coverage now reaches **58 of 122 pages**; **64 remain**
outside the matrices. Pointer acceptance remains open for the native-select
coverage decision. Next resolve that decision while preserving the raw native
reproduction, review the 896 demo-control candidates with demo-owned gaps, and
classify canonical controls and links separately. Then continue with chip,
app-bar and sheet pages. Earlier native-editing and physical-device/AT work
remains open.

After commit/push, context can be cleared. Resume from this report, the native
select diagnostic, `docs/todo.md`, `CLAUDE.md` and the current working tree. Do
not confuse the geometry-only supplement with successful pointer selection.
