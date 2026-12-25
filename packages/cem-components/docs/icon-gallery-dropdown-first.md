# Theme dropdown before its trigger

**Changing host order did not resolve the startup failures.** The
dropdown host preceded the trigger in all 72 visits. The native button
was unbound at its first observed insertion in every visit. Keep the
production declaration unchanged.

## Results

| Native route | Saved trigger-first fixture | Dropdown-first fixture |
| --- | ---: | ---: |
| Slider immediate Enter / Space openings | 8/8 and 8/8 | 8/8 and 8/8 |
| Action immediate Enter / Space openings | 1/8 and 1/8 | 1/8 and 1/8 |
| Consecutive Tabs skipping Theme | 16/16 | 16/16 |
| Settled activations reaching Light and returning on Escape | 16/16 | 16/16 |
| Settled Playground → Theme → Playground | 8/8 | 8/8 |

Both fixtures missed 14 of 32 immediate activations. The individual
successes on action differed. Preserve the [original failures](icon-gallery-activation.md)
and this run separately.

- **Slider, 36 visits.** The native popup appeared 16.4–103 ms before
  the button. Binding followed button insertion by 2–16.5 ms. All 16
  early activations reached a bound trigger at focus.
- **Action, 36 visits.** The native button appeared 18.4–127 ms before
  the popup. Binding followed button insertion by 20–129 ms. All 16
  early activations reached an unbound trigger at focus. The popup
  was still absent at 14 trusted clicks, eight in Chromium and six
  in Firefox. Focus stayed on Theme through settlement.
- The two early action successes were in Firefox. The workspace Enter
  trial in round one acquired binding before keydown. In the packaged
  Space trial in round two, the popup appeared 5 ms after keydown,
  binding followed at 6 ms and keyup and click arrived at 22 ms.
  All 18 successful early clicks occurred while the menu had zero
  buttons. Light received focus as items arrived and Escape returned
  focus to the original trigger on every opening.
- In all 16 consecutive Tab visits the second Tab reached another
  anchor 148.5–536 ms before the Theme button appeared. No input
  was replayed. Playground stayed visible at about 90 × 19 CSS px
  before its home glyph and 104.1 × 19 afterward. Theme retained
  one visible glyph at about 14 × 16. Both retained super-compact
  density and the 0px coupling minimum.

The slider gallery made two dropdown requests per visit. Its first
started 2,035.8–6,655 ms before the hosts appeared. Action made one
request, starting 2–11 ms before the hosts appeared. These are resource
start times. They do not establish when the declaration registered.
All 3,960 XHTML responses matched the reference paths and counts.
Icon and button ownership and duplicate rejections stayed unchanged.

## Fixture boundary

The [response transform](../../../tools/cem-components/gallery-header-fixture.mjs)
moves the existing trigger line after the dropdown and before the
trailing slot in the served [Theme declaration](../src/components/cem-theme-switch/cem-theme-switch.xhtml).
The declaration imports, dropdown body, interaction name, storage and
[visible fallback](icon-gallery-fallback.md) remain unchanged. The
workspace and packaged Theme sources matched byte for byte, and reversing
the line move restores the original source. No production change is
included.

The [driver](../../../tools/cem-components/gallery-header-review.mjs)
uses fresh 320 × 900 contexts in Chromium 148.0.7778.96 and Firefox
150.0.2 on the full slider and action galleries in both deliveries.
It serves local files over loopback without holding requests. Early
routes run twice, reversing delivery order on the second round.
Settled controls run once in separate contexts.

- Consecutive Tab starts when the Playground link appears. The second
  Tab follows immediately, without waiting for Theme.
- Early activation waits for the native button to exist before the
  second Tab. Enter or Space follows that Tab with no intermediate
  check. The [same dismissal procedure](icon-gallery-activation.md#method)
  applies after header settlement. A missed opening receives no retry.
- Settled activation tests both keys. A separate settled route checks
  Tab, Tab and Shift+Tab. No script assigns focus or replays input.

The [observer](../../../tools/cem-components/gallery-header-trace.mjs)
records the two host elements, their sibling order, the popup and button
nodes, and the target, toggle action, popover mode and ARIA relationship.
Insertion means the first mutation observation of the native node.
The [order audit](../../../tools/cem-components/gallery-header-order.mjs)
distinguishes popup presence from binding. It compares each visit with
a saved trigger-first trace matched by browser version, gallery, delivery,
route and trial. The [original gallery traces](icon-gallery-header-review.md)
supply geometry, request and declaration checks. Mutation and geometry
sampling add overhead. Timing comparisons between runs are descriptive.

## Reproduction

Use an unused output path and the same five checksum-verified archives.
The report takes the original geometry reference followed by the saved
trigger-first activation and navigation directories.

```sh
set -e
base=dist/reports
run="$base/icon-gallery-dropdown-first-fresh"
activation="$base/icon-gallery-activation-01"
node tools/cem-components/gallery-header-review.mjs "$run" "$activation" 2 --dropdown-first
node tools/cem-components/gallery-header-report.mjs "$run" 2 "$base/icon-gallery-header-01" \
    --dropdown-first "$activation" "$base/icon-gallery-fallback-01"
```

Keep `dist/reports/icon-gallery-dropdown-first-01` and the adjacent
process logs. The [report](../../../tools/cem-components/gallery-header-report.mjs)
validates observations and reports missed activations and skips. It
rejected 34 altered traces. All three previous gallery reports reproduced
byte for byte. All 167 earlier manifests verified. The two historical
consumer failures and the scope failure retained exit 1 and identical logs.

## Next comparison

The [page declaration comparison](mw-browser-acceptance.md#theme-startup)
is now complete. Keep the initial proposal below for context.

The [slider gallery](../playgrounds/cem-slider-gallery.html) declares
`cem-dropdown` with the popup capability at page level. The
[action gallery](../playgrounds/cem-action-gallery.html) relies on the
nested Theme declaration. Their rendering workloads and other imports
also differ. To isolate declaration timing, test the earlier page-level
dropdown declaration on action in a fixture under both host orders.
Verify registration, duplicate rejection, binding at insertion, early
activation and consecutive Tab skips. Keep the original trigger-first
markup in production. Stop before changing shared loading or focus policy.
