# Collection and picker utility-link repair

This follows the [ownership classification](collection-picker-target-ownership-review.md)
and repairs only the utility rows on the twelve fieldset/list/suggestions and
datepicker/timepicker/slider property/gallery pages.

## Change and ownership

Each utility paragraph now uses the existing `demo-link-group` class. Its shared
[`demo-links.css`](../demo-links.css) rule supplies flex wrapping and
`gap: var(--cem-gap-group)`. Decorative middle-dot separators are removed. All
34 utility links keep their labels, destinations and order; explanatory paragraphs
and their sentence links remain byte-for-byte unchanged.

The layout uses the canonical semantic REM gap through the existing demo rule.
There is no new stylesheet rule, fixed pixel size, component override or density
floor. Native editing/selection, popup behavior, supplemental tooltips and canonical
super-compact dimensions retain their existing owners.

Modern Web Guidance's `form-factor-adaptation` guide recommends letting navigation
rows wrap and ensuring hit areas “do not overlap each other”. The repair separates
utility links through ordinary layout rather than overlapping hit extensions or
changing prose. The guide's generic target-size advice does not override the
owner's explicit super-compact policy.

## Verification

Both family pointer fixtures now require utility links to remain in the target
inventory with no spacing conflicts. Existing native click/tap, select/commit,
editing, reset, bounds, form-value and open-state assertions remain unchanged.
Text-spacing checks retain keyboard interactions, clipping/reflow measurements
and exact control restoration.

The [repair audit](../../../tools/cem-components/verify-collection-picker-links.mjs)
requires the exact planned configurations, compares repaired source links with
the retained review, and compares super-compact native rectangles/label areas and
thumb dimensions with the accepted baselines. Canonical row and prose findings
are counted separately; raw pointer assertions are not replaced by keyboard results.

All four complete matrices pass with successful runner exits:

| Matrix | Conditions | Result |
| --- | ---: | --- |
| Collection pointer | 1,008 | Pass |
| Picker pointer | 1,008 | Pass |
| Text spacing at 1280px | 1,008 | Pass |
| Text spacing at 320px | 1,008 | Pass |

Coverage includes Chromium/Firefox, native click/emulated tap, all three densities,
and Light, Dark, Contrast Light/Dark, Projector and Native light/dark profiles.
Each matrix type records 1,512 open states. The spacing runs restore **73,248
controls exactly**, with no page overflow or non-source text clipping/edge overflow.

The repair audit confirms:

- All **2,856 utility-link spacing observations clear**. The **1,512 sentence-link
  observations** remain separately classified and unchanged.
- All **16,408 closed-state** and **6,104 open-state** compared super-compact
  native target dimensions remain unchanged, including associated label areas.
- All **784 canonical select/time-option row findings** remain open and unchanged.
- All **504 thumb hits** retain trusted input and their accepted hit-area sizes.
- All **61 retained input/failure evidence files** match their SHA-256 snapshot.
  The separate existing preservation gate also passes for **183 header/input
  evidence files**; these inventories are not unique failure/test totals.

The initial 320px coarse-pointer suggestions-gallery pilot passes six conditions;
the focused spacing pilot passes twelve. The Nx `verify-declarative` gate passes
from cache. Tool syntax, local documentation links and diff checks pass. No new
browser failure occurred in these runs. Earlier raw failures and separate
keyboard/deliberate-touch evidence remain unchanged and are not closed by these
results.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/collection-links-pointer-01 --collections
node tools/cem-components/target-spacing-probes.mjs dist/reports/picker-links-pointer-01 --pickers
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-picker-links-spacing-1280-01 cem-fieldset,cem-fieldset-gallery,cem-list,cem-list-gallery,cem-suggestions,cem-suggestions-gallery,cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider,cem-slider-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/collection-picker-links-spacing-320-01 cem-fieldset,cem-fieldset-gallery,cem-list,cem-list-gallery,cem-suggestions,cem-suggestions-gallery,cem-datepicker,cem-datepicker-gallery,cem-timepicker,cem-timepicker-gallery,cem-slider,cem-slider-gallery --spacing-interactions --width=320
```

Record each runner's actual exit status in
`dist/reports/collection-picker-links-01/{collection-pointer,picker-pointer,spacing-1280,spacing-320}.exit`
respectively, then run `node tools/cem-components/verify-collection-picker-links.mjs`.
The audit requires successful process completion as well as complete saved rows.

Logs, retained-report hashes and the final audit are under
`dist/reports/collection-picker-links-01/`; the browser evidence lives in the four
directories named above. Earlier raw failure files remain in their original
locations. This repair does not establish whole-library conformance, physical
touch/pen acceptance or a new canonical row/thumb exception.

Next classify navigation links and tabs/tree targets, then reconcile the MW-10
ledger. The canonical select/time-option rows, paginator spacing and paired-thumb
adjacency/physical-input findings remain open. Stop before changing their sizing
or density policy.
