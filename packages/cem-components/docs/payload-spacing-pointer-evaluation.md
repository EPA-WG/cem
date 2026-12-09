# Tab, step and tree-item text-spacing/pointer evaluation

This batch registers six property/gallery pages for passive declarations consumed
by tabs, steppers and trees. Dedicated spacing/target fixtures now register
104 of 122 page compositions; 18 remain. It follows the
[preview demo-gap review](preview-demo-gap-review.md). Coverage registration does
not close native-input acceptance or the remaining spacing inventory.

## Checks and boundaries

A shared semantic probe inspects passive content containment and absence of
independent roles/tab stops; separate owner checks verify geometry. Keyboard and
pointer runs remain separate. Property checks edit labels, project content, round-trip
boolean metadata and direction, then restore authored values. Tree-item projected
content includes the nested child declaration. Gallery probes inspect all five
authored theme owners; representative native activation uses the Light example.
The page theme/system scheme, viewport, density and pointer context vary across
the complete matrix; authored fixed gallery themes keep their own boundaries.

Native gallery pointer checks activate a tab and edit/restore its retained draft,
select the optional step and reject a return to the completed non-editable step,
and collapse/expand a tree branch while retaining disabled-child semantics.
Disabled tab/tree controls are checked without forced activation. The completed
step rejects return input; restoring the example uses its public `selectedIndex`
API, matching the existing keyboard fixture. That reset is not claimed as a
successful pointer return to the non-editable step.

Text-spacing checks add state observations to the existing keyboard suite,
including owner navigation, disabled-item handling, step header status visibility,
projected content and exact authored-style/control-geometry restoration. Native
click/tap activates editors; keyboard commands then edit them. Emulated coarse
input does not prove physical touch, virtual keyboards or spoken assistive tech.
No component, runtime, demo markup, shared CSS, theme, tooltip or density changes.

## Fixture correction and raw evidence

The first pointer pilot is retained under `dist/reports/payload-pointer-pilot`.
Its step-gallery rejection test called Playwright's locator click on an
`aria-disabled` header. Playwright refused actionability before dispatching input,
so its timeout is fixture evidence, not a native component rejection failure.
That pilot was stopped instead of repeating the same precondition timeout.

The corrected negative test scrolls the header into view, verifies its center
hit-tests to the header/descendant, confirms it is not natively disabled, then
uses native mouse/touchscreen coordinates. It asserts that selection remains on
the optional step. No synthetic event, force option or production workaround is
used. The original timeout remains separate from fresh corrected evidence under
`payload-pointer-pilot-native`; the spacing pilot is `payload-spacing-pilot`.

## Reproduction

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/payload-pointer --payloads --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/payload-spacing-1280 cem-tab,cem-tab-gallery,cem-step,cem-step-gallery,cem-tree-item,cem-tree-item-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/payload-spacing-320 cem-tab,cem-tab-gallery,cem-step,cem-step-gallery,cem-tree-item,cem-tree-item-gallery --spacing-interactions --width=320
```

Reports are split into `payload-{pointer,spacing}-{browser}-{width}` directories
under `dist/reports/`. A focused follow-up under
`payload-spacing-states-{browser}-{width}` adds explicit optional-step and
collapsed-tree measurements on the two gallery pages. Its 336 conditions replace
the corresponding spacing rows by browser/page/viewport/pointer/theme/density;
count unique configurations rather than adding duplicate executions. The base
runs and original pilot remain retained. Each full matrix plans 1,008 conditions: six pages,
Chromium/Firefox, 1280px/320px, fine/coarse input, seven theme/system schemes and
three densities. Remote fonts/network requests are blocked. Failed interaction
conditions keep their assertion and event trace; collection reloads only before
the next condition and never converts a failure into a pass.

## Results and next steps

The narrow Chromium text-spacing pilot passes 18 conditions. The corrected
pointer pilot passes all 72 Light-theme conditions across both engines, both
pointer profiles and all three densities at 320px.

All **1,008 pointer conditions pass**: Chromium 148.0.7778.96 and Firefox 150.0.2,
252 conditions for each browser/pointer profile. Each of the four width/browser
processes exits 0. The matrix measures **17,136 closed targets** and **122,808
changed-state targets** across **6,048 changed-state observations**. The
native-coordinate step rejection check passes in both pointer profiles.

All **1,008 unique text-spacing conditions pass**, with **18,816 exact control
restorations**, zero restoration differences and **4,872 changed-state
observations**. All 336 super-compact page conditions restore their original
control geometry and authored styles. The 336 focused gallery follow-up
conditions all pass and replace their earlier rows in these unique counts.
Keyboard evidence remains independent of pointer results; this family does not
resolve earlier raw native-select or rapid-tap failures. Aggregate evidence is
in `dist/reports/payload-verification.json`.

The Nx declarative architecture gate, modified-module syntax and diff checks
pass. Production components, demo markup, shared styles, tooltips and canonical
density floors remain unchanged.

| Candidate owner | Closed observations | Changed-state observations |
| --- | ---: | ---: |
| Property fields | 616 | 6,160 |
| Links | 1,512 | 9,072 |
| Total | 2,128 | 15,232 |

Field candidates are value/label/class on tab and step, plus
value/icon/kind/label/class on tree-item: 56 configurations per field. No
additional consuming-owner target conflict is recorded in this inventory; that
does not close the earlier canonical-row findings from other families.

Review demo-owned gaps/utility links and consuming-owner targets separately.
Preserve canonical rows, tooltips, zero super-compact floors, the earlier raw
Firefox native-select failure, Chromium rapid-tap restoration failures and their
separate keyboard evidence. Rectangular candidates are repeated configurations,
not unique targets or an automatic conformance result. After this family's
spacing review, continue with option, option-group and theme-switch pages.
Clear context after commit/push and resume from this report and `docs/todo.md`.
