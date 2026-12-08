# Disclosure documentation-link spacing

This follow-up repairs the utility-navigation and related-component link groups
classified by the [disclosure demo-gap review](disclosure-demo-gap-review.md).
The baseline contains 1,176 utility-navigation and 504 related-list candidate
observations. The 336 sentence-embedded references remain a separate category.

## Demo-owned layout

All six disclosure property/gallery pages opt their utility-link paragraphs into
`demo-link-group`. The expansion pages move their “Related:” links out of the
explanatory sentence block into separate groups with the same class. Middle-dot
separators are replaced by layout gaps. Link labels, hrefs and relative link
order are preserved, checked against the pre-change source on all six pages.

The class reuses the shared flex/wrap rule and `--cem-gap-group`, the dimension
contract's gap for distinct items in a group. Each link can wrap its own text
naturally while the group wraps between links. No target minimum, font-size,
canonical control, tooltip, event handler or super-compact floor changes.
Sentence-embedded references in the accordion/dropdown galleries are unchanged.

Modern Web Guidance's `form-factor-adaptation` guide recommends letting rows
wrap with `flex-wrap: wrap` and avoiding content clipping at 320px. This repair
applies that layout guidance to demo documentation links; the explicit canonical
super-compact policy supersedes generic guide target-size recommendations.

## Verification

The target inventory records whether a link belongs to a demo link group.
Disclosure probes require those links to remain measured and have zero spacing
candidates in closed and expanded states; they still measure surrounding prose
links and native controls. The existing native keyboard, pointer, disclosure,
retained-editing, popup and focus-return routes remain intact.

Each full matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/disclosure-links-pointer --disclosures
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-links-spacing-1280 cem-accordion,cem-accordion-gallery,cem-expansion,cem-expansion-gallery,cem-dropdown,cem-dropdown-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-links-spacing-320 cem-accordion,cem-accordion-gallery,cem-expansion,cem-expansion-gallery,cem-dropdown,cem-dropdown-gallery --spacing-interactions --width=320
```

Full reports are split by browser and width under
`dist/reports/disclosure-links-{pointer,spacing}-{browser}-{width}`. Compare
super-compact control heights with the latest disclosure-gap property results,
disclosure-clearance accordion gallery, and original other gallery results.

## Completed evidence

Both **1,008-condition** matrices pass, including **336** super-compact page
configurations each. The target inventories contain **3,528 grouped-link
observations** with zero spacing candidates, clearing all **1,680** baseline
utility/related-list observations. All **1,176 expanded states** per matrix pass.
Native controls also retain zero spacing candidates.

Text-spacing checks pass **25,368 control restorations**, with no document
overflow or non-source text clipping/edge overflow in final or expanded states.
All **6,048 closed-state** and **7,000 expanded-state** super-compact native-control
widths and heights match the latest pre-change evidence. The only remaining
closed candidates are the **336** separately classified sentence-embedded links.

The Light/coarse pointer pilot passes 72 conditions; the Light/fine/320px
text-spacing pilot passes 36. All six pages retain exactly the same anchor
hrefs, normalized link text and order. Modified-tool syntax checks,
`git diff --check` and the Nx `@epa-wg/cem-components:verify-declarative` gate pass.
These are fresh six-page matrices on the checked-in layout, not combined reruns
or results obtained with temporary diagnostic CSS.

## Scope and next work

The remaining sentence-embedded references are `cem-expansion` and
`cem-workspace` in the accordion gallery, and `cem-menu` and `cem-menu-item` in
the dropdown gallery. Their 336 baseline observations remain inline-prose
exception candidates, not a conformance verdict. The repair does not resize
these references or suppress them from the target inventory.

Next extend the text-spacing and pointer matrices to table, sort-header and
paginator property/gallery pages. Dedicated coverage remains 52 of 122 pages;
70 remain outside these matrices. Preserve earlier canonical-row classifications,
native-editing failures and physical-device/AT acceptance work. Automated
rectangular geometry and emulated pointer input are not conformance acceptance.
After commit/push, context can be cleared; resume from this report,
`docs/todo.md`, `CLAUDE.md` and the current working tree.

The subsequent [table-family matrix](table-spacing-pointer-evaluation.md) adds
all six next-family fixtures. Its text-spacing matrix passes; pointer coverage
retains a Firefox native-select emulation failure and a pending coverage decision.
Use that report and the active TODO as the current handoff.
