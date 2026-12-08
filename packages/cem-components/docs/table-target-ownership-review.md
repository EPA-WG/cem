# Table-family target and link ownership review

This review classifies the remaining candidates after the
[demo-field gap repair](table-demo-gap-review.md). It changes neither production
components nor demo layouts. Supplemental tooltips and super-compact sizing
remain intact; the raw Firefox pointer failure stays separate from keyboard
selection evidence.

## Canonical controls versus authored composition

The earlier inventory grouped 1,232 closed observations by component tag.
Ownership review separates them as follows:

| Candidate observations | Closed | Accepted changed states | Owner |
| --- | ---: | ---: | --- |
| Sort-header gallery, Created/Name pairs | 1,120 | 1,120 | Authored demo row composition |
| Paginator property, previous/next actions | 112 | 168 | Canonical paginator action spacing |
| Paginator gallery, previous/next actions | 0 | 84 | Canonical paginator action spacing |

All these candidates occur under super-compact page density. They occur in both
browsers, at both widths and on both pointer profiles where that interaction
state was reached. Normal and compact profiles have no recorded canonical
control candidates in this inventory. Counts are repeated observations, not
unique targets, and changed-state coverage remains incomplete for Firefox coarse
paginator interactions.

### Sort headers: same authored-row issue as the bundle

The two sort-header buttons are approximately 125.7px wide and 19.2px tall,
stacked with no vertical gap. Their spacing circles intersect. Twenty active
headers per super-compact gallery configuration account for the 1,120 closed
observations: five theme examples, four direction examples and the Direction
and hidden example. Disabled peers in the presence examples are excluded.

`cem-sort-header` intentionally uses a full-width native button. `cem-table`
only supplies its projected grid-row rule when its own host explicitly has
`data-cem-density="super-compact"`. The gallery inherits density from the page,
so that selector does not match. Its plain authored `div[role=row]` wrappers
therefore stack the headers and cells.

This is the same composition issue already repaired in the
[bundle example](target-spacing-evaluation.md#sort-header-composition-and-projected-target-review).
The established repair gives both header and data rows an authored two-column
grid, using `--cem-gap-related`. Recommend the same demo-owned composition here,
with checks for header/cell alignment, RTL, narrow reflow and peer-sort behavior.
Do not force an explicit density onto samples or enlarge canonical sort headers
to mask inherited-profile coverage. No new canonical sizing decision is needed
for this demo repair.

### Paginator: retain the canonical finding

Previous/next actions are approximately 13.33px squares separated by 4px;
their centers are about 17.33px apart. This falls short of the 24px spacing-circle
criterion. The dimensions come from `--cem-icon-button-size`; the action row
uses `max(--cem-gap-related, --cem-coupling-guard-min)`, with the super-compact
guard at zero. The active pair appears on the property page initially and in
the gallery after advancing from the first page, explaining the changed-state
candidates absent from its closed inventory.

Native button semantics do not establish a user-agent-size exception when the
author sizes the button. Keyboard operation and a deliberate density preference
also do not establish a pointer-target exception. The review has not established
an equivalent qualifying pointer control or an essential-presentation exception.
See [W3C's target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

Retain this as an unresolved canonical spacing finding, not an approved
conformance exception. Preserve the requested super-compact geometry. Any future
change to the canonical action gap or density contract requires an explicit
owner decision; do not hide it with demo-only paginator overrides. Such a
change is not needed to complete this review or the recommended demo repairs.

## Links: all candidates belong to lists/navigation

| Page | Related-list observations | Utility-navigation observations |
| --- | ---: | ---: |
| Table property | 168 | 252 |
| Table gallery | 168 | 252 |
| Sort-header property | 252 | 252 |
| Sort-header gallery | 252 | 252 |
| Paginator property | 252 | 252 |
| Paginator gallery | 252 | 252 |
| Total | 1,344 | 1,512 |

All 2,856 closed link candidates occur at 320px. The table pages' middle related
link (`cem-sort-header`) has no candidate; the outer two links do. Each page
still contains all three related links. The utility links are Full examples and
variation matrix, Property playground and Automated stories.

The related links follow a distinct “Related:” marker after the explanatory
sentences; they are not references embedded in those sentences. Utility links
form their own paragraph. Neither a paragraph parent nor the
`component-description` class establishes an inline-prose exception. None of the
recorded candidates requires that classification.

Recommend separating the Related group from the explanatory prose and applying
the existing `demo-link-group` to both groups, as in the
[disclosure link repair](disclosure-link-gap-review.md). Preserve hrefs, names,
relative order and native focus behavior; use wrapping and group gaps, not
larger minimum target sizes. Verify all six pages under text spacing and native
pointer/keyboard routes before claiming clearance.

## Reproduction and evidence limits

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/table-ownership-geometry --tables --themes=light --geometry-only
node tools/cem-components/table-target-ownership-review.mjs
```

The ownership tool combines original gallery evidence with the latest repaired
property evidence and geometry-only supplements: 1,008 closed inventories and
924 accepted interaction/inspection conditions. It verifies category counts,
checks the authored Related lists, and retains both raw Firefox failure stacks
in `dist/reports/table-target-ownership.json`. It records each conflict's names,
rectangles, configuration and state for review. This is a mixed historical/current
inventory, not a newly passing interaction matrix. Reports are generated/ignored
artifacts; regenerate the prerequisite matrices using the linked evaluation and
repair reports if they are absent.

A fresh **144-condition Light geometry matrix** passes: six pages, two browsers,
two widths, two pointer profiles and three densities. Its target identities and
conflict lists match the corresponding inventory records; all **688 compared
super-compact native-control widths and heights are unchanged**. It reports no
document overflow. The ownership tool, JavaScript syntax check and diff check
pass. No UI source changed, so the prior full text-spacing/interaction evidence
is retained rather than reported as newly rerun.

The Firefox tap→Home/Enter route still expects 10 and receives 25. The latest
property text-spacing matrix separately passes keyboard selection, including
Firefox coarse emulation. Geometry inspection does not close this failure or
physical native-picker acceptance. Rounded/clipped hit areas and physical-device
usability require further acceptance; rectangular counts alone are not conformance.

## Handoff

Next implement the demo-owned sort row grid and documentation-link groups, then
rerun their affected interaction and text-spacing matrices. Preserve the canonical
paginator finding and raw Firefox failure. After that, extend coverage to chip,
app-bar and sheet (58 of 122 pages currently covered; 64 remain).

After commit/push, context may be cleared. Resume from this review, `docs/todo.md`,
`CLAUDE.md` and the working tree. Do not treat this classification as a completed
layout repair or an approval to change super-compact spacing.

The subsequent [demo layout repair](table-demo-layout-repair.md) implements the
row and link recommendations. Use that report for post-repair evidence; this
review preserves the original ownership inventory.
