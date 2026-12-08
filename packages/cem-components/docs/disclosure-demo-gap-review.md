# Disclosure demo-spacing review

This follow-up reviews the 448 property-control and 2,016 link candidate
observations from the [disclosure matrices](disclosure-spacing-pointer-evaluation.md).
Counts describe repeated observations across configurations, not unique controls
or a conformance verdict.

## Property-control repair

The accordion, expansion and dropdown property pages now opt their generated
property wrappers into the existing `property-fields-host` demo class. Its grid
uses `--cem-gap-group` to separate distinct fields and groups. The previous outer
wrapper gap did not reach the generated inner wrapper's adjacent children.

This clears the spacing policy at the owning demo layout. It does not change
canonical controls, radio groups, event bindings, DOM order, supplemental
tooltips, native glyph dimensions or the super-compact target policy. The
accordion gallery's approved scroll padding is unchanged. No test-only sample
attributes are introduced.

The dimension contract assigns `--cem-gap-group` to distinct items in the same
group. Modern Web Guidance's `forms` guide recommends “single-column layouts for
scanning”; the shared grid keeps visible control order aligned with keyboard
order. The user's explicit super-compact policy takes precedence over the
guide's generic minimum target sizes.

The pointer runner now rejects non-link spacing candidates on all three
property pages. Existing native toggle, retained-editing, popup/nested-menu,
Escape/focus-return and leaf-activation routes are retained.

## Separate link classification

Every original link candidate occurs at 320px and outside the rendered demo
slots. There are 24 distinct page/link entries, each observed in 84
browser/pointer/theme/density configurations. None is a dropdown menu row.

| Page | Sentence-embedded links | Related-component lists | Utility navigation |
| --- | ---: | ---: | ---: |
| Accordion property | 0 | 0 | 168 |
| Accordion gallery | 168 | 0 | 252 |
| Expansion property | 0 | 252 | 252 |
| Expansion gallery | 0 | 252 | 252 |
| Dropdown property | 0 | 0 | 168 |
| Dropdown gallery | 168 | 0 | 84 |
| Total | 336 | 504 | 1,176 |

The 336 sentence-embedded observations are component references within
explanatory prose: accordion gallery references expansion/workspace, and
dropdown gallery references menu/menu-item. Keep these as inline-prose exception
candidates; this geometric inventory alone does not establish conformance.

The expansion pages' 504 observations are a “Related:” list of table,
sort-header and paginator links, separated by middle dots after the explanatory
sentences. Keep this reference-list category distinct from sentence-embedded
links. A `component-description` class or paragraph parent does not by itself
establish an inline exception.

The 1,176 utility-navigation observations are Full examples and variation
matrix, Property playground and Automated stories links in separate navigation
paragraphs. These also must not be classified as prose merely because their
HTML parent is a paragraph. Review these utility links and the related-component
lists with demo-owned wrapping/gaps before considering canonical target changes.
Links are intentionally unchanged in this control-gap repair.

## Verification

Each changed-page matrix covers three pages, two browsers, two widths, two
pointer profiles, seven theme/system-scheme combinations and three densities:
504 conditions. Remote-font blocking and all original assertions are retained.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/disclosure-gap-pointer --disclosures --pages=cem-accordion,cem-expansion,cem-dropdown
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-gap-spacing-1280 cem-accordion,cem-expansion,cem-dropdown --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-gap-spacing-320 cem-accordion,cem-expansion,cem-dropdown --spacing-interactions --width=320
```

Reports are split by browser and width under
`dist/reports/disclosure-gap-{pointer,spacing}-{browser}-{width}`. Compare with
`disclosure-pointer-{browser}-{width}` for unchanged super-compact heights.

Both **504-condition** matrices pass, including **168** super-compact page
configurations each. All **448 original closed control candidates** clear;
expanded inventories also contain **zero non-link candidates**, clearing the
616 repeated baseline observations across outer/nested menu states. Closed
inventories contain **10,920 targets** and expanded inventories **14,112**.
The 840 closed link candidates on the three changed property pages are unchanged;
together with the unchanged galleries they retain the classified 2,016 total.

Text-spacing verification passes **10,920 control restorations** and **672
expanded-state observations** without document overflow or non-source text
clipping/edge overflow. All **2,856 closed-state** and **3,752 expanded-state**
super-compact native-control heights match the pre-repair matrix. Canonical
per-target density floors, modified-runner syntax, diff checks and the Nx
`@epa-wg/cem-components:verify-declarative` gate pass.

The unchanged galleries retain their prior acceptance, including the approved
accordion body clearance. Dedicated coverage remains 52 of 122 pages. These
results are automated geometry/native browser input evidence, not physical-touch,
spoken-AT or WCAG conformance acceptance; the earlier native-editing failure
remains open.

Next review the 1,176 utility-navigation and 504 related-component-list
observations with shared demo-owned wrapping/gaps, keeping the 336
sentence-embedded references separate. Then extend the matrices to table,
sort-header and paginator. Preserve earlier canonical-row classifications and
physical-device/AT work. Context can be cleared after commit/push; resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.

The subsequent [link-gap repair](disclosure-link-gap-review.md) clears all 1,680
utility/related-list observations across both fresh 1,008-condition matrices,
preserving super-compact native-control dimensions. The 336 sentence-embedded
references remain separately classified. Use that report and the active TODO
as the current handoff; table/sort-header/paginator is the next family.
