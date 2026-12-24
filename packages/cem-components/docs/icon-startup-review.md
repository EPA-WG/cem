# First Tab from button registration

**Fixture only.** This comparison uses the browser's definition of
`cem-icon-button` as the common milestone. It covers the five profiles
with earlier Chromium skips in the [visible-text](icon-independent-review.md)
and [Unicode](icon-unicode-review.md) trials. Production loading, native
navigation, styles and sizing are unchanged.

## Results

**Independent rendering improved visible first focus from 14 to 51 of 80
timed visits. Both loaders skipped 29.** Each skip occurred before the
native button existed. Every packed zero-size focus hit occurred after
insertion and before the icon response. The fallback covered that interval
for all independent controls reached by Tab.

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 80 timed pairs and 28
untimed control pairs in 216 fresh documents. Each timed row covers five
profiles in two orders. Keydown ranges span both loaders.

| Browser | Scheduled after definition | Actual keydown (ms) | Packed skips | Packed 0 × 0 | Packed visible | Independent skips | Independent visible |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Chromium | Two frames | 4.6–447.7 | 10 | 0 | 0 | 10 | 0 |
| Chromium | 500 ms | 501.4–742.1 | 7 | 1 | 2 | 6 | 4 |
| Chromium | 1,000 ms | 1,001.4–1,021 | 0 | 8 | 2 | 1 | 9 |
| Chromium | 1,600 ms | 1,601.4–1,610 | 0 | 8 | 2 | 0 | 10 |
| Firefox | Two frames | 6–548 | 8 | 0 | 2 | 8 | 2 |
| Firefox | 500 ms | 502–586 | 4 | 4 | 2 | 4 | 6 |
| Firefox | 1,000 ms | 1,002–1,533 | 0 | 8 | 2 | 0 | 10 |
| Firefox | 1,600 ms | 1,601–1,732 | 0 | 8 | 2 | 0 | 10 |
| **Total** | | | **29** | **37** | **14** | **29** | **51** |

Both loaders skipped in 27 pairs. Both reached visible projected text
in 14. In 35 pairs the packed control was empty and the independent
control visible. The four remaining pairs differed in keyboard destination.

## Timing evidence

The icon read occurs at different points in the two render paths. For
visible-text profiles the packed read began 0–9.5 ms before observed native
insertion. For the independent fixture that interval was 82–237 ms.
A Tab scheduled relative to the request can therefore land on different
sides of native insertion even with similar startup times. All 29 packed
skips and 25 independent skips preceded the icon read. Two skipped
packed buttons were already present at the later sample.

- In both Chromium forced-colors trials at 500 ms the packed button was
  absent when Tab arrived. The independent button was present and visible.
- In Chromium's first direct Unicode trial at 1,000 ms, keydown arrived
  about 1,002 ms after definition on both paths. The packed button had
  appeared around 983 ms and received focus at 0 × 0. The independent
  button appeared around 1,061 ms, after Tab had passed. Both outcomes
  remain failures for visible first focus.
- In the second Chromium bundled Unicode trial at 500 ms, the packed
  control appeared around 461 ms and took zero-size focus. Tab arrived
  around 502 ms on both paths. The independent button appeared at 592 ms.

The sample is small. Browser work can delay timers and Playwright key
delivery. Neither a successful later Tab nor a fixed delay establishes a
readiness guarantee. Keep the five earlier Chromium request-start skips,
first-render checks and [settled Firefox bundle route](icon-dependency-review.md#observed-registration-and-focus)
separate.

## Method

- The [collector](../../../tools/cem-components/icon-loading-review.mjs)
  uses a fresh document for each observation. Native Tab places focus on
  the preceding sentinel before the button declaration is attached.
  The page records declaration start, source return and the resolution of
  `customElements.whenDefined('cem-icon-button')`. The projected case
  prepares its tooltip before this measurement.
- The [cases](../../../tools/cem-components/icon-startup-cases.mjs) schedule
  one forward Tab two animation frames or 500, 1,000 or 1,600 ms after
  definition. These are measurement offsets only. The first trial runs
  packed loading first and the second reverses that order. Both engines
  use the same five saved archives, light theme, normal spacing and
  super-compact density. Forced colors are emulated.
- The driver sends Tab without waiting for the icon request, native
  insertion, rendering or a geometry query. The icon response is held
  until after the pending keyboard route. Browser timestamps distinguish
  the end of the scheduled wait, trusted keydown, focus, the start of the
  icon read and the first mutation observation of the button.
- The [timing audit](../../../tools/cem-components/icon-startup-report.mjs)
  classifies focus at delivery. A skip lands on the trailing sentinel
  before the native button exists. A zero-size hit focuses a 0 × 0 button.
  A visible hit requires positive geometry and visible text or a glyph.
  The [interaction audit](../../../tools/cem-components/icon-independent-report.mjs)
  checks the accessible name at the following sample. It checks activation
  and supplemental tooltip dismissal when reached, then verifies the
  settled route separately using Shift+Tab and Tab. No script moves focus
  or replays input.

## Verification

The [saved archives](registry-loader-adoption.md) supplied both loaders.
Each of the five profiles also ran without a delay and with a denied
application read. Four profiles repeated denial with an existing page icon.
These controls are separate from timed input. The tests check the original
native node, source paths, grants, transport, declaration diagnostics and
style ownership across explicit duplicate challenges.

- All 90 successful load pairs matched packed control and glyph dimensions
  within 0.01 CSS px. The coupling minimum stayed zero. All 108 independent
  controls reached settled keyboard activation, including the 18 fallbacks
  after denied reads. All 36 independent supplemental tooltip openings
  retained the description and dismissed with Escape.
- All 18 independent denials stopped before icon transport, including eight
  with a preloaded icon. All 198 deliberate duplicates were rejected and
  90 late first explicit icon claims succeeded.
- The audits rejected 44 altered copies. Seven preceding reports reproduced
  their saved results. The two historical consumer audits and the scope
  audit retained exit 1 and their exact logs. All 126 manifests verified.

Raw runs are under `dist/reports/icon-startup-independent-01` and
`dist/reports/icon-startup-unicode-01` with adjacent `-process` logs.
The initial two-frame pilot used the three text profiles in a separate
`icon-startup-independent-pilot-01` directory. Keep it outside the totals.

## Reproduction

Use fresh output directories and the [saved packages](registry-loader-adoption.md).
The two reports retain paired outcomes and per-document timings in
milliseconds relative to definition. `delayMs: null` denotes two frames.

```sh
set -e
base=dist/reports
for mode in independent unicode; do
    out="$base/icon-startup-$mode-fresh"
    node tools/cem-components/icon-loading-review.mjs "$out" "$base/registry-adoption-02/archives" "--$mode" --startup
    node tools/cem-components/icon-independent-report.mjs "$out" "--$mode" --startup
done
```
