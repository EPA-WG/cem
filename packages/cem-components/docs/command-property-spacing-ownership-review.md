# Command-property spacing ownership review

This reviews the retained [action, icon-button and menu-item matrices](command-properties-spacing-pointer-evaluation.md).
All **728 closed-state** and **13,006 changed-state** candidate target observations
map to demo-owned composition. No candidate requires changing a canonical control
or its super-compact dimensions on the evidence reviewed here. This is an ownership
review, not a spacing repair or a new browser acceptance run.

## Complete classification

| Demo owner | Closed targets | Changed-state targets | Closed pairs | Changed-state pairs |
| --- | ---: | ---: | ---: | ---: |
| Action icon row: Add item / Play preview | 112 | 2,016 | 56 | 1,008 |
| Icon-button alignment grid: row start / center / end | 168 | 3,822 | 112 | 2,548 |
| Icon-button RTL grid: start / end | 112 | 2,548 | 56 | 1,274 |
| Icon-button utility links | 168 | 3,276 | 84 | 1,638 |
| Menu-item utility links | 168 | 1,344 | 84 | 672 |
| Total | 728 | 13,006 | 392 | 7,140 |

A target can have more than one neighbor, and pairs recur across configurations
and changed states. These counts are neither unique defects nor conformance
verdicts. Every recorded pair stays within one of the five owners above; there
are no unclassified candidates or cross-owner pairs in this inventory.

### Demo icon rows

The [action page](../playgrounds/cem-action.html) places Add item and Play preview
inside `.icon-actions`, whose gap uses only `--cem-coupling-guard-min`. The
[icon-button page](../playgrounds/cem-icon-button.html)'s Content alignment
specimen uses `gap:var(--cem-gap-related)` on its outer grid and nested RTL grid.
The 392 closed non-link candidates occur only in super-compact, across both
widths, engines, input profiles and all seven theme/system combinations.

The canonical controls expose small intrinsic targets under the intentionally
zero super-compact floor. Their surrounding demo layout owns separation. Keep
the [canonical density policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
and repair the composition rather than raising target floors or adding invisible
hit areas. Recommended follow-up:

- Give the action icon row the existing shared demo control-group gap and wrapping,
  retaining its centered cross-axis alignment and authored action bindings.
- Give both alignment grids the existing demo group gap while preserving grid
  layout, full-width hosts, RTL direction and control dimensions. Do not replace
  these grids with flex rows merely to reuse a class.

These are proposed repairs; no candidate is marked cleared by this review.

### Utility links

The 336 closed link candidates are the Full examples and variation matrix /
Automated stories pairs in the icon-button and menu-item headers. They occur at
320px in all densities, themes and input profiles in both engines. The pairs
share a plain paragraph with a middle-dot separator. These are utility navigation,
not links embedded in a sentence, so a prose-link exemption does not apply.

Use the existing `demo-link-group` wrapping/gap policy on those two paragraphs,
preserving anchor contents, destinations and order. Both pages already load
`demo.css`, which imports the shared link rule. The action page's corresponding
links are separate paragraphs and contribute no candidates to this inventory.

## Evidence and limits

The offline [review tool](../../../tools/cem-components/review-command-property-spacing.mjs)
reads all four original pointer reports. It checks 504 unique configurations,
classifies every candidate by fixture, host tag, native element and accessible
name, verifies symmetric pair references, and rejects unknown or cross-owner
pairs. Source inspection establishes the layout owners; the raw report's host
tag alone does not establish CSS ownership.

```sh
node tools/cem-components/review-command-property-spacing.mjs
```

Output: `dist/reports/command-properties-spacing-ownership.json`, including
per-configuration counts and named pair counts. The original reports are read
only. The tool completes successfully with **483 passing / 21 failing pointer
conditions** and **8,190 changed states**. Changed-state evidence comes from
successful conditions; the failed conditions do not have a complete returned
changed-state inventory. Their raw assertions and event evidence remain retained.

The earlier independent **504 passing text-spacing conditions**, **37,800 exact
restorations** and **168 super-compact conditions per matrix** remain the baseline.
No UI, tooltip, token, timing, native-input assertion or keyboard fixture changes
in this review. No new browser run is claimed. Modern Web Guidance's
`form-factor-adaptation` and `accessibility` support separation and wrapping;
the explicit project super-compact policy remains authoritative.

## Next

The [approved gap repair](command-property-gap-repair.md) implements a demo-only
24px minimum after the original group gap proved insufficient. All 504 geometry
conditions pass, and focused pointer/text-spacing results retain native failures
and separate keyboard evidence. Next add separate settled preview geometry and
complete all-theme interaction verification, preserving the raw height mismatches
and earlier native failures. Then add menu property/gallery and LTR/RTL navigation
pages; registration remains 113/122 pages, with nine remaining.
