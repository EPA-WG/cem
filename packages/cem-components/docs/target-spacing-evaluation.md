# MW-10 target-size and spacing evaluation

Evaluated 2026-12-04. This is a rendered-geometry assessment, not a WCAG
conformance declaration. The initial evaluation changed no styles or density tokens; the accepted repair is recorded below.
Text spacing, 200% text resize and 320 CSS px reflow remain separate MW-10 work.

## Reproduce

With the existing theme, component bundle, demo-element and cem-elements builds:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-spacing
```

An optional third argument selects comma-separated fixture names from the script.
The tool writes explicit JSON evidence (`observations.json`, `summary.json`) and
asserts rendering, pointer media, canonical coupling floors and absence of page
errors. The bundle pass also runs the accepted target-floor regression checks.
Geometry findings do not fail the run; a floor-regression assertion does.

Coverage:

- Chromium and Firefox, 1280 × 900 viewport, 16px document root, emulated fine and
  coarse primary pointers. Actual primary/any-pointer/hover matches are recorded.
- Light, Dark, Contrast light, Contrast dark, Presentation, and Native with both
  light and dark system preferences; normal, compact and super-compact density.
- Canonical release bundle; authored demo regions in the action, icon-button and
  menu-item galleries; a second menu-item pass opens File → More → Deep command.
  The galleries' separate fixed-theme variation sections, page chrome and source
  editors are excluded. Explicit size examples in demo regions remain intact.
- The outer documentation frame is set to normal, then theme/density is applied
  to its content boundary. This avoids accidentally inheriting the gallery's
  super-compact chrome when the compact fine-pointer media gate is inactive.
- External network resources are blocked. Icon-font examples use fallback text;
  their horizontal widths are not evidence for the downloaded-font configuration.

## Measurement rules and limits

The probe identifies native controls and common interactive roles, excludes
hidden/inert/disabled targets, and avoids counting structural role wrappers over
native controls twice. Native labels contribute their individual client rectangles
to the same control. Gaps between disconnected rectangles do not count as target
area. Offscreen laid-out targets are included; this is not an occlusion audit.

A **size candidate** has at least one rectangle of 24 × 24 CSS px. For smaller
boxes, the probe compares a centered 24px-diameter circle against every other
sampled target rectangle and against circles for other undersized targets.
Tangency is allowed, with a 0.01px numerical tolerance. Conflict indices identify
both controls in the raw report. A clear result means only that this rectangular
geometry check found no conflict in this composition.

Rounded corners, clipping, overlapping content, pseudo-element hit extensions,
label descendants with independent actions and platform-owned popup internals
need hit-testing/manual classification. In particular, a 24px circular target
cannot contain an axis-aligned 24px square. The tool records radius and clip-path
but does not automatically turn a rectangular size candidate into a WCAG pass.
It also does not automatically grant inline, user-agent, equivalent or essential
exceptions. An authored native input is not automatically a user-agent exception.

These distinctions follow [W3C's SC 2.5.8 explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
The 24px threshold applies to pointer inputs generally; it is not a touch-only
criterion. Larger touch targets are a useful additional goal, distinct from this
minimum. Modern Web Guidance's `accessibility` and `form-factor-adaptation` guides
informed the label and modality review; canonical project policy controls density.

## Initial findings (before repair)

Completed **420 conditions / 16,968 target observations** in Chromium
148.0.7778.96 and Firefox 150.0.2. Inventories stayed constant across conditions:
50 bundle targets, 45 action-demo targets, 88 icon-button-demo targets, eight
closed-menu-demo targets and 11 with nested menus open. Each browser/pointer/theme
combination therefore samples 202 targets across the five fixture states.

| Density | Targets per five-fixture group | Below 24px in at least one dimension | Spacing-conflict candidates |
| --- | ---: | ---: | ---: |
| Normal | 202 | 19 | 0 |
| Compact | 202 | 19 | 0 |
| Super-compact | 202 | 164 | 2 |

These counts agree across both browsers, both emulated pointer modes and all
seven theme/system-preference configurations. Equal counts do not imply equal
sizes: compact action buttons are 28px high on a fine pointer and retain 48px on
a coarse pointer. This also does not turn the 19 small normal/compact targets
into an automatic exception; their composition and hit areas still matter.

Representative Chromium Light measurements (CSS px, fine pointer):

| Target | Normal | Compact | Super-compact |
| --- | --- | --- | --- |
| Inherited-size action height | 48 | 28 | 15 |
| Explicit `size="small"` action height | 48 | 40 | 40 |
| Checkbox/radio/switch label height | 19.19 | 19.19 | 19.19 |
| Field/text-field activation box height | 19 | 19 | 19 |
| Chip button height | 21 | 21 | 21 |
| Paginator next-button box | 48 × 48 | 24 × 24 | 13.33 × 13.33 |

The two super-compact conflict candidates are the bundle's **Sort by Created**
and **Sort by Name** buttons: each is 640 × 19.19px in Chromium, stacked with no
vertical gap. Centers are 19.19px apart, so their 24px spacing circles overlap.
Firefox measures approximately 19.20px height and the same conflict. This occurs
in every sampled theme and pointer mode. Open nested menus had no rectangular
spacing-conflict candidates in their existing gallery composition.

Full evidence is retained locally at
`dist/reports/target-spacing-final-2026-12-04/{observations,summary}.json`.
The earlier exploratory directories are superseded by this final run.

The source contracts explain the observed split:

- [D2 coupling](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
  owns the 3rem normal floor, the fine-pointer-only 1.5rem compact floor and the
  explicit zero super-compact floor/guard. The isolated matrix verifies these
  values on the sampled controls, including coarse-pointer compact fallback.
- [D2c controls](../../cem-theme/src/lib/tokens/cem-controls.md) owns content-sized
  super-compact controls, 1lh structured rows and explicit size overrides. Small
  super-compact geometry is expected; safe adjacency does not follow from it.
- Checkable labels and `cem-field`/`cem-text-field` controls do not consume the
  coupling floor as a minimum target dimension. Their sampled normal-density
  activation rectangles are below 24px high despite resolving a 3rem floor.
  `cem-chip` also retains a small native button. The generous bundle composition
  provides space, but does not establish safety in arbitrary adjacent layouts.
- Action/icon-button explicit sizes remain meaningful under super-compact.
  Gallery gaps and icon-button margins often provide clearance for content-sized
  examples. Those margins belong to the demo, not a reusable component guarantee.
- The bundle's two sort headers stack at content height under super-compact.
  Their centered spacing circles overlap in every sampled theme. Preserving
  token policy means repairing the composition or deliberately selecting a normal
  density boundary, rather than silently enlarging all super-compact rows.

## Accepted repair and next work

The user approved the existing-token repair on 2026-12-04. Checkbox, radio and
switch wrapping labels now consume `--cem-coupling-zone-min` in both logical
minimum dimensions; native input glyph sizing stays untouched. Field, text-field
and textarea controls consume the same floor, including textarea `fit="fill"`.
Checkable chip buttons consume the floor; passive chip spans remain content-sized.
No new tokens, aliases, media queries or fixed control dimensions were introduced.

The token continues to resolve to 48px in normal density, 24px for precise-pointer
compact, 48px for coarse-pointer compact, and zero for explicit super-compact
(at a 16px root). Inherited overrides remain authoritative. A fill textarea in a
container smaller than its floor must retain the target size; its composition
must allocate sufficient space. Super-compact still permits the existing small
fill layout because the canonical floor resolves to zero.

Verification after the repair:

- All **47 colocated browser plays** in the seven affected component files pass,
  including seven new density/override plays. The declarative gate, 41-requirement
  state matrix, full component build and lint pass (lint: 0 errors, 192 existing
  warnings).
- `target-floor-checks.mjs`, invoked by the bundle measurement pass, verifies
  **144 browser/pointer/theme/forced-color/density configurations**. Each checks
  15 production targets, including adjacent pairs and a constrained fill
  textarea, both with canonical floors and an inherited 56px override. It also
  checks unchanged glyph dimensions, non-overlapping adjacent targets, clicks
  in enlarged label padding, chip activation, passive chip sizing and field editing.
- The source and isolated-package checkable verification passes for native forms,
  galleries, bundle delivery and forced colors.
- The repeated **420-condition / 16,968-observation** spacing inventory remains
  stable. Per five-fixture group, normal/compact undersized boxes fall from **19
  to 11**, with no rectangular spacing-conflict candidates. The remaining 11 are
  raw/projected demo controls and inline links, outside this owned-control repair.
  Super-compact stays at 164 undersized boxes and the same two sort-header
  composition candidates. Comparing **5,656 super-compact observations** against
  the initial report found no width/height changes above 0.05 CSS px.

Evidence and command logs:
`dist/reports/target-floor-repair-2026-12-04/`.
Reproduce the focused component plays through `cem-elements:test` with the seven
colocated story paths, package checks with
`@epa-wg/cem-components:verify-checkables`, and the matrix with the command above.


## Sort-header composition and projected-target review

The release bundle intentionally exercises the compatibility `cem-sort-header`
whose own wrapper owns `role="columnheader"`. It is not a native table example.
The [native table design](native-table-design.md) remains the preferred composition
for new tabular views. Nesting the legacy wrapper inside a native `th` would
introduce a second header owner; replacing it here would remove release-bundle
coverage of that component.

The spacing conflict came from authored layout: `cem-table` supplies equal-width
row layout only when its own host explicitly selects super-compact. Inheriting
the profile from the documentation content boundary changes control tokens but
does not match that host attribute selector. The sample therefore stacked its two
full-width sort buttons at content height. Setting a fixed density on the sample
would hide inherited-profile coverage rather than fix its column composition.

The sample now gives its header and data rows the same authored two-column grid,
using the existing related-gap token. The sample's `record-row` class owns that
layout. No component selector, density token, minimum height, vertical padding or
hit-area extension changed. The compatibility table remains passive; this sample
exercises sort requests/state, not application-owned record sorting. Generic
projected table callers continue to own their column composition.

The remaining 11 small observations represent ten authored locations (the
outside-menu button appears in both closed/open-menu measurements):

| Sample / target | Observations per fixture group | Review |
| --- | ---: | --- |
| Bundle: “Bundled help” native tooltip trigger | 1 | Authored trigger; wrapper does not own its size. Retain the projection example and check surrounding spacing. |
| Bundle: Action properties / Select properties links | 2 | Inline paragraph links; record spacing without assuming the inline exception is required or applicable. |
| Bundle: Retained note, Draft title, Filter, Note inputs | 4 | Authored native controls retained by tabs, stepper, surface and card; associated labels contribute to their activation area. |
| Action gallery: Native forms / Example title input | 1 | Demonstrates native form ownership and submitter behavior. |
| Icon-button gallery: Button types / Example title input | 1 | Same native-form purpose; not a CEM-owned field. |
| Menu-item gallery: Outside the menu button (closed/open) | 2 | Deliberately separate outside-activation target in the nested-menu example. |

These controls are retained. No blanket native-control exception is granted:
composition owns their spacing, and another layout must be measured again. The
probe now reports signed `spacingClearance` for undersized boxes: the minimum
clearance between its 24px circle and other target rectangles/undersized circles.
Positive values indicate separation in the sampled rectangular model. Size
candidates retain a null value because that spacing test was not applied.

The repeated Chromium 148 / Firefox 150 matrix completed **420 conditions and
16,968 observations**, covering all six themes (Native in both system schemes),
three densities and emulated fine/coarse pointers. All sampled targets now have
**zero rectangular spacing-conflict candidates**, including the two sort headers.
Normal/compact still contain 11 undersized observations per five-fixture group;
super-compact still contains 164. None were enlarged to change those counts.

For the retained 11 projected/inline observations, the smallest signed clearance
was **14.5px in normal/compact** and **6.5px across all densities**. These are
clearance margins from the circle-based comparison, not target dimensions or
unconditional conformance results. The super-compact sort-header clearance was
at least **40.78px** against all other sampled targets/circles.

All **5,656 super-compact target heights** matched the preceding floor-repair
report within 0.05px. Only the 56 sort-header width observations changed: the two
buttons now share their row's width instead of each taking a full stacked row.
All other super-compact target widths remained unchanged. This preserves
content-sized height and canonical token policy while correcting column layout.

The probe now asserts side-by-side headers, aligned data columns and clear sort
spacing in every bundle condition. Trusted click, Enter and Space still cycle
ascending → descending → cleared while focus stays on the sort button in both
browsers and pointer configurations. The targeted playground build and
`@epa-wg/cem-components:verify-disclosure-data` also pass, including source and
isolated-package disclosure/sorting/pagination/table delivery. The built bundle
retains both authored row classes and their layout rule.

Evidence: `dist/reports/target-composition-2026-12-04/`, including the raw
observations, summary, comparison and build/delivery logs.


No new density policy decision was needed for this composition repair. Next,
complete MW-10 text spacing, 200% text resize and 320px reflow, followed by MW-11
supported-host WebKit, physical touch/keyboard and NVDA/VoiceOver checks. The
current matrix does not establish target safety in every composition, at narrow
widths, with hybrid/unknown pointers, or for physical touch/assistive technology.
Rounded/clipped hit areas and other limitations above still apply.
