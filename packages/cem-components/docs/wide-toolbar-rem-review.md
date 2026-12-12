# Wide demo-header review and REM sizing diagnosis

Reviewed 2026-12-11 against shipped `7e0fcc6e`; review commit `f51991a9`.
**Historical review: adoption was subsequently approved.** See the
[shipped-layout verification](wide-toolbar-adoption.md).
At this checkpoint the owner requested diagnosis and review; adopting a new
above-40rem layout required a separate decision. The diagnostic transformed only
the HTTP response.

## Cause of the apparent mis-sizing

The unchanged wide flex row lets the heading use the width left by its siblings.
Before icon-button registration, the Playground host contains fallback text and
the theme-switch host has zero width. Registration produces full native controls
with icon, padding and transparent hit-border geometry. Their widths grow,
leaving less width for the heading. The heading gains a line and moves content.

The fresh 641px captures show **unchanged root font, heading font, row width,
gap and CEM tokens** across registration. Measured control growth accounts for
the heading's lost width within 0.15 CSS px. This is layout allocation around
asynchronous children, not a change in the REM scale or a font swap in this
captured sequence. External fonts are blocked in these diagnostics.

| Chromium measurement, normalized to the 1rem root | Pending | Initialized |
| --- | ---: | ---: |
| Available header width | 37.0625rem | 37.0625rem |
| Playground host width | ≈5.624rem | ≈9.394rem |
| Theme-switch host width | 0rem | ≈3.745rem |
| Heading width | ≈26.489rem | ≈18.975rem |
| Heading lines | 2 | 3 |
| Heading height | 5rem | 7.5rem |

Chromium moves content by one 2.5rem line; Firefox moves it by one measured
2.5625rem line. These are the retained 40/41 CSS-pixel failures at a 16px root.
The extra fractions in measured widths and line boxes are intrinsic font/browser
geometry, **not proposed authored token values**. Snapping those measurements to
an eighth-rem would conceal evidence and would not repair the width allocation.

## CEM sizing contract

The candidate consumes existing theme tokens; it adds no hard-coded control
widths, pixel height reservations, new token defaults or arbitrary fractional
dimensions. Its breakpoint is `width > 40rem`, with no pixel or epsilon offset.
The adopted narrow rule remains `max-width: 40rem`.

- D1 page inset: `--cem-dim-large: 1.5rem`; related gap: `0.5rem`.
- D2c normal control minimum: `2.5rem`; coupling minimum: `3rem`;
  padding: `0.75rem` inline and `0.5rem` block.
- D6 heading: `--cem-typography-size-xl: 2.125rem` (an eighth-rem increment).
- Compact uses the canonical `0.375rem` / `0.125rem` padding overrides.
  Super-compact retains content sizing and its `em`/`lh` contracts.

The observed normal control is **3.5rem high**, not an incorrect fixed 2.5rem
box: its 2rem icon plus two 0.5rem padding edges and two 0.25rem transparent
hit-border edges exceed the 3rem minimum. CSS permits content to grow above
`min-block-size`. The measured native height stays 3.5rem when the root changes
from 16px to 20px. The root-font override is a test input, not a product sizing
rule. See [D1](../../cem-theme/src/lib/tokens/cem-dimension.md),
[D2c](../../cem-theme/src/lib/tokens/cem-controls.md),
[D6](../../cem-theme/src/lib/tokens/cem-voice-fonts-typography.md), and the
[canonical icon-button](../src/components/cem-icon-button/cem-icon-button.xhtml).

## Candidate and tradeoff

Above 40rem, give the heading a full-width first row and put Playground, Theme
label and theme trigger on the second. Use explicit grid areas and intrinsic
tracks, with a control-row reservation derived from the same canonical metrics
already used in the demo. Controls retain their native sizes and sequential
focus order. Below/at 40rem, retain the approved three-row layout.

This removes competition between heading width and asynchronous control widths.
**Tradeoff:** wide demos gain a dedicated heading row, including viewports where
the old single row would fit. Recommend this coherent layout over guessing
placeholder widths or moving the breakpoint to another arbitrary threshold.

## Bounded verification and retained evidence

All **64 candidate cases pass**, with **128 unchanged native control-size
comparisons**, including 12 REM-scaling cases and four narrow-layout checks.
Both negative controls reproduce the original failures. The prior adoption
audit also passes, preserving its two wide failures and all 161 retained hashes.

The pilot covers Chromium/Firefox, fine/coarse input, all three densities,
641/1280px baseline and text-spacing overrides. Separate cases use a 20px root
at 1280px and check the unchanged super-compact narrow layout at 640px. Native
Dark selection, popup closure, focus return, Tab/reverse-Tab and link navigation
remain asserted. Control dimensions are compared on the same native nodes with
the original wide flex layout temporarily restored.

The negative controls keep the shipped wide layout and fail the original
content-movement assertion at 641px. The new audit checks token/font equality,
width conservation and the added heading line. It does not relabel these raw
failures as passes. Shipped declarations, runtime, native selection and tooltip
behavior remain untouched.

This is not a full all-theme, arbitrary-root-size, 200% resize or delayed-resource
acceptance matrix. After approval, adopt the candidate and verify other delayed
resources and all-theme settled geometry. Preserve older wide/narrow startup,
Firefox storage and native-input failures separately; do not rerun completed
component families without a relevant change.

## Reproduction

Use revision `f51991a9` to reproduce this original candidate/negative control.
Use fresh output paths; the probes refuse overwrite. Repeat for Firefox.

```sh
# Expected failure, unchanged shipped source.
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-toolbar-current-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --verify-toolbar \
  --widths=641 --density=normal
# Candidate baseline; repeat with --text-spacing and output kind 'spacing'.
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-toolbar-rows-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --wide-toolbar-rows \
  --widths=641,1280
# REM scaling; narrow preservation uses kind 'narrow', --widths=640
# --density=super-compact and the default root instead.
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-toolbar-rem-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --wide-toolbar-rows \
  --widths=1280 --root-font-size=20
node tools/cem-components/verify-wide-toolbar-review.mjs
node tools/cem-components/verify-toolbar-adoption.mjs
```

Local observations/screenshots are under `dist/reports/wide-toolbar-*`. The
audit emits `wide-toolbar-review.json` with `candidateAdopted: false` and verifies
that the shipped demo declaration still equals `7e0fcc6e`.

## Decision and next items

The owner subsequently approved the two-row layout and its extra heading row;
see the adoption report above. This historical review did not ship it.
After implementation and its bounded checks, isolate Firefox external-storage
publication, then reconcile MW-10 exceptions. Native-input and physical-device/
AT acceptance remain separate.
