# Enlarged-text batch: progress and progress-spinner

Date: 2026-12-05. Follow-up to the
[card/badge/alert batch](enlarged-card-feedback-evaluation.md).

## Scope

The native enlarged-text probes now accept the four property/gallery pages for
`cem-progress` and `cem-progress-spinner`. They use existing public parts,
labels and gallery legends without adding test-only attributes or focus stops.

Property checks use native radio and text controls to switch between unknown
and known progress, edit value/max, verify the native position, then restore
authored values and indeterminate mode. Gallery checks cover missing, empty,
invalid, upper/lower-clamped and custom-range inputs. Spinner checks additionally
verify the accessible description, decorative SVG, dash geometry and its
existing stopped-animation policy under reduced motion. Native bar painting
remains browser-owned; these probes do not claim to inspect its internal fill.

## Findings

### Browser normalization

A standalone native-element diagnostic confirms that Chromium treats empty and
invalid `value` attributes as determinate zero, while Firefox exposes position
-1 and matches `:indeterminate`. Both expose value zero. The native bar retains
this browser behavior; the spinner's shared capability explicitly normalizes
these values to determinate zero. The probes check these distinct contracts
rather than imposing attribute-presence semantics on the native bar. A native
invalid maximum normalizes to 1; the spinner capability normalizes it to 100.

### Zero-width linear progress in Chromium

Before the repair, Chromium's progress gallery failed the visible-root readiness check. A diagnostic
at a 1280px viewport found a demo flex row with about 1198px of content width,
but both the `cem-progress` host and its native progress root were **0px wide**.
The component host used `display: block` with automatic width, while the root used
`inline-size: 100%`. Inside the gallery's flex row this produced no intrinsic
inline contribution. The property page rendered the same bar in normal flow and
passed its pilot.

The user selected a canonical full-width host. The host now has
`inline-size: 100%` and `min-inline-size: 0`, so the native bar receives usable
width in flex layouts as well as normal flow. Consumers can override the host
inline size, and the inner bar fills that chosen width. No target floor, theme
token or spinner policy changed.

The new narrow-flex story failed before the repair (0px versus 180px available).
It now checks determinate/indeterminate owners at 200% wrapper text size across
normal, compact and super-compact densities, plus an explicit 80px consumer
width override. The component reference documents the accepted sizing policy.

## Verification

All **420 accepted conditions** pass on Chromium 148.0.7778.96 and Firefox
150.0.2:

| Native mode | Repaired linear pages | Spinner pages | Total |
| --- | ---: | ---: | ---: |
| Chromium 200%/400% page zoom | 84 | 84 | 168 |
| Firefox 200%/400% page zoom | 84 | 84 | 168 |
| Firefox 200% text-only resize | 42 | 42 | 84 |

All 1,470 keyboard-focus checks and 2,415 progress semantics/containment
observations pass. Document reflow, native zoom calibration, reset geometry and
page-error checks pass. All 140 super-compact conditions retain zero target
floors; 84 super-compact configurations restore baseline geometry after reset.
No example or documentation text-clipping candidates were detected; source/code
regions remain separately recorded.

The accepted matrix combines only the two spinner pages from the independent
runs with the two repaired linear pages from the final linear runs. Earlier
linear-property observations are excluded to avoid double-counting. Initial
Chromium readiness failure and Firefox native-value assumption failures are
not accepted coverage.

Eight additional forced-color configurations pass at a 320px viewport: Chromium
and Firefox, both color schemes, normal and super-compact density. Each checks
nonzero bar dimensions and horizontal containment; all four super-compact cases
retain zero target floors. Evidence:
`dist/reports/enlarged-progress-forced-colors-2026-12-05.json`.

There are 48 HTML pages remaining in the broader stressed-interaction inventory.
Next: finish feedback coverage with skeleton, recovery-status and toast
property/gallery pages (six), then remaining layout/media examples.

All 22 focused progress, spinner and tooltip stories pass, together with the
declarative architecture gate. Supplemental tooltips, runtime behavior and
super-compact sizing are unchanged. The only component repair is the linear
host width rule.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-progress-independent-firefox-page-2026-12-05 firefox-page \
  cem-progress,cem-progress-spinner,cem-progress-spinner-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. The repaired linear runs use
`cem-progress,cem-progress-gallery` and the output prefix
`dist/reports/enlarged-progress-linear-{mode}-2026-12-05`. `--representative` selects a
Light-only pilot. Full coverage uses six themes (Native in both system schemes),
three densities, 200%/400% page zoom and Firefox 200% text-only resize.

These checks do not establish screen-reader announcements, WebKit or physical
keyboard/touch acceptance. MW-10/MW-11 remain open.
