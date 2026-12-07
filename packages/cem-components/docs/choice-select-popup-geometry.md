# Choice-select popup geometry

On 2026-12-07 the owner approved shared popup geometry for the generic
`choice-select` capability, including application selects. This resolves the
ownership decision in the [collection demo-gap review](collection-demo-gap-review.md).

## Failure and repair

The larger demo-owned gaps exposed a select positioned below its trigger without
viewport fitting. Chromium coarse input at 320px, Dark, normal density placed the
Channel popup bottom at 915.296875px in a 900px viewport. Five delayed samples
retained the same bounds: this was persistent overflow, not an early assertion.

Choice-select now acquires a shared surface-geometry lease for its committed
open popup. The lease fits it at logical `block-end start`, matches the trigger's
minimum inline size, and uses the existing flip/shift/resize solver. The existing
shared observer tracks panel/anchor size changes and schedules viewport resize
and captured scroll updates. No component-specific controller or duplicate
positioning solver is added.

Choice-select retains ownership of visibility, selection, keyboard behavior,
active-descendant focus and dismissal. Geometry is fitted before revealing the
active row within the listbox. Owned geometry attributes survive reconciliation;
closing, replacing the popup, changing presentation or disconnecting releases
styles, observers and queued work. Reconnection acquires geometry for the current
rendered popup. No geometry pixels enter portable selection state.

The canonical declaration exposes its existing row-count height limit through
`--_cem-popup-max-height`, which the shared fitter already consumes. This retains
the canonical popup cap while allowing viewport constraints to reduce it further.
The component still owns paint and row dimensions; supplemental tooltips and
super-compact token floors are unchanged. This change does not promote the popup
to a new native top-layer visibility owner.

Modern Web Guidance's `viewport-aware-dropdowns` guide says “layer that pattern's
full semantics and keyboard contract on top of the positioning techniques”. The
integration retains the select's combobox/listbox contract and reuses the shared
browser-compatible geometry fallback rather than replacing selection with a menu
or introducing an unrelated popover lifecycle.

## Focused verification

- The exact six-condition Chromium/coarse/320px Light-to-Dark replay passes.
  The previously failing popup remains 238 × 104px and now flips above the
  trigger, spanning y=655.296875–759.296875px inside the 900px viewport.
- A separate fieldset-gallery smoke run passes all 12 Chromium/Firefox
  coarse-input, 320px, Light/Dark density combinations, including native
  selection, reset and disabled ownership. Evidence:
  `dist/reports/choice-geometry-gallery-smoke`.
- All 31 select and shared surface-geometry stories pass. The new lifecycle story
  covers bottom-edge flipping, top-edge placement, RTL, anchor resizing, queued
  scrolling, canonical row-count limits without shrinking rows, Escape restore,
  pointer commit, replacement, disconnect cancellation, reconnect and listbox mode.
- Runtime build and declarative verification pass. Focused lint has no errors;
  its 19 non-null-assertion warnings are on unchanged lines of the select stories.
- Two choice-validation stories fail before producing their expected controls.
  An isolated replay using the committed pre-change choice-select implementation
  reproduces both failures. They were a separate fixture follow-up, not a geometry
  regression; the repair is recorded below. Logs: `/tmp/choice-geometry-validation-baseline.log`
  and `/tmp/choice-geometry-stories.log`.

```sh
yarn nx run cem-elements:build
yarn nx run cem-elements:test --args='packages/cem-components/src/components/cem-select/cem-select.stories.ts src/lib/surface-geometry.stories.ts'
yarn nx run @epa-wg/cem-components:verify-declarative
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-geometry-pilot --collections --pages=cem-fieldset --browser=chromium --pointer=coarse --widths=320 --themes=light,dark
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-geometry-pointer --collections --pages=cem-fieldset,cem-list,cem-suggestions
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-geometry-spacing-1280 cem-fieldset,cem-list,cem-suggestions --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-geometry-spacing-320 cem-fieldset,cem-list,cem-suggestions --spacing-interactions --width=320
```

The full changed-page pointer runs are split by browser at
`dist/reports/choice-geometry-pointer-{chromium,firefox}`. Text-spacing reports
are `dist/reports/choice-geometry-spacing-{1280,320}`. These checks cover the three
property pages, not a new whole-library acceptance run. The unchanged galleries
retain their prior evidence; physical-device and assistive-technology acceptance
remain separate.

## Text-spacing verification

All **504** planned changed-page text-spacing conditions pass across Chromium
and Firefox, 1280px/320px, fine/coarse input, seven theme/system-scheme
combinations and three densities. All **12,432** control restoration observations
match, and all **336** open-state observations fit without document overflow or
non-source text clipping/edge overflow.

## Completed pointer matrix and next work

All **504** planned pointer conditions pass (252 per browser), including **168**
native property-radio readonly/default round trips and **336** open-state
observations. The matrix measures **12,432** closed targets and **504** open
targets. All 756 former closed non-link candidates remain cleared. Compared with
the pre-gap baseline, **3,136** super-compact native-control heights and **168**
open-target heights are unchanged; every super-compact coupling floor remains
zero. The audit verifies the exact planned configuration set, not just totals.

The remaining **1,008** closed link candidates comprise 336 prose-link and 672
reference-row observations. **112** open canonical select-row candidates remain
intentionally unchanged. These rectangular findings are not WCAG conformance
claims or physical-device acceptance.

The popup ownership decision and collection changed-page verification are now
complete. The two pre-existing choice-validation fixtures are subsequently repaired
below. Next extend text-spacing/pointer coverage to datepicker, timepicker and slider; review
reference-link rows separately. Dedicated spacing/target coverage remains 32 of
122 page compositions (90 outside the matrices). Clear context after this work
is committed and pushed, before starting the next acceptance batch.

## Validation-fixture repair (2026-12-07)

The two historical failures above are resolved by correcting their shared fixture
mount helper. The fixture declared `capability="choice-select"` but omitted the
required declaration-owned payload vocabulary. `normalizeChoiceOptions` therefore
threw `cem.choice.payload_contract` in `beforeRender`, before either fixture could
produce a validation anchor. An additional one-second diagnostic wait left the
same empty render; timing was not the cause. Template attribute/content changes
and declaration-scope isolation alone also failed to resolve it.

The helper now declares a flat payload contract for `cem-option` in the unqualified
and HTML namespaces. It explicitly authors `type="text/cem-ml"` and puts source
text in the template content fragment, and asserts declaration diagnostics before
mounting the form. The original focus, validity, form submission, retained-node
and replacement assertions remain intact. Temporary tracing and scope experiments
were removed. No runtime, canonical component, tooltip or density code changed.

The isolated two-story run and all **39 stories across four focused files** pass.
Focused ESLint passes without warnings, and `git diff --check` passes. Reproduce
the focused regression set with:

```sh
yarn nx run cem-elements:test --args='src/lib/choice-validation.stories.ts src/lib/choice-payload-contract.stories.ts src/lib/surface-geometry.stories.ts packages/cem-components/src/components/cem-select/cem-select.stories.ts'
```

Diagnostic logs are `/tmp/choice-validation-error.log` (original payload-contract
exception) and `/tmp/choice-validation-contract.log` (isolated pass). A separate
runtime follow-up should investigate why this pre-render exception did not reach
the fixture through `whenRenderSettled` or `diagnosticsFor`; this fixture repair
does not change runtime error propagation. The existing 504-condition pointer and
text-spacing evidence remains valid for the unchanged production implementation.
