# Proposed two-track layout for paired sliders

**Design for review.** Keep the [current slider](slider-contract.md) as the
default. Offer `layout="split"` when the author wants each endpoint of one
interval on its own horizontal track. This proposal has no production support.
The [comparison fixture](slider-split-tracks.md) tested the geometry with
example-specific CSS. It did not implement the API or its label handling.

At 100/100, all 84 shared-track left drags reached the end input and left
the interval closed. All 84 upper-track drags moved start in the fixture.
The price form needed more vertical space. Its super-compact host measured
94.4 CSS px with two captions, compared with a 20px shared host whose
floating values can extend beyond its box. Each thumb stayed 20px.
That tradeoff belongs to the author. Never switch layouts automatically
as values approach, the viewport changes, a thumb receives focus or the
input modality changes.

## Proposed author contract

This illustrative markup changes only the layout on the existing gallery pair.

```html
<cem-slider layout="split" min="0" max="100" step="5" discrete show-tick-marks>
  <input slot="start" type="range" name="minimum" value="25" aria-label="Minimum price">
  <input slot="end" type="range" name="maximum" value="75" aria-label="Maximum price">
</cem-slider>
```

Declare one enumerated host attribute, `layout`, with the template default
`shared`. Keep the existing `single`, `range` and `invalid` modes independent
of layout. Read the effective layout only after the existing payload check.

| Request | Proposed result |
| --- | --- |
| Absent or `shared` | Current single or paired rendering, parts, names, geometry and behavior |
| `split` with a valid pair and two eligible captions | One full-width row per input in authored order |
| `split` with a single input | Current single slider, including while switching modes on the property page |
| Empty or unknown layout, or `split` with an ineligible pair | Keep the shared presentation and report the unsupported request once per distinct invalid configuration |
| Invalid payload | Keep the existing invalid-mode diagnostic and refusal. No layout can repair a missing, extra or conflicting thumb |

Accept the same named slots and legacy `data-cem-slider-thumb` markers,
including mixed inputs when the existing contract allows them. Resolve
each role from its input. A pair authored end first shows end above start,
matching sequential focus. Do not infer start from DOM position, sort
by current value or change submission order. Removing the attribute
returns to the default without changing the live interval.

## Captions and values

For the first version, reuse each input's author-supplied
`aria-label` as its visible caption. Require two nonblank, distinct
labels after trimming, with no overriding `aria-labelledby` on either
input. Use the same localized strings already bound by the property
page. Render literal text in the declaration, never HTML, CSS-generated
English, form names or guessed translations. Keep the caption visible
when `discrete` is absent. Captions add no tab stops or activation targets.
Reevaluate both captions together on a declarative payload update,
including removal or restoration of a translation. Keep the requested
attribute intact during fallback so a valid update restores split layout.

Keep native labels, ID references, descriptions and accessible names
intact. A pair named only by external `<label>` elements or using
`aria-labelledby` keeps its current shared presentation under this
proposal. Supporting those pairs in split layout would need a separate
source of visible text. Do not scrape external nodes, replace a native
name or add label elements to the strict two-input payload. The decision
below determines whether that additional API belongs in the first version.

With `discrete`, put the corresponding value next to the caption and allow
both to wrap. Continue to display nonblank authored `aria-valuetext` or
the native value. Keep the numeric or formatted value in its own existing
`start-value` or `end-value` part. The runtime replaces that part's text
when the range changes. Putting the caption inside it would erase the
caption on the first edit. Keep visual copies and tracks `aria-hidden`
and pointer-inert. Never hide the native inputs from accessibility APIs.

## Rendering and ownership

- Keep the [XHTML declaration](../src/components/cem-slider/cem-slider.xhtml)
  responsible for layout, captions and theme styling. Use its embedded scoped
  CSS. The [fixture stylesheet](../../../tools/cem-components/fixtures/slider-split-tracks.css)
  stays test-only. Add no application or component controller.
- The [shared range capability](../../cem-elements/src/lib/range-input-capability.ts)
  already validates captured payload and supplies mode and projection slots.
  For split presentation, propose deriving ordered role and caption metadata
  from that same snapshot during normal preparation. Keep the existing slot
  projection loop. Two legacy inputs can share the default slot, so count
  inputs independently of slots. Never project an input twice. Do not read
  live values from the authored defaults during a layout change.
- Preserve the direct path `[part~=root] > [part~=inputs] > input[type=range]`.
  Native input and change handling checks that parent. Keep both projected
  nodes in place. In split mode a single grid on the inputs container can
  place decorative captions and rails in sibling cells, with each native
  input over its own rail. Keep exactly one writable value part per role.
  Preserve existing shared-mode structure and selectors. Verify retained
  identity before adding public styling hooks.
- Each track represents the **same full domain and selected interval**.
  Paint the remaining track, the segment from start to end and, when
  requested, the same step ticks on both. Use the existing normalized
  positions and tick spacing on the common root. Only the owning native
  thumb appears on each row. At equality the active segment has zero
  length and both thumbs remain reachable. Mirror inline positions in RTL
  without reversing the rows or intercepting directional keys.
- Let caption rows grow intrinsically. Keep rails centered in their own
  input rows. Avoid the fixture's fixed one-line offset so wrapping in the
  upper caption moves the lower row naturally. Verify long value text
  during edits cannot move the active control out from under a drag.

## Sizing and native behavior

Use the existing [slider token owners](slider-contract.md#theme-token-audit).
Both rows inherit the same REM-based theme and root text scale. The operable
extent remains the larger of `--cem-coupling-zone-min` and
`--cem-slider-thumb-size`. Preserve the precise-pointer compact gate,
nested normal resets and explicit super-compact on every modality.
Keep the [D2c track thickness and thumb diameter](../../cem-theme/src/lib/tokens/cem-controls.md)
and transparent border calculation unchanged. No new target floor, breakpoint, pixel
constant or token family is proposed.

Use [D1 relationship gaps](../../cem-theme/src/lib/tokens/cem-dimension.md)
`--cem-gap-related` within each row and `--cem-gap-group` between rows.
Allow clearance for the inherited coupling guard and focus stroke plus
offset. Use inherited surface text for captions and [D6 data typography](../../cem-theme/src/lib/tokens/cem-voice-fonts-typography.md)
for values. Keep D0 slider state colors, disabled precedence and the
[forced-color treatment](slider-contract.md#forced-colors-boundary)
on both tracks. Preserve native focus-visible on the active input.

Keep browser-owned dragging, keyboard steps, trusted event targets and
ordering, form membership and reset. Clamp only the changing input on
crossing as today. Keep equal values legal. A presentation change alone
must not change values, default values, bounds, step, focus, listeners,
selection, form entries or emit input/change. Preserve silent updates,
ordinary event batching and canceled reset. Do not redirect presses,
synthesize commits or add a delay to the interaction path.

## Acceptance before adoption

| Check | Evidence required after approval |
| --- | --- |
| Structure and naming | Colocated plays for omitted, explicit shared, split, single, unsupported and malformed requests. Exercise slots, aliases, reversed order, equal values, names, descriptions, localization and label changes. Verify exactly two native sliders for a pair and no duplicate announcements. |
| Retained inputs | Toggle layout with focus on each thumb and live values different from defaults. Check identity, listener delivery, Tab and reverse Tab, disabled and hidden states, bounds changes, external forms, reset, veto and reconnect. Check projection and metadata after replay. |
| Visual layout | Test captions with and without discrete values, ticks independently, long text, RTL, text spacing, 200% text and 320px reflow. Check both focus outlines, track alignment, hit maps and inherited sizing overrides across themes, densities and forced colors. |
| Interaction | Compare compiled source and packaged examples without injected CSS. Reuse the 168-profile matrix at 25/75, 45/50, 50/50, 0/0 and 100/100. Check center and edge targets, native drags, clamping, both keyboard routes, serialization and emulated taps. Keep immediate and later samples distinct. |
| Publication | Update the component reference, declaration, colocated stories and both playgrounds together. Expose omitted, shared and split choices. Keep default examples and cover all implemented attributes in the gallery. |
| Devices | Record physical touch dragging and pen dragging separately, including equal endpoints, reversal and cancellation. Keep spoken accessibility evidence separate from keyboard and emulated input. |

Retain all [shared-track failures](slider-adjacency.md), including 224
pointer failures and two incomplete Firefox traces. The split fixture
has 223 complete successful comparisons for those 224 failures. Across
its entire matrix eight Firefox observations were incomplete, including
the remaining comparison. Eighty focused repeats passed separately.
Neither report closes MW-10 or establishes a target-size exception.

## Decision before implementation

Approve the bounded `layout="split"` proposal with captions mirrored from
distinct input `aria-label` values and the interval repeated on both
tracks, or require first-version support for externally named pairs.
The latter needs a visible-caption API design before implementation.
The next engineering check after approval is a focused projection and
layout-toggle test with edited inputs. Stop if it requires replacing an
input, changing native handling or weakening the shared default.
