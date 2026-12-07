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
