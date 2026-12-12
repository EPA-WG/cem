# Field/choice and dialog/tooltip link ownership

Reviewed 2026-12-12 against current authored link contexts and retained browser
reports. This classifies the early MW-10 link inventory; it does not repair
markup, rerun browsers or close canonical target findings. Native selection,
supplemental tooltips, CEM REM tokens and super-compact sizing are unchanged.

The subsequent [demo link repair](field-surface-link-repair.md) is verified.
This review retains the original classification and baseline evidence.

## Result

The 3,528 field/choice and 756 dialog/tooltip closed link-candidate observations
are fully accounted for. They are repeated observations across configurations,
not 4,284 distinct links. All occur at 320px; the retained 1280px rows contain no
closed link candidates. A candidate records a geometric relationship, not a
conformance verdict or proof that a wrapped link's enclosing rectangle is solid.

| Property/gallery pair | Utility navigation | Related-choice list | Sentence links |
| --- | ---: | ---: | ---: |
| Field | 252 | 0 | 0 |
| Text-field | 252 | 0 | 0 |
| Textarea | 252 | 0 | 504 |
| Checkbox | 252 | 168 | 168 |
| Radio | 252 | 168 | 168 |
| Switch | 252 | 168 | 168 |
| Select | 252 | 0 | 0 |
| Autocomplete | 252 | 0 | 0 |
| **Field/choice subtotal** | **2,016** | **504** | **1,008** |
| Dialog | 252 | 0 | 0 |
| Dialog-shell | 252 | 0 | 0 |
| Tooltip | 252 | 0 | 0 |
| **Dialog/tooltip subtotal** | **756** | **0** | **0** |
| **Total** | **2,772** | **504** | **1,008** |

Across the 22 pages, the reviewed authored paragraphs contain **87 anchors**:
45 utility links in 23 rows, 12 related-choice links in six mixed descriptions,
and 30 sentence links. Some authored links have no recorded candidates; zero
observations do not mean the source has no links. For example, dialog/tooltip
has ten sentence links but no candidate observations for them.

## Classification by context

**Utility navigation** comprises Full examples and variation matrix, Property
playground, Automated stories, and the select property's Examples and variations
fragment link. These rows contain links and decorative middle dots, without an
explanatory sentence. Select's standalone gallery link is a second utility row;
it has no candidates but belongs to the same authored navigation scope. Each
property page contributes 168 candidate observations, each gallery 84.

**Related-choice lists** appear in both checkbox, radio and switch pages. The
`component-description` paragraph contains “Related choices:” followed by two
component links separated by a middle dot, then a separate “Use … for text input”
sentence. The two list links are navigation; the field link in the sentence is
prose. Classifying the entire paragraph by its class would erase this distinction.
One of the two list links has 84 candidate observations per page; both source
links belong in the eventual grouped layout.

**Sentence links** are embedded in explanations of relationships or usage, such
as textarea's shared form behavior and the choice controls' text-input sentence.
Retain those contexts and their 1,008 raw observations separately. This review
uses W3C's distinction between sentence/line-height-constrained targets and other
controls; a `<p>` wrapper or `display:inline` alone does not establish an
exception. It does not grant new canonical exceptions or whole-page conformance.
See [W3C's target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).

The earlier field/surface summaries' generic “inline-link” wording describes
historical scanner results, not a blanket prose classification. This review
supersedes that ownership wording without changing any recorded measurements.

## Recommended next repair

Use the existing [demo-link-group](../demo-links.css) wrapping layout for the
23 utility rows across all 22 pages. Separate the six Related choices lists from
the mixed descriptions and give them the same grouped layout; retain the
explanatory sentences. Preserve every anchor's text, href and order, including
`#examples`, and remove only decorative separators from grouped navigation.

This is demo composition using the existing `--cem-gap-group` token. It does not
need new pixel gaps, control floors or canonical overrides. CEM REM sizing and
explicit super-compact density remain authoritative over generic touch-target
recommendations. The proposed repair targets **3,276 observations** (2,772 utility
plus 504 related-choice); the 1,008 sentence observations remain separate.

After repair, measure narrow wrapping and closed/changed-state link spacing,
confirm anchor identity/order and unchanged canonical control dimensions, and
run the affected interaction checks without changing native timing or selection.
Keep original failures and separate keyboard evidence. The missing 320px
field/choice text-spacing interaction scope still needs to be added; do not
represent the existing wide spacing matrix as narrow acceptance. Original
four-page sample interaction coverage remains a later distinct task.

No layout or canonical policy is adopted in this classification commit. If the
existing demo grouping cannot resolve a measured problem within current theme
policy, stop with the concrete finding before introducing a different policy.

## Canonical findings and failures remain open

The audit retains **2,744 closed canonical select-row observations** and **224
open select-row observations** from the field/choice reports. It does not treat
selectable rows as prose or use keyboard success as a pointer exemption.
Other families' canonical findings remain in the [MW-10 ledger](mw10-coverage-review.md).

The field/choice matrix retains 2,681 passes and **seven Chromium coarse textarea
editing failures** among 2,688 conditions, with 672 recorded open states. The
six surface pages retain 1,008 pointer passes and 672 open-dialog states with
zero open conflicts. These are historical results, not new runs. Dialog body/close
spacing and supplemental-tooltip verification remain accepted in their original
scope; their link inventory does not reopen those repairs.

## Reproducible audit and limits

```sh
node tools/cem-components/field-surface-link-review.mjs dist/reports/field-surface-links-review-new
```

Use a fresh output directory; the audit refuses to overwrite an existing one.
The original classification remains in `field-surface-links-review-01`.

The [read-only audit](../../../tools/cem-components/field-surface-link-review.mjs)
requires the ignored local evidence in `dist/reports/`. It verifies exact matrix
membership for 3,696 conditions, joins every closed link candidate to its reviewed
authored paragraph, checks mixed-list structure and unique labels, and retains
original targets, peer indices, outcomes and evidence paths in `review.json`.
No browser import, interaction dispatch or source mutation is used.

Inputs are the four `pointer-full-<browser>-<pointer>/observations.json` reports,
the four `dialog-boundary-final-pointer-<browser>-<pointer>/observations.json`
reports, 22 source pages and 485 historical failure-report files. All **515 input
hashes** match before/after the review. Some failure files are empty arrays; the
file count is not a failure count. The retention scan covers immediate report
subdirectories, not every nested archive. Hashes are in `retained-sha256.json`.

This review does not measure current geometry, resolve native hit shapes, or
verify current OS text-scale changes. Existing OS opt-in work remains separate.
Physical-device, hybrid-input, WebKit and spoken-AT acceptance also remain open.
Modern Web Guidance's `accessibility` and `form-factor-adaptation` guides were
consulted; sentence links and context-sensitive target review informed this
classification. No generic target-size recommendation changes CEM's density
contract, and no production behavior or browser fallback is introduced.
