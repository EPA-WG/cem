# Native input retention during slider layout changes

**The focused projection check passed in 120 cases.** The canonical slider uses
the two native inputs' distinct `aria-label` strings as visible captions.
All 480 switches between shared and split rows kept the edited inputs,
focus and form values. A further 432 layout requests stayed on one track
for single sliders or pairs without eligible captions.

The [declaration](../src/components/cem-slider/cem-slider.xhtml) now
implements the [opt-in layout](slider-split-layout.md). Omission preserves
the original shared track. The isolated candidate and the canonical
implementation each passed the same 120 cases.

## What the check exercised

The [probe](../../../tools/cem-components/slider-layout-toggle.mjs) serves
the source gallery and mounts a separate native form in that page.
The canonical run uses the gallery's real declaration, scoped stylesheet
and range capability without substituting a response.

| Coverage | Recorded result |
| --- | --- |
| Engines and sizes | Chromium 148.0.7778.96 and Firefox 150.0.2, Light, 320 and 1280 CSS px, normal, compact and super-compact |
| 60 eligible pairs | Named slots, two legacy markers, reversed named slots, mixed markers and reversed legacy markers. Discrete and continuous examples included |
| 60 fallback cases | Single input, missing caption with an external label, duplicate after trimming, blank after trimming and an overriding `aria-labelledby` |
| 228 focused inputs | Native Tab reached every input in authored order. Shift+Tab returned to the first input on each of 108 pairs |
| 1,140 keyboard edits | Each trusted arrow edit reached the original listener with input and change on the correct node. The last paired edit reached 50/50 |
| 912 layout requests | 480 actual switches and 432 fallback requests. No input removal, replacement, extra blur, refocus, input or change during the requests |
| 120 native resets | Original values, rendered value text, focus and form entries agreed after reset |
| Sizing | Each input retained its original width. Normal, compact and super-compact heights remained 48, 24 and 20 CSS px respectively under the tested fine pointer |

The test captures references after initial projection and attaches listeners
directly to those nodes. With each thumb focused, it edits the native value
away from its default, requests split, shared, split and removal, and edits
again after each request. The immediate snapshot checks the previous layout
while the request is queued. The settlement and next-frame snapshots check
the expected result. Each sample checks node identity, form ownership,
`:focus-visible`, input metadata, values, visual text, form serialization
and event history. A mutation observer also records removed inputs.

## Implementation findings

- The declaration reads `datadom.payload.nodes.attributes` in CEM-ML. Selecting first and
  last from the node collection itself returned the first label twice in
  the pilot. Projecting the attribute records first preserved both labels
  and their order, even when two legacy inputs shared one slot. No new
  runtime slices were needed.
- Require distinct, trimmed, nonempty labels and no overriding
  `aria-labelledby`. Render literal text under the existing hidden visual
  layer, separate from writable value parts. The test includes markup-like
  characters, accented text, whitespace and end-first order. Native naming
  attributes stay intact. No caption API for external names was added.
- An inline template default of `shared` wrote that attribute back onto
  hosts. The declaration omits default text for `layout` and
  enables two rows only for an eligible explicit split request. Omission
  and removal leave the attribute absent. Explicit `shared` has the same
  layout.
- The embedded CSS aligns the visual and input layers with subgrid
  rows. Caption rows size to content. The existing input container and
  projection loop remain in place. The first pilot's specificity warnings
  were resolved within the existing selector limit. The final run had no
  page errors or runtime diagnostics.

## Canonical regression coverage

Each of the 48 ineligible pairs produced one range warning across repeated
requests. The 12 single inputs and 60 eligible pairs produced none.
The [colocated stories](../src/components/cem-slider/cem-slider.stories.ts)
also check unsupported values, malformed payloads, live translations,
literal text, wrapped RTL captions, both rails and inherited sizing.
An owner changed both labels with a focused, edited thumb. Duplicate and
missing labels restored one track. Distinct labels restored both without
replacing the inputs, losing focus or emitting new edits.

At 320 CSS px in emulated forced colors and super-compact density, both
engines kept 20px inputs and painted both rails with the expected system
colors, including disabled tracks. Resetting to 50/50 before each mouse
drag gave 25/50 from the upper thumb and 50/75 from the lower thumb.
Each drag delivered trusted edits and one change to its own native input.
The [playground review](slider-playgrounds.md) covers the full source
and package interaction matrix, including incomplete pointer traces, and
separate text overrides. Spoken accessibility remains open.

Keep the [224 original pointer failures](slider-adjacency.md) and both
incomplete shared-track traces open. The [separate split comparison](slider-split-tracks.md)
still has eight incomplete Firefox observations despite 80 complete repeats.
Keep physical touch and pen checks separate. Neither the keyboard pass nor
the measured super-compact size establishes a target-size exception.

## Reproduction

With the built playground dependencies, use a fresh directory. Audit mode
reads saved traces and checks the declaration without launching browsers.

```sh
d=dist/reports/slider-layout-canonical-05
node tools/cem-components/slider-layout-toggle.mjs "$d"
node tools/cem-components/slider-layout-toggle.mjs "$d" --audit
```

After the paint repair, `dist/reports/slider-layout-canonical-04` repeated
the checks with the revised declaration. The original integration run
in `dist/reports/slider-layout-canonical-03` contains the declaration,
120 keyboard traces, two forced-color traces and two empty failure lists.
The 694 files from eight earlier runs verified against their manifests.
Both pointer audits reproduced byte for byte with their original nonzero exits.

The isolated candidate predates integration. Audit its saved declaration
and traces with the original declaration hash using
`node tools/cem-components/slider-layout-toggle.mjs dist/reports/slider-layout-toggle-02 --audit --historical`.
Local `dist/reports/slider-layout-toggle-02` holds that candidate,
120 traces, two empty failure lists and a SHA-256 manifest. The pilot
and earlier 96-case run remain separate in `slider-layout-pilot-01` and
`slider-layout-toggle-01`. Twelve altered traces were rejected, covering
replacement, removal, blur, focus, captions, rendered values, form entries,
listeners, sizes, event trust, attribute removal and missing requests.
