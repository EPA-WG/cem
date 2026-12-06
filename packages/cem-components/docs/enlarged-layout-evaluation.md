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

The accepted repair applies `overflow-wrap: anywhere` to the canonical grid
root. Text inherits emergency wrapping in application grids as well as gallery
examples. Explicit track counts, gaps and density floors remain unchanged;
projected content can explicitly override wrapping. No clipping mask or
example-local workaround is used.

A narrow four-column story reproduced the original failure: a 234px grid at
32px test text size needed 273px of scroll width. The repaired story verifies
per-cell text containment in LTR and RTL across all three densities, preserves
four tracks, and checks an explicit consumer wrapping override and restoration.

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
18 Firefox text-only conditions passed. These pilots preceded the canonical repair and do not substitute for the final
full grid matrix.

After the canonical repair, all **210 grid conditions** pass: Chromium page
zoom 84, Firefox page zoom 84 and Firefox text-only resize 42. All 735 focus
checks and 1,680 grid-layout observations pass, including per-cell text
containment and explicit track counts. Reflow, native calibration, reset geometry
and page-error checks pass; no example or documentation text-clipping candidates
were detected. All 70 super-compact conditions retain zero floors, and 42
super-compact configurations restore baseline geometry. Together with the
independent stack/divider runs, the six-page batch has 630 accepted conditions.

Eight additional 320px forced-color configurations pass: Chromium/Firefox,
light/dark system schemes, normal/super-compact density. The gallery's four-column
example retains four tracks, inherited emergency wrapping and contained cell
text; super-compact floors stay zero. All 15 focused grid and tooltip stories
and the declarative architecture gate pass. Supplemental tooltips and
super-compact sizing are unchanged.

There are 36 HTML pages remaining in the broader stressed-interaction inventory.
Next: text, icon and avatar property/gallery pages (six).

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-layout-independent-firefox-page-2026-12-05 firefox-page \
  cem-stack,cem-stack-gallery,cem-divider,cem-divider-gallery \
  --interactions --assert-reflow
```

The repaired grid run uses:

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-grid-firefox-page-2026-12-05 firefox-page \
  cem-grid,cem-grid-gallery --interactions --assert-reflow
```

Repeat each command with `chromium-page` and `firefox-text`. `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.

Coverage applies to the existing examples, not every projected control, media
item or localized string. WebKit, physical keyboard/touch and assistive-technology
acceptance remain open under MW-10/MW-11.
