# Independent Playground text and the Theme glyph

**Fixture only.** The [response transform](../../../tools/cem-components/gallery-header-fixture.mjs)
changes the served icon-button template on the full slider and action
galleries. The HTML, native controls, loader, request checks, registration
order and production CSS stay unchanged. Both deliveries use the same
nested icon declaration as the [original run](icon-gallery-header-review.md).

## Results

**No zero-size focus hits or visible content gaps were observed after
attachment in 56 visits.** The fixture retained 16 early Tab skips.
The same outcomes occurred in Chromium and Firefox on workspace and
packaged pages, with 14 visits per browser and delivery.

| Native route | Visits | Original observations | Fixture observations |
| --- | ---: | --- | --- |
| Consecutive Tabs at link insertion | 16 | One zero-size link, 16 absent buttons | All links visible, 16 absent buttons |
| Second Tab at Theme insertion | 16 | One zero-size link, 16 zero-size buttons | All links visible, 16 visible literal glyphs |
| One Tab at icon definition | 16 | 16 zero-size links | 16 visible text-only links |
| Settled Tab, Tab, Shift+Tab | 8 | All returned to Playground | All returned to Playground |

The 3,308 attached link frame samples and 2,243 attached button frame
samples include both sides of each handoff. Playground text stayed
visible as the home glyph arrived. Theme had exactly one visible glyph.
Both native elements and their icon hosts retained identity. Focus
remained on the same element across enhancement until native navigation
moved it. In all 16 skips Tab reached another anchor before Theme existed.

Playground measured about 90 × 19 CSS px for 196.6–843 ms before the
home icon appeared, then 104.1 × 19. Theme stayed about 14 × 16 through
73.6–536 ms of literal display and the subsequent handoff. Both kept
super-compact density and their 0px minimum height and coupling zone.
All 3,080 XHTML responses matched the original paths and counts. Each
visit retained seven rejected icon duplicates and either two rejected
button duplicates on slider or one on action.

**Activation requires separate evidence.** The Theme button initially lacked its native
popup binding in every visit. On the early second Tab at button insertion,
binding was present by focus on all eight slider visits and still absent
on all eight action visits. No activation key was sent in this comparison.
The [activation follow-up](icon-gallery-activation.md) traces immediate
Enter and Space, native clicks, menu entry and Escape. Keep pre-insertion skips separate.
Stop before any change to native timing, focus or shared rendering.

## What changed in the fixture

- In the link branch with `part=index` and `image="⌂"`, the native link
  owns the projected Playground text directly. The adjacent home icon
  upgrades without taking that text into its inert payload.
- In the button branch with `part=trigger` and `image="◐"`, an
  `aria-hidden` span displays the authored Unicode value. Scoped CSS hides
  the empty icon and switches to the rendered icon when its content
  appears. The native button keeps `aria-label="Change theme"`.
- The [text](icon-independent-review.md) and [Unicode](icon-unicode-review.md)
  experiments supplied the layout patterns. This comparison leaves
  acquisition alone to isolate rendering. It does not broaden fallback
  eligibility to fonts, URLs or arbitrary projected content.

The eight-visit pilot exposed sizing drift in both browsers. The link
settled at about 108 × 19 CSS px and Theme started at 22 × 16. The
compiled stylesheet omitted the separate gap override and the empty
host still occupied a flex position. The final response identifies the
two icon hosts with a leading part, hides each until content exists and
reuses the existing control gap declaration with the icon row's
`calc(var(--cem-icon-size) / 4)`. Only Playground has two visible flex
children in these headers. The fixture changes that declaration for all
buttons on the test pages. Other arrangements require separate review.

## Verification

The [driver](../../../tools/cem-components/gallery-header-review.mjs) uses
fresh 320 × 900 browser contexts, loopback HTTP, the original five
checksum-verified packages and the same route order and key milestones
as the baseline. The second round reverses delivery order. Chromium
148.0.7778.96 and Firefox 150.0.2 each cover both deliveries. The baseline
and fixture share the working tree's text-scale opt-in.

The [observer](../../../tools/cem-components/gallery-header-trace.mjs)
checks connected content at DOM transitions, animation frames, keyboard
and focus events and settlement. It records changed frame states and
counts all attached frame samples per control. Text visibility requires
a visible text range with nonzero geometry. The observer also checks the
center hit, visible glyph count, native label, focus indicator selector,
node identity and popup binding. The fixture adds geometry sampling at
DOM changes, which can affect timing. These observations cannot establish
every painted frame, screen reader output or a latency improvement.

The [comparison](../../../tools/cem-components/gallery-header-report.mjs)
matches the original browser version, gallery, route, delivery and trial,
then checks request paths, declaration ownership and duplicate diagnostics.
It rejected 26 altered traces. The baseline audit reproduced byte for
byte. The two original consumer audits and the scope audit still exited
1 with their exact saved output.

## Reproduction

Use a new output directory. The optional final baseline path on the
report command enables comparison and is required for fallback traces.

```sh
set -e
base=dist/reports
original="$base/icon-gallery-header-01"
run="$base/icon-gallery-fallback-fresh"
node tools/cem-components/gallery-header-review.mjs "$run" "$original" 2 --fallback
node tools/cem-components/gallery-header-report.mjs "$run" 2 "$original"
```

To regenerate the [baseline](icon-gallery-header-review.md#reproduction),
use the same build and browser versions and omit `--fallback`.
Retain the original traces, `icon-gallery-fallback-01`, the separate
`icon-gallery-fallback-pilot-01` and adjacent process logs under
`dist/reports`. The isolated `icon-gallery-fallback-style-01` probe had
a wrong server root and a 404. Keep it separate from the subsequent
style inspections and the gallery matrix.
