# Stack, grid and divider demo-spacing review

This follow-up reviews the 56 divider spacing-radio and 1,512 utility-link
candidate observations from the [layout-family matrices](layout-spacing-pointer-evaluation.md).
Counts are repeated configurations, not unique controls or conformance findings.

## Demo-owned changes

Divider's spacing fieldset wraps its existing group/related/block/section choices
in `property-options`. The shared column layout and gap separate the choices
without changing fieldset/legend semantics, radio names, values, bindings or
order. Other property controls had no recorded conflicts and retain their layout.

All six utility-link paragraphs use `demo-link-group`, replacing middle-dot
separators with the shared wrapping/gap layout. Anchor text, hrefs and order are
unchanged. Full examples and variation matrix, Property playground and Automated
stories each contributed 504 baseline closed observations (252 per page across
the three links). All recorded link candidates are utility navigation; none is
sentence-embedded. The divider description's cem-stack reference remains within
its sentence and has no recorded conflicts. There are no separate Related lists.

No component declarations, theme tokens, shared CSS, tooltip behavior or
canonical target minimums change. Modern Web Guidance's `form-factor-adaptation`
guide recommends letting existing rows wrap (`flex-wrap: wrap`); the shared link
class applies that guidance while preserving native behavior. The explicit
super-compact policy is preserved rather than replaced by generic target sizes.

## Verification

Closed and changed-state pointer checks now reject non-link and grouped-utility
spacing candidates. Existing native gap/column and divider property interactions,
restoration, layout containment/order and separator semantics remain intact.
Text-spacing routes retain keyboard/focus checks, clipping assertions and exact
restoration. Galleries remain passive semantic/geometry inspections rather than
activation evidence. No fixture-only identifiers are added to demos.

Each matrix covers six pages, two browsers, two widths, two pointer profiles,
seven theme/system-scheme combinations and three densities: 1,008 conditions.
Remote fonts remain blocked consistently with the baseline.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/layout-gap-pointer --layouts
node tools/cem-components/text-reflow-probes.mjs dist/reports/layout-gap-spacing-1280 cem-stack,cem-stack-gallery,cem-grid,cem-grid-gallery,cem-divider,cem-divider-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/layout-gap-spacing-320 cem-stack,cem-stack-gallery,cem-grid,cem-grid-gallery,cem-divider,cem-divider-gallery --spacing-interactions --width=320
```

Reports are split under
`dist/reports/layout-gap-{pointer,spacing}-{browser}-{width}`. Compare against
`dist/reports/layout-{pointer,spacing}-{browser}-{width}` for the baseline.

## Verified results

Both **1,008-condition matrices pass**, including 336 super-compact page
conditions each. Text-spacing checks complete **11,088 exact restorations** and
**1,848 state observations** without documentation/example clipping, text-edge
overflow or document overflow. Pointer routes also record **1,848 states**; the
504 gallery conditions remain explicitly passive inspections.

All **1,568 targeted closed observations** clear: 56 divider spacing radios and
1,512 utility links. The corresponding **2,940 changed-state observations** also
clear. No spacing candidates remain in either inventory. Target counts remain
11,088 closed and 26,040 changed, with canonical density floors verified.
All **2,016 closed-state and 5,600 changed-state super-compact native-control
widths/heights are unchanged** against the baseline. The narrow-screen pilot
passes 72 conditions. Anchor identity, syntax, diff and Nx architecture checks pass.

## Startup interruptions and diagnostic capture

All four initial Chromium batches stopped on page-load/readiness timeouts.
Lower-concurrency replacement pointer batches also timed out. Interrupted
reports/logs are retained with `-interrupted`, `-second-interruption` or
`-diagnostic-interruption` suffixes. Text-spacing replacement runs pass, and both
pointer widths pass in the final isolated run after the other jobs finished.
Readiness assertions and timeouts are unchanged; there are no automatic retries.

The new shared test helper captures console/page errors, failed requests, pending
requests and DOM/runtime state when loading fails, then rethrows the original
error and removes its listeners. A real-browser calibration verifies failure
capture, rethrow and listener cleanup. Runners clear stale startup-failure output
at the beginning of a new run; retain an interrupted directory before rerunning.

The diagnostic attempt at
`dist/reports/layout-gap-pointer-chromium-1280-diagnostic-interruption/startup-failure.json`
captures **net::ERR_NETWORK_CHANGED** on localhost stylesheet and runtime-module
requests. The document was complete but the runtime was absent and the gallery
unrendered. This explains that captured failure; it does not prove every previous
timeout has the same cause or establish the source of network-change events.
The successful isolated runs do not prove concurrency caused the interruptions.
Host/browser network-change diagnosis remains separate from component acceptance.

## Handoff and limits

The [component-free network diagnosis](localhost-network-diagnosis.md) now
reproduces a local module cancellation during WSL interface address/route resets.
Next correlate Windows metric changes with those resets without changing host
settings. Then extend dedicated checks to text, icon and avatar.
Coverage remains 86 of 122 page compositions, with 36 remaining.

Retain the raw Firefox native-select tap→Home/Enter failure and its separate
passing keyboard evidence; this batch neither reruns nor closes it. Earlier
Chromium native-editing, canonical paginator spacing and inline-prose exception
candidates remain separate. Automated geometry and emulated pointer input do not
establish physical-device, spoken-AT or WCAG conformance acceptance.

After completed matrices and commit/push, context may be cleared. Resume from
this report, `docs/todo.md`, `CLAUDE.md` and the current working tree.
