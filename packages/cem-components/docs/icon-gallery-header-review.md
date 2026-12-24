# First focus on gallery headers with normal network completion

**Both deliveries lost visible content after the first icon response finished.**
The Playground link briefly lost its text during icon upgrade. The Theme
button entered the Tab order empty. Each control measured 0 × 0 CSS px in
at least one animation-frame sample on all 56 visits. Neither control nor
its nested icon host was replaced. This is a diagnostic baseline. The
[held-request comparison](icon-startup-review.md) and the
[settled bundle repair](icon-bundle-focus.md#adopted-demo-repair) remain separate.

## Native routes

Chromium 148.0.7778.96 and Firefox 150.0.2 loaded the full
[slider](../playgrounds/cem-slider-gallery.html) and
[action](../playgrounds/cem-action-gallery.html) galleries at 320 × 900.
Each route used a fresh browser context. Early routes ran twice per
browser, gallery and delivery, reversing delivery order on the second
round. The settled route ran once per combination.

| When the driver sent Tab | Visits | Playground at first focus | Theme on second Tab |
| --- | ---: | --- | --- |
| Link attached, two consecutive Tabs | 16 | 15 text only, 1 zero-size | 16 absent, focus moved to another anchor |
| Link attached, second Tab at button attachment | 16 | 15 text only, 1 zero-size | 16 zero-size, popup binding still absent |
| Link attached and icon defined, one Tab | 16 | 16 zero-size | No second key |
| Both glyphs rendered and header settled, then Tab, Tab, Shift+Tab | 8 | 8 visible with glyph | 8 visible and bound, all returned to Playground |

Of the 30 links that first received focus with text, 23 subsequently
measured 0 × 0 in a frame while still focused. The remaining seven had
already advanced by the time the observer sampled the collapse. The two
early zero-size link hits at attachment were the packaged Chromium slider
in round two and packaged Firefox action in round one. The definition
and button-attachment probes reproduced the gaps in **both** deliveries.

All 34 zero-size focus events matched `:focus-visible` and retained their
authored labels, but had no measurable hit area. First focus on the
empty link occurred 31.8–70 ms after the first icon response ended.
Empty Theme focus occurred 161–1,122 ms after that response. On the
single-Tab and button-attachment routes the same focused control
regained content without another key or focus transfer. Skips stayed
skipped. All settled samples retained super-compact density, 0px minimum
height and coupling zone, center hits and approximately 104.1 × 19
and 14 × 16 CSS px respectively.

## Timing and ownership

Ranges below measure DOM changes in milliseconds. For Playground the
interval starts when the text disappears and ends when text and glyph
return. For Theme it runs from insertion to glyph arrival. These samples
include concurrent rendering and observer overhead. They do not measure
individual painted frames or establish a performance budget.

| Browser | Delivery | Visits | Playground empty | Theme empty |
| --- | --- | ---: | ---: | ---: |
| Chromium | Workspace | 14 | 316.7–748.7 | 72.3–260.3 |
| Chromium | Package | 14 | 362.9–777.7 | 84.1–310.3 |
| Firefox | Workspace | 14 | 714–1,345 | 156–744 |
| Firefox | Package | 14 | 719–1,335 | 171–757 |

1. The [button declaration](../src/components/cem-icon-button/cem-icon-button.xhtml)
   projects the text inside `cem-icon`. The link initially contained
   “Playground”. The first icon response ended between 2.2 ms before
   and 16.9 ms after observed link insertion. The definition callback
   followed response completion by 1.6–74.2 ms.
2. Within 0–1 ms of that callback the same icon host lost its live text.
   This matches the [runtime](../../cem-elements/src/lib/cem-elements.ts)
   moving live children into the inert data island with
   `payload.append(...sourceNodes)`. The [icon declaration](../src/components/cem-icon/cem-icon.xhtml)
   renders the glyph and projects the slot on first render. The observer
   recorded DOM transitions without intercepting the runtime.
3. Theme started empty with its own icon host. Every visit included a
   frame with the native popover target and ARIA controls bound while the
   button still measured 0 × 0. Waiting for binding alone would leave a gap.

The slider page owned the button declaration explicitly. On action,
`cem-gallery-page` owned it. Both used the button's nested icon
declaration. Seven duplicate icons per visit and two duplicate button
declarations on slider or one on action were rejected. Different button
ownership did not prevent the gap. All 3,080 XHTML responses matched
Resource Timing paths and counts, 59 per slider and 51 per action.
No request, delivery-prefix or page errors were recorded.

## Reproduction

The [driver](../../../tools/cem-components/gallery-header-review.mjs)
serves files over loopback HTTP without interception or held responses.
The [observer](../../../tools/cem-components/gallery-header-trace.mjs)
records DOM changes, definition callbacks, frame geometry and trusted
keyboard and focus events. It never assigns focus or retries a key.
The [audit](../../../tools/cem-components/gallery-header-report.mjs) checks
trace integrity and settled navigation, reporting early failures separately.
It rejected 14 modified traces.

Use a new output directory. Omit the archive argument to pack the local
build. The recorded run reused five checksum-verified archives from the
bundle adoption run. The packaged galleries matched the workspace build.
Both deliveries included the working tree's text-scale metadata.

```sh
set -e
base=dist/reports
run="$base/icon-gallery-header-fresh"
node tools/cem-components/gallery-header-review.mjs "$run" "$base/icon-bundle-adopt-plain-01"
node tools/cem-components/gallery-header-report.mjs "$run"
```

Retain `dist/reports/icon-gallery-header-01` and its adjacent process logs.
Keep the eight pilot visits in `icon-gallery-header-pilot-01` separate.
The pilot's default timing buffer lost late Chromium entries and it
sampled declarations before menu completion. The full run enlarged the
buffer and waited for the System glyph before auditing declarations,
after the early keys. Both historical consumer failures and the scope
failure reproduced with exit 1 and identical logs.

## Next comparison

Test the [visible text](icon-independent-review.md) and
[authored Unicode](icon-unicode-review.md) fallbacks together on these
two real headers in a fixture only. Check continuous visibility through
upgrade, single glyph handoff, native names, focus identity and settled
sizes. Keep Tabs before insertion separate. No production loading, focus
or sizing change is approved by this trace.
