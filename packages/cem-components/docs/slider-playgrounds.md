# Split slider playground and package review

The [property page](../playgrounds/cem-slider.html) starts with a single
input and no layout attribute. Choose **range** and then **split** to edit
the two visible captions with **label** and **end-label**. Choosing **absent**
removes the attribute. The default remains one shared track.

The [gallery](../playgrounds/cem-slider-gallery.html) keeps the original
price form, puts a split pair alongside the existing examples in each fixed
theme and adds a [separate resettable form](../playgrounds/cem-slider-gallery.html#split-form).
The [French example](../playgrounds/cem-slider-gallery.html#captions)
compares explicit shared and split layouts without discrete values.

## Original price form pilot

In [Native form and reset](../playgrounds/cem-slider-gallery.html#forms),
select **Use separate tracks** to move either price when the thumbs overlap.
Clear it to return to the shared track. Both actions keep the current prices.
**Reset** restores 25 and 75 and leaves the current layout in place.

The gallery binds the native checkbox change to a local slice. Only the
layout attribute and demo spacing depend on it. The checkbox sits outside
the form. The same two range inputs own the minimum and maximum throughout.
The shared default omits `layout`. The independent split example remains
available for comparison. No application opts into the switch automatically.

At 320px in super-compact density, floating shared values initially
overlapped the checkbox label by about 14px. The demo now reserves the
data font size times its unitless line height, plus the related gap.
Split tracks already have caption rows, so they need no extra padding.

The [page checks](../../../tools/cem-components/slider-page-checks.mjs)
edit both inputs to 100, return to the checkbox with Shift+Tab, press
Space and Tab back to minimum. ArrowLeft opens the interval to 95/100.
Clicking the label restores one track and keeps those values. Switching
back and resetting checks native defaults, input identity, form ownership
and the two submitted entries.

The runner's `--price-switch` mode activates the original checkbox by
mouse or emulated tap at 100/100. It runs the five split states on that
form, then returns to shared at 0/0. The audit checks both transitions
separately from the slider trials. It requires trusted checkbox events,
no range edits during each switch, unchanged entries, the correct track
count, positive label clearance and no horizontal document overflow.

Both browsers passed the keyboard sequence on source and package pages.
At 320px, all 48 samples across those deliveries, three densities, both
layouts and separate text-spacing and 200% root-font overrides kept the
label clear of the prices and fit the page. At doubled text the narrow
split captions can wrap within words. The samples used the working tree's
existing text-scale opt-in. They do not exercise OS scaling.

The source and package audits each passed 168 profiles at 320px and
1280px. Each recorded 336 layout changes with at least 8px clearance,
714 native mouse drags, 882 emulated taps, 1,344 keyboard moves and 336
crossing checks. The split route passed all 224 comparisons on each
delivery. Neither audit found an incomplete trial or needed a later
sample. Super-compact inputs stayed 20px tall at the default root size.
The original shared-track failures remain open.

Local runs under `dist/reports/slider-price-` retained three interrupted
sessions. The tool reported exit 143 without a child exit record at
165 source profiles (`source-01`) and 61 then 75 cumulative package
profiles (`package-01` and `package-02`). The cause remains unknown.
Using `--continue-from`, `source-02` and `package-03` finished the missing
profiles with child exit 0. Both package continuations used
`--packages-from dist/reports/slider-price-package-01`. All retained
profiles, images, archives and installed files matched byte for byte.

The [checkbox target review](slider-price-targets.md) measures the label,
its wrapped text and spacing from both slider rows and Reset. It retains
the shared-track findings separately.

## Browser results

The [page checks](../../../tools/cem-components/slider-page-checks.mjs)
exercise the controls, live caption fallback and recovery, rendered labels,
reset and serialization in Chromium. The property preview covers 36 size
and theme combinations per delivery at 320 and 1280 CSS px. The five
fixed gallery rows show Light, Dark, both contrast themes and Native.

The [interaction runner](../../../tools/cem-components/slider-adjacency.mjs)
uses the actual split price form. It compares dimensions with the original
shared form on that page. The source and package runs use the same slider
declaration. The package browser can load only files from five unpacked npm
archives. Neither run injects a slider declaration or a layout stylesheet.

Each delivery covers Chromium 148.0.7778.96 and Firefox 150.0.2, both
widths, three densities, mouse and emulated touch. The seven color profiles
are Light, Dark, both contrast themes, Projector and Native under both OS
schemes. The five start/end states are 25/75, 45/50, 50/50, 0/0 and 100/100.

| Observation per delivery | Repository source | Installed package |
| --- | ---: | ---: |
| Profiles recorded | 168 | 168 |
| States with distinct center hits, aligned rails, ticks, interval paint and fitting captions | 840 | 840 |
| Keyboard moves with visible focus and form checks | 1,344 | 1,344 |
| Crossing attempts clamped at equality | 336 | 336 |
| Complete mouse traces | 714/714 | 711/714 |
| Emulated taps | 882/882 | 882/882 |
| Complete split comparisons for the 224 original shared-track failures | 224 | 223 |

**The original package interaction audit exits 1.** At 320px in super-compact
Firefox, Dark recorded no press on the end thumb at 25/75 and 45/50.
Contrast Light recorded a start drag from 100/100 to 85/100 without a
release or change. The later samples did not complete these traces.
Ten independent repeats of each case on the same unpacked files recorded
press, input, release and change in all 30 immediate samples. The repeats
do not establish a cause or replace the three incomplete observations.
The [Firefox trace follow-up](slider-firefox-traces.md) captured mouse
events on the concurrent touch page in new runs. The historical files
lack the paired capture needed to attribute each original loss.

**The separate-launch package audit exits 0.** With the same archives,
the [new Firefox configuration](slider-firefox-traces.md#standard-runner-verification)
and unchanged Chromium configuration completed all 168 profiles across both
widths. The fresh run recorded 714/714 mouse drags, 882/882 emulated taps,
1,344 keyboard moves and 336 crossing checks. All 224 comparisons succeeded
on split tracks. The table above retains the original observations.

Keep the [original 224 pointer failures and two incomplete traces](slider-adjacency.md)
and [eight incomplete fixture observations](slider-split-tracks.md) open.
Physical touch dragging, pen dragging and spoken accessibility need separate
evidence. The optional layout does not change the default pointer contract.

## Paint, dimensions and reflow

The first screenshots showed ticks over the native thumbs. The positioned
rails painted over static split inputs. Relative positioning keeps the
inputs in their grid cells and paints them after the rails. The [audit](../../../tools/cem-components/slider-adjacency-report.mjs)
checks an 11 by 11 pixel square inside each reset thumb at 320px in Light.
All 12 sampled interiors per delivery were uniform after the correction.
Both engines kept 48px normal, 24px fine-pointer compact, 48px coarse
compact and 20px super-compact input heights at a 16px root. No theme
token, focus rule, default track or native input handler changed.

At 320px the two pages also received separate text-spacing and 200% root
font overrides. Chromium initially measured a 358px document, including
on the previous pages with the same text-scale opt-in. The split controls
fit. Replacing slash-separated keyboard and value wording let the prose
wrap. All 192 final slider samples fit, with both pages at 320px across
the two browsers, two deliveries, three densities and two overrides.
The page gate checks both pages at doubled root text. These CSS overrides
are separate from browser zoom and OS scaling.

## Reproduction and retained evidence

Run the focused playground gate after building the playground dependencies.
Use fresh output directories and retain the original adjacency baseline.

```sh
yarn nx run @epa-wg/cem-components:verify-playgrounds --args=--time-range-only
base=dist/reports/slider-adjacency-01
src=dist/reports/slider-source-04
pkg=dist/reports/slider-package-03
node tools/cem-components/slider-adjacency.mjs "$src" --canonical
node tools/cem-components/slider-adjacency-report.mjs "$src" "$base" source > "$src/audit.json"
node tools/cem-components/slider-adjacency.mjs "$pkg" --canonical --packaged
node tools/cem-components/slider-adjacency-report.mjs "$pkg" "$base" package > "$pkg/audit.json"
```

For the original price form pilot, use the updated gallery and pass
`--price-switch` to both collection and audit. Keep the historical
separate-form runs in their original directories.

```sh
base=dist/reports/slider-adjacency-01
src=dist/reports/slider-price-source-03
pkg=dist/reports/slider-price-package-04
node tools/cem-components/slider-adjacency.mjs "$src" --canonical --price-switch
node tools/cem-components/slider-adjacency-report.mjs "$src" "$base" source --price-switch > "$src/audit.json"
node tools/cem-components/slider-adjacency.mjs "$pkg" --canonical --packaged --price-switch
node tools/cem-components/slider-adjacency-report.mjs "$pkg" "$base" package --price-switch > "$pkg/audit.json"
```

For incomplete Firefox mouse traces only, use
`node tools/cem-components/slider-adjacency.mjs dist/reports/slider-repeat-02 --canonical --packaged --release-check "$pkg"`.
The historical `--split` option still selects the earlier CSS fixture.

Local evidence under `dist/reports` retains the pre-correction runs
`slider-source-01` (155 profiles, tool exit 143) and `slider-package-01`
(168 profiles, five incomplete mouse traces). After the paint correction,
`slider-source-02` exited 143 after 130 profiles. A fresh directory
`slider-source-03` retained all 130 byte for byte via `--continue-from`
and ran only the 38 remaining profiles. The observer recorded child
exit 0 for that continuation, `slider-package-02` and `slider-repeat-01`.
The independent audit determines interaction results. The interaction runs
preceded the prose-only reflow edit. The final page checks cover the revised
instructions. See also the [focused layout switches](slider-layout-toggle.md).
