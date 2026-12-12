# Navigation demo utility-link repair

This repairs the demo-owned utility rows identified by the
[navigation ownership review](navigation-target-ownership-review.md) on the
nav, tabs, stepper and tree property/gallery pages.

## Change and CEM ownership

All eight utility paragraphs now use the existing `demo-link-group` class.
Its shared [demo rule](../demo-links.css) supplies flex wrapping and
`gap: var(--cem-gap-group)`. Decorative middle-dot separators are removed;
all **26 links** retain their labels, destinations and order. Explanatory prose
and its sentence links remain byte-for-byte unchanged.

The [D1 relationship-gap contract](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items)
assigns `--cem-gap-group` to distinct items in one group. The existing theme uses
`0.75rem` normally and `0.5rem` for the inherited density overrides. This reuses
the bounded REM scale; it adds no pixel gap, component override or new token.
The [super-compact contract](../../cem-theme/src/lib/tokens/cem-dimension.md#66-inherited-density-profiles)
continues to own content-sized controls and consecutive tree rows.

No component declaration, runtime behavior, theme definition or stylesheet is
changed. Native selection/editing, supplemental tooltips, nested density
boundaries, focus/activation semantics and application-owned selection retain
their existing behavior.

Modern Web Guidance's `form-factor-adaptation` recommends wrapping existing
navigation rows and keeping hit areas so they “do not overlap each other”. This
repair uses normal layout separation; it neither clips overflow nor adds
overlapping hit extensions. Generic guide target floors do not override the
explicitly preserved super-compact policy.

## Verification scope

The pointer runner now requires the navigation family to retain measured utility
links with clear spacing. Existing native input, target-floor, state-restoration
and activation assertions remain intact. The
[repair audit](../../../tools/cem-components/verify-navigation-links.mjs) checks
source link/prose preservation, exact matrix membership, native target dimensions
and separately classified findings against the accepted pre-repair evidence.

This bounded repair uses three distinct evidence sets:

| Check | Scope | Conditions | Result |
| --- | --- | ---: | --- |
| Closed geometry | All seven theme/system profiles | 1,344 | Pass |
| Native pointer interactions and changed states | Light | 192 | Pass |
| Text-spacing interactions and changed states | Light | 192 | Pass |

Each set covers all eight pages, Chromium/Firefox, 1280px/320px, fine/coarse
profiles and normal/compact/super-compact outer density. Native emulated taps
remain distinct from physical touch/pen acceptance. The all-theme geometry
check is not presented as a new all-theme interaction run. Earlier completed
all-theme interaction matrices remain separately retained historical evidence.

The audit compares effective super-compact target widths/heights, including
explicit nested boundaries and associated label areas. It requires unchanged
identity/order, coupling values and non-utility spacing peers; only generated
UUID tags on anonymous canonical-source wrappers are normalized. Raw outcomes
are not replaced with keyboard or deliberate-touch results.

All runners exit successfully. The final audit confirms:

- All **2,184 utility-link observations clear** in the all-theme geometry matrix.
  The **336 prose-link** and **3,584 canonical tabs/tree observations** remain
  separately classified, with the same spacing peers.
- All **15,008 super-compact native target dimensions** compared in all-theme
  geometry are unchanged. The Light pointer run separately preserves **2,144
  closed-state** and **2,112 changed-state** native target dimensions. These
  overlapping inventories are not distinct control totals.
- The Light pointer run clears its **312 utility observations** in both closed
  and changed states, retaining its **48 prose** and **512 canonical** findings
  per state. All 192 native interaction routes pass with their original timing.
- Text-spacing checks pass **192 changed states** and **10,128 exact control
  restorations**, with no document overflow or non-source text clipping/edge
  overflow. Intentional scrolling and source text remain separately classified.
- All **48 retained source/input/failure files** match the pre-repair hash
  snapshot. The separate existing preservation gate also passes for **183
  header/input evidence files**; these are not unique failure/test totals.

The Nx `verify-declarative` gate passes from cache. Tool syntax, local documentation
links and diff checks pass. No new browser failure occurred. The raw historical
failures, separate keyboard/deliberate-touch evidence and outstanding canonical
target-spacing findings remain open on their own terms.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/navigation-links-geometry-01 --navigation --geometry-only
node tools/cem-components/target-spacing-probes.mjs dist/reports/navigation-links-pointer-01 --navigation --themes=light
# Repeat for each width (1280, 320) and pointer profile (fine, coarse):
node tools/cem-components/text-reflow-probes.mjs dist/reports/navigation-links-spacing-1280-fine-01 cem-nav,cem-nav-gallery,cem-tabs,cem-tabs-gallery,cem-stepper,cem-stepper-gallery,cem-tree,cem-tree-gallery --spacing-interactions --representative --width=1280 --pointer=fine
node tools/cem-components/verify-navigation-links.mjs
```

Record each runner's actual exit status under `dist/reports/navigation-links-01/`
as `geometry.exit`, `pointer.exit` and `spacing-{width}-{profile}.exit` before the
audit. Successful completion is required in addition to saved observations.
That directory contains logs, the retained-file hash snapshot and final audit;
browser evidence lives in the directories named above. Original evidence stays
in its existing locations.

Next reconcile the MW-10 acceptance ledger without restarting completed family
matrices. Canonical tabs/tree/option rows, paginator spacing, paired-thumb and
physical-input/AT acceptance remain open and separate from this demo repair.
Stop before changing canonical sizing/density policy or claiming a new exception.
