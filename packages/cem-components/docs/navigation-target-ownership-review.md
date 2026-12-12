# Navigation links and canonical target ownership

This 2026-12-11 classification follows the
[navigation demo-gap repair](navigation-demo-gap-review.md). It separates the
remaining 2,520 link and 3,584 tabs/tree target observations without changing
demo markup, canonical components, runtime behavior or theme tokens.

## CEM sizing and density

The [core principles](../../cem-theme/src/lib/tokens/index.md#core-cem-principles),
[D1 relationship gaps](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items),
[D1 inherited density](../../cem-theme/src/lib/tokens/cem-dimension.md#66-inherited-density-profiles)
and [D2 density policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
govern this review:

- Layout and coupling use semantic REM tokens and the bounded theme scale,
  including half-, quarter- and eighth-REM increments. Measured CSS pixels below
  are evidence, not new authored sizing values.
- Normal coupling uses a `3rem` zone and `0.5rem` guard. Compact uses a `1.5rem`
  zone only for fine hover input with no coarse input; otherwise its normal
  coupling values remain. Explicit super-compact has zero generic zone, guard,
  halo and control padding on every modality.
- Structured tree rows retain `1lh`, zero vertical gaps and `1em` icons. Their
  documented `0.25em` inline inset/column gap and `1.4em` nesting increment track
  row typography; they are not new REM spacing steps. Text scaling may grow rows.
- The nearest density boundary owns the target. A gallery's explicitly
  super-compact tree stays condensed inside a normal page; an explicit normal
  subtree restores normal density. Outer-page density alone cannot classify it.
- Demo utility groups belong to demo composition. The existing `demo-link-group`
  uses wrapping and `--cem-gap-group` (`0.75rem` normally, `0.5rem` for the density
  overrides). This is the recommended next repair, without component overrides.

These rules preserve native selection/editing, supplemental tooltips, keyboard
operation, names, focus indicators and application-owned selection. No invisible
overlapping hit extension, new pixel floor or font reduction is introduced.

## Links: prose versus utilities

Every page has an explanatory sentence and a separate middle-dot utility row.
The audit matches measured names to their source paragraph and destination; it
does not classify links from their element type alone.

| Pages (each row covers property and gallery) | Sentence-link observations | Utility-link observations |
| --- | ---: | ---: |
| Nav | 0 | 504 |
| Tabs | 0 | 504 |
| Stepper | 0 | 504 |
| Tree | 336 | 672 |
| Total | 336 | 2,184 |

All link candidates occur at 320px, across both browsers, both pointer profiles,
seven theme/system combinations and all three densities. Counts are repeated
observations, not distinct links. The utility category contains **26 source
links across eight pages**; its labels, destinations and order must be preserved
when the layout is repaired. The tree sentence links are `cem-list` and `cem-nav`
on each page. Other explanatory links remain in the measured inventory but have
no spacing conflicts in these retained conditions.

The [W3C explanation of SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
distinguishes targets in sentences from separate navigation controls. The 336
tree prose observations belong to that inline category. A row of standalone
links separated by dots is not sentence prose: its 2,184 observations remain
demo-owned wrapping/spacing work. Do not apply a blanket link exemption or
rewrite explanatory prose into utility navigation.

## Canonical tabs and tree targets

| Category | Closed observations | Effective density | Measured height | Measured minimum clearance |
| --- | ---: | --- | --- | --- |
| Vertical tabs | 392 | Super-compact | About 19.2 CSS px | About -0.8 CSS px |
| Condensed tree rows | 3,192 | Super-compact | About 19.2 CSS px | About -2.4 CSS px |

The clearance is the existing probe's distance to a neighboring target or its
24px spacing circle; a negative value is a geometric candidate, not an invented
CSS margin. Exact ranges and peer rectangles remain in the JSON audit.

**Tabs:** all candidates are the enabled `Overview`/`Files` vertical pair.
The persistent-panel example contributes 112 observations at both widths;
five theme variation examples contribute 56 each at 320px. Their canonical
`--cem-gap-related` is `0.25rem` in super-compact. At the retained 16px root,
roughly 19.2px content plus a 4px gap leaves the spacing circles about 0.8px short.
These are native tab buttons, not sentence links. Horizontal rows and disabled
tabs are not the source of this finding.

**Tree:** five explicit condensed-theme examples contribute 504 observations
each; the `Compact project navigation` example contributes 672. Every candidate
has a super-compact boundary, including runs whose outer page is normal or
compact. The native row buttons follow consecutive text lines, as CEM specifies.
The indented child/parent geometry explains why the closest distance to a
neighbor's area can differ from the distance between centered circles. Preserve
the recorded peers; do not infer safety from full-width labels or indentation.

All 3,584 canonical findings remain open for target-spacing acceptance. CEM's
explicit density policy explains their sizing but does not establish a WCAG
exception. Keyboard operation is separate evidence, not an equivalent pointer
control. No same-page equivalent-control or essential-presentation exception is
established by this review. Stop for an explicit decision before changing
canonical spacing, row height, density policy or claiming such an exception.

## Evidence and verification

The [ownership audit](../../../tools/cem-components/navigation-ownership-review.mjs)
requires exact membership of both retained 1,344-condition interaction matrices.
For the four repaired property pages it uses the later `navigation-gap-*`
reports; galleries use the original accepted reports. Original and superseded
reports, source files and historical failure JSON files are hashed separately.
Failed or unreached interactions are never promoted into accepted rows.

The 1,344 expanded/changed pointer states have the same category totals as the
closed states. Those repeated states are recorded separately, not added as
new independent findings. Retained text-spacing checks verify exact restoration
and keep intentional scroll regions/source text distinct from page overflow.

Fresh verification is limited to closed Light-theme geometry across eight pages,
two browsers, two widths, two pointer profiles and three outer densities. It
compares target identities, nested boundaries, spacing peers, coupling tokens,
and super-compact native rectangles/associated label areas with the accepted
baseline. Only generated anonymous canonical-source wrapper UUIDs are normalized;
control names, raw measurements and candidate indices are retained.

All **192 current Light-theme geometry conditions pass**, with successful runner
completion. Target identities, nested density boundaries, coupling values and
spacing-candidate sets match the retained reports. All **2,144 compared
super-compact native target dimensions** are unchanged, including associated
label areas and explicitly nested condensed examples.

The retained text-spacing inventory verifies **70,896 exact control restorations**
and **1,344 changed states**, with no document overflow or non-source clipping/edge
overflow. These are validated historical results, not a new interaction run.
The audit checks **54 source/input/failure evidence files** by SHA-256. The separate
existing preservation gate also passes for **183 header/input evidence files**;
these inventories must not be summed as unique failures or tests. Original raw
failures and separate keyboard/deliberate-touch evidence remain intact.

Tool syntax, local documentation links and diff checks pass. No new browser
failure was found. This classification does not establish all-theme current
interaction acceptance, physical touch/pen acceptance, spoken AT acceptance or
whole-library conformance.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/navigation-ownership-geometry-01 --navigation --geometry-only --themes=light
node tools/cem-components/navigation-ownership-review.mjs
```

Before the audit, record the geometry runner's actual successful exit status in
`dist/reports/navigation-ownership-01/geometry.exit`. The audit requires runner
completion in addition to saved observations. Detailed classification/provenance
and hashes are under `dist/reports/navigation-ownership-01/`.

The subsequent [utility-link repair](navigation-utility-link-repair.md) completes
the eight demo utility rows using the existing wrapping/gap class. This report
and its original measurements remain the pre-repair classification baseline.
Next reconcile the MW-10 ledger. Canonical select/time-option rows,
tabs/tree targets, paginator spacing, paired-thumb/physical-input acceptance and
retained native-input failures remain separate. Do not restart completed family
matrices simply to recount the classification.

Modern Web Guidance's `form-factor-adaptation` distinction (“Links inside
sentences are exempt”) informs the link categories; `accessibility`'s warning
“Don't rely purely on scores” keeps geometry and keyboard evidence separate
from whole-product accessibility acceptance. Their generic target minima do
not override the explicitly preserved CEM super-compact contract.
