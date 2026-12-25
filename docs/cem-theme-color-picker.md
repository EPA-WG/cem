# CEM theme color picker research

**[Open the interactive emotional star](assets/cem-theme-color-picker/emotional-star.html)**

Open the HTML file directly in a browser. Choose CEM, Casual, Formal,
Entertainment or [Distinct](assets/cem-theme-color-picker/emotional-star.html?palette=Distinct),
then select an emotion. Edit either endpoint with the swatch,
hex field or Oklch sliders. Choose a dot or state row to inspect its fill,
text and contrast. Switch between **Distance** and **Mix %** to see how
the same samples move. Pick two dots in
[**3D Oklab**](assets/cem-theme-color-picker/emotional-star.html#3d)
or [**3D RGB**](assets/cem-theme-color-picker/emotional-star.html#rgb)
and rotate the view to see how much distance the projection hides.
Use [**Optimize**](#optimizing-with-locked-colors) to lock selected colors,
compare Oklab and RGB searches side by side and apply either result.
Each palette keeps its edits until reload.
**Export CSS** saves the current palette as light-theme overrides.

The demo uses a snapshot of the branded light recipes described below.
Casual combines cream, mint and watermelon. Formal uses navy, brass and
muted lilac. Entertainment pairs electric blue with violet and lemon.
Distinct prioritizes the distance between the closest colors. These four
experimental palettes leave the published theme unchanged.

## Design recommendation

**Start with a seven-spoke star. Select a spoke to edit its colors. Pin any
two dots to compare them.** Each spoke can show the Oklab color distance
from a state to **both** of its endpoints. The gaps between spokes have no such
meaning. For comparisons across emotions, put the selected colors on a
shared scale.

This is a design study of the [D0 emotional palette](../packages/cem-theme/src/lib/tokens/cem-colors.md#5-emotional-palette).
The figures use CEM's branded light colors. **ΔEOK** is the distance
between two colors in Oklab. Larger numbers mean a larger estimated
perceptual difference. The trial colors below are experiments.

![Seven light-theme ranges on one scale. Comfort spans 0.831 and danger 0.188. The enlarged creativity spoke shows the large hover-to-active gap and the near coincidence of pending and the extreme.](assets/cem-theme-color-picker/emotional-star.svg)

Read from the inner circle outward. Each base has its own starting point.
On the star, squares mark the extreme, diamonds mark active and small
circles mark hover.
The right panel magnifies one spoke. The line bends only as far as the
measured colors take it. The highlighted purple band identifies the selection.

Three observations shape the design.

- **The same weight can have very different effects.** At 30% toward the
  extreme, the explicit action moves 0.174 from trust. The destructive
  action moves only 0.054 from danger. Giving every spoke the same length
  would hide that difference.
- **A vivid color can have a short spoke.** Danger has the highest base
  chroma of the seven and the shortest range. To explore why a theme feels
  dry, inspect chroma and the actual fill area alongside state separation.
- **A mark can have several names.** Editable and indeterminate share a
  fill. Preserve both labels. A false gap would imply a visible change.

Jump to [Distinct](#distinct), the [optimizer](#optimizing-with-locked-colors),
[color trials](#picking-a-livelier-color), [star geometry](#a-star-with-two-exact-distances-per-dot),
[wheels](#what-should-the-center-mean), [intermediate steps](#which-intermediate-points-belong-on-a-line),
[map comparison](#can-one-map-show-all-the-distances), [3D rotation](#rotation-zoom-and-the-missing-dimension)
or [alternative designs](#other-views-worth-trying).

## Distinct

[Open Distinct in 3D](assets/cem-theme-color-picker/emotional-star.html?palette=Distinct#3d).
The name describes the goal of telling emotions apart. **Contrast** already
names CEM theme modes, and **sparse** suggests fewer colors. Distinct keeps
all seven families and the same state recipes.

Select **Closest pairs** below the map to inspect the narrowest gaps.
Each button pins its two dots, turns them parallel to the screen and fits
the pair. Edits recalculate all four minima. Larger values mean more
separation in Oklab. The table shows ΔEOK for the unedited presets.

| Palette | Bases | Extremes | Same mix | Adjacent steps |
| --- | ---: | ---: | ---: | ---: |
| CEM | 0.0347 | 0.0705 | 0.0188 | 0.0101 |
| Casual | 0.0644 | 0.0530 | 0.0283 | 0.0130 |
| Formal | 0.0406 | 0.0576 | 0.0227 | 0.0123 |
| Entertainment | 0.0610 | 0.0588 | 0.0237 | 0.0129 |
| **Distinct** | **0.1981** | **0.1840** | **0.0496** | **0.0144** |

The search used two passes. Both kept the light palette in sRGB, with
white and black for Comfort, low chroma for Conservative, a green Calm,
blue Trust, yellow Enthusiasm, violet Creativity and red Danger. The
search kept CEM's paired inks, including yellow on the Danger extreme.
It required at least 4.6:1 for enabled text and 1.85:1 between pending
stripes, giving a small margin over the demo's 4.5:1 and 1.8:1 checks.

1. **Separate the endpoints.** A randomized search varied the RGB channels
   and favored the largest minimum gap across all 91 pairs of 14 endpoints.
   That includes every base against every extreme. It also rewarded larger
   minima within the 21 base pairs and 21 extreme pairs. This protects a
   close pair even when the average distance is large.
2. **Separate the variations.** Keep at least 0.198 ΔEOK between bases and
   0.184 between any endpoints. Within those limits, favor larger gaps
   between emotions at each matching mix (10, 20, 30, 75 and 95%, giving
   105 pairs) and between consecutive samples on each spoke (42 pairs,
   including both ends). The search also checked differing weights, stripes
   and disabled fills. The last two use separate recipes and stay outside
   the mix and step counts. Editable and indeterminate share one sample.

| Emotion | Base | Extreme |
| --- | --- | --- |
| Comfort | `#ffffff` | `#000000` |
| Calm | `#56d26c` | `#006f08` |
| Trust | `#00c0fd` | `#000085` |
| Enthusiasm | `#ffea00` | `#3b3500` |
| Creativity | `#ffaaff` | `#6021a2` |
| Danger | `#eb0300` | `#7b003b` |
| Conservative | `#bb9b8b` | `#120d23` |

The widest improvement is between the closest bases. The closest pair
changes from Comfort and Conservative to Creativity and Conservative.
The tightest step remains Danger at 95% and 100%. Only five percentage
points of the recipe separate those two fills. This is a search result,
with no proof of a global maximum. Check real controls and color vision
differences separately before adopting the palette.

## Optimizing with locked colors

1. Choose any palette and select **Optimize**. Choose
   [**Oklab**](assets/cem-theme-color-picker/emotional-star.html?optimize=oklab)
   for approximate perceptual separation or
   [**RGB**](assets/cem-theme-color-picker/emotional-star.html?optimize=rgb)
   for separation in encoded sRGB channels. The current gaps follow this choice.
2. Lock any bases or extremes you want to keep, individually or by column.
   Each palette remembers its locks until reload. You can still edit colors
   by hand.
3. Select **Run search**. Both searches start from the same draft and locks.
   The selected space runs first. Compare the two results side by side.
   Each row shows the base, five intermediate mixes and the extreme. A lock
   beside a hex code identifies a fixed endpoint.
4. Select either column of swatches or use the radio buttons to switch
   results without rerunning the search. **Search again** considers both
   previous results as extra starting points. **Edit locks** returns to the
   inputs and discards the previews.
5. **Apply Oklab** or **Apply RGB** updates the map, controls, states and CSS
   export together. **Undo** restores the previous draft until the next edit,
   reset or optimization. Closing the dialog leaves the draft untouched.

### Reading the comparison

The **Current**, **Oklab** and **RGB** columns show the draft and both
proposals. Read across a row to compare their smallest gaps. Bold marks
the larger of the two proposed values. Both distance sections measure the
same sRGB fills before display rounding.

| Measure | What a larger value means |
| --- | --- |
| Oklab distance (ΔEOK) | The closest pair has greater estimated visual separation, combining lightness and the two opponent color axes. |
| RGB distance | The closest pair is farther apart in the RGB cube. Each encoded channel runs from 0 to 1. The black-to-white diagonal is √3. |

Each distance is the Euclidean length in its own three coordinates.
Compare values within one space. A large RGB gap can still look small.
The closest pair can also change between spaces. The final two rows show
the weakest text and stripe contrast ratios in each palette.

### Search priorities

The first pass seeks the largest minimum distance in the chosen space
among the 91 endpoint pairs, including bases against extremes. It skips
pairs where both colors are locked. For example, one free endpoint must
still separate from all 13 fixed colors. A short gap between two fixed
colors cannot decide the search. **Closest pairs** below the map always
counts the entire palette, so its numbers can differ from the preview.

The second pass keeps that endpoint minimum and tries to increase the
minimum distances for **Same mix** (different emotions at the same
intermediate percentage) and **Adjacent steps** (neighbors on one spoke).
It accepts no reduction in either minimum during this pass. The first
pass can trade a smaller variation gap for better endpoint separation.
When minima tie, the search favors fewer close pairs. Each intermediate
color depends on both endpoints, so it can move if either is unlocked.

Both searches use the same random seed, preset starting points and budget
for small and large changes to sRGB channels. Each accepts changes using
its own distances. If only one search finds a passing palette, the other
gets another attempt starting from it. New proposals keep Comfort and
Conservative near neutral and use hue ranges for the other emotions.
The search runs locally and can find different local optima on each run.
The selected 3D view and camera angle have no effect on the objective.

**Contrast is a hard constraint.** The search tries to repair existing
failures first. It rechecks the final six-digit colors using the original
sRGB state weights and paired text. Each enabled sample, both endpoints,
the exploratory mixes and the full pending gradient must reach 4.5:1.
Stripe separation must exceed 1.8:1. Disabled text is informational.
Comfort supplies text colors to other families, so changing either end
requires checking the entire palette. If no candidate passes, the dialog
identifies a failing state and leaves **Apply palette** disabled. For
example, locking both original CEM Calm colors holds its 75% mix below
4.5:1 even against white.

## Picking a livelier color

Select **Creativity → Base**. Keep the original visible and open a
lightness–chroma plane at the base hue. Move horizontally to try more
chroma at the same lightness, vertically to adjust lightness, or turn the
hue control to select another plane. Draw the boundary of the target color
gamut. A click inside that boundary specifies one color unambiguously.
The star alone cannot do that.

Here are two independent edits to the same primary action. Each changes
one coordinate of one endpoint. All mixes and text partners stay as written
in [D0 §7.2.2](../packages/cem-theme/src/lib/tokens/cem-colors.md#722-state-formulas-normative).

![The current, higher-chroma and lighter-extreme versions of the primary action. The lighter extreme keeps active contrast at 4.91 to 1 but lowers stripe text contrast to 3.92 to 1.](assets/cem-theme-color-picker/primary-trials.svg)

| Light primary trial | Base | Extreme | Hover | Active text | Stripe text | Pending vs stripe |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Current | `#e1bee7` | `#6a1b9a` | `#bd8dd0` | 5.87:1 | 4.57:1 | 1.84:1 |
| Multiply base chroma by 1.5 | ≈ `#ebb6f4` | unchanged | `#c488d9` | 5.83:1 | 4.56:1 | 1.84:1 |
| Add 0.05 to extreme lightness | unchanged | ≈ `#792eaa` | `#c293d5` | 4.91:1 | **3.92:1** | **1.73:1** |

The first edit holds lightness at 0.8444 and hue at 321.36°. Chroma rises
from 0.0676 to 0.1014, yet the endpoint distance **shrinks** from 0.4423
to 0.4346. This is the more promising trial for a richer primary fill.
The second edit looks plausible in isolation. It fails the D0 pending
requirements of at least 4.5:1 text contrast throughout the gradient and
more than 1.8:1 between stripes. An editor that checked only default and
active would miss both failures.

The ratios use unrounded sRGB values and the paired text colors
`#001010` and `#f1fefe`. The light primary stripe mixes 88% active
with 12% white. Hex labels approximate the samples for display. These are
endpoint checks. A full gradient, theme and usability audit remains open.
See the
[WCAG luminance definition](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance)
and [contrast thresholds](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

## What a distance means

Use **Oklch for editing**, **Oklab for measuring** and **the declared CSS
space for each recipe**. Oklch and Oklab describe the same color. In
Oklab, `L` is lightness on a 0–1 scale for this study, while `a` and
`b` are signed color axes. In Oklch, `C` is chroma, the distance from
the neutral axis, and `h` is the hue angle.

```text
z = a + i b = C exp(i h)              h in radians
ΔEOK(P,Q)² = (L₁ − L₂)² + |z₁ − z₂|²
           = (L₁ − L₂)² + (C₁ − C₂)² + 4 C₁ C₂ sin²((h₁ − h₂)/2)
```

The complex number is useful. It handles the seam at 359° and 1° and
makes a hue change count less near gray. Taking the Euclidean distance of
raw `(L,C,h)` coordinates would do neither. At zero chroma hue is undefined.
Keep a last chosen hue for editing and give neutral points a labeled place
when the chart needs an angle.

ΔEOK is an approximation to perceived difference under similar viewing
conditions. It cannot predict preference, the emotion someone will feel,
or the readability of text. The calculations use the unscaled definition in
[CSS Color 4 §20.3](https://www.w3.org/TR/2026/CRD-css-color-4-20261217/#color-difference-OK)
and [Ottosson's sRGB conversion matrices](https://bottosson.github.io/posts/oklab/).
Sections 20.4–20.5 of the CSS draft discuss greater weight for colorfulness. A
useful sensitivity test is to repeat the geometry with `(L,2a,2b)`
and label it ΔEOK2. Creativity then spans 0.4927 and conservative 0.7338.
Keep the scale and metric visible when comparing plots.

### A star with two exact distances per dot

For one family let `A` be its base, `B` its extreme and `P` any resolved
sample, all in Oklab. Imagine looking down the line through A and B.
Rotate each sample around that line until all the samples lie on the same
side of a sheet of paper. Neither endpoint moves during this rotation.

```text
D = ‖B − A‖                          length of the spoke
e = (B − A) / D                      unit vector toward B
x = (P − A) · e                      position along that line
r = ‖(P − A) − x e‖                  distance away from the line

A ↦ (0,0)       P ↦ (x,r)       B ↦ (D,0)
screen = center + exp(i θ) × [innerRadius + scale × (x + i r)]
```

Use one scale in both directions on all seven spokes. Assign a fixed
angle `θ` to each emotion. The last line rotates and translates a local
plot without changing its shape. By Pythagoras, the two screen distances
divided by scale are `√(x²+r²)` and `√((D−x)²+r²)`. They equal the original
distances to A and B. A point can extend beyond either end, so leave
`x` unclamped. If the anchors coincide, show one mark with both names and
measure from that single anchor.

For primary hover the local coordinates are `(0.13740, 0.00559)`.
Distances to the base and extreme are 0.13751 and 0.30497. At 400 pixels
per ΔEOK the bend is only 2.2 pixels. A dramatic decorative Bézier would
change the measurement. A sampled path or a curve fitted within a small
screen tolerance keeps the real shape.

**What gets lost** is the direction around the line. Two intermediate
colors on opposite sides can land on top of each other. For the current
light and dark sRGB paths the effect is small. Across seven sample
positions per family the largest within-family pair error was below
0.00002. That result says nothing about future palettes or other families.
Always compute a selected pair's number directly from the original colors.

To compare any two emotions, put their chosen colors at A and B in one
shared plot. Every other point now has exact distances to those two pins.
This also works with a surface and its text as pins, though the contrast
ratio still needs a separate calculation.

## What should the center mean?

![Two hue wheels using the same endpoints. Lightness puts comfort and calm on overlapping arcs. With creativity at the center, trust is the closest other endpoint at 0.090.](assets/cem-theme-color-picker/color-wheels.svg)

| Center and angle | Radius | What the user can read |
| --- | --- | --- |
| Lightest center, angle = hue | `1 − L` | Lightness order. The lightest colors sit inside. Chroma disappears from position. |
| White center, angle = hue | `√((1−L)²+C²)` | Exact difference from ideal white. Two equally light colors can have different radii. |
| Selected dot at center, angle = hue | `ΔEOK(P, selection)` | Exact distance to the selection. Use it to find the closest competing role. |
| Neutral axis at center, angle = hue | `C` | The familiar `a,b` plane. It measures every pair exactly at one fixed lightness. |

The first wheel follows the bright-center idea. Comfort and calm share
almost the same cyan direction. Dark and pale gray can spin around the
wheel after a tiny hue edit. For browsing by emotion the star's fixed
angles are steadier. For choosing by hue, let the user switch to the
wheel. Label the radius explicitly in each view. The two drawings use
different units, so read each against its own labeled rings.

## Which intermediate points belong on a line?

![Three sets of dots on the same comfort path. Quarter steps by Oklab path length occur at 28.4, 54.9 and 79.2 percent extreme, while action weights use 10, 20, 30, 75 and 95 percent.](assets/cem-theme-color-picker/spacing.svg)

For opaque branded endpoints let `t` be the **extreme's** weight.
[D0 writes the base weight](../packages/cem-theme/src/lib/tokens/cem-colors.md#cem-action-state-color),
so 70% base means `t = 0.30`. Evaluate the recipe in encoded sRGB, then
convert the result to Oklab. Primary hover gives
`rgb(189.3 141.1 207.9)`, approximately `#bd8dd0`. Mixing the two Oklab
coordinates directly at 30% would give approximately `#bb90d1`. That
would show a different color in the picker.

| Marks on the light primary path | Extreme weight | Fill ≈ | ΔEOK from previous mark | Text partner |
| --- | ---: | --- | ---: | --- |
| Default / base | 0% | `#e1bee7` | — | `-text` |
| Editable and indeterminate | 10% | `#d5aedf` | 0.0456 | `-text` |
| Readonly | 20% | `#c99dd8` | 0.0459 | `-text` |
| Hover | 30% | `#bd8dd0` | 0.0461 | `-text` |
| Active | 75% | `#8844ad` | 0.2046 | `-text-x` |
| Pending fill | 95% | `#70239e` | 0.0823 | `-text-x` |
| Extreme anchor | 100% | `#6a1b9a` | 0.0187 | `-text-x` |

The order follows recipe weights. Users can enter states in a different order.
Use solid marks for actual states. Offer hollow marks for exploratory
samples with either of two spacing rules.

1. **Equal weights** divide `t` evenly. This answers what the formula
   produces at regular percentages.
2. **Equal path lengths** sample the resolved recipe densely, accumulate
   the ΔEOK of successive samples, then invert that cumulative sum at
   equal fractions. The comfort midpoint is near 54.9% extreme. On a
   curve this equalizes distance traveled. Straight gaps between successive
   dots can still differ. Show their values if those gaps are the goal.

For a speculative curved palette, place a control point `Q` in the
editable plane. Evaluate the quadratic Bézier
`(1−t)²A + 2t(1−t)Q + t²B` **in color space**, check the gamut, then
resample the resulting colors. Pulling Q away from gray can preserve
chroma through the middle. Pulling it too far can leave the display
gamut. Keep this experiment separate from D0. A display-only curve drawn
after projection cannot define the missing color coordinate.

The [Google Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance)
color guide favors existing tokens and suggests Oklab for new mixes.
[CEM's interpolation decision](../CLAUDE.md#modern-web-guidance-applicability)
preserves each existing recipe and its paired ink. [CSS Color 5 §3](https://www.w3.org/TR/css-color-5/#color-mix)
explains how the specified interpolation space, percentages and alpha
affect the result.

## Can one map show all the distances?

Four colors that form a tetrahedron with nonzero volume cannot keep all
six edge lengths when flattened. Three determine a triangle. The fourth
needs height above it to satisfy the three remaining lengths. The CEM
endpoints span all three dimensions, so a global chart must make a trade.

### What the light palette actually loses

These are the [branded values](../packages/cem-theme/src/lib/tokens/cem-colors.md#44-branded-color-tokens)
resolved through the emotional mappings. The last column is the distance
that survives when looking straight down the lightness axis.

| Emotion | Action use | Base | Extreme | Full ΔEOK | In the a,b plane |
| --- | --- | --- | --- | ---: | ---: |
| Comfort | Contextual feedback | `#f1fefe` | `#001010` | 0.8308 | 0.0131 |
| Calm | Secondary emphasis | `#00fbfb` | `#006a6a` | 0.4260 | 0.0717 |
| Trust | Explicit | `#d7e3ff` | `#002f65` | 0.6067 | 0.0672 |
| Enthusiasm | Alternate | `#ffe082` | `#502400` | 0.6013 | 0.0747 |
| Creativity | Primary | `#e1bee7` | `#6a1b9a` | 0.4423 | 0.1253 |
| Danger | Destructive | `#ba1a1a` | `#690005` | 0.1880 | 0.0591 |
| Conservative | Disabled anchor | `#f1f1eb` | `#1a1c18` | 0.7337 | 0.0031 |

Conservative loses **99.6%** of its endpoint separation. At 480 pixels
per unit, its two marks sit about 1.5 pixels apart instead of 352.
This hue–chroma view hides precisely the variation a designer might
want to inspect.

![Four projections at the same scale. The hue plane collapses the long neutral ranges. Lightness and chroma recover their lengths. PCA and metric MDS better preserve the set of nearest colors.](assets/cem-theme-color-picker/projection-comparison.svg)

Dashed lines identify endpoint pairs. Only the endpoints enter this
experiment. There are 14 points, hence 91 unordered comparisons. Error
is the root of the sum of squared distance errors divided by the root
of the sum of squared original distances. Nearest counts the endpoints
whose closest other color remains the same.

| Flat map | Overall error | Nearest retained | Largest absolute error | Pair with that error |
| --- | ---: | ---: | ---: | --- |
| Hue and chroma (`a,b`) | 77.47% | 3/14 | 0.818 | Comfort base and extreme |
| Lightness and chroma (`L,C`) | 12.13% | 6/14 | 0.189 | Trust and danger extremes |
| Lightness and one signed axis (`L,a`) | 8.72% | 7/14 | 0.159 | Creativity extreme and danger base |
| Principal component analysis (PCA) | 6.93% | 12/14 | 0.136 | Enthusiasm and creativity extremes |
| Metric multidimensional scaling (MDS) | 5.00% | 12/14 | 0.105 | Calm and creativity extremes |

**The best average still gives a wrong answer to a practical question.**
Which extreme is closest to calm's extreme? The MDS plot suggests
creativity. In three dimensions trust is closer, 0.1894 compared with
0.2406. A nearest-color command should search the original coordinates.
Large differences dominate the error score. Check small steps separately.

PCA finds a plane of high variance and preserves a meaningful camera
orientation. Metric MDS moves points individually to reduce pairwise
distance errors. It can shorten or lengthen a gap. Both can move
unrelated marks when the palette changes. Freeze the PCA axes during an
edit and offer an explicit refit. Reserve MDS for comparing snapshots.
See the [MDS objectives and relationship to PCA](https://scikit-learn.org/stable/modules/manifold.html#multidimensional-scaling).

### Rotation, zoom and the missing dimension

![The creativity pair in a tilted Oklab view. Starting in the hue plane, the visible distance grows from 0.125 to 0.346 after a 35 degree tilt, then to 0.442 when fully aligned.](assets/cem-theme-color-picker/camera-tilt.svg)

Start looking down the lightness axis at the creativity pair. The angles
in the figure measure camera tilt **from that starting view** toward a
view that shows the full gap. The colors stay fixed. The drawing on the
left shows their separation from the side, with the base held still.

The [3D demo](assets/cem-theme-color-picker/emotional-star.html#3d)
uses an orthographic camera. Let `n` be
the unit direction into the screen, `v = P − Q`, and `s` the pixel scale.

```text
actual       = ‖v‖
projected    = √(‖v‖² − (v · n)²)
screen gap   = s × projected
lost         = actual − projected
loss %       = 100 × lost / actual      when actual > 0
```

The depth component `|v · n|` is a leg of a right triangle. The loss is
the difference in length between the hypotenuse and the visible leg.
Only the screen gap uses pixels. The three distance readouts use ΔEOK,
calculated from the fills before rounding to the displayed hex values.

Moving the whole view sideways changes no gaps. Rotating the page in
its own plane also preserves them. Tilting a pair 60° out of the screen
halves its apparent length. Pointing it at the viewer collapses it. Zoom
multiplies all visible lengths equally and cannot recover hidden depth.
Perspective adds a second distortion because the scale varies with depth.

Try the CEM Creativity endpoints in three orientations.

| View | Actual ΔEOK | Projected ΔEOK | Lost ΔEOK | Loss |
| --- | ---: | ---: | ---: | ---: |
| Full distance | 0.4423 | 0.4423 | 0.0000 | 0.0% |
| a,b plane | 0.4423 | 0.1253 | 0.3170 | 71.7% |
| End-on | 0.4423 | 0.0000 | 0.4423 | 100.0% |

The purple part of the bar shows the visible fraction. In **End-on**,
the two colors share a screen position, so a split marker shows both.
If the actual colors coincide, the demo shows **Same color** and omits
the percentage.

- Click dots or action rows to set A and B in turn. The lists let you
  reach all 59 samples, including overlapping dots. The pins follow their
  chosen states through endpoint edits and palette changes.
- Drag or use the arrows to rotate. Scroll, pinch or use **+** and **−**
  to zoom. Hold Shift while dragging or using the arrow keys to pan.
- Choose **Fit pair** to rotate around the midpoint of a close pair.
  **Reset view** or the Home key restores the original camera.

### Comparing the same pair in RGB

Switch to [**3D RGB**](assets/cem-theme-color-picker/emotional-star.html#rgb).
Pins A and B keep the same samples. The camera resets for the cube. Its
three colored edges leave the black corner along red, green and blue.
Each encoded sRGB channel runs from 0 to 1, so the black-to-white
diagonal has length `√3`. The sRGB mixes now lie on straight segments.

The distance and projection readouts use Euclidean RGB units. The separate
ΔEOK value gives the perceptual estimate for the same colors. For example,
the CEM Creativity endpoints are 0.8471 RGB units apart. The **R,G plane**
hides blue, leaving 0.7914 visible and losing 6.6%. The Oklab **a,b plane**
hides lightness and loses 71.7% for this pair. Each percentage describes
its own plane and coordinate system. Neither measures text contrast.

## Other views worth trying

| Presentation | How it works on screen | Best question and main limitation |
| --- | --- | --- |
| Three linked shadows | Place `L,a`, `L,b` and `a,b` side by side with one scale. Highlight the same pair in each. | Which coordinate is hiding a difference? The sum of the three squared gaps equals twice the squared ΔEOK. The user must follow three panels. |
| Sliced color solid | Stack actual gamut cross-sections at successive lightness levels. Slide a plane through them or reveal just one slice. | How much more vivid can this light color become? A single slice hides the rest of the ramp. |
| Rotating complex plane | Plot `(L, Re(z exp(−iφ)))`. Turn `φ` like a dial, retaining lightness while choosing a color direction. | Which pair is obscured? Set `φ = arg(z₁−z₂)` to recover its full gap. Any angle works for equal `z`. Other hues can coincide. |
| Unrolled strip | Cut a hue cylinder in an empty sector. Place hue along the strip, lightness vertically and chroma in a separate trace. Repeat the first sector at the far edge. | Does a family change hue as it darkens? Near gray the angle is unstable and the seam has to move. |
| Spiral | Use `C exp(i(h + kL))` to twist the hue plane as lightness changes. Let the viewer vary `k` or unwind it to zero. | Where do paths cross? The twist creates false hue shifts and leaves neutrals at the center. Use for exploration only. |
| Chain of triangles | Fix one comparison color at the origin. For each successive state, intersect circles set by its distance to the origin and to its predecessor. Choose the side continuously. | Can every adjacent step and every distance to one reference be exact? Yes. The chain can fold over itself and other gaps can be wrong. |
| Distance matrix | Give each pair a cell with the number and a proportional bar. Keep semantic order or sort one row by distance. | Which two states are almost identical? All values survive. There is no continuous surface to pick from. |

The triangle chain is particularly useful if **adjacent** gaps matter
more than distances to the extreme. The star and chain make different
guarantees. A compact interface could offer the star, a selected
family's strip of measured steps and the rotating plane, leaving the
other views as experiments.

## From a research plot to a usable picker

1. **Choose the context.** Show the active theme root, mode, surface
   and any inherited override. Keep the [existing editor's token, value
   and rule path](../packages/cem-theme/src/lib/theme-editor/theme-editor.html)
   next to the resolved fill and ink. Preserve precision and alpha. The
   editor's one-pixel hex conversion drops both and is unsuitable as the
   input to distance calculations.
2. **Select an endpoint or a state.** An endpoint opens its Oklch slice.
   A state opens its derivation and the two source controls. Offer a
   temporary weight for sampling. Dragging a derived point along the path
   can report the closest sample and its weight. A free drag off that path
   is ambiguous. Keep experiments separate from token edits.
3. **Preview a change in context.** Show the old and new primary actions
   at their actual size, on comfort and on the selected surface. Recompute
   all affected states, their ink, the nearest competing emotion, and the
   pending gradient. Show the requested and mapped colors if the target
   gamut changes them. Measure again after mapping. [OKLCH Color Picker](https://oklch.com/)
   illustrates gamut controls and a rotatable solid. [CSS Color 4 §14](https://www.w3.org/TR/css-color-4/#gamut-mapping)
   describes why conversion to a display gamut needs separate treatment.
4. **Keep selection accessible.** Provide a labeled table with the same
   choices, numeric inputs, tap controls for rotation and zoom, and visible
   keyboard focus. Merge coincident marks and list every role. Move labels
   with leader lines while leaving dots in place. Use shapes and text in
   forced colors, keep selection independent of hue and honor reduced
   motion. See WCAG on [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html),
   [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
   and [alternatives to dragging](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html).

### Cases that change the picture

- **Branches.** For filled actions, disabled mixes 30% of the base with
  70% conservative extreme and uses conservative extreme text. Draw it as
  a branch. Light primary disabled is about `#564d56`. Pending needs its
  second stripe. Focus, selection and target have independent outlines.
  Calm and conservative have no direct [action intent](../packages/cem-theme/src/lib/tokens/cem-colors.md#71-action-intent-mapping-reference).
- **Transparency.** Contextual default and disabled have no fill. Disabled
  text has 38% opacity. Show the actual underlying surface and composite
  before measuring. With an unknown backdrop report the missing context.
- **Modes.** Six pairs reverse in dark mode. Enthusiasm instead runs from
  `#723600` to `#f0f070`, spanning 0.5402. Apply the projector overrides
  independently. In contrast modes, allow action fills to coincide and
  show the contours. Resolve native system colors on the host. Forced
  colors take precedence. See [D0 §6](../packages/cem-theme/src/lib/tokens/cem-colors.md#6-theme-modes),
  [contrast themes](../packages/cem-theme/src/lib/tokens/cem-colors.md#75-contrast-themes-collapse-fills-keep-semantics)
  and [forced colors](../packages/cem-theme/src/lib/tokens/cem-colors.md#92-forced-colors).
- **Acceptance.** Keep the [D0 contrast and redundancy checks](../packages/cem-theme/src/lib/tokens/cem-colors.md#11-accessibility-and-qa)
  independent of distance. In particular, check paired normal text at
  4.5:1, relevant graphics and focus at 3:1, the projector's stronger
  text targets, and non-color cues. Inspect color-vision simulations and
  real controls. No universal ΔE cutoff establishes accessibility.

## Reproducing the figures

The numbers are calculations from the current source tables, without a
browser or monitor measurement.

1. Resolve `cem-color-hue-variant` and `cem-palette-emotion-shift` in
   [cem-colors.md](../packages/cem-theme/src/lib/tokens/cem-colors.md).
   Order the families as in the endpoint table, base then extreme. For
   the opaque ramps interpolate each encoded channel as
   `(1−t) × base + t × extreme`. Use the Oklab author's 2021 matrices
   after sRGB decoding. Round only the labels and rendered swatches.
2. For the star, check both anchor distances at `t = j/1000` for
   `j = 0…1000` on all 14 light and dark paths. The absolute discrepancies
   were below `10⁻¹⁰` before pixel rounding. For the within-family error
   compare all 21 pairs on each path at `t = 0, .10, .20, .30, .75, .95, 1`.
   These include exploratory samples on families without an action.
   The spacing figure uses 10,000 equal intervals and linear inversion
   between neighboring cumulative lengths.
3. For the shared plots, center the 14 light endpoints. Project onto
   the two largest covariance eigenvectors for PCA, without standardizing
   axes. For metric MDS initialize `y` with those PCA positions and make
   1,000 simultaneous updates as below. This is one reproducible fit,
   with no claim of a global optimum. The data have no coincident starting
   points. Use the same distance units throughout.

```text
d[i,j] = ΔEOK(original[i], original[j])
next[i] = sum over j ≠ i of (d[i,j] × (y[i] − y[j]) / ‖y[i] − y[j]‖) / 14
error = √(Σᵢ<ⱼ (‖y[i] − y[j]‖ − d[i,j])² / Σᵢ<ⱼ d[i,j]²)
```

The next useful evaluation is to give designers three tasks on actual
controls. Ask them to find the shortest emotional range, identify the
nearest color to calm's extreme and make primary more vivid without
breaking pending contrast. Compare mistakes with the current swatch
matrix. The first two have measurable answers. The third also needs a
human judgment about whether the result feels better.
