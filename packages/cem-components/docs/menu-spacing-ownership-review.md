# Menu spacing ownership review

All **448 initial-state** and **7,252 changed-state** candidate target observations
from the [complete menu matrices](menu-spacing-pointer-evaluation.md) are classified.
Three demo-owned groups account for every initial candidate and **6,412 changed
observations**. The other **840 changed observations** cross popup/background
owners. No candidate pair is within one canonical menu owner, and no radio or
sentence-link candidate appears in this retained inventory.

This review does not repair spacing, filter candidates, or claim another full
interaction matrix. Raw geometry, initial fixture-cleanup failures, earlier native
failures and independent keyboard evidence remain intact.

## Complete inventory

| Owner/category | Initial targets | Changed targets | Initial pairs | Changed pairs |
| --- | ---: | ---: | ---: | ---: |
| Property aria-label/class fields | 112 | 1,792 | 56 | 896 |
| Property-page utility links | 252 | 4,032 | 168 | 2,688 |
| Gallery utility links | 84 | 588 | 84 | 588 |
| Navigation popup/background | 0 | 840 | 0 | 784 |
| Total | 448 | 7,252 | 308 | 4,956 |

These are repeated observations across configurations and states, not unique
defects. Pairs are deduplicated by target indices within each observation. The
raw algorithm records 448 initial and 7,308 changed directed edges: an undersized
target can point at a larger neighbor that is not itself a candidate. The audit
retains these one-way edges instead of incorrectly requiring symmetry.

## Demo-owned repairs to make next

The [menu property page](../playgrounds/cem-menu.html) places its two `cem-field`
hosts directly beside one another in the produced property content, without a
separating demo group. The native inputs' labels identify them as `aria-label`
and `class`; their recorded text-content names are empty. Candidates occur only
in super-compact, at both widths in both engines/profiles and every theme.
For example, the Light Chromium wide sample has 19px-high labeled target boxes
on consecutive lines. This is surrounding demo composition, not a reason to
raise a canonical field floor.

Wrap just these two fields in the existing `.property-fields` demo grid with
`--cem-gap-group`, keeping their slice bindings and native field dimensions.
Verify geometry before and after rather than assuming the shared gap clears
all configurations. The five property radio groups have no candidate in this
inventory and do not need a spacing change on this evidence.

The property header's Full examples / English and Hebrew menus / Automated
stories anchors and the [gallery header](../playgrounds/cem-menu-gallery.html)'s
Property playground / Automated stories anchors are utility navigation in plain
paragraphs with middle-dot separators. Their candidates occur at 320px across
all densities, themes and profiles. Apply the existing `.demo-link-group` wrapping
and gap rule to those two paragraphs, removing the separator text while preserving
anchor contents, destinations and order. Both pages already load shared demo CSS.

The gallery's component-description links to `cem-menu-item` and `cem-select`
remain links inside prose; neither contributes a candidate. Do not restyle that
paragraph as utility navigation or apply a blanket link exemption to the header.

The [canonical density policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
keeps zero zone/guard/halo floors for super-compact on every input modality.
No invisible hit-area expansion, canonical row resizing, tooltip removal or
interaction timing change is proposed.

## Popup/background evidence

All 840 navigation candidates occur in super-compact while first-level or nested
submenus are open. Source ownership puts New/Export/Save and PDF/SVG (and Hebrew
counterparts) in popup menus, while the conflicting File/Help/Edit/View controls
belong to persistent background menus. Repeated labels alone cannot establish
which owner a measured target belongs to.

A separate browser diagnostic therefore runs the existing native pointer sequence
in **16 Light/super-compact configurations**: two engines × two widths × two input
profiles × LTR/RTL. At each observation it matches every measured menu-item button
back to exactly one DOM element using identity and document-space geometry, then
records its nearest menu, popup ancestry and center hit-test result. It records
**128 states and 128 directed candidate edges**:

- Every candidate edge crosses popup/background owners; none is within one menu.
- The 112 directed observations originating on popup controls hit those controls
  at their centers.
- The 16 directed observations originating on background controls have centers
  covered by a popup. None hits the background control itself.

The offline full-theme audit requires target identities/order and state positions
to match the corresponding engine/width/profile/direction witness, and verifies
open panels plus distinct popup/background owners for every retained navigation
edge. Other themes reuse the verified structural ownership; they are not new live
hit-test runs. The diagnostic samples centers, not every pixel of exposed controls.

These findings explain why page-wide rectangular measurements count cross-layer
neighbors. Keep the 840 observations as a separate category; do not silently drop
them, claim conformance from them, or add gaps to canonical menus to clear them.
Any future layer-aware acceptance policy requires its own decision and tests.

## Reproduction and validation

```sh
node tools/cem-components/menu-layer-ownership-diagnostic.mjs
node tools/cem-components/review-menu-spacing.mjs
```

The diagnostic writes `dist/reports/menu-layer-ownership/observations.json` and
its retained run log. The audit writes `dist/reports/menu-spacing-ownership.json`,
including per-configuration counts, named pairs and hit-test totals. It reads
all four original pointer reports, checks the exact **672-condition** configuration
set, all **6,552 returned changed states**, and rejects unknown candidates,
invalid references or unsupported cross-owner relationships. The original
**672 passing pointer** and **672 passing text-spacing** conditions, **23,016
exact restorations** and **224 super-compact conditions per matrix** remain the
acceptance baseline. New evidence is the separate 16-condition ownership sample.

A negative calibration rejects a deliberately merged popup/background ownership
relationship. New modules pass syntax checks and `git diff --check` passes.

The optional diagnostic hook adds observations only when explicitly supplied;
ordinary pointer runs retain their input/measurement sequence. No application,
component, demo HTML/CSS, tooltip or theme source changes in this review.

Modern Web Guidance was searched with `space adjacent targets`; the full
`form-factor-adaptation` and `accessibility` guides were read. Their separation
and inline-link guidance supports the proposed demo wrappers. The explicit
project super-compact policy takes precedence over generic size recommendations.
Relevant guidance: “Leave enough space around controls” and “Links inside
sentences are exempt.” These are ownership recommendations, not applied UI fixes.

## Follow-up

The approved [demo repair](menu-demo-gap-repair.md) is now verified in both full
672-condition matrices. It clears all demo-owned candidates and retains the
840 popup/background observations unchanged. Native dimensions and exact control
restoration pass. Continue source-editor, workspace and index fixtures;
dedicated registration remains **117/122 pages**.
