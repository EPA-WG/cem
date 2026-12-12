# Original sample interaction verification

Date: 2026-12-12. The user approved ancestor-scrollport handling only for the
opt-in shared `focus-reveal` capability. The plaintext editor's default helper
call remains viewport-only. The earlier demo wrappers and all historical failures
remain in the [pilot report](original-sample-interaction-pilots.md).

## Runtime repair and focused evidence

A focused control can fit inside the browser viewport while being clipped by a
nested scrollport. The capability now checks each scrollable ancestor's client
area, including borders and scrollbars. It uses immediate native nearest scrolling
and corrects any remaining fitting-axis delta from inner to outer scrollports.
Native top-layer boundaries stop the ancestor walk. Oversized axes retain native
scrolling; the correction does not alter CSS, focus, selection or editor contents.
Queued work still checks connection, ownership and current focus.

The new `AncestorScrollports` story fails before the fix and passes afterward.
It covers nested horizontal/vertical ports, LTR/RTL, large scroll padding, already
visible controls, selection and textarea inner-scroll preservation, redirected
focus, disconnect/reconnect, a popover escaping its ancestors, oversized controls
and the unchanged viewport-only default call. Native and DOM-fallback runtime
paths are both exercised. All four selected stories pass: the new story, the
existing focus-reveal lifecycle story, plaintext-editor lifecycle and portable
focus-reveal checkpoint state. The other 102 checkpoint stories were excluded;
this is not a complete checkpoint-suite claim.

The rebuilt runtime passes all 12 repaired-gallery Light/coarse/320px pilot
conditions: two galleries × two browsers × three densities. Runtime build and
component declarative ownership checks also pass.

## Complete matrix scope

Each final matrix has 672 planned configurations: four pages × two browsers ×
two pointer media profiles × two viewport widths × seven theme/system-scheme
configurations × three densities. Widths are 320px and 1280px. Native theme runs
with both system schemes; the other themes run with their matching scheme.
Remote icon fonts are blocked, so fallback-name scrolling remains part of the
checks. Pilot configurations are not added to the final totals.

The [pilot interaction table](original-sample-interaction-pilots.md#interaction-scope)
defines the representative routes, including the bundle's three editors, all 15
action-matrix buttons, controlled selection, icon command status and two nested
menu levels. This does not turn every gallery variation into an interaction test.

The complete pointer matrix passes all 672 conditions in Chromium 148.0.7778.96
and Firefox 150.0.2. It verifies 55,944 canonical floor observations and 1,848
intermediate states. All 3,360 recorded activations dispatch one trusted click;
consecutive-click `detail` values are 1 for 3,331 activations, 2 for 26 and 3 for
three. The earlier three click-count fixture failures remain separate raw
evidence; no timing or native-selection workaround was added.

The closed geometry retains 546 link and 56 `cem-action` proximity observations.
These are repeated observations, not 602 unique failing controls. The subsequent
[ownership review](original-sample-ownership-review.md) classifies these and the
changed states. The subsequent [demo repair](original-sample-demo-repair.md) records
the utility/form composition changes and their separate verification.

All 672 spacing conditions pass, with 7,896 active, visibly focused and fully
revealed focus checks, 63,000 exact control restorations, 2,016 intermediate
states and 504 accessible specimen-region observations. Neither document overflow
nor documentation/example text clipping remains in those checked states.
Source/code scroll regions are classified separately by the existing probe.

The final audit verifies both complete configuration sets with no duplicates or
missing conditions. Each matrix includes 224 explicit super-compact conditions.
All 512 pre-run historical report hashes match. The successful final runs do not
replace the earlier raw failures, diagnostics or independently corrected pilot.

## CEM contracts and acceptance boundaries

This change introduces no product sizing constants or theme defaults. Existing
demo scroll regions retain inherited CEM REM spacing. Pointer checks verify the
canonical coupling floor at each effective density boundary: `3rem` normal,
`1.5rem` compact only under fine/hover input without coarse input, and `0px`
explicit super-compact on both modalities. The audit also checks the `0.5rem`
normal/compact guard and `0px` super-compact guard, with the requested hover and
any-coarse media profiles. Spacing checks retain exact baseline
control restoration. Supplemental tooltips and native selection are unchanged.

Closed proximity findings, open popup-layer geometry and utility-link wrapping
are classified in the separate ownership review. A successful click or keyboard route does not
grant a target-spacing exception. Existing canonical findings and raw native
editing/pointer failures remain open. Physical touch/pen, spoken AT, forced
colors, OS text scaling and loaded-icon-font acceptance are outside this matrix.

The working tree also contains separately owned OS text-scale opt-in changes.
These runs observe that tree with the normal browser scale; they do not verify
OS scaling or make those unrelated edits part of this repair.

## Reproduction and retained reports

Use the repository Node/Yarn environment. Runtime gates:

```sh
yarn nx run cem-elements:build
yarn nx run cem-elements:test --args='packages/cem-elements/src/lib/focus-reveal-capability.stories.ts packages/cem-elements/src/lib/plaintext-editor-capability.stories.ts packages/cem-elements/src/lib/checkpoint-publication.stories.ts --testNamePattern="Focus.Reveal|Ancestor.Scrollports"'
yarn nx run @epa-wg/cem-components:verify-declarative
```

For each browser (`chromium`, `firefox`), pointer (`fine`, `coarse`) and width
(`320`, `1280`), use a fresh output path:

```sh
node tools/cem-components/text-reflow-probes.mjs dist/reports/spacing-original-final-chromium-fine-320-01 cem-bundle,cem-action-gallery,cem-icon-button-gallery,cem-menu-item-gallery --spacing-interactions --width=320 --browser=chromium --pointer=fine
node tools/cem-components/target-spacing-probes.mjs dist/reports/pointer-original-final-chromium-01 --original-samples --browser=chromium --collect-failures
node tools/cem-components/verify-original-interactions.mjs 01
```

The pointer command runs both widths and modalities for its selected browser.
Do not reuse a retained report directory. `dist/reports/ancestor-focus-01/`
contains process logs/exits, the pre-run failure-report hash manifest and the
matrix audit. The first broad runtime invocation was interrupted to narrow its
scope; a subsequent unquoted regex was rejected by the shell. Their logs remain
separate from the successful focused regression run.
The sequential matrix coordinator was stopped after five complete spacing
profiles so the last three could run independently in parallel. Its scheduling
record and any interrupted startup log are retained separately from final runs.
