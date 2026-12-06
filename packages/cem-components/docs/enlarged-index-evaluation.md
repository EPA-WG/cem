# Enlarged playground-index checks

Date: 2026-12-06. All **105 native conditions pass**; all four final browser
processes exit successfully. No production markup, CSS, runtime behavior or theme
tokens changed.

## Scope

The index probe inventories all 59 canonical components against their property
and gallery links, plus the release bundle: 119 local destinations. Each local
URL must return HTTP 200 and contain the shared gallery-page markup, checked once
per browser run. The additional GitHub documentation link participates in focus
traversal and its exact authored URL is checked; remote GitHub availability is
not part of this local browser gate.

Every condition traverses all 120 catalog links in forward and reverse order.
Each focus assertion requires the expected active element, `:focus-visible`, and
full viewport containment. No probe-side scrolling or focus repair is used.
The shared header theme menu must open with Enter, dismiss with Escape and return
focus to its trigger. Six representative native Control+Enter navigations open
real tabs: the first property/gallery pair, a middle catalog destination, the
last gallery, the release bundle, and the header's index link. Each must reach
the authored URL and render a gallery-page main region with a nonempty title
and no observed startup page errors. The probe closes these temporary tabs.

New-tab activation uses the existing authenticated private X display and native
input driver. Watching the browser-context `page` event supports tabs without
a page-owned popup relationship. It leaves the matrix document, theme, density,
zoom and browser history intact. The probe does not cancel navigation, rewrite
link targets, add test-only page attributes, or simulate DOM keyboard events.
These are representative destination smoke checks, not a repeat of every
component's interaction matrix. Header chrome retains its authored page theme;
the catalog content inherits each matrix theme and density, as in prior batches.

All conditions require zero text clipping/edge candidates and document reflow.
Super-compact conditions must retain zero canonical target floors and restore
baseline control geometry after native zoom reset. Supplemental tooltip behavior
and canonical sizing are unchanged.

## Verification

The complete Light pilots pass six conditions each in Chromium and Firefox page
zoom, including header and navigation checks. The declarative architecture gate
passes. Chromium 148.0.7778.96 passes **42 page-zoom conditions**; Firefox 150.0.2
passes **42 page-zoom conditions** (18 + 24 across independent theme batches) and
**21 text-resize conditions**. Page zoom uses 200%/400%; text resize uses 200%.
The six themes include Native in both system color schemes, with three densities.

All **25,935 focus checks**, **630 native tab navigations** and **105 theme-menu
open/dismiss cycles** pass. The complete inventory of 119 local destinations is
validated in each browser run. Every condition has zero clipping and text-edge
candidates; native calibration, document reflow and page-error assertions pass.
All **35 super-compact conditions** retain zero canonical target floors, and all
**21 super-compact configurations** restore baseline geometry after zoom reset.
The reports have 105 distinct mode/theme/system-scheme/density/zoom combinations,
with no duplicated conditions between the Firefox page-zoom batches.

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-index-final-chromium chromium-page index \
  --interactions --assert-reflow
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-index-final-firefox-text firefox-text index \
  --interactions --assert-reflow
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-index-final-firefox-page-a firefox-page index \
  --interactions --assert-reflow --themes=light,dark,contrast-light
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-index-final-firefox-page-b firefox-page index \
  --interactions --assert-reflow --themes=contrast-dark,projector,native
```

Earlier diagnostics are excluded from acceptance:

- `enlarged-index-pilot`: inventory mistakenly treated the external documentation
  link as a local component destination.
- `enlarged-index-keyboard-pilot` and `enlarged-index-native-link-pilot`: waiting
  for a page-owned `popup` event timed out. The corrected probe watches new tabs
  at the browser-context boundary and uses native Control+Enter.
- `enlarged-index-tab-pilot`: six link-only Chromium conditions pass, before adding
  header theme-menu and home-link checks.

The final pilot directories are `enlarged-index-header-pilot` (Chromium) and
`enlarged-index-firefox-pilot` (Firefox page zoom).

Next: reconcile MW-10 coverage before closing its parent checklist, including
text-spacing and coarse-pointer evidence. This native fine-pointer batch does
not establish those separate checks. MW-11 WebKit and physical keyboard/touch
plus NVDA/VoiceOver acceptance remain separate.
