# MW-10 target-size and spacing evaluation

Evaluated 2026-12-04. This is a rendered-geometry assessment, not a WCAG
conformance declaration. No component styles or canonical density tokens changed.
Text spacing, 200% text resize and 320 CSS px reflow remain separate MW-10 work.

## Reproduce

With the existing theme, component bundle, demo-element and cem-elements builds:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/target-spacing
```

An optional third argument selects comma-separated fixture names from the script.
The tool writes explicit JSON evidence (`observations.json`, `summary.json`) and
asserts rendering, pointer media, canonical coupling floors and absence of page
errors. These checks validate the measurement setup; findings do not fail the run.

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

## Findings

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

## Decision and next work

Recommended next implementation scope: apply existing canonical target floors to
owned checkable labels, field controls and chip actions in normal/compact modes,
with regression checks for inherited overrides and all pointer gates. Keep native
checkbox/radio glyph appearance and the explicit super-compact contract. Expand
adjacent-control fixtures before claiming these families meet the target contract.

For super-compact compositions, require measured spacing or an explicit normal
boundary for controls that cannot fit safely. Do not redefine super-compact as a
24px/48px profile or add component-local density tokens. The sort-header example
needs a composition review (including the intended table layout) before a fix.

**Open decision:** adopt that existing-token repair and composition-validation
scope, or retain the smaller native targets and document a restricted spacing/
exception contract for their use? No production implementation was started while
this choice is open.

After the target decision: complete MW-10 text spacing, 200% text resize and
320px reflow, then MW-11 supported-host WebKit, physical touch/keyboard and
NVDA/VoiceOver checks. This matrix does not test hybrid/unknown pointers, physical
touch, forced colors, every application composition or every overlay state.
