# Collection and picker target ownership review

Reviewed 2026-12-11. This classifies the remaining fieldset/list/suggestions and
datepicker/timepicker/slider findings. Production components, demo markup, native
selection, supplemental tooltips and super-compact dimensions are unchanged.

## Links: sentences versus utility navigation

The inventory combines the accepted collection galleries with the later
[property-page popup repair](choice-select-popup-geometry.md), and the accepted
slider gallery with the later [five-page picker gap repair](picker-demo-gap-review.md).
Each family has exactly 1,008 accepted historical conditions. Counts below are
repeated candidate observations across themes, densities, browsers and pointer
profiles, not unique links. All closed link candidates occur at 320px.

| Property and gallery pair | Sentence links | Utility links |
| --- | ---: | ---: |
| Fieldset | 336 | 504 |
| List | 336 | 504 |
| Suggestions | 0 | 336 |
| **Collections** | **672** | **1,344** |
| Datepicker | 336 | 504 |
| Timepicker | 336 | 504 |
| Slider | 168 | 504 |
| **Pickers** | **840** | **1,512** |

The related-component links are actual parts of explanatory sentences: fieldset
uses “Compose with”, list and pickers use “Use … for …”, and suggestions explains
which editors it attaches to. The sentence-link observations are classified under
the inline-text exception. Suggestions has sentence links but no recorded spacing
candidates for them. This classification does not require rewriting prose as a
navigation group.

The separate example/property/story rows consist only of links and middle-dot
separators. They are utility navigation, even though authored as paragraphs. Their
2,856 observations remain demo-owned spacing work. Wrapped fragments can produce
an enclosing rectangle taller than one line; that rectangle alone is not a solid
hit area or proof of adequate spacing. These distinctions follow
[W3C's target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

Recommended next repair: use the existing
[`demo-link-group`](../demo-links.css) wrapping layout for only the utility rows
on all twelve pages, retaining link text, destinations and order and removing
decorative separators. This uses `--cem-gap-group`; it does not impose a control
minimum or change canonical components. Verify changed-page wrapping/spacing and
interactions before claiming those candidates cleared.

## Canonical rows remain separate findings

| Owner | Open candidate observations | Measured height | Classification |
| --- | ---: | --- | --- |
| `cem-select` inside fieldset property/gallery | 224 | About 19.2 CSS px | Canonical super-compact option rows |
| `cem-timepicker` property/gallery | 560 | About 19.2 CSS px | Canonical super-compact time-option rows |

Both use `min-block-size: var(--cem-list-row-height)` and canonical control
padding. Super-compact deliberately removes padding and retains line-height-sized
rows, with no vertical gap. Adjacent row centers are about 19.2px apart, leaving
about -4.8px clearance under the existing 24px spacing-circle measurement.
Normal and compact conditions have no recorded open-row candidates in this
inventory. Native listbox selection remains separate: the list fixture exercises
native options, while the general geometry inventory measures their select owner.

The selectable rows are not prose. Their authored sizing does not establish a
user-agent-size exception, and keyboard operation or choosing a density is not
by itself a pointer-target exception. Timepicker's editable input is a possible
equivalent route, but this review does not establish that it provides every
option's function through a qualifying target in every affected configuration.
Retain these findings without claiming either a proven exception or whole-widget
conformance. Any canonical row or density-policy change requires an owner
decision; no demo-only override should conceal them.

## Native range thumbs: separate evidence and limits

The combined slider evidence retains 504 trusted native thumb hits: 168 per
density. Recorded thumb dimensions are 48px in normal, 24px or 48px in compact
(depending on pointer profile), and 20px in super-compact. These are computed
measurements, not new CSS sizes. The canonical rule is
`max(--cem-coupling-zone-min, --cem-slider-thumb-size)`.

The transparent range tracks are pointer-inert; native thumb pseudo-elements own
pointer input. Counting the whole track rectangle would overstate the active
area. The approved gallery full-width repair remains valid at the tested values.
It does not establish clearance or reachable hit area for arbitrary adjacent or
coincident paired values. A continuous value space also should not be counted as
a separate target for every possible value; assess the actual operable areas and
distinct paired controls. Physical touch/pen dragging remains unverified here.

Keep the raw narrow-gallery hit failure and failed early track/focus assumptions
as diagnostic evidence. Passing trusted hits, keyboard checks and deliberate-touch
evidence retain their separate scopes; none substitutes for paired-thumb adjacency
or physical-input acceptance.

## Reproducible evidence

The [ownership audit](../../../tools/cem-components/collection-picker-ownership-review.mjs)
checks exact historical matrix membership, records which accepted report supplies
each candidate, validates the source paragraphs, and keeps original measurements.
It compares current Light-theme closed geometry at both widths, in both browsers,
with both pointer profiles and all three densities. It hashes input reports and
historical failure files and verifies they remain unchanged. It does not turn
failed or unreached interactions into passes.
The current/baseline identity comparison normalizes only the generated UUID tag
of anonymous canonical-source link wrappers (“Open canonical XHTML” or
“Canonical XHTML”); labels, candidates and raw measurements stay intact. That
per-load identifier is not a control identity.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/collection-ownership-geometry-01 --collections --geometry-only --themes=light
node tools/cem-components/target-spacing-probes.mjs dist/reports/picker-ownership-geometry-01 --pickers --geometry-only --themes=light
node tools/cem-components/collection-picker-ownership-review.mjs
```

All **288 current Light-theme geometry conditions pass** (144 per family).
Target identities and spacing-candidate sets match the retained reports. All
**2,344 compared super-compact native dimensions are unchanged** (976 collection,
1,368 picker). This is closed geometry verification, not a new all-theme or
open-state interaction run. The audit validates **71 input/source/failure files**
by SHA-256; the separate existing preservation gate also verifies **183 retained
header/input evidence files**. These inventories are separate and should not be
summed as unique failures or tests.

Detailed classifications, provenance and SHA-256 values are in
`dist/reports/collection-picker-ownership-01/`. Initial audit-tool schema and
generated-identifier comparison errors are retained there separately from the
passing audit and unchanged browser evidence. Tool syntax, documentation links
and diff checks pass. No new product failure was found in this review.

The [CEM dimension/density contracts](../../cem-theme/src/lib/tokens/cem-dimension.md#66-inherited-density-profiles)
remain authoritative: semantic REM tokens own
layout; measured CSS-pixel values describe evidence and the external criterion.
No new pixel gap, fractional scale, token override or density floor is introduced.
Modern Web Guidance's accessibility and form-factor guides informed the review's
separation of sentence links and real pointer areas. Their generic size advice
does not authorize changing the owner's explicit super-compact policy.

These counts describe the retained pre-repair baseline. The subsequent
[utility-link repair](collection-picker-utility-link-repair.md) records the
demo-only change and its separate verification. Next classify the remaining
navigation links and tabs/tree targets. Keep row-policy, native-thumb, paginator
and physical-device/AT acceptance separate. Do not repeat completed all-theme interaction matrices merely
to recount these classifications.
