# Independent rendering for buttons with visible text

**Fixture only.** The standalone native button can keep a visible name
while an optional icon is pending, missing or denied. The experiment
preserved the same focus target through enhancement in all ten tests that
held the icon request past the first render. It still missed three early
Chromium Tabs. Production declarations, loading policy and CSS are unchanged.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 64 comparisons in 128 fresh
documents with the same five saved archives. Each pair compared packed
nested loading with the [independent fixture](../../../tools/cem-components/icon-independent-fixture.mjs).
The [earlier prerequisite comparison](icon-loading-review.md) remains separate.

| Check across both engines | Packed | Independent |
| --- | --- | --- |
| First native render settled with the icon request still held | 4 visible, 6 at 0 × 0 | 10 visible, named and keyboard-operable |
| Tab two animation frames after the icon request started | 2 visible, 4 at 0 × 0 | 3 visible, 3 skipped |
| Tab while the button declaration itself was held | 4 skipped | 4 skipped |
| At least one zero-size sample during observed content changes | 56 of 64 documents | 0 of 64 documents |
| Already registered page icon displayed after the application read was denied | 4 of 4 | 0 of 4 |

These checks overlap. Mutation observations cover insertion and subsequent
DOM changes. They cannot establish what appeared in every painted frame.

- All 24 missing or denied cases kept the intended visible text, native
  accessible name, nonzero geometry and trusted Enter and Space activation
  after settlement. The 14 denied cases included four preloaded icons.
- All 40 successful loads matched packed button and glyph dimensions within
  0.01 CSS px. The 1.5rem overrides produced 24px glyphs. Density stayed
  super-compact with a 0px coupling zone. Forced-color checks used emulation.
- Across the fixture runs, 154 trusted clicks reached the original native
  button. All 31 observed supplemental tooltip openings retained the
  description and dismissed with Escape without moving focus.
- The three early skips occurred in Chromium with a label, projected text
  and forced colors. The request started before the native control existed
  at Tab delivery. Firefox reached all three. Packed loading starts the
  nested read during rendering, so request start is not a common elapsed
  time from startup. Compare both loaders from a shared milestone before
  drawing a latency conclusion. Waiting for the first render is a separate
  check. It does not resolve the skips.

## Fallback and authority

The [cases](../../../tools/cem-components/icon-independent-cases.mjs)
cover text labels, projected content, a distinct accessible name and a
projected strong element that overrides the visible label. The
[collector](../../../tools/cem-components/icon-loading-review.mjs)
measures text ranges and CSS visibility, checks the accessible name and
records actual Tab destinations, key events, clicks and content changes.
It does not set focus or replay input.

The experiment publishes the standalone native button before acquiring the
icon. Registration settlement still includes the icon attempt. A private
render value gates the embedded icon on the verified relationship, current
owner, registry and application context. An authored readiness attribute
cannot grant access. The button renders its own text slot once with the
documented label fallback. The icon contributes only the glyph. The
fixture uses the existing icon row gap of one quarter of the icon size.
This changes text ownership in the fixture and covers the default row only.
It does not establish compatibility for column layout, wrapping, other
alignments, links or arbitrary interactive projections.

No denied icon read reached the network. A preloaded page definition alone
did not qualify the fixture to display the icon. In the packed runs the
browser could use that existing definition despite the failed nested read.
Those four observations do not indicate a successful network request.
Missing and denied optional reads retained the child load failure and
the requester's dependency diagnostic while the button remained registered.

After the keyboard checks, 36 late first explicit icon claims succeeded.
All 104 deliberate duplicate claims received the existing same-scope
duplicate diagnostic. Four further denied icon challenges stopped at the
read check and are counted separately. The audit verified preserved style
node identities and keys across challenges.

## Evidence and reproduction

The final captures are in `dist/reports/icon-independent-01`. Retain the
six `icon-independent-pilot-0*` directories separately.

1. The first pilot changed the host attribute snapshot. Both engines
   rejected that mismatch with `cem.host_commit.stale`.
2. Pilots 02 and 03 moved readiness into render state. A malformed label
   expression produced literal text and early Chromium Tab skips remained.
3. Pilots 04 and 05 checked the corrected label and preloaded denial.
   In all six held cases the first design briefly emptied the focused
   control while transferring its text into the icon.
4. Pilot 06 kept the text in the button and used CSS ordering. The final
   fixture uses glyph-first DOM order and a single text slot instead.

The [audit](../../../tools/cem-components/icon-independent-report.mjs)
rejected 21 altered copies. Four fresh ordinary command controls matched
the previous captures apart from the added empty host diagnostics. Earlier
loading, handoff, lifecycle, source and compatible ownership audits
reproduced their saved totals. The original [consumer](icon-dependency-review.md#reproduction)
and [scope](icon-scope-review.md#reproduce) audits retained exit 1 and exact logs.

Use a fresh directory with the [saved packages](registry-loader-adoption.md).

```sh
set -e
base=dist/reports
out="$base/icon-independent-fresh"
node tools/cem-components/icon-loading-review.mjs "$out" "$base/registry-adoption-02/archives" --independent
node tools/cem-components/icon-independent-report.mjs "$out"
```

## Decision before extending the fixture

How should an icon-only control remain visible while its icon is unavailable?
I recommend testing an explicitly authored local glyph first, using the
existing literal Unicode image case. Keep `aria-label` for naming. Leave
URL and font-backed fallback policy open. The visible-text experiment
provides no icon-only fallback and does not authorize adoption. Preserve
the early Chromium skips for separate timing work.
