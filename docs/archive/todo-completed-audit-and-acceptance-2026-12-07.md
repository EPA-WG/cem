# Completed audit and acceptance checklist — 2026-12-07

Historical completed work from [the active TODO](../todo.md). Open acceptance
and ownership decisions remain in the active checklist.

- [x] Apply shared demo-owned field spacing to fieldset, list and suggestions
  property pages, and shared radio columns to suggestions. Preserve native
  legends, events, canonical rows, supplemental tooltips and super-compact sizes.
- [x] Verify all 504 closed-page geometry conditions: clear 756 non-link
  candidates, preserve 3,136 super-compact native-control heights, and classify
  1,008 remaining link candidates separately.
- [x] Add closed non-link spacing regression assertions and native radio
  readonly/default activation checks. Complete all 504 changed-page text-spacing
  conditions. Firefox pointer checks pass 252/252; Chromium passes 192 before a
  persistent choice-select popup geometry failure. Full pointer acceptance is
  explicitly **not complete**; the shared geometry ownership decision remains
  in TODO. See the [gap review](../../packages/cem-components/docs/collection-demo-gap-review.md).

- [x] Adopt the owner-approved shared geometry lease for choice-select popups,
  preserving visibility, focus, selection and canonical row dimensions. Add
  lifecycle regressions; 31 select/geometry stories pass, along with the exact
  six-condition failure replay and 12 gallery smoke conditions. Both complete
  changed-page matrices pass 504/504, with 3,136 super-compact control heights
  and 168 open-target heights unchanged. Build, declarative verification and
  focused lint pass (19 unchanged-line lint warnings). Two validation fixtures
  fail identically with the pre-change runtime and remain in the active TODO.
  See [acceptance evidence](../../packages/cem-components/docs/choice-select-popup-geometry.md).

- [x] Repair the two choice-validation fixtures by declaring their flat option
  payload contract. Retain all original validity, focus, replacement and form
  assertions; no production or styling changes. All 39 validation, payload,
  select and geometry stories pass; focused lint is clean. The exposed runtime
  exception-reporting question is recorded separately in the active TODO.
  See [fixture evidence](../../packages/cem-components/docs/choice-select-popup-geometry.md#validation-fixture-repair-2026-12-07).

- [x] Add datepicker/timepicker/slider property/gallery text-spacing and native
  pointer fixtures, including picker editing/cancel/commit/reset, open surfaces,
  mouse thumb dragging and trusted native thumb taps. Owner approved demo-owned
  full-width slider wrappers after paired-thumb interception was reproduced.
  Both 1,008-condition matrices pass, with 42,336 exact control restorations and
  672 open states per matrix. All 504 sampled thumb diameters retain canonical
  sizing, including 168 super-compact observations. Target findings and physical
  touch-drag limits remain explicit. Dedicated coverage reaches 38/122 pages.
  See [acceptance evidence](../../packages/cem-components/docs/picker-spacing-pointer-evaluation.md).

- [x] Review and repair datepicker/timepicker/slider demo spacing gaps using
  shared field/radio layouts, gallery groups, form-action rows and section gaps.
  Both changed-page matrices pass 840 conditions; all 3,990 closed non-link
  candidates clear. All 9,520 compared super-compact control heights and 5,712
  open-target heights are unchanged. Verification includes 504 native property-radio
  round trips, 37,128 exact control restorations and 672 open states per matrix.
  Supplemental tooltips and canonical rows remain intact; links and physical
  thumb-area acceptance remain separate. See the
  [gap-review evidence](../../packages/cem-components/docs/picker-demo-gap-review.md).

- [x] Add nav/tabs/stepper/tree property/gallery text-spacing and pointer fixtures,
  including expanded-state measurements, disclosure/link activation, retained
  panel editing/selection and tree expansion/activation. Repair gallery inventory
  wrapping and apply owner-approved demo-label wrapping. Calibrate nested density
  boundaries and scroll-reachable text while preserving overwide-scrollport and
  permanent-clipping detection. Both 1,344-condition matrices pass; all 70,896
  control restorations and 1,344 changed states per matrix pass. All 900 compared
  pilot super-compact native-control heights are unchanged. Dedicated coverage is
  46/122 pages; 868 demo-control, 3,584 component-row and 2,520 link candidates
  remain for separate review. See the
  [acceptance evidence](../../packages/cem-components/docs/navigation-spacing-pointer-evaluation.md).

- [x] Repair the 868 navigation-family demo property-control spacing candidates
  using shared generated-field grids and radio columns. Both 672-condition
  changed-page matrices pass, including 672 direction and 168 Kind radio round
  trips, 19,488 exact control restorations and 672 expanded states per matrix.
  All 5,152 closed-state and 5,040 expanded-state native-control heights are
  unchanged under super-compact page profiles. Canonical rows, nested density,
  supplemental tooltips and link classifications remain intact. See the
  [gap-review evidence](../../packages/cem-components/docs/navigation-demo-gap-review.md).
