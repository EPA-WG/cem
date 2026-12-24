# Immediate keyboard activation of the visible Theme fallback

**14 of 32 immediate activations failed to open Theme.** All 14 trusted
clicks landed on the visible action-gallery button before the popup
existed. All 34 clicks with a bound target opened the menu, including
16 separate settled controls. Keep the failures open. No input was
delayed for readiness, redirected or replayed.

## Results

| Gallery and timing | Enter opened | Space opened | Focus reached Light and Escape returned to Theme |
| --- | ---: | ---: | ---: |
| Slider, visible fallback | 8/8 | 8/8 | 16/16 openings |
| Action, visible fallback | 1/8 | 1/8 | 2/2 openings |
| Slider, settled | 4/4 | 4/4 | 8/8 openings |
| Action, settled | 4/4 | 4/4 | 8/8 openings |

- Each browser missed all four early workspace action clicks and three
  of four packaged action clicks. Both packaged successes occurred in
  round one, Chromium Space and Firefox Enter. Theme lacked a binding at
  focus on all 16 early action visits. In these two successes the native
  target appeared before keydown. Neither delivery resolved the race.
- Early keydown arrived 0.9–18 ms after the second Tab release. All 32
  early activations saw the literal ◐ at focus, keydown and click.
  Enter clicked between keydown and keyup. Space clicked after keyup.
  In Firefox workspace action round one, Enter clicked 1 ms after
  keydown. The first bound sample followed at 25 ms and keyup at
  29 ms. Looking only at keyup would miss the lost click.
- For missed clicks the first bound sample came 15–298 ms later.
  All six items eventually rendered. No toggle or menu focus followed,
  and focus stayed on Theme. All 18 successful early clicks had a
  popup target with zero menu buttons at click time. Light received
  focus 173.5–671 ms later. The settled controls had six buttons
  at click time and reached Light in 5–28.3 ms.
- All 48 visits preserved the visible link and single Theme glyph,
  native identity and super-compact sizing. The link measured about
  90 × 19 CSS px before its home icon and 104.1 × 19 after it.
  Theme stayed about 14 × 16. The original request paths, ownership
  and duplicate rejections matched. The [16 pre-insertion skips](icon-gallery-fallback.md#results)
  remain a separate finding because this run waited for attachment.

## Method

The [fixture](icon-gallery-fallback.md) keeps the native link, button and
popup. No production code changed. Chromium 148.0.7778.96 and Firefox
150.0.2 loaded the full slider and action galleries over loopback HTTP at
320 × 900. Each browser tested workspace files and the same five package
archives as the visibility comparison.

- **Early input** used a fresh page for each key. The driver sent Tab at
  Playground attachment, waited for the Theme button to exist, then
  sent Tab followed immediately by Enter or Space. No script, visibility
  check or wait ran between these two key presses. Two rounds reversed
  the order of the deliveries.
- **Settled controls** used separate fresh pages. After the header,
  declaration and network checks the driver sent Tab, Tab and the
  activation key consecutively. No missed key was retried.
- **Dismissal** ran after both activation and header settlement. The
  driver observed the page for 250 ms, sent Escape once regardless of
  outcome and observed for another 250 ms. An already closed popup
  contributes no dismissal pass. This does not test rapid Escape.

The [observer](../../../tools/cem-components/gallery-header-trace.mjs)
records native keys, clicks, focus changes and both popover toggle events.
It checks the auto popover, button target, toggle action and matching
`aria-controls`. It records literal or rendered glyph visibility, the
popup node, item count and active element. Geometry reads can affect
timing. The intervals describe these traces only.

The [audit](../../../tools/cem-components/gallery-header-activation.mjs)
checks trusted events, event order, single-click delivery, native node
identity, the full opening and closing sequence or a continuously closed
popup, menu focus and return to the same button. It reports missed
openings separately. The original `theme` and `settled` Tab traces supply
geometry, request and declaration references only. They contain no
activation outcomes.

## Reproduction

Use a fresh output directory. The [driver](../../../tools/cem-components/gallery-header-review.mjs)
enables the existing fallback automatically for `--activation`. The
[report](../../../tools/cem-components/gallery-header-report.mjs) compares
the corresponding [original gallery](icon-gallery-header-review.md)
observations. A successful audit establishes trace consistency even
when the menu failed to open.

```sh
set -e
base=dist/reports
run="$base/icon-gallery-activation-fresh"
node tools/cem-components/gallery-header-review.mjs "$run" "$base/icon-gallery-fallback-01" 2 --activation
node tools/cem-components/gallery-header-report.mjs "$run" 2 "$base/icon-gallery-header-01" --activation
```

Keep `dist/reports/icon-gallery-activation-01` and its adjacent process
logs alongside the earlier failures. The audit rejected 25 altered
traces. Both previous gallery reports reproduced byte for byte. All
165 prior manifests verified. The two historical consumer failures and
the scope failure retained exit 1 and identical logs.

## Next comparison

In a fixture only, render the Theme dropdown before its trigger and
compare the same activation routes. Check whether the native target
exists when the trigger enters the Tab order. Measure insertion time
and consecutive Tab skips separately. Keep the visible fallback, super-compact
metrics and native focus order. Stop before adopting a new declaration
order, delaying keyboard access or changing shared popup behavior.
