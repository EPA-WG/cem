# Disclosure-family text-spacing and pointer evaluation

This 2026-12-07 batch adds dedicated checks for the accordion, expansion and
dropdown property/gallery pages. Canonical declarations, theme tokens, demo
styles, supplemental tooltips and super-compact sizing were unchanged in the
initial batch. The approved gallery-only clearance follow-up is recorded below.

## Routes and measurement

The keyboard routes apply text-spacing overrides to the entire page, including
open disclosures and menus: line height 1.5, letter spacing .12em, word spacing
.16em and paragraph end margins 2em. They exercise Enter/Space toggles,
sequential focus, retained native editing across collapse/reopen, independent
accordion sections, menu End/ArrowRight navigation, nested and outer Escape
handling, focus return and leaf activation.

The pointer routes use native clicks or emulated taps, verify native editor
focus and typing, retained values, independent sections, popup bounds, nested
menu access, Escape/focus return, leaf activation and initial state restoration.
Whole-page target inventories are captured before and during expanded states.
Canonical density floors use each target's nearest explicit density boundary.
Spacing-conflict candidates remain review evidence rather than automatic
conformance failures.

Restoration compares baseline control dimensions, typography and authored
inline declarations. Runtime CSS-anchor leases can change identity or disappear
when popup positioning uses its pixel fallback. The fixture excludes only a
runtime-shaped anchor name referenced by a live panel's inline `position-anchor`;
it retains authored names, priorities, unleased names and other declarations.
An inert calibration checks those distinctions. Native outside interaction also
dismisses unrelated, initially open gallery examples; fixture cleanup restores
those native popovers before comparing baseline geometry.

## Reproduction

Each full matrix comprises six pages, two browsers, two widths, two pointer
profiles, seven theme/system-scheme combinations and three densities: 1,008
planned conditions. Native uses both system light/dark schemes. Remote fonts
are blocked consistently with the existing family probes.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/disclosure-pointer --disclosures
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-spacing-1280 cem-accordion,cem-accordion-gallery,cem-expansion,cem-expansion-gallery,cem-dropdown,cem-dropdown-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-spacing-320 cem-accordion,cem-accordion-gallery,cem-expansion,cem-expansion-gallery,cem-dropdown,cem-dropdown-gallery --spacing-interactions --width=320
```

The full runs are split by `--browser=chromium|firefox` and width under
`dist/reports/disclosure-{pointer,spacing}-{browser}-{width}`. The pointer runner
uses `--widths=1280|320`. The Light/coarse pointer pilot passes 72 conditions.

## Acceptance limits

These are automated geometry, keyboard and emulated-pointer checks, not
physical-device, spoken-AT or WCAG conformance acceptance. The earlier
field/choice Chromium native-editing failure remains open. Existing canonical
row, link and native-thumb spacing classifications remain separate work.

## Initial Firefox inner-scrollport finding

The unchanged-source Firefox/320px/Light/super-compact/fine route fails when Tab
enters the retained input in the accordion gallery's “Direction and accessible
name” example. The input ends at y=372.1667 while the scrolling body ends at
y=369.1667: 3px remain clipped inside the body, although the input is within the
page viewport. A fresh isolated run reproduces the same geometry. The original
full-control containment assertion remains unchanged.

A temporary diagnostic rule, `cem-expansion [part=panel] {
scroll-padding-block: 2em !important; }`, clears the three Light-theme densities.
The full Firefox/320px diagnostic also passes all 42 theme/scheme, density and
pointer conditions (`dist/reports/disclosure-focus-padding-matrix`).
It is injected by a temporary copy of the runner, not shipped as production CSS
or used to claim unchanged-source acceptance. The current shared focus-reveal
helper checks viewport edges, not ancestor scrollports. The initial decision was
whether disclosure clearance belonged to the demo or the canonical component.
The user subsequently approved demo-owned clearance, preserving application
layout defaults; see the follow-up below.

Modern Web Guidance's `accessibility` guide was consulted during this diagnosis.
Its keyboard-validation guidance supports retaining the native Tab and full
visibility checks. No UI implementation from the guide is shipped in this batch.

## Pointer results and spacing candidates

All **1,008 pointer conditions** pass, including **336** outer super-compact
configurations and **1,176 expanded-state observations**. The closed inventories
contain **23,536 targets**; expanded inventories contain **27,384**.

| Closed spacing-candidate observations | Count |
| --- | ---: |
| Accordion property fields/hidden checkbox | 168 |
| Expansion property fields | 112 |
| Dropdown property fields | 168 |
| Links across the six pages | 2,016 |

Review the **448 demo property-control candidates** with shared demo layout
classes first. The expanded-state inventories repeat 616 non-link and 2,184 link
candidates because the dropdown property route records both outer and nested
menus. These are observation counts, not unique controls. All gallery non-link
closed targets clear this rectangular spacing screen. Links remain a separate
classification; do not enlarge canonical controls to clear this inventory.

## Initial text-spacing results

The unchanged-source runs record **968 unique passing conditions**, **one
reproducible failure** and **39 conditions not reached** after that failure in
the Firefox/320px accordion-gallery batch. All Chromium conditions and all
Firefox/1280px conditions pass. The other five Firefox/320px pages pass in
`dist/reports/disclosure-spacing-firefox-320-remaining`; its duplicate accordion
conditions are deduplicated from the first attempt. The partial first attempt
retains two passing accordion-gallery conditions. Do not count the 42-condition
padding diagnostic as unchanged-source acceptance.

The 968 passing conditions include **24,088 restored control observations** and
**1,136 expanded states**, with no document overflow or non-source text clipping
or text-edge overflow. The pointer inventories verify canonical density tokens
on all targets, including **16,968 super-compact target observations**. All
**432** super-compact native-control heights compared with the pointer pilot
remain unchanged. Modified-tool syntax checks, `git diff --check` and the Nx
`@epa-wg/cem-components:verify-declarative` gate pass.

## Approved demo-owned clearance

The accordion gallery now sets `scroll-padding-block: 2em` on disclosure bodies
inside its rendered demo slots. This gives native focus scrolling a comfortable
inset in the bounded bodies without changing their dimensions, native control
sizes, canonical declarations, theme tokens, supplemental tooltips or shared
runtime behavior. The rule applies across the gallery's examples, including RTL,
and does not use `!important` or add test-only markup. Other pages are unchanged.

The `form-factor-adaptation` guide recommends applying scroll padding “on the
scroll container” so native focus scrolling can reveal controls. This repair
uses that ownership principle for an inner disclosure scrollport. The 2em value
is the approved, measured demo clearance; canonical target floors and the
explicit super-compact policy remain intact.

Reproduction of the changed-page matrices:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/disclosure-clearance-pointer --disclosures --pages=cem-accordion-gallery
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-clearance-spacing-1280 cem-accordion-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/disclosure-clearance-spacing-320 cem-accordion-gallery --spacing-interactions --width=320
```

Reports are split by browser and width under
`dist/reports/disclosure-clearance-{pointer,spacing}-{browser}-{width}`. These
runs load the checked-in gallery CSS, with no diagnostic override. The original
full-control containment, restoration and clipping assertions are unchanged.

Both changed-page matrices pass **168 conditions**, including **56** outer
super-compact configurations each. The text-spacing matrix passes **5,376
control restorations** and **168 expanded states**, with no document overflow,
non-source clipping or text-edge overflow. All **1,736 closed-state** and
**1,736 expanded-state** super-compact target widths and heights match the
pre-repair pointer matrix. Canonical density-floor checks and declarative
verification pass.

Replacing the original accordion-gallery results with these reruns completes
both six-page matrices: **1,008 passing conditions each** and **1,176 expanded
states each**, with **25,368 control restorations** in the combined text-spacing
evidence. The other five pages retain their prior passing results; this is a
changed-page rerun, not a fresh whole-library acceptance run. The earlier failed
and diagnostic reports remain historical evidence, not additional passes.

Dedicated fixtures cover **52 of 122 pages**; **70 remain** outside the matrices.
The focus-clearance decision and repair are complete. Next review the **448 demo
property-control spacing candidates**, classifying the **2,016 link candidates**
separately; then extend checks to table, sort-header and paginator pages.
Preserve the earlier native-editing, canonical-row, physical-device and AT
follow-ups. Context may be cleared after commit/push; resume from this report,
`docs/todo.md`, `CLAUDE.md` and the current working tree.

The subsequent [demo-gap review](disclosure-demo-gap-review.md) clears all 448
property-control candidates across both 504-condition changed-page matrices,
with super-compact heights preserved. The 2,016 link observations are classified
as 336 sentence-embedded, 504 related-component-list and 1,176 utility-navigation
observations. Use that report and the active TODO as the current handoff.
