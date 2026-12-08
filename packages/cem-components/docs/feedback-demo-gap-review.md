# Skeleton, recovery-status and toast demo-spacing review

This follow-up reviews the 1,176 demo-control and 1,512 utility-link candidates
from the [feedback-family matrices](feedback-spacing-pointer-evaluation.md),
retaining 336 sentence-embedded toast references separately. Counts are repeated
configuration observations, not unique controls or conformance findings.

## Demo-owned changes

All three property pages opt into `property-fields-host`. The existing shared
grid reaches the generated inner wrapper and separates adjacent fields using
`--cem-gap-group`. The outer property grid alone did not reach these siblings.
Recovery's state and reason groups use the existing `property-options` column
and gap; fieldsets, legends, radio names, values, bindings and order are preserved.
Other groups retain their existing layout.

All six utility-link paragraphs use `demo-link-group`, replacing middle-dot
separators with the shared wrapping/gap layout. Anchor text, hrefs and order are
unchanged. Full examples and variation matrix, Property playground and Automated
stories each contributed 504 closed observations, or 252 per page across the
three links. A paragraph parent does not make utility navigation an inline-prose
exception.

Toast's references to cem-alert and cem-progress stay within their explanatory
sentences. Their 336 baseline observations remain separate inline-prose exception
candidates, not established conformance. Recovery's corresponding prose links
have no baseline conflicts. There are no separate Related lists in this family.

No component declarations, theme tokens, shared CSS, tooltip behavior or
canonical target minimums change. Modern Web Guidance's `form-factor-adaptation`
guide recommends letting existing rows wrap (`flex-wrap: wrap`); the shared link
class applies that guidance without changing native link behavior. The user's
explicit super-compact policy takes priority over generic target-size advice.

## Verification

Closed and changed-state pointer checks now reject non-link and grouped-utility
spacing candidates while continuing to record inline references. Skeleton/toast
content choices, passive semantics, recovery native disclosure activation and
retained open state through metadata changes remain intact. Text-spacing checks
retain keyboard input, focus checks, clipping checks and exact restoration.
No fixture-only markup identifiers are introduced.

Each matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
Remote fonts remain blocked consistently with the baseline.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/feedback-gap-pointer --feedback
node tools/cem-components/text-reflow-probes.mjs dist/reports/feedback-gap-spacing-1280 cem-skeleton,cem-skeleton-gallery,cem-recovery-status,cem-recovery-status-gallery,cem-toast,cem-toast-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/feedback-gap-spacing-320 cem-skeleton,cem-skeleton-gallery,cem-recovery-status,cem-recovery-status-gallery,cem-toast,cem-toast-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/feedback-gap-{pointer,spacing}-{browser}-{width}`. Compare against
`dist/reports/feedback-{pointer,spacing}-{browser}-{width}` for the baseline.

## Verified results

Both **1,008-condition matrices pass**, including 336 super-compact page
conditions each. Text-spacing checks complete **13,440 exact restorations** and
**1,176 state observations**, without documentation/example clipping, text-edge
overflow or document overflow. The 336 skeleton/toast gallery pointer conditions
remain explicitly passive inspections; recovery gallery routes activate native
disclosures.


The **1,008-condition pointer matrix passes**, with **1,176 state observations**.
All **2,688 targeted closed observations** clear: 1,176 demo controls and 1,512
utility links. The corresponding **3,892 changed-state observations** also clear.
The only remaining candidates are **336 sentence-embedded toast references** in
each inventory, retained for separate exception review.

Target counts remain **15,960 closed** and **22,344 in changed states**; all
canonical density floors pass. All **3,472 closed-state and 5,264 changed-state
super-compact native-control widths and heights are unchanged** against the
baseline. The narrow-screen pointer pilot passes 72 conditions. Six-page anchor
identity, modified-tool syntax, diff and Nx declarative architecture checks pass.

Three initial Chromium batches were interrupted during page loading: both
pointer widths timed out waiting for gallery content and 1280px text spacing
reported `ERR_NETWORK_CHANGED`. Their partial reports/logs are retained with
`-interrupted` suffixes. All replacement runs pass with the same assertions; these load
interruptions are separate from the retained Firefox native-select failure.

## Handoff and limits

Next add stack, grid and divider property/gallery text-spacing and pointer checks.
Dedicated coverage remains 80 of 122 page compositions, with 42 remaining.

Retain the raw Firefox native-select tap→Home/Enter failure and its separate
passing keyboard evidence; this batch neither reruns nor closes it. Earlier
Chromium native-editing, canonical paginator spacing and inline-prose exception
candidates remain separate. Automated geometry and emulated pointer input do
not establish physical-device, spoken-AT or WCAG conformance acceptance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
