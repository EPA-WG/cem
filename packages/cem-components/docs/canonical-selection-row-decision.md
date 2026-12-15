# Select and time-option target-spacing decision

Reviewed 2026-12-12. **Prototype path selected; no sizing policy is adopted.** This brief
uses retained evidence and current canonical declarations. It does not change
components, native selection, supplemental tooltips, explicit super-compact
sizing or historical failures, and it does not rerun browser matrices.

The subsequent [same-page review](selection-row-alternatives.md) identifies
30 original owners. The Person preview and two editable time inputs had
candidate routes at review time. The later [Channel pilot](fieldset-channel-pilot.md)
adds a chooser to two fieldset examples. The [Reviewer pilot](reviewer-chooser-pilot.md)
adds a third route for grouped rich choices in the select gallery.
All canonical findings remain open.

## Recommendation and decision

Preserve the existing content-sized super-compact profile. If equivalent pointer
access is required while retaining those dense rows, prototype a **separate,
opt-in normal-density chooser on the same page**, using existing CEM controls and
an explicit normal-density boundary. Keep the original dense control available
and its findings open. The isolated UI prototype is not an established
exception or permission to hide the measured rows behind a demo override.

The owner approved the first path on 2026-12-12. The
[isolated prototype](selection-chooser-prototype.md) records its bounded result;
the other paths remain unadopted:

| Path | Effect | Decision boundary |
| --- | --- | --- |
| Separate normal-density chooser — recommended under the preservation constraint | Retains dense originals; adds a discoverable equivalent route using canonical normal tokens | Authorize a bounded declarative prototype and its tests; prove equivalence before any exception claim |
| Revise canonical row sizing or spacing | Changes dense row height, rhythm or hit areas for shared consumers | Requires explicit revision of the super-compact preservation constraint and affected D1/D2/D2c contracts |
| Defer these findings | Keeps the present UI and open acceptance limits | Record deferral; proceed to a different named workstream rather than recounting these matrices |

There is no size-preserving CSS fix for two adjacent 19.2px targets that also
preserves their zero vertical spacing and establishes the 24px spacing route.
Increasing a transparent hit area into its neighbor does not resolve ownership.

## Evidence scopes

These are repeated target observations, not distinct controls or failure rates.
Closed and opened measurements can describe the same control at different times;
the four totals must not be added as independent failures.

| Retained scope | Candidate observations | Configurations containing candidates | Height / minimum recorded clearance (CSS px) |
| --- | ---: | ---: | --- |
| Field/choice, closed select rows | 2,744: 280 property / 2,464 gallery | 112 | 19.1875–19.2000 / −4.8125 |
| Field/choice, opened select rows | 224: 112 property / 112 gallery | 112 | 19 / −5 |
| Collection, opened fieldset select rows | 224: 112 property / 112 gallery | 112 | 19.1875–19.2000 / −4.8125 |
| Picker, opened time-option rows | 560: 280 property / 280 gallery | 112 | 19.1875–19.2000 / −4.8125 |

The field/choice popup report retains its original 19px measurements; this brief
does not round them into the later fractional measurements. Each scope covers
two browsers, two pointer profiles, two widths and seven theme/system combinations
on its two pages. Every candidate's page density **and effective target boundary**
are super-compact, with zero coupling zone/guard minima. These are not normal
pages accidentally inheriting an unexpected nested density. No normal/compact
row candidate is recorded in these retained scopes; that is not exhaustive
acceptance of every value, font, host or target shape.

The [field/choice pointer matrix](field-choice-pointer-matrix.md) retains all
seven native-editing failures separately. The
[collection/picker ownership review](collection-picker-target-ownership-review.md)
keeps the fieldset and timepicker sources separate. Its subsequent
[utility-link repair](collection-picker-utility-link-repair.md) does not repair
or reclassify canonical rows. Completed demo matrices are not a new rerun queue.

## Cause and CEM ownership

Both [select](../src/components/cem-select/cem-select.xhtml) and
[timepicker](../src/components/cem-timepicker/cem-timepicker.xhtml) render authored
option elements with `min-block-size: var(--cem-list-row-height)` and canonical
control padding. These are custom option rows, not browser-sized native options.

[D2c](../../cem-theme/src/lib/tokens/cem-controls.md#inherited-compact-geometry)
owns the list-row minimum: normal `3rem`, eligible compact `1.75rem`, explicit
super-compact `1lh`. Super-compact block/inline control padding is zero. The
recorded text line boxes therefore determine the small row height; full row width
does not increase vertical separation.

[D2](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
keeps explicit super-compact content-sized on every input modality. Compact's
fine-pointer/hover/no-coarse gate does not apply to super-compact. A nested
`data-cem-density="normal"` is an existing, explicit consumer reset, not a new
theme recipe or an automatic touch fallback.

[D1](../../cem-theme/src/lib/tokens/cem-dimension.md#66-inherited-density-profiles)
owns spacing semantics. Any later recipe must use canonical semantic tokens on
the REM lattice, including existing half/quarter/eighth subdivisions; measured
19.2px or 4.8px values must not become copied component defaults. The existing
`--cem-gap-related` resolves to `0.25rem` in super-compact, but adding it is still
a policy/layout change and would not suffice here: at a 16px root, 19.2 + 4 is
only 23.2 CSS px. Do not misuse a larger group gap solely for its numeric value.
A shared list-row token change affects other consumers and popup/listbox viewport
calculations; it is broader than these two declarations.

## External criterion and available routes

[WCAG 2.2 SC 2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum)
requires a 24-by-24 CSS-pixel target or an applicable exception. Its spacing route
checks centered 24px circles against adjacent targets and other undersized-target
circles; its equivalent route requires another qualifying control on the same
page that performs the function. Keyboard operability is a separate requirement,
not a substitute for that pointer route.

Our application of those requirements: these selectable rows are not sentence
links, and authors control their dimensions. The retained inventory establishes
neither an inline/user-agent exception nor an essential-size justification.
Choosing a dense profile is not itself evidence of a qualifying equivalent
control. The [W3C explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
also distinguishes target area from enclosing geometry. Recorded rectangular
centers and successful taps do not prove every clipped edge or hit shape.

The current [gallery header](../playgrounds/cem-gallery-page.xhtml) supplies a
theme chooser, not a density chooser. Its content normally resets to normal;
the test runners deliberately exercise all three densities. Neither that source
default nor a test-only density assignment provides a demonstrated same-page
alternative in an affected super-compact state.

Timepicker's editable input is a potential alternative for some configurations,
but the current evidence does not establish equivalence across the public
readonly, bounds, interval and custom/disabled-option cases, nor a qualifying
input target in every affected state. Select's single, multiple and grouped
choices require their own equivalence checks. A typeahead key sequence alone
cannot close the pointer finding. Native selection and existing failure timing
must remain intact during any further investigation.

## Bounded next work if the recommended path is selected

Start with an isolated declarative sample containing a dense select and dense
timepicker, plus a discoverable normal-density alternative for each. Reuse
canonical components and tokens, shared value/state ownership and normal-density
boundaries. Do not introduce component-local JavaScript, a density-policy change,
a production default or a demo override that conceals the originals.

Before an exception claim, verify:

- The alternate entry and choices meet the target criterion in their actual
  rendered state, including narrow layout, text spacing, themes and input profiles.
- Every enabled single/multiple/grouped choice and supported time option has the
  same result, constraints, form value/reset behavior and disabled/readonly rules.
- Both routes stay synchronized without losing draft values, native selection,
  focus or undo. Opening/dismissing the alternate preserves the original state.
- Original dense geometry and raw failures remain unchanged; separate native
  keyboard, pointer and physical-device evidence keeps its own scope.

Add an explicit fixture checklist item before that prototype. Begin with bounded
representative checks; broaden only after the sample proves equivalence. If a
required shared capability is missing, stop for that design decision. No existing
matrix or whole-widget acceptance closes merely because this prototype passes.

## Review verification and limits

The read-only audit examined the four `pointer-full-{browser}-{pointer}` report
arrays and `collection-picker-ownership-01/review.json`. Each collection/picker
row was matched to its exact target in the cited original `observations.json`.
It checked density boundaries, zero coupling minima, scope counts, dimensions
and recorded clearance; all 543 input hashes, including 528 historical
failure-report files, remained unchanged. Some failure files are empty arrays;
528 is a preservation inventory, not a failure count.

Local details and hashes are retained in
`dist/reports/canonical-row-decision-01/{review,retained-sha256}.json`.
This is historical evidence review, not a new browser, OS text-scale, physical
input or spoken-accessibility pass. The prior
[MW-10 ledger](mw10-coverage-review.md) remains authoritative for the separate
matrix outcomes. Documentation links and diff checks pass; production code and
canonical theme tables are unchanged.

Modern Web Guidance's accessibility guide informed the target/spacing distinction.
Its generic coarse-pointer enlargement advice does not override CEM's explicit
super-compact contract or authorize a policy change.
