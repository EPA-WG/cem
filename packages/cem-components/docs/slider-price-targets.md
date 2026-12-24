# Price form checkbox and neighboring targets

The [original price form](../playgrounds/cem-slider-gallery.html#forms)
has one native checkbox inside the **Use separate tracks** label.
The label activated the checkbox in both layouts at both widths. Its
smallest measured height was about 19.2 CSS px. The nearest slider row
was always more than 31 CSS px away. No demo spacing change is indicated.

## Results per delivery

The repository page and the installed pilot produced matching summaries.
Each covered 504 profiles in Chromium 148.0.7778.96 and Firefox 150.0.2.
The matrix crosses mouse and emulated touch, 320px and 1280px widths,
three densities, seven color profiles and three text settings. Color
profiles include Light, Dark, both contrast themes, Projector and Native
under each OS scheme. Text settings were default, the existing text-spacing
override and a separate 200% root font override. Each profile starts on
one track and returns there after switching to two.

| Density and input | Default label height | Text spacing | Doubled root at 1280px | Smallest gap to a slider row |
| --- | ---: | ---: | ---: | ---: |
| Normal, either | 48 | 48 | 96 | 39.19 |
| Compact, mouse | 24 | 24 | 48 | 31.19 |
| Compact, emulated touch | 48 | 48 | 96 | 39.19 |
| Super-compact, either | 19.19–19.20 | 24 | 38.39–38.40 | 32.09 |

All dimensions are CSS pixels. At 320px with doubled root text, the
label wrapped onto three lines in all 168 layout observations. It was
about 115.2px high. At other settings it used one line. The document
fit each viewport. The 112 observations below 24px were all super-compact
at default text, where CEM deliberately sets the coupling minimum to zero.

- **Hit tests.** All 381,108 sampled points hit the label, its text or
  the checkbox. The grid starts 1px inside each edge, includes all four
  inset corners and uses intervals of at most 6px. Sampling cannot prove
  the result at every subpixel.
- **Activation.** Each of 504 presses on the last line of text selected
  split tracks. Each of 504 presses between the native checkbox and the
  text returned to shared. In all 126 Chromium emulated touch gap tests,
  the geometric hit was the label and the trusted pointer events arrived
  on its checkbox. The other 378 gap presses reached the label. Every
  activation delivered one trusted checkbox input and change, kept both
  native price inputs attached and produced form entries for minimum 25 and maximum
  75. The [pilot](slider-playgrounds.md#original-price-form-pilot) covers
  switching with edited prices separately.

## Spacing review

The [W3C target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
describes a 24px diameter circle centered on each undersized target.
The [audit](../../../tools/cem-components/slider-price-targets-report.mjs)
uses the associated label as the checkbox target. It checks circle-to-area
clearance and, for two undersized neighbors, circle-to-circle clearance.
It uses vertical separation alone for the stacked controls. Treating the
full width of a range row as possible thumb positions gives a conservative
bound even when the thumb moves. Only the native thumb accepts presses on
that row. The floating price text is separate from its target.

The minimum circle margin between the label and a slider row was 27.69px.
The nearest other control above the label was over 384px away. Split rows
had at least 31.19px between them. The tightest pair was the lower thumb
and **Reset** in super-compact. With a 20px thumb, 8px gap and 15px Reset
button, vertically aligned centers are 25.5px apart, leaving 1.5px after
the two radii. Firefox measured a 17px button. These button heights also
appeared at doubled root text, where the thumb grew to 40px. The
[Reset typography investigation](slider-reset-typography.md) traces
this to the native button font and checks browser zoom separately.

The [224 original shared-track failures](slider-adjacency.md) and
[incomplete Firefox traces](slider-firefox-traces.md) remain open.
Overlapping shared input boxes cannot show which thumb receives a drag.
This review establishes no equivalent-control exception or general
accessibility conclusion. Physical touch and pen dragging, OS text
scaling and spoken feedback remain separate.

## Reproduction

Use fresh output directories under `dist/reports`. The optional second
argument points to an existing packaged run with an `installed` tree.
The recorded `slider-target-source-01` and `slider-target-package-01`
runs used the working tree's text-scale opt-in and the original pilot's
five archives. All 2,223 installed files matched the saved archives.

```sh
src=dist/reports/slider-target-source-02
pkg=dist/reports/slider-target-package-02
node tools/cem-components/slider-price-targets.mjs "$src"
node tools/cem-components/slider-price-targets-report.mjs "$src" source > "$src/audit.json"
node tools/cem-components/slider-price-targets.mjs "$pkg" dist/reports/slider-price-package-03
node tools/cem-components/slider-price-targets-report.mjs "$pkg" package > "$pkg/audit.json"
```

The [collector](../../../tools/cem-components/slider-price-targets.mjs)
keeps separate concurrent Firefox launches and saves raw observations
before reporting a failed activation. Offline checks rejected a missing
profile, an off-label hit, an untrusted press, a wrong checked state,
a missing layout and a reduced Reset gap in disposable copies.
