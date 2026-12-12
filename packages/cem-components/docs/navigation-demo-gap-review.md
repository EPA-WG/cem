# Navigation-family demo gap review

This 2026-12-07 follow-up repairs the 868 demo property-control spacing candidates
from the [navigation matrix](navigation-spacing-pointer-evaluation.md). It changes
only the nav, tabs, stepper and tree property pages and their verification tools.
Gallery layouts, canonical components, supplemental tooltips and theme tokens
are unchanged.

## Shared demo layout

Each generated property wrapper opts into the existing `property-fields-host`
grid, separating fields with `--cem-gap-group`. Radio children now use the shared
`property-options` column. The tree's four Kind choices previously placed two
native hit areas too close together; the column separates those choices without
increasing the canonical control size. Fieldsets, legends, names, values, DOM
order and bubbling change handlers remain intact. No test-only sample attributes
or component-owned styling overrides are added.

The pointer runner now rejects closed non-link spacing candidates on these four
property pages. Native clicks/taps round-trip the direction radios on every page
and the tree Kind radios, checking the projected host/node attributes before
running the existing disclosure, panel editing and tree activation routes.
Explicit nested tree density boundaries remain unchanged.

Modern Web Guidance: `forms` recommends “single-column layouts for scanning”;
the shared grid/column classes retain native grouping and keyboard order.
`form-factor-adaptation` requires space so “extended hit areas do not overlap
each other”; this repair adds demo-owned gaps rather than target floors. The
owner's explicit super-compact policy supersedes generic guide size minima.
The [dimension relationship-gap contract](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items)
assigns group gaps to distinct controls in one group.

## Verification scope

The changed-page matrices cover four pages, two browsers, two widths, two pointer
profiles, seven theme/system-scheme combinations and three outer densities:
672 conditions per matrix. The unchanged galleries retain their prior matrix
evidence and their separate canonical-row/link findings.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/navigation-gap-pointer --navigation --pages=cem-nav,cem-tabs,cem-stepper,cem-tree
node tools/cem-components/text-reflow-probes.mjs dist/reports/navigation-gap-spacing-1280 cem-nav,cem-tabs,cem-stepper,cem-tree --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/navigation-gap-spacing-320 cem-nav,cem-tabs,cem-stepper,cem-tree --spacing-interactions --width=320
```

Reports are split at
`dist/reports/navigation-gap-{pointer,spacing}-{chromium,firefox}-{1280,320}`.
The Light/coarse pointer pilot passes 48 conditions, and the
Light/fine/320px text-spacing pilot passes 24 conditions before the full runs. Declarative verification and modified-tool syntax checks pass.

This is automated geometry and emulated-input evidence, not physical-device,
spoken AT or WCAG conformance acceptance. The 3,584 tabs/tree gallery row and
2,520 eight-page link candidates remain separate review items. The earlier
field/choice native-editing failure remains open.

## Completed evidence

Both **672-condition** matrices pass, including **224** outer super-compact
configurations per matrix. All **868** baseline demo non-link candidates clear
in the closed and expanded/changed-state measurements. Each pointer inventory
contains **19,320** targets across its 672 conditions. The **672** native direction
radio round trips and **168** tree Kind round trips pass.

All **5,152** compared closed-state and **5,040** expanded-state native-control
heights are unchanged under super-compact page profiles. Canonical floors are
verified for every measured target, including explicit nested normal tree
boundaries. The **12,320** super-compact target observations retain their zero
floor; **1,120** observations use an explicit density different from the page.

Text-spacing passes **19,488** exact control restorations and **672** expanded-state
checks. There is no document overflow or non-source text clipping/edge overflow.
Intentional scroll regions and source-code text remain separately classified.

The changed property pages retain **1,260** link candidate observations. Including
the unchanged galleries, the navigation-family inventory still has **2,520** link
and **3,584** canonical tabs/tree row candidates. Neither category is waived by
this demo-gap repair. Counts are observations, not unique controls.

## Next work

Dedicated coverage remains **46/122 pages**; **76** remain outside the dedicated
spacing/target matrices. Next extend the matrices to accordion, expansion and
dropdown property/gallery pages. Keep canonical row and link classification
separate; stop before any canonical sizing policy change. Physical-device/AT
acceptance and the prior field/choice native-editing failure remain open.

Clear context after this batch is committed and pushed; resume from this report,
the active TODO and `CLAUDE.md`.

The later [ownership review](navigation-target-ownership-review.md) completes
link and tabs/tree classification. Its fresh bounded geometry check preserves
canonical density and raw evidence. Use that report and the active TODO for
the next demo utility-link repair; the matrix-extension sequence above records
this report's historical checkpoint, not a request to repeat completed batches.
