# Text spacing, text enlargement and reflow evaluation

Date: 2026-12-04. MW-10 follow-up to the
[target and spacing evaluation](target-spacing-evaluation.md).

This is rendered geometric evidence for the bundle and three attribute galleries,
including a separately opened nested-menu state. It does not close accessibility
acceptance for every component, interaction or browser. The shared demo prose wrapping repair below changes no component control styles,
canonical tokens or super-compact sizing policy.

## Reproduction and scope

With the existing theme, runtime, component and playground artifacts built:

```sh
node tools/cem-components/text-reflow-probes.mjs dist/reports/text-reflow
```

An optional second argument selects comma-separated fixture names:
`cem-bundle`, `cem-action-gallery`, `cem-icon-button-gallery`,
`cem-menu-item-gallery`, `cem-menu-item-gallery-open`. For shorter independent
runs, give each fixture its own output directory. `--calibration-only` in that
position runs just the deliberate failure/clean-control checks. Optional
`--browser=chromium|firefox` and `--pointer=fine|coarse` split long runs into
independent contexts. `--representative` selects Light/fine across all densities
and both browsers for category triage; it is not the full matrix.

The probe uses Chromium and Firefox, emulated fine and coarse pointers, normal,
compact and super-compact densities, and Light, Dark, Contrast Light, Contrast
Dark, Presentation and Native themes. Native runs under both system schemes.
Theme and density apply to the gallery content; authored theme comparison rows
retain their explicit theme. The outer page chrome retains its normal profile.
External requests are blocked by default. The explicit loaded-font follow-up
below verifies remote icon-font delivery separately.

Four independent conditions run for each configuration:

| Condition | Setup |
| --- | --- |
| Baseline | 1280 CSS pixels wide, original text styles. |
| Text spacing | 1280px; line height 1.5, paragraph end spacing 2em, letter spacing .12em and word spacing .16em, overriding only those four properties. |
| Text 200% | 1280px; snapshot computed font sizes before mutation, then double each visible HTML element's font size without compounding inherited enlargement. Restore exact original inline styles afterward. |
| Reflow | 320 CSS pixels wide, original text styles. |

The spacing values follow [WCAG text spacing](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html).
The enlargement is a **synthetic text-only stress test**, not native browser zoom,
OS text scaling or device pixel ratio. [Resize Text](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)
also requires preserved content and functionality; geometric results alone do
not establish that. The 320px width tests the vertical-content width in
[Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html). Conditions are
separate; combined spacing/enlargement/narrow-width stress is not measured here.

## Measurement validation

Before application measurements, each browser/pointer context must detect a
constructed 400px-wide region in a 320px viewport, clipped text in a fixed hidden
overflow box, and a local horizontal scroll container. Replacing those regions
with a clean native button must clear the overflow/clipping findings and retain
one visible control. All four calibration contexts passed.

Every application condition asserts its viewport and pointer media, a nonempty
visible control set and absence of page errors. Spacing checks verify the four
computed properties on a content paragraph. Enlargement checks verify that every
snapshotted font actually doubled, including connection to the document.

The report separates document overflow, smallest off-viewport element owners,
text rectangles outside hidden/clip ancestors, and local horizontal scrollers.
Candidates include the sample legend and source/code, example or documentation
category for contextual review. A scroller is not automatically content loss or
an approved exception. Text inside a scrollable child of a clipping ancestor
can also need manual review. Reports checkpoint after each fixture/context;
`observations.partial.json` is incomplete evidence until the run finishes.

## 2026-12-04 results (before icon-content repair)

The completed bundle/action/menu runs cover 1,344 conditions. The repaired
icon-button matrix adds 336 conditions (84 per browser/pointer context), for
**1,680 conditions** total. Browser versions are Chromium 148.0.7778.96 and
Firefox 150.0.2. There are **28 document-overflow conditions**, all icon-button normal-density
200% text tests: page width is 1,310px in Chromium and 1,308px in Firefox against
a 1,280px viewport, across both pointers and all seven theme/system combinations.
The same overflow is present in the pre-fix representative run. Its layout owner
still needs diagnosis; the minimal edge-owner sample contains source-code
scrollers and does not itself explain document width. The other 1,652 conditions
have no document-level horizontal overflow.
The bundle has no off-viewport owners, clipped-text candidates or local horizontal
scrollers in any of its 336 conditions.

A further 96-condition Light/fine gallery triage records category counts before
truncating detail samples (up to 60 per category), so source highlighting cannot
hide demo or documentation findings. Its findings distinguish:

| Finding | Disposition |
| --- | --- |
| Source-code text outside the demo wrapper | The source `pre` has local horizontal scrolling inside the wrapper's hidden overflow. These are candidates, not evidence of irretrievable text. Source editing/keyboard scroll acceptance remains separate. |
| Action “Intent and bend” comparison at 320px | Its existing `.matrix` scrolls horizontally; 12 text candidates in the representative densities are inside that region. The [matrix follow-up](action-matrix-evaluation.md) retains the two-dimensional comparison and verifies keyboard scrolling plus full local containment of every action. |
| Open menu: New, More, Deep command | The scanner walks DOM clipping ancestors, but these menus render in top-layer popovers. The three candidates also appear at baseline and do not establish clipping by the demo wrapper; top-layer painting needs contextual review. |
| Icon-button diagnostic and “Command buttons” description | Confirmed unbroken identifiers exceed the narrow prose width. Shared demo description/status styles now use `overflow-wrap: anywhere`. The repaired icon-button matrix has zero documentation clipping candidates. Source whitespace and control geometry are unchanged. |
| Icon-button links at 320px, normal density, remote fonts unavailable | Eight text candidates remain in Icon links, Navigation links and Disabled links, with no local example scroller. Long fallback ligature names such as `shopping_cart` and `arrow_downward` accompany displaced labels. This remains an unresolved narrow-layout failure; page-width containment alone is not a pass. |

The missing-font finding needs comparison with successfully loaded icon fonts and an
explicit missing-font behavior assessment before selecting an icon/layout repair.
The contract currently makes font loading caller-owned; this evaluation does not
silently replace ligatures or alter density floors. Compact and super-compact
icon-button observations do not show those example-text candidates in this run.
No new density policy decision was made.

Evidence directories under `dist/reports/` (generated, not committed):
`text-reflow-bundle-2026-12-04`, `text-reflow-action-2026-12-04`,
`text-reflow-menu-2026-12-04`, `text-reflow-menu-open-2026-12-04`,
`text-reflow-icon-fixed-{chromium,firefox}-{fine,coarse}-2026-12-04`, and
`text-reflow-triage-2026-12-04`. The subsequent
`text-reflow-icon-inspection-2026-12-04` spot check includes narrow screenshots
confirming clipped unavailable-font link content; the aggregate counts are in
`text-reflow-results-2026-12-04.json`. The interrupted combined-gallery run and stopped
pre-fix icon run are not counted as completed matrix evidence.

The targeted demo build and lint pass (lint reports four warnings, no errors).
All **22 existing demo stories pass** after
repairing the offline-document fixture's blob dependency graph: the generated
SSR adoption module is now embedded and points to the same runtime blob as the
main element. Before that repair, Offline Demo Documents timed out twice while
the other 21 stories passed; it could not resolve the new relative SSR import
from a blob URL. This is a fixture-delivery correction, not production behavior.

## Acceptance limits and next work

The scanner follows DOM ancestors rather than top-layer clipping rules. It does
not detect sibling overlap, occlusion, clip paths, pseudo-element
text, text inside native input internals or the usefulness of an ellipsis/full-text
alternative. Viewport screenshots are spot checks, not full-page reading checks.
Menus are opened before stress; the matrix does not exercise every control after
each override or prove focus and activation remain usable. Emulated pointers do
not establish physical touch behavior.

The 2026-12-05 follow-ups below resolve the measured overflow and narrow-link
clipping and verify loaded icon fonts. Next verify stressed keyboard/activation and field editing, native browser text
resize/zoom and intermediate enlargement levels, and the remaining component
playgrounds beyond this bundle/gallery sample. Follow with MW-11 supported-host
WebKit, physical keyboard/touch and the remaining NVDA/VoiceOver acceptance.
Retain the explicit super-compact zero-floor policy while evaluating these cases;
content may grow to accommodate larger text without imposing a new target floor.

## 2026-12-05: enlarged icon-content repair

The 200% document overflow came from anonymous text flex items in `cem-icon`'s
content row, specifically the projected “Recycle” labels in the icon-button
variation matrix. The enclosing element rectangles remained within the viewport,
but text range rectangles extended past their row and the page edge. Hiding the
variation matrix removed the overflow; changing either icon/content minimum
inline size to zero did not. Allowing the content row to wrap restored the 1280px
document width in the Chromium reproduction.

The canonical `cem-icon` declaration now wraps row content and inherits the
host's justification, so wrapped rows honor the existing alignment setting.
Column layout, glyph sizing, control floors, padding and theme tokens are
unchanged. This fixes the layout owner used by `cem-icon-button` without clipping
text, shrinking fonts, adding page overflow suppression or replacing glyphs.

The measurement helper now records off-viewport text ranges as well as element
boxes. Its calibration places text beyond the viewport and requires the text
candidate to disappear for the clean control. Source-scroller and top-layer
candidates still require contextual review. The icon-button matrix now asserts
that document width stays within the viewport. In every super-compact baseline
configuration it temporarily restores the previous nonwrapping row rule and
compares all visible native control widths and heights with a 0.05px tolerance.

A colocated icon story doubles snapshotted font sizes with deterministic fallback
font text and checks actual text-range containment in LTR and RTL, for projected
plain text, a fallback label and a projected link. Existing alignment and column
stories continue to exercise the original layouts. All 29 icon/icon-button
stories pass. All four browser/pointer measurement calibrations pass.

The repeated full icon-button matrix completes **336 conditions** in Chromium
148.0.7778.96 and Firefox 150.0.2: all six themes (Native in both system schemes),
three densities, fine/coarse pointers and the four independent stress modes.
There is **zero document overflow**, zero font-doubling mismatches and zero
non-source clipping candidates. All 84 enlarged-text conditions also have zero
non-source off-viewport text ranges. The former 28 normal-density 200% failures
now fit the 1280px viewport. The former eight narrow link-text clipping candidates
also disappear through wrapping, without changing icon fallback policy.

All **28 super-compact baseline configurations** preserve native control width
and height against the previous row rule. Density floors and glyph sizes are
unchanged; stressed content can grow vertically. The targeted package build
and playground build pass. Generated evidence is in
`dist/reports/icon-overflow-{chromium,firefox}-{fine,coarse}-2026-12-05/`, with
calibration in `icon-overflow-calibration-2026-12-05/` and the original diagnostic
reproduction in `icon-overflow-diagnosis-2026-12-05/`.

This closes the two measured layout failures, not all of MW-10. External icon
fonts remain blocked in the matrix; successful font delivery, native browser
resize/zoom, stressed interaction and the broader component inventory still need
acceptance. Source-code scroll regions remain intentional measurement candidates.

## 2026-12-05: successfully loaded icon fonts

The probe now has an explicit loaded-font mode for the icon-button gallery:

```sh
node tools/cem-components/text-reflow-probes.mjs dist/reports/icon-fonts cem-icon-button-gallery --fonts=loaded
```

The browser/pointer filters above can split this into four independent runs.
Without this option, external resources remain blocked for the existing
unavailable-font evaluation. Loaded mode allows the gallery's current Google
Material Icons and Font Awesome provider hosts; it uses their authored stylesheets
and font declarations, with no injected substitute font or production changes.

`loadIconFonts()` requires a nonempty array of successfully loaded faces for
Material Icons (400) and Font Awesome 5 Free (900). Its negative calibration must
reject a document with neither face. A successful `FontFaceSet.check()` by itself
would be insufficient: it can return true for an absent family. The loader uses
[`FontFaceSet.load()`](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/load),
and separately checks rendering because font loading does not establish individual
glyph coverage. See also the [`check()` caveat](https://developer.mozilla.org/en-US/docs/Web/API/FontFaceSet/check).

Each condition records loaded face families/status, provider resource URLs,
Material icon names and counts, suspicious shaping metrics, and the Font Awesome
pseudo-element's family, weight, codepoint and advance. Material name text must
shape to a single-icon width (0.8–1.25em); the Font Awesome 5.15.4 upload example
must use U+F382 at weight 900 with its 1.25em advance plus the active letter
spacing. The final probe asserts these rendering checks. This avoids mistaking
fallback words or a missing-font box for a successfully rendered icon.

The loaded-mode evaluation uses the same six themes (Native in both system
schemes), three densities, fine/coarse pointers and four independent stress
conditions as the unavailable-font run. Fixed authored theme comparison rows
still keep their own theme. Source-code scrollers remain measurement candidates;
this does not grant every scrolling region a conformance exception.

**Results:** all **336 loaded-font conditions** complete in Chromium 148.0.7778.96
and Firefox 150.0.2. Each condition has 181 visible Material Icons glyphs spanning
14 names, one Font Awesome upload glyph, and 224 visible native controls. Across
**60,816 Material glyph observations and 336 Font Awesome observations**, there
are zero failed shaping/advance checks, zero document overflow, zero font-doubling
mismatches and zero non-source clipping candidates. Source-code scrolling remains
separate. The final rendering assertions also pass in 24 additional Light/fine
conditions across both browsers and all densities; screenshots of the Icon links
sample show the expected recycle, upload and cart glyphs in both browsers.

All 28 loaded-font super-compact baseline configurations retain control widths
and heights against the previous row layout rule. No production source, glyph
size, density token or fallback policy changed in this verification. Loaded glyph
metrics naturally differ from unavailable-font words; preserving density policy
does not require those different font renderings to occupy identical rectangles.
The earlier 336 unavailable-font conditions and this loaded-font matrix both
remain free of document overflow after the row-wrapping repair.

The observed resources include Material Icons v145 WOFF2 from `fonts.gstatic.com`
and Font Awesome 5.15.4 `fa-solid-900.woff2`. Resource Timing exposes the font URLs
in Firefox; Chromium's recorded list contains the provider stylesheets, so the
loaded-face and glyph checks are the delivery evidence there. Provider assets are
fetched live and may change or be unavailable in later runs; failure to load
required faces fails the loaded-font evaluation. No font binaries are vendored.

Evidence: `dist/reports/icon-fonts-{chromium,firefox}-{fine,coarse}-2026-12-05/`,
`icon-fonts-assertions-2026-12-05/` (final assertions and screenshots), and
`icon-fonts-blocked-calibration-2026-12-05/`. All four missing-font negative
calibrations and all four default blocked-mode measurement calibrations pass.

Next: native browser resize/zoom and stressed keyboard/activation/field editing,
then remaining component playgrounds and MW-11 supported-host WebKit and physical
keyboard/touch/assistive-technology checks. This matrix verifies delivery and
sampled geometry; it does not establish pixel contrast, every icon name in either
font, browser zoom, delayed-font swapping, or screen-reader output.


The subsequent [native resize/zoom evaluation](native-zoom-evaluation.md) verifies
1,680 native browser conditions across the same sample, with no document overflow
and preserved super-compact reset geometry. Stressed interaction, the broader
component inventory and physical/WebKit/assistive-technology acceptance remain.
