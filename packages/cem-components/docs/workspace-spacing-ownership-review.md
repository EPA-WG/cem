# Workspace demo spacing ownership review

All **1,302 initial** and **36,116 changed-state** candidate target observations
are classified from the unchanged workspace pointer matrix. This is an offline
ownership review, not a new browser run or a repair. Native selection, supplemental
tooltips, demo markup, canonical rows and super-compact sizing remain unchanged.

## Inventory

| Candidate target owner | Initial | Changed |
| --- | ---: | ---: |
| Property fields | 294 | 9,226 |
| Property select triggers | 0 | 215 |
| Property hidden checkbox | 0 | 86 |
| Open select options | 0 | 903 |
| Property utility links | 252 | 8,118 |
| Gallery utility links | 252 | 4,725 |
| Property prose links | 252 | 8,118 |
| Gallery prose links | 252 | 4,725 |
| Total | 1,302 | 36,116 |

Target ownership alone is insufficient: an open popup can flag a background
control, and a small target can flag a larger neighbor without reciprocal edges.
The audit therefore also classifies each unordered pair once per state:

| Pair relationship | Initial | Changed |
| --- | ---: | ---: |
| Property field siblings | 266 | 8,282 |
| Canonical option rows within an open popup | 0 | 516 |
| Open popup versus background control geometry | 0 | 1,078 |
| Property utility navigation | 168 | 5,412 |
| Gallery utility navigation | 168 | 3,150 |
| Property prose links | 252 | 8,118 |
| Gallery prose links | 252 | 4,725 |
| Total | 1,106 | 31,281 |

The underlying directed-edge counts remain **1,820 initial / 51,820 changed**.
Counts repeat targets across configurations and states; they are not unique
bugs. Control/popup findings occur only in super-compact, in both engines and
widths. Link findings occur only at 320px, across all densities.

## Recommended demo repairs

The property declaration has `.properties`, whose grid applies to the host,
without the existing `.property-fields-host` rule that separates its produced
controls. The field pairs span label/navigation-label through aria-label/class.
Add `.property-fields-host` to that declaration, preserving every binding,
label, value and native control dimension. Use the existing shared demo gap
first, then measure it; do not assume it will clear every candidate.

Both utility paragraphs contain only **Full examples and variation matrix**,
**Property playground**, **Automated stories**, and dot separators. Add the
existing `.demo-link-group` to those two paragraphs and remove separator text.
Preserve anchor contents, destinations, order and self-links. Shared demo CSS
already supplies wrapping flex layout and the demo gap.

Keep the component-description paragraph as prose: “Compose cem-tree, cem-tabs
and cem-media-preview inside its named regions.” Its three links are embedded
in a sentence, unlike the standalone utility navigation. Retain their **504
initial / 12,843 changed** raw candidate observations separately; do not turn
the paragraph into a utility group or remove evidence through a blanket filter.
Modern Web Guidance's `form-factor-adaptation` states “Links inside sentences
are exempt.” This distinction supports classification, not a blanket conformance
claim for the page.

## Popup and projected-target boundary

The open layout, appearance, dir and fit selects expose **516 canonical row
pairs**. Preserve these rows and the explicit zero zone/guard/halo super-compact
policy. Demo sibling gaps are not authority to increase canonical row height.

The **1,078 popup/background pairs** include select triggers, fields, the hidden
checkbox and the projected workspace textarea. The textarea is never itself a
flagged candidate; it is a larger neighbor in 88 directed option-to-textarea
pairs (44 Content and 44 Fill). These occur in Firefox while the fit popup is
open. No gallery workspace editing surface is a candidate or candidate neighbor.

The retained rectangular measurement does not establish which surface receives
input at an overlap. Keep these pairs as geometry evidence and verify actual
hit-testing, popup visibility and dismissal separately after demo gaps change.
Do not label them repaired, treat all overlap as simultaneous reachable targets,
or remove them as assumed occlusion. Stop for a concrete owner/policy decision
if that investigation requires canonical popup, row or application changes.

## Verification and limits

```sh
node tools/cem-components/review-workspace-spacing.mjs
node tools/cem-components/verify-workspace-spacing.mjs
```

The ownership tool validates current source paragraphs/destinations, all **336
unique configurations**, candidate owners, target references and pair
relationships. It audits **8,521 returned changed states**; **2,567 unreturned
states** after failures remain unavailable. The **257 passes / 79 Chromium
coarse-input failures** are unchanged, including original assertions and event
traces. The independent **336 keyboard passes** remain separate.

The four raw pointer reports pass before/after hash comparison. The existing
matrix audit also verifies 12 earlier editor reports against their retained
hashes. Negative calibration rejects unknown owners, merging prose with utility
links, and an unknown popup neighbor. Syntax and diff checks pass.
`dist/reports/workspace-spacing-ownership.json` retains source link destinations,
configuration counts, named pairs and raw report hashes. None of this proves
physical-touch, assistive-technology or hit-area conformance.

The [demo spacing repair](workspace-demo-spacing-repair.md) applies and verifies
the demo-only wrappers, retaining raw failures and independent keyboard evidence.
This inventory remains the pre-repair baseline. Next, verify popup hit-testing. Diagnose workspace coarse-input editing
separately. The playground index remains the only unregistered page composition;
registration stays **121/122**, and MW-10 remains open.
