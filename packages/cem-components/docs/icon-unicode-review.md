# Literal Unicode fallback for icon-only controls

**Fixture only.** The [standalone button experiment](icon-independent-review.md)
now has a separate [Unicode fixture](../../../tools/cem-components/icon-unicode-fixture.mjs).
It uses the authored `image` while the icon declaration is unavailable.
The native button or link keeps `aria-label="Inspect"`. No production
declaration, loader, theme, density or keyboard behavior changed.

## Results

The [cases](../../../tools/cem-components/icon-unicode-cases.mjs) compare
packed and fixture loading in 192 fresh documents using Chromium 148.0.7778.96
and Firefox 150.0.2. Of 96 pairs, 82 use literal images and 14 test
exclusions. The light theme uses normal spacing and super-compact density.
The forced-colors profile uses browser emulation and a `1.5rem` icon override.

| Check across both engines | Packed | Fixture |
| --- | --- | --- |
| First native render complete, icon request held | 16 zero-width controls | 16 visible, named controls |
| Missing or denied icon read with a literal image | 30 zero-width controls, 4 reused a preloaded icon | 34 visible literals, no embedded icon |
| Tab two frames after the icon request started | 4 zero-width controls | 2 visible, 2 skipped |
| Tab while the button declaration itself was held | 4 skipped | 4 skipped |
| Missing declaration and excluded image input | 14 zero-width controls | 14 zero-width controls |

These checks overlap. Both request-start skips occurred in Chromium,
one per source path. Firefox reached the control in both cases. Request
start occurs at different points in the loaders. The [shared milestone
comparison](icon-startup-review.md) measures first Tab from button
definition. Retain the three earlier visible-text skips separately.

All 82 eligible fixture controls had exactly one visible glyph at observed
insertion, across 148 distinct content observations and in 1,598 frame
samples. All 48 successful loads matched the packed dimensions. The
fixture recorded 192 trusted clicks on eligible controls. Focus stayed
on all 14 held buttons through enhancement. The two held links followed
their fragments, moving focus to the body. Tab then wrapped to the first
sentinel because the fragment target follows the last sentinel.

All 18 fixture denials stopped before network transport. Four of these
had a preloaded icon. The load and dependency diagnostics remained
available. After keyboard measurements, 44 late first explicit icon claims
succeeded and 144 same-scope duplicates were rejected. After fragment
navigation, the document base in the source cache key changed. Each
challenged URL was fetched again once. These reads belong to the separate
duplicate checks. The native node and managed style identities survived.

## Rendering and authority

- The fixture follows the [embedded icon contract](icon-button-contract.md#embedded-icon-and-attribute-compatibility)
  for the tested Unicode inputs. A nonblank, explicit one- or two-code-point
  value is rendered as decorative text. Samples include `◐`, `★`, `🔍`,
  `☀︎` (sun plus U+FE0E) and a fragment link with `↗`. The native name
  stays independent. The verified icon also receives the original name.
- The [collector](../../../tools/cem-components/icon-loading-review.mjs)
  checks the control's accessible name, native focus, trusted clicks,
  Enter and Space for buttons and Enter navigation for links. It records
  glyph source, text, visibility and geometry on content changes and
  animation frames. These observations cannot guarantee font coverage,
  identify missing-glyph boxes or establish every painted pixel.
- The [audit](../../../tools/cem-components/icon-independent-report.mjs)
  compares each eligible control and glyph against the same engine's
  successfully loaded packed profile within 0.01 CSS px. This includes
  small and large sizes. An empty packed control can retain its explicit
  height at zero width. The literal reuses the icon size tokens, line
  height and Unicode baseline adjustment. The coupling minimum remains zero.
- The existing independent fixture gates the embedded icon on a verified
  acquisition. The literal uses no external resource. The direct content
  wrapper switches visibility in scoped CSS. This is a presentation signal
  for these static declarations only. It grants no read authority.
- Omitted, empty and whitespace images, a URL, a font class, a ligature
  and three stars remain without a fallback under a missing declaration.
  The label still names the controls. These cases remain visually unresolved.
  No default symbol, font substitution or use of the accessible name as
  visible text was approved.

## Retained failures

Keep `dist/reports/icon-unicode-pilot-01` through `-11` and their process logs.

1. The first two attempts hit the CSS import and selector specificity
   limits. A separate embedded stylesheet and `:where()` respected both.
2. Pilots 03–08 exposed duplicate glyphs in Firefox when visibility
   depended on a nested glyph. Pilot 09 used an inherited property.
   Firefox still showed both glyphs at settlement and across frame
   samples in `icon-unicode-02`. The held command widened from about
   13.97 to 31.93 CSS px before returning to the original width.
3. Pilot 10 used `:empty` and briefly lost both glyphs in both engines.
   Pilot 11 watched the direct `[part~=content]` child of `cem-icon`.
   The same condition drives the final run. No compiler limits changed.

The first two matrix attempts (`icon-unicode-01` and `-02`) were stopped
after reproducing the duplicate. Their page-closed errors reflect those
interruptions. Keep them separate from the complete `icon-unicode-03`
captures and the [earlier failures](icon-dependency-design.md#evidence-retained).

The audit rejected 27 altered copies. Earlier independent, loading,
handoff, lifecycle, source and acquisition audits reproduced their saved
outputs. The two historical consumer audits and the scope audit still
returned exit 1 with their original logs.

## Reproduction

Use a fresh output path and the [saved archives](registry-loader-adoption.md).

```sh
set -e
base=dist/reports
out="$base/icon-unicode-fresh"
node tools/cem-components/icon-loading-review.mjs "$out" "$base/registry-adoption-02/archives" --unicode
node tools/cem-components/icon-independent-report.mjs "$out" --unicode
```

This trial covers standalone, static, icon-only controls. It does not
establish behavior for live image changes, arbitrary projections, gallery
startup or application navigation links. Pause production adoption and
any URL or font fallback policy until separately approved.
