# Card, badge and alert text-spacing/pointer evaluation

This batch adds dedicated text-spacing and pointer checks for the six card,
badge and alert property/gallery pages. Component declarations, demo layouts,
theme tokens, supplemental tooltips and super-compact sizing are unchanged.

## Fixture routes

Card routes focus and edit the projected Note field, verify that its bounds
remain inside the card, and restore the initial value. The property route also
changes the native busy choice, checks `aria-busy`, verifies that the edited
value survives both transitions and restores the initial state. Pointer routes
use actual click/emulated tap and native typing; keyboard routes retain the
existing Tab, editing and focus checks. The card remains a content container,
not a synthetic activation target.

Badge and alert property routes use the native property radios to select
projected content, change tone and restore the initial fallback/info state.
Alert additionally selects explicit `role=alert`, verifies the role and restores
`role=status`. The tests do not infer urgency from tone. Each meaningful state
is measured while text spacing remains active, or as whole-page pointer geometry.

Badge gallery Supported tones and alert gallery Severity and explicit urgency
routes inspect their passive content. They verify tone fallback, explicit roles,
text containment, absence of unintended controls/tab stops and local overflow.
They report passive semantic/geometry inspection rather than claiming pointer
activation. These checks validate DOM semantics, not spoken announcements by
assistive technology.

All routes preserve their native controls and existing public legends/names.
No fixture-only identifiers are introduced. Measurements retain spacing
candidates for ownership review; a candidate is not suppressed by changing the
canonical density floor or removing a supplemental tooltip.

## Reproduction

Each matrix includes six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
The native theme includes both system schemes. Remote fonts remain blocked
consistently with previous family batches.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/content-pointer --content
node tools/cem-components/text-reflow-probes.mjs dist/reports/content-spacing-1280 cem-card,cem-card-gallery,cem-badge,cem-badge-gallery,cem-alert,cem-alert-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/content-spacing-320 cem-card,cem-card-gallery,cem-badge,cem-badge-gallery,cem-alert,cem-alert-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/content-{pointer,spacing}-{browser}-{width}`. Text-spacing checks
assert line/letter/word/paragraph overrides, documentation/example clipping and
text edges, document overflow, and exact control-style/typography/dimension
restoration. Pointer inventories verify requested input media and canonical
coupling floors, including explicit nested density boundaries where present.

## Verified results and inventory

Both **1,008-condition matrices pass**, including 336 super-compact page
configurations each. Text-spacing checks complete **12,096 exact control
restorations** and **1,680 state observations**, without documentation/example
clipping, text-edge overflow or document overflow. Pointer routes also record
**1,680 state observations**; **336 badge/alert gallery conditions are explicitly
passive inspections**, not activated component controls.

Closed inventories contain **12,096 targets**; pointer state inventories contain
**23,688 targets**. All recorded canonical coupling floors match their density
and input profile. All **176 super-compact native-control widths and heights**
compared with the Light/320px pointer pilot are unchanged. The pointer pilot
passes 72 conditions and Chromium Light/fine/320px spacing passes 18.
Modified-tool syntax, diff checks and the Nx declarative architecture gate pass.

| Candidate observations | Closed | Pointer states |
| --- | ---: | ---: |
| Card property label/class fields | 112 | 224 |
| Badge property label/class fields | 112 | 224 |
| Badge property tone radios | 56 | 112 |
| Alert property label/class fields | 112 | 336 |
| Alert property tone radios | 140 | 420 |
| Utility-navigation links across six pages | 1,512 | 2,520 |

The **532 property-control candidates** are demo-owned fields and tone groups.
Urgency radios have no recorded candidates. There are no recorded conflicts in
the card's projected Note editor or passive badge/alert payloads. Review shared
demo field gaps and tone-option layout before changing canonical controls.

The **1,512 closed link observations** divide equally between Full examples and
variation matrix, Property playground and Automated stories (504 each). Each
page contributes 252 observations. These utility-navigation paragraphs should
be reviewed with shared demo wrapping/gaps, separately from sentence-embedded
references; none of the recorded link candidates is a prose reference. Counts
are repeated configurations, not unique controls or conformance verdicts.

Dedicated spacing/target coverage reaches **70 of 122 page compositions**;
**52 remain**. Next review the property-control and utility-link spacing above,
then extend checks to progress and progress-spinner property/gallery pages.

## Limits and handoff

This is automated geometry, native browser input and emulated-pointer evidence,
not physical-device, spoken-AT or WCAG conformance acceptance. Target rectangles
and spacing circles identify repeated candidate observations, not unique defects
or automatic exceptions. Passive gallery checks must remain distinguished from
native activation routes.

Retain the table family's raw Firefox native-select tap→Home/Enter failure and
its separate passing keyboard evidence. This batch neither reruns nor closes
that route. Canonical paginator spacing, earlier Chromium native-editing and
physical-device/AT acceptance remain open; super-compact sizing is unchanged.

After commit/push and completed matrix runs, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the working tree.
