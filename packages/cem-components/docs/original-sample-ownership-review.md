# Original-sample spacing ownership

Reviewed 2026-12-12 after the [complete interaction verification](original-sample-interaction-verification.md).
This review classifies the retained candidates without changing demo markup,
canonical components, runtime behavior, native selection or supplemental tooltips.
The existing 672 spacing and 672 pointer passes remain bounded interaction evidence.

The subsequent [demo repair](original-sample-demo-repair.md) implements the utility
and form recommendations below. This document preserves the pre-repair ownership
evidence; its recommendations are not a new rerun queue.

## Findings and owners

| Owner and source context | Closed observations | Changed-state observations | Next action |
| --- | ---: | ---: | --- |
| Bundle utility row: Action properties / Select properties | 168 | 672 | Demo-owned wrapping and group gaps. |
| Icon-button gallery utility row: Property playground / Automated stories | 84 | 84 | Demo-owned wrapping and group gaps. |
| Menu-item gallery utility row: Property playground / Automated stories | 84 | 252 | Demo-owned wrapping and group gaps. |
| Action gallery explanatory sentence: related icon-button/menu-item links | 84 | 252 | Preserve sentence prose; contextual inline classification. |
| Menu-item gallery explanatory sentence: related action/icon-button links | 126 | 378 | Preserve sentence prose; contextual inline classification. |
| Action gallery Native forms: Reset / Non-submitting command against title input | 56 | 168 | Demo-owned form/action layout. |
| Total | 602 | 1,806 | Repeated observations, not distinct failing controls. |

All closed candidates occur at 320px. The source-backed audit distinguishes the
three standalone utility rows (six authored links, including their peers) from
the two explanatory sentences. Only one side of some proximity pairs is small
enough to be recorded as a candidate; counts do not imply missing peers.
There are 336 utility-link observations and 210 sentence-link observations.

The [W3C explanation of SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
distinguishes links within sentences from separate targets. The related-component
links here occur in explanatory sentences, so they belong to the inline category.
The standalone utility rows contain only links and middle-dot separators; they
are not sentence prose. This classification is not a blanket link exemption.

## Native forms: demo composition, not a button-size repair

The 56 action observations are the same two controls across both browsers,
both input profiles and all seven theme/system configurations at 320px with
explicit super-compact density. Their only conflicting peer is the native
`title` input and its associated Example title label in the same demo.
There are no action-matrix or canonical action/action candidates in this set.

The source puts the label and three actions directly into an unstyled native
`form`. Its outer `.form-example` is a grid, but that grid only separates the
whole form from its external submitter; it does not space the form's descendants.
Native inline wrapping places Reset and Non-submitting command close to the input.
Their measured heights are 15–17 CSS pixels, with only 2–3 CSS pixels between
the input and these buttons. The probe records a -1.5 CSS pixel minimum clearance
against the input's area in every affected condition. These are measured values,
not authored target sizes or a proposed margin.

The next repair should give the form an explicit demo-owned layout and a wrapping
action group, using inherited CEM group gaps. Preserve the form ID, method,
target, validation, reset behavior, action types and the external submitter's
association and overrides. Do not add test-only identifiers or replace native
form behavior. Editing, reset and submit semantics need focused verification
when that composition changes; the existing representative action route does not
exercise this form's reset or submission behavior.

## Popup and changed-state boundary

The audit examines all 1,848 retained changed states. Their 1,806 candidates are
repeated utility, sentence and native-form observations; none introduces a new
canonical row or cross-layer pair. All 336 first/nested submenu states contain
the expected More or Deep command target, and their Open submenu selection
targets have no recorded spacing conflicts. Outside dismissal remains separate.

This is a result for those measured states, not exhaustive popup coverage or
paint/hit-testing evidence for every gallery popover. Previously recorded menu,
workspace and choice/theme layer findings remain open; this review does not
restart their completed interaction matrices.

## CEM sizing constraints and recommended repair

[D1 relationship gaps](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items)
and [D2 density policy](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
govern implementation. Keep semantic REM tokens and the theme's half-, quarter-
and eighth-REM scale; measured pixels are evidence, not new design constants.
`--cem-gap-group` is `0.75rem` normally and `0.5rem` in the density overrides.
Normal coupling remains `3rem` with a `0.5rem` guard; compact reduces the zone to
`1.5rem` only under fine/hover input with no coarse input. Explicit super-compact
retains zero generic zone/guard/halo and content-sized controls on every modality.

Reuse `.demo-link-group` from `demo-links.css` for the three utility rows,
preserving all six labels, destinations and their order. Icon-button and menu-item
galleries already import `demo.css`, which imports that rule. The bundle should
use the narrow stylesheet import rather than inheriting unrelated global demo
layout rules. Reuse shared wrapping action-group styling for the Native forms
repair, and keep its layout ownership in demo CSS. The action gallery currently
has its own page stylesheet, so avoid introducing unrelated global layout changes
merely to obtain a shared rule.

No canonical policy decision is needed to propose these demo repairs. Stop if
verification requires canonical size/spacing changes or a new exception claim.
Native editing failures, physical-device acceptance and existing canonical
findings remain open. The review establishes ownership, not repair acceptance.

## Verification and reproduction

All **96 current Light-theme geometry conditions pass**: four pages × two browsers
× two widths × two input profiles × three densities. Target identities, density
boundaries, coupling zones/guards and candidate peer sets match the retained
baseline. All **1,816 native super-compact target dimensions** and their associated
label areas remain unchanged within the existing 0.1 CSS pixel comparison tolerance.

The audit verifies exact configuration membership of the retained 672-condition
pointer and spacing matrices, all 1,848 pointer changed states, source paragraphs
and native-form ownership. All **514 captured historical report hashes match**.
Current geometry is separate from retained keyboard/pointer acceptance; the
earlier raw failures are neither retried nor erased by this review.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/original-ownership-geometry-chromium-01 --original-samples --geometry-only --themes=light --browser=chromium
node tools/cem-components/target-spacing-probes.mjs dist/reports/original-ownership-geometry-firefox-01 --original-samples --geometry-only --themes=light --browser=firefox
node tools/cem-components/original-ownership-review.mjs dist/reports/original-ownership-01
```

Use fresh output directories. The local audit requires retained ignored reports
and a pre-run `historical-sha256.json` manifest; it is not a clean-checkout browser
test. `review.json` retains every classified target and peer, source paragraphs,
conditions and form geometry. `inputs-sha256.json` records all reviewed inputs.
Anonymous canonical-source wrapper UUIDs alone are normalized for comparison;
labels, legends, density boundaries, candidate peers and native areas remain
checked. The unrelated OS text-scale working-tree edits are not part of this
review, and these normal-scale checks do not verify OS scaling.
