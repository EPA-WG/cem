# Why the price form Reset button stays short

The [price form](../playgrounds/cem-slider-gallery.html#forms) uses
[the canonical action](../src/components/cem-action/cem-action.xhtml).
Its visible label is text inside a native reset button. The browser sets
the button font. The CEM host inherits the page font, but the button
has its own font size and normal line height. Doubling the CSS root
changed the host and the adjacent checkbox label from 16px to 32px
while Reset stayed at 13.33px.

[Super-compact coupling](../../cem-theme/src/lib/tokens/cem-coupling.md)
and [control geometry](../../cem-theme/src/lib/tokens/cem-controls.md)
leave the minimum height, vertical padding and transparent border at zero.
The text line therefore determines button height. Normal and fine-pointer
compact Reset buttons grew from 48px to 96px and 28px to 56px respectively
under the root override. Their labels still used 13.33px. Those larger
boxes come from REM-based minima.

## Measurements

These are CSS pixels on the shared price form. The rightmost column
multiplies the measured height by the device pixel ratio. The headed
test displays started at a ratio of one.

| Browser and setting | Root | Reset font | Text width | Button height | Height in device pixels |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chromium, default | 16 | 13.33 | 34.83 | 15 | 15 |
| Chromium, CSS root 200% | 32 | 13.33 | 34.83 | 15 | 15 |
| Chromium, native page zoom 200% | 16 | 13.33 | 34.82 | 15.5 | 31 |
| Firefox, default | 16 | 13.33 | 37.25 | 17 | 17 |
| Firefox, CSS root 200% | 32 | 13.33 | 37.25 | 17 | 17 |
| Firefox, native text-only zoom 200% | 32 | 26.67 | 74.52 | 32 | 32 |
| Firefox, native page zoom 200% | 16 | 13.33 | 37.25 | 16 | 32 |

Every gallery observation matched the unstyled native Reset reference
in computed family, size, weight, line height and rendered text width
and height. Chromium reported Arial and Firefox reported Sans. Chromium's
matched rules attributed the font properties to its user-agent stylesheet.
The unstyled reference also had its own padding and border, so the
comparison uses the text metrics independently of the outer box.

The [D6 UI typography contract](../../cem-theme/src/lib/tokens/cem-voice-fonts-typography.md#62-ui-scannavigate)
includes button labels. The action has access to the 1rem UI size token
but does not apply that role to its button. This affects the label at
every density. The [previous spacing review](slider-price-targets.md)
made it especially visible in super-compact. No theme, declaration or
application sizing changed in this investigation.

## Verification and limits

The [native zoom harness](native-zoom-evaluation.md) calibrated Chromium
148.0.7778.96 and Firefox 150.0.2 on private X11 displays. Page zoom
doubled the pixel ratio and halved the CSS viewport. Firefox text-only
zoom preserved the viewport and doubled the computed text size. Each
CSS root override was removed before using browser shortcuts.

- Each mode recorded 168 top-level observations across seven color
  profiles, three densities, two window widths and four stages covering
  baseline, root override, native enlargement and restoration.
- At baseline Chromium exposed 1280px and 320px. Firefox exposed 1280px
  and 500px even when X11 requested 320px. Page zoom used 1280px and
  640px windows for 640px and 320px viewports. A separate 320px-wide
  gallery frame added 84 Firefox text-only observations. Its root-only
  override left the parent unchanged. Native text zoom enlarged both.
- All 588 observations fit the button and viewport. Each of the 196
  super-compact checks used End to edit the original pair to 75/75
  and Enter on Reset. A trusted reset restored 25/75, retained the
  native inputs and kept focus on Reset. Baseline font and button
  dimensions returned after zoom reset.

The gallery included the existing working-tree text-scale opt-in. The
runs do not test OS scaling, physical devices or other applications.
Chromium coverage uses page zoom. Text-only zoom here is Firefox evidence.
The original shared-track failures and incomplete Firefox traces remain
open. Deciding whether to apply UI typography to all actions requires
separate review of content-sized controls, icons, wrapping and spacing.

The [fixture-only D6 comparison](action-d6-comparison.md) records the
scaling benefit and remaining narrow-label and symbol-spacing problems.
The canonical action still uses the native font.

## Reproduction

With the [native prerequisites](native-zoom-evaluation.md#reproduction)
and built playground files available, use a fresh directory for each
mode. The [collector](../../../tools/cem-components/slider-reset-typography.mjs)
saves the unstyled control separately. The [offline audit](../../../tools/cem-components/slider-reset-report.mjs)
expects the full set of themes.

```sh
for mode in chromium-page firefox-page firefox-text; do
  d=dist/reports/slider-reset-$mode-04
  node tools/cem-components/native-zoom-probes.mjs "$d" "$mode" cem-slider-gallery --price-reset || exit 1
  node tools/cem-components/slider-reset-report.mjs "$d" > "$d/audit.json" || exit 1
done
```

Local evidence is in `dist/reports/slider-reset-*-03`. The initial
`-01` runs matched the final typography and heights. The `firefox-text-02`
frame check is separate. An initial audit incorrectly expected the child
CSS override to change the parent root. The corrected audit reads both
documents independently and reuses the same raw observations.
