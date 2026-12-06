# Enlarged-text batch: navigation and workflow

Date: 2026-12-05. Follow-up to the
[date/time/range batch](enlarged-date-time-range-evaluation.md).

## Scope

The native runner's `family` group now includes the property playground and
gallery for nav, tabs, stepper and tree (eight additional pages). Tests use
existing public roles, attributes and demo legends, with no fixture-only markup.
Gallery interaction samples inherit the runner theme rather than selecting a
fixed-theme variation sample.

- Nav: Enter/Space disclosure, native link activation, current-page semantics,
  disabled links omitted from Tab order, reverse Tab and disclosure restoration.
- Tabs/stepper: horizontal property and vertical gallery arrows, Home/End,
  focus browsing without activation, Enter/Space activation, retained panel
  edits, forward/reverse Tab and restoration of the original field value.
- Tree: its existing entry stop, parent/child traversal, collapse/expand,
  native leaf activation event, disabled-row skipping, Home/End/typeahead and
  unchanged application-owned selection.

The tree property page explicitly authors `data-cem-density="normal"`; changing
its surrounding density does not override that authored value. The probe records
this fact. The unthemed gallery tree inherits the matrix density; the existing
super-compact component story independently checks condensed geometry.

## Repairs and probe corrections

The tree and workflow controllers prevented scrolling when moving focus. Native
End-key and tree-arrow navigation could focus rows outside the viewport. They now
permit native focus scrolling, including tree focus recovery after collapse.
Two constrained-scroll component stories failed before the repair and pass after
it. Selection, activation, supplemental-tooltip policy and density tokens are
unchanged.

The shared demos' document scroll clearance increases from 2em to 4em. Firefox
left a wrapped 102px navigation disclosure partially above the 229px viewport
with 2em; the six-condition Light-only navigation-gallery rerun passes with 4em.
Clearance remains page-owned and does not change component dimensions. Shared
demo CSS also bounds plain text inputs to their available column, fixing the
vertical tabs example's field overflow without adding component-local styling.

Probe corrections preserve the existing contracts: tabs stop on their panel
before the labeled input; tree entry can land on a selected row rather than the
first row. Native editing and successive focus gestures now settle between
steps. In Firefox, immediate Shift+Tab after rapid automated typing could be
followed by a pending caret scroll back toward the input; completing that edit
before the next gesture removes the artifact without runtime focus workarounds.
All focused-control containment assertions remain strict.

## Verification and limits

- `cem-elements:build` and `@epa-wg/cem-components:verify-declarative` pass.
- All 50 focused browser stories pass across nav, tabs, stepper, tree and
  supplemental tooltips. This includes the two new scrolling regressions and
  existing super-compact coverage.
- Corrected Chromium Light-only pilots pass all 36 conditions for the tabs,
  stepper and tree property/gallery pages (three densities, 200%/400% page zoom).
- Firefox Light-only navigation-gallery clearance and stepper-gallery gesture
  reruns each pass all six page-zoom conditions. The corrected tree-gallery
  branch also passes its six conditions in the targeted Firefox rerun.
- These are targeted pilots, **not completion of the planned 840-condition
  all-theme matrix**. Early full runs were stopped at the layout decision below;
  partial evidence is not counted as completed acceptance.

Evidence under `dist/reports/`:

- `enlarged-nav-pilot-{mode}`: initial findings, including probe assumptions.
- `enlarged-nav-fixed-pilot-{mode}`: focus/input repairs before all probe fixes.
  The Chromium run stopped on a native screenshot subprocess timeout.
- `enlarged-nav-clearance-pilot`: six passing Firefox disclosure conditions.
- `enlarged-nav-settled-chromium-page`: 36 passing Chromium conditions.
- `enlarged-nav-settled-firefox-page`: six passing tree-gallery conditions;
  two earlier stepper gesture failures remain in this diagnostic run.
- `enlarged-nav-gestures-firefox-page`: six passing stepper-gallery conditions
  after separating native focus gestures.
- `enlarged-nav-final-chromium-page-2026-12-05` and
  `enlarged-nav-verified-firefox-text-2026-12-05`: stopped partial full runs.

## Open layout decision

At 320px, horizontal stepper headers compress into columns too narrow for their
labels and status text. In a normal-density Light sample, a 206px step row has
246px of overflowing content, and each header's label grid track is about 7px
wide. Text overlaps neighboring headers and is clipped by the gallery wrapper.
This is a real content-layout problem, independent of the passing vertical
keyboard checks.

Recommendation: preserve horizontal orientation and use a local horizontal
scroll row with readable step widths and focus clearance, maintaining canonical
density sizing. The alternative is wrapping labels within equal-width steps;
that can produce tall headers at narrow widths. Implementation is paused for
this choice.

The horizontal tabs clipping candidates are different: their existing local
scroll container works. A 206px list has 268px scroll width; scrolling to its
62px end position brings the disabled Locked tab fully inside the list. Retain
those geometric candidates and add native local-scroll access checks before
calling this gallery fully verified.

Next: resolve the stepper layout choice, verify horizontal scrolling for both
stepper and tabs, then complete the eight-page all-theme matrix. Broader MW-10
and MW-11 acceptance remains open, including physical AT/touch and WebKit.

## Reproduction

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-navigation-firefox-page firefox-page \
  cem-nav,cem-nav-gallery,cem-tabs,cem-tabs-gallery,cem-stepper,cem-stepper-gallery,cem-tree,cem-tree-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`; add `--representative` for the
Light-only pilot. Full coverage is six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and 200% Firefox text-only resize.
