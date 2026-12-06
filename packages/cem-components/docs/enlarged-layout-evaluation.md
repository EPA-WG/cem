# Enlarged-text batch: stack, grid and divider

Date: 2026-12-05. Follow-up to the
[skeleton/recovery/toast batch](enlarged-feedback-evaluation.md).

## Scope

The native enlarged-text runner now accepts the six property/gallery pages for
`cem-stack`, `cem-grid` and `cem-divider`. Probes use existing public parts,
labels and gallery legends; no test-only attributes or component behavior
workarounds were added to examples.

- Stack: native gap controls, restored state, all gallery gap variants and RTL;
  checks cover child order, non-overlap, bounds and per-item text containment.
- Grid: native gap/column controls, auto/explicit/unsupported gallery variants
  and RTL; checks cover explicit track counts, child bounds and text within each
  cell, not only the outer grid.
- Divider: native orientation, decorative and inset controls, with restoration;
  gallery checks cover orientation/spacing variants, presence states and RTL.
  The separator must retain nonzero geometry, containment and the correct
  separator/orientation semantics or decorative exclusion.

All three remain passive formatting components. Property controls provide the
keyboard interactions; no focus stops are added to layout containers or
separators. Gallery examples inherit the tested theme and density.

## Initial finding

The initial Chromium and Firefox page-zoom pilots each found three failures in
the grid gallery at 400% zoom (320px viewport), one per density. The four-column
example preserves four equal tracks but its cell text does not fit: Chromium
recorded a 234px grid with a 239px scroll width; Firefox recorded 238px with
242px scroll width. Per-cell containment also matters because text can overlap
an adjacent track without overflowing the page. The full document still fits,
so page reflow alone would miss this issue.

The wrapping policy is an open decision: allow emergency wrapping in the
canonical grid (recommended, also protecting application grids), or only on the
gallery's example text. Both preserve the explicit column count. Grid styling
remains unchanged pending the decision.

## Verification

All **420 independent stack/divider conditions** pass on Chromium
148.0.7778.96 and Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 168 |
| Firefox 200%/400% page zoom | 168 |
| Firefox 200% text-only resize | 84 |

All 1,365 focus checks, 945 stack-layout observations and 1,890 divider
observations pass. Counts include individual gallery examples and repeated
property states, not extra matrix conditions. Document reflow, native zoom
calibration, reset geometry and page-error checks pass. All 140 super-compact
conditions retain zero target floors; 84 super-compact configurations restore
baseline geometry after reset. No example or documentation text-clipping
candidates were detected in these accepted stack/divider runs.

The six-page Light-only pilots passed 84 of 90 conditions. The six failures are
the four-column grid at 400% page zoom: three densities in each browser. All
18 Firefox text-only conditions passed. Grid property/gallery coverage remains
incomplete; these pilot results do not establish the full grid matrix.

There are 38 HTML pages remaining in the broader stressed-interaction inventory,
including both grid pages. Next: choose the grid wrapping policy, repair and
complete its matrix; then text, icon and avatar property/gallery pages.

All 24 focused stack, grid, divider and tooltip stories pass, together with the
declarative architecture gate. Supplemental tooltips, runtime behavior and
super-compact sizing remain unchanged.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-layout-independent-firefox-page-2026-12-05 firefox-page \
  cem-stack,cem-stack-gallery,cem-divider,cem-divider-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Add the grid property/gallery
pages to exercise the unresolved grid issue. `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.

Coverage applies to the existing examples, not every projected control, media
item or localized string. WebKit, physical keyboard/touch and assistive-technology
acceptance remain open under MW-10/MW-11.
