# Native input retention during slider layout changes

**The focused projection check passed in 120 cases.** The candidate uses
the two native inputs' distinct `aria-label` strings as visible captions.
All 480 switches between shared and split rows kept the edited inputs,
focus and form values. A further 432 layout requests stayed on one track
for single sliders or pairs without eligible captions.

This is an isolated, compiled [design](slider-split-layout.md) check.
The [shipped declaration](../src/components/cem-slider/cem-slider.xhtml)
still renders one track. Existing applications see no change.

## What the check exercised

The [probe](../../../tools/cem-components/slider-layout-toggle.mjs) serves
the gallery and substitutes only the slider declaration response in a
Playwright context. The normal CEM compiler installs the candidate's
scoped stylesheet. The same range capability handles projection, events,
bounds, non-crossing values and reset. The probe mounts a separate native
form with the declared component in that page.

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

- The [candidate](../../../tools/cem-components/fixtures/slider-layout.mjs)
  reads `datadom.payload.nodes.attributes` in CEM-ML. Selecting first and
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
  hosts. The final candidate declares `layout` without default text and
  enables two rows only for an eligible explicit split request. Omission
  and removal leave the attribute absent. Explicit `shared` has the same
  layout.
- The [candidate CSS](../../../tools/cem-components/fixtures/slider-layout.css)
  lines up the visual and input layers using a common grid with subgrid
  rows. Caption rows size to content. The existing input container and
  projection loop remain in place. The first pilot's specificity warnings
  were resolved within the existing selector limit. The final run had no
  page errors or runtime diagnostics.

## Limits and next check

Carry the approach into the canonical declaration and colocated regression
tests. Verify fallback diagnostics, label updates, tick and interval paint,
theme overrides, forced colors, RTL and text enlargement before adoption.
This probe did not implement the proposed fallback warning or verify
dynamic translation, pointer dragging, speech or package publication.

Keep the [224 original pointer failures](slider-adjacency.md) and both
incomplete shared-track traces open. The [separate split comparison](slider-split-tracks.md)
still has eight incomplete Firefox observations despite 80 complete repeats.
Keep physical touch and pen checks separate. Neither the keyboard pass nor
the measured super-compact size establishes a target-size exception.

## Reproduction

With the built playground dependencies, use a fresh directory. Audit mode
reads existing traces and verifies the candidate without launching browsers.

```sh
d=dist/reports/slider-layout-toggle-03
node tools/cem-components/slider-layout-toggle.mjs "$d"
node tools/cem-components/slider-layout-toggle.mjs "$d" --audit
```

Local `dist/reports/slider-layout-toggle-02` holds the final candidate,
120 traces, two empty failure lists and a SHA-256 manifest. The pilot
and earlier 96-case run remain separate in `slider-layout-pilot-01` and
`slider-layout-toggle-01`. Twelve altered traces were rejected, covering
replacement, removal, blur, focus, captions, rendered values, form entries,
listeners, sizes, event trust, attribute removal and missing requests.
The previous 468 files verified against their manifests. Both pointer
audits reproduced byte for byte with their original nonzero exits.
