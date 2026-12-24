# D6 typography comparison for cem-action

**Keep the candidate in the fixture.** D6 makes Reset scale with the root
font and clears some spacing conflicts. A narrow icon action still breaks
into a column of letters. The candidate makes that problem worse in the
doubled-root test. The canonical button, theme, gallery and runtime remain
unchanged.

## What changed in the test

The [collector](../../../tools/cem-components/action-typography.mjs) adds
[a form](../../../tools/cem-components/fixtures/action-typography.html) to
the browser's copy of the slider gallery. It measures the same rendered
buttons with the current styles, with the [fixture stylesheet](../../../tools/cem-components/fixtures/action-typography.css)
enabled, then with it disabled again. The stylesheet applies the
[D6 UI role](../../cem-theme/src/lib/tokens/cem-voice-fonts-typography.md#62-ui-scannavigate)
to the sample buttons and the original price Reset. It sets family, size,
line height, tracking, weight and optical sizing. All six come from public
theme tokens. It leaves the coupling floor, padding, borders, gaps,
icon rules and native button behavior alone.

The 15 buttons include a submitter, a sentence, an unbroken identifier,
three projected Unicode icons with labels, two symbol actions with
accessible names, five explicit sizes, a disabled action and Reset.
The original price pair remains on its shared track.

## Results

The two settings were compared in 630 pairs. Chromium 148.0.7778.96 and
Firefox 150.0.2 covered seven color profiles and all three densities.

- 504 pairs covered 320px and 1280px, mouse and emulated touch, default
  text, text-spacing overrides and separate doubled CSS root text.
- 126 pairs used calibrated native 200% zoom. Page zoom in each browser
  produced 640px and 320px viewports. Firefox text-only zoom used a
  1280px viewport and a separate 320px gallery frame.
- On Light, 90 pairs exercised both settings. All 180 submit and reset
  sequences preserved the submitter entry, restored 75/75 to 25/75 and
  kept focus on Reset. They used Space and Enter or emulated taps.
  The test canceled navigation after recording native submission.
- All pairs kept the same buttons and restored their original dimensions
  after removing the candidate. At super-compact density, unsized buttons
  retained zero minima, padding and borders. Their content height changed.
  Explicit size minima stayed the same, though wrapping a flex row can
  change which siblings stretch together.

| Super-compact Reset | Current font / height | D6 font / height |
| --- | ---: | ---: |
| Default, Chromium | 13.33 / 15 | 16 / 19.19 |
| Default, Firefox | 13.33 / 17 | 16 / 19.20 |
| Doubled CSS root, Chromium | 13.33 / 15 | 32 / 38.39 |
| Doubled CSS root, Firefox | 13.33 / 17 | 32 / 38.40 |
| Firefox native text-only zoom | 26.67 / 32 | 32 / 38.40 |

Values are CSS pixels. D6 set weight 300 in these profiles and kept
the text-spacing override effective. A separate Light check in both
engines at doubled root size changed the inherited UI size from 1rem to
1.25rem. The candidate followed it from 32px to 40px, including under
forced-color emulation. Computed foreground and background stayed the same
within each pair. This sample does not establish physical palette support.

## Wrapping and icon alignment

The icon and label boxes remained vertically centered within 0.01px in
all 3,780 measurements, including Arabic RTL and a trailing arrow. The
horizontal icon gap held. The audit checks box alignment and accounts for
the Unicode glyph's existing optical offset separately from the icon box.
It does not assess optical quality or external icon fonts.

At 320px with a doubled root in normal density, the gallery leaves a
158px button. After the borders, padding, gap and arrow, only about 24px
remains for “Download selected documents”. The widest character forces
the candidate label box to about 31px. Emergency wrapping keeps the
text inside the outer button but makes it hard to read.

| 320px normal density | Current lines / height | D6 lines / height |
| --- | ---: | ---: |
| Chromium, doubled root | 6 / 138 | 21 / 854.2 |
| Firefox, doubled root | 11 / 235 | 21 / 854.4 |
| Firefox, native text-only zoom | 21 / 720 | 21 / 854.4 |

No document overflow was observed. Measured text rectangles stayed within
the outer buttons to a 1px tolerance. Keep Firefox's positive differences
between scroll width and client width as separate findings. The RTL and
trailing-arrow buttons showed 5px and 3px respectively with D6 at doubled
root size and native text zoom. Native text zoom already showed 2px and
1px with the original font. The super-compact trailing arrow also recorded
1px under text spacing with either font. These observations measure layout
overflow and do not establish missing text.

## Target spacing

The [audit](../../../tools/cem-components/action-typography-report.mjs)
compares enabled button rectangles and 24px spacing circles, counting
each conflicting pair once per condition. It also checks Reset against
the nearest possible thumb on the price form. The results describe
repeated observations in this fixture.

| Group | Current conflicts | D6 conflicts | Newly introduced |
| --- | ---: | ---: | ---: |
| Default text and overrides | 224 | 112 | 0 |
| Native zoom | 84 | 28 | 0 |

The 168 cleared pairs were vertically stacked controls. The remaining
140 were super-compact minus and plus buttons. D6 left those centers
about 19.67–23.12px apart. Typography alone cannot guarantee adequate
spacing for adjacent symbols. Reset stayed clear of the slider. The
[original label review](slider-price-targets.md), shared-track failures
and [Firefox delivery evidence](slider-firefox-traces.md) remain separate.

## Narrow stacked comparison

**Keep inline as the default.** Stacking helped the most cramped labels
but made 1,617 of 1,890 icon buttons taller. The stacked layout also
failed 238 glyph containment checks. Both typography and layout trials
remain confined to the fixture.

At 320 CSS pixels the [extra stylesheet](../../../tools/cem-components/fixtures/action-stacked.css)
changes only the flex direction of buttons with a projected icon. The
leading star sits above its label. The Arabic RTL star and trailing
arrow follow their labels below. The existing gap now runs vertically.
Each of 315 conditions compares inline and stacked layouts with both
the original font and D6 on the same native buttons. The 252 default
and override conditions include mouse and emulated touch. The 63 native
zoom conditions cover both browsers at 200% page zoom and Firefox at
200% text-only zoom in the narrow frame.

### Wrapping and height

In normal density the 158px button leaves 94px for a stacked label.
“Download selected documents” still splits words, even at seven lines.
The table gives line count and button height in CSS pixels.

| Profile | Current inline | Current stacked | D6 inline | D6 stacked |
| --- | ---: | ---: | ---: | ---: |
| Chromium, doubled root | 6 / 138 | 3 / 173 | 21 / 854.2 | 7 / 396.7 |
| Firefox, doubled root | 11 / 235 | 3 / 179 | 21 / 854.4 | 7 / 396.8 |
| Firefox, native text-only zoom | 21 / 720 | 6 / 320 | 21 / 854.4 | 7 / 396.8 |

Across all three labels and all densities, 231 of 945 current-font
comparisons and 357 of 945 D6 comparisons used fewer lines. None used
more. Only 63 and 147 buttons respectively became shorter. Every button
with an icon grew taller at default text size and at native page zoom.

### Containment and interaction

All label and icon boxes stayed inside their buttons. The centers aligned
across the flex row or column within 0.01px. Glyph dimensions held within
0.01px, though Firefox sometimes gave the stacked icon host up to 3.83px
more width. The document stayed within the viewport.

The inner Unicode glyph has its own line box and a small upward
[optical offset](../src/components/cem-icon/cem-icon.xhtml). Under text
spacing the D6 super-compact star has a 24px line box in a 16px icon.
As the first item in a column it reaches 5px above the button.
The audit keeps the original 1px tolerance for both layouts.

| Stacked glyph rectangles beyond tolerance | Current | D6 |
| --- | ---: | ---: |
| Text spacing, compact | 14 | 14 |
| Text spacing, super-compact | 84 | 84 |
| Doubled root, super-compact | 0 | 28 |
| Firefox text-only zoom, super-compact | 7 | 7 |

The 84 inline cases with excess scroll width cleared. Stacked buttons
recorded 378 cases of excess scroll height (1–4px) with trailing icons.
These counts can overlap the glyph findings. Light super-compact samples
with text spacing showed complete stars and arrows in both engines.
The rectangle failures remain open. Those screenshots cover only a sample.

Stacking cleared 63 current-font spacing conflicts and introduced none
with either font. The super-compact minus/plus pair still failed in 70
narrow conditions per font in both layouts. These repeat a subset of
the earlier matrix. Reset stayed clear of the slider. All 180 Light
submit, edit and reset sequences passed. Each of 540 icon activations
produced one trusted click on the intended native button, using mouse or
emulated touch on the icon, or Space under native zoom. The 9,450 inline
button measurements matched the earlier narrow samples in width, line
count and height within 0.01px.

## Narrow demo insets

**The page-only change is the better candidate for a pilot.** It gave
the inline label 64px more room at doubled root size without introducing
target spacing conflicts. Reducing the demo's inner padding as well gave
another 32px but introduced 28 conflicts with the current font.

Both engines measured the same path through the gallery at a 32px root.
The [page](../playgrounds/cem-gallery-page.xhtml) takes 1.5rem of padding
per side from `--cem-dim-large`. The [demo](../../cem-demo-element/src/cem-demo-element.ts)
adds a 1px border and its demo slot takes 1rem of padding per side.
The form occupies the remaining width. Neither the form nor the action
host adds a further inset.

| Width in CSS pixels at 320px, doubled root | Original | Page only | Page and slot |
| --- | ---: | ---: | ---: |
| Page padding per side | 48 | 16 | 16 |
| Demo including borders | 224 | 288 | 288 |
| Demo inside borders | 222 | 286 | 286 |
| Slot padding per side | 32 | 32 | 16 |
| Form and full-width action | 158 | 222 | 254 |
| D6 trailing label lines, normal density | 21 | 8 | 6 |
| D6 button height in Firefox | 854.4 | 355.2 | 278.4 |

The [probe](../../../tools/cem-components/action-typography.mjs) sets only
`padding-inline` using [`--cem-dim-x-small`](../../cem-theme/src/lib/tokens/cem-dimension.md)
(0.5rem). This dimension keeps a gutter in all three densities. The first
override affects the gallery in the test page. The second additionally
targets the injected action demo slot. The original price example keeps
its own slot padding. Neither override changes the control tokens or sets
a breakpoint.

At a 16px root the forms measured 238, 270 and 286px. At native 200%
page zoom Chromium's 320px viewport left a 312.5px page, so those widths
were 230.5, 262.5 and 278.5px. The first audit assumed a 320px page.
The corrected audit checks the measured page against document width,
allows half a pixel for rounding and verifies every deduction from the
same page width across all three layouts.

### Inline results

All 315 narrow conditions from the stacked trial were measured again
with both fonts and the three inset settings. The 9,450 original button
measurements matched the earlier inline samples in width, height and line
count within 0.01px. All documents fit. Label, icon and glyph rectangles
passed containment. The original 238 stacked glyph failures remain open.

| Compared with the original insets | Page only | Page and slot |
| --- | ---: | ---: |
| Fewer lines with current font, out of 945 | 252 | 322 |
| Fewer lines with D6, out of 945 | 357 | 420 |
| Icon actions that grew taller, out of 1,890 | 0 | 0 |
| New target conflicts with current font / D6 | 0 / 0 | 28 / 0 |
| Positive scroll width differences, originally 84 | 14 | 14 |

The long label still splits words with D6. Under Firefox native text zoom
the current font went from 21 lines to six and five respectively. The 14
remaining scroll differences were 1px on the D6 trailing arrow in Firefox
super-compact with text spacing.

In Chromium super-compact with default text, the wider 286px form lets
“Save these settings for all of my future searches” fit on one line.
With the current font its height drops from 30px to 15px. An 8px gap
leaves only 23px between centers above and below it. Those two conflicts
repeat across seven profiles with mouse and emulated touch. Both inset
variants retain the 70 minus/plus conflicts per font and 63 other
current-font conflicts. Reset stayed clear of the slider.

All 810 Light icon activations and 270 submit, edit and reset sequences
passed. These checks cover the injected actions and the original price
form. Physical touch and pen remain separate.

**Next decision.** Consider a fixture-only pilot of the page inset on
the original slider gallery. Verify the header, links, focus and price
controls before choosing a breakpoint or changing shared gallery CSS.

## Reproduction

Use built playground dependencies, the [native zoom prerequisites](native-zoom-evaluation.md#reproduction)
and fresh output directories. The [headless runner](../../../tools/cem-components/action-typography-probes.mjs)
uses independent Firefox launches for mouse and touch. The report checks
evidence integrity and lists spacing conflicts and scroll excess even on
a successful audit.

```sh
base=dist/reports/action-type
node tools/cem-components/action-typography-probes.mjs "$base-03"
for mode in chromium-page firefox-page firefox-text; do
  node tools/cem-components/native-zoom-probes.mjs "$base-$mode-02" "$mode" cem-slider-gallery --action-typography || exit 1
done
node tools/cem-components/action-typography-report.mjs "$base-03" \
  "$base-chromium-page-02" "$base-firefox-page-02" "$base-firefox-text-02"
```

Local reports retain the first partial run `action-type-01`. The test
removed its spacing stylesheet but left its cleanup callback registered,
blocking the second width. The corrected runner clears both. Complete
evidence uses `action-type-02` and the three `action-type-<mode>-01`
directories. The previous Firefox Reset check reproduced its Light
measurements after sharing the narrow frame helper. The gallery already
had the working tree's text-scale opt-in. Physical touch, OS scaling and
assistive technologies remain outside the comparison.

For the narrow comparison use fresh directories and add `--stacked` to
each of the three commands above, including the report. The report writes
the full JSON before exiting 1 for the 238 glyph failures. Local evidence
uses `action-stack-01`, `action-stack-<mode>-01` and their process logs.
`action-stack-samples-01` retains the screenshots and intermediate audit
failures, including the initial assumption that spacing conflicts would
remain identical and an exact height comparison that caught 0.000016px
of Firefox rounding on an unrelated button.

For the inline inset trial use fresh directories and pass `--insets`
in place of `--stacked` to both collectors and the report. The report
checks geometry and activation and records spacing changes separately
under `pageOnly.byFont` and `reduced.byFont`. Local reports use
`action-inset-01`, `action-inset-<mode>-01` and their process logs.
`action-inset-samples-01` retains the width trace, screenshots, first
audit failure and corrected report.
