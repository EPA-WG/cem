# Separate normal-density chooser prototype

Date: 2026-12-12. The owner selected the prototype path in the
[selection-row brief](canonical-selection-row-decision.md). Shared sizing policy
and canonical target acceptance remain unchanged.

## Implementation

The isolated [sample](../prototypes/selection-chooser.html) uses production
`cem-select`, `cem-timepicker`, `cem-dialog` and `cem-action` through CEM-ML.
Existing dense controls remain under explicit `data-cem-density="super-compact"`;
the separate chooser and its launcher inherit an explicit normal boundary.
Spacing consumes `--cem-gap-group` and `--cem-inset-container`. No pixel sizing,
new token family, invisible hit extension or component override is added.

One slice owns each value. Native changes bubble to the outer declarative owner
and update both routes. Only the dense original has a submission name, so the
alternate does not duplicate form entries. Native reset restores the authored
initial value through a declarative reset binding. The dialogs use eager bodies
and the shared native-surface behavior for opening, closing and focus return.
Selections commit immediately; Done/Escape dismiss without a rollback. Visible
instructions state that behavior.

This sample covers a grouped single select (including a disabled choice) and
generated time options with bounds and an interval. It remains outside the public
package file list and playground registry. No existing playground, canonical
component, runtime, native-selection helper or tooltip source is edited.

## Verification

Original results in Chromium 148.0.7778.96 and Firefox 150.0.2 follow. The
layout runs exit 0; the initial calibrated interaction runs retain an unresolved
tool exit 143 after all assertion passes and completed teardown logs. See the
[process diagnosis](selection-chooser-process-diagnosis.md) for independently
observed follow-up runs; their results do not rewrite these original outcomes.

| Scope | Result |
| --- | --- |
| Native interaction matrix | 52 assertion-pass states: 26 per browser; original tool exits 143 retained |
| Separate narrow layout checks | 16 states: eight per browser; no measured text clipping or edge overflow |
| Native submissions | 104 real GET requests with exactly one named value each |
| Normal-target samples | 1,488 canonical zone/guard and rectangular target checks |
| Preservation | 543 historical inputs, 61 earlier prototype artifacts and 68 calibration artifacts unchanged |

The ordinary matrix uses Light, Dark and Contrast light, 320px/1280px and
fine/coarse emulation, each with/without text spacing. Each browser also has two
narrow fine-pointer forced-colors states. The layout matrix is narrow/fine only,
with both spacing states for those three themes and forced colors. The runner
asserts the applied page-container theme, ordinary color scheme/background,
contrast outline token and forced-colors media state. Browser forced-colors
overrides to `color-scheme` are recorded without requiring the authored scheme.
Open person and time chooser screenshots were inspected at 320px with text-spacing overrides.

The first Chromium matrix and both final interaction matrices returned tool
status 143 without a shell exit file. Both final runs recorded all 26 state passes
and completed browser/server teardown. Their logs and `process-interruption.json`
remain beside the observations. These establish assertion outcomes, not clean
process completion. The subsequent [process diagnosis](selection-chooser-process-diagnosis.md)
adds separate child/shell exit observation; the historical termination cause remains
unattributed.
A separate direct-process Chromium baseline/text-spacing smoke run exits 0
(`selection-chooser-process-smoke-01`, two states, excluded from matrix totals).
It does not explain or clear either full-run interruption.

Detailed totals and retention hashes are in
`dist/reports/selection-chooser-01/verification.json` and its retention manifests.
The 543-file historical manifest remains in `canonical-row-decision-01`; it
includes 528 failure-report files, some empty. These are preservation inventories,
not counts of distinct failures. The original pre-calibration summary remains
`pre-theme-calibration-verification.json`; it is not current theme acceptance.

The focused runner performs native clicks or emulated taps and native keyboard
editing. It checks both directions of selection, disabled-option state, native
Tab return and focus, and unchanged values/selection/DOM identity when a dialog
opens and closes without editing. Ctrl+Z returns the edited time to its initial
value and updates its alternate. Each successful state performs two real native
GET submissions into new tabs; a receipt response avoids initializing another
prototype, while preserving the actual request and exact form values.

Normal targets must resolve the canonical `3rem` coupling zone and `0.5rem`
guard and have a measured rectangle of at least 24 × 24 CSS px. Dense option
rectangles are compared before/after interactions; their zero coupling zone and
`1lh` row minimum stay intact. This is representative geometry, not exhaustive
hit-shape acceptance. Separate layout runs check visible text clipping and edge
overflow with both dialogs open, including the time popup. Forced colors are
separate emulated cases, not a physical-device or spoken-accessibility pass.

The runtime and browser keep their native selection behavior. New checks do not
replace old rapid-tap/native-editing assertions, rewrite their outcomes or add a
deliberate-touch timing profile. The existing declarative architecture gate passes
from its unchanged cache. This new sample is additionally exercised through its
browser runner; that cached gate alone does not validate its interactions.

## Retained pilot failures

Every failed pilot remains separate under `dist/reports/selection-chooser-*`:

- Chromium pilots 01/02 could not open the person dialog. The sample incorrectly
  requested retained materialization with an eager body. Removing that unsupported
  combination uses the existing eager-body contract; no runtime repair was needed.
- Pilot 03 reached reverse selection but did not update the outer shared value.
  A binding inside the dialog's captured payload was not an outer application
  binding. Moving the declarative listener to the outer dialog owner consumes the
  existing bubbling change event. The time binding uses the same owner pattern.
- Pilot 04 tried to click the alternate launcher while the dense time popup
  covered it. The corrected sequence dismisses that popup with native Escape
  before opening the alternate. The raw obstruction remains recorded; no forced
  click, overlay removal or geometry override is used.

The first Chromium matrix also retains `process-interruption.json`: the tool
reported exit 143 after all 26 state records, without a shell exit file. No cause
is established. Later calibrated runs logged completed teardown but the same
tool status recurred. Later independent process evidence is recorded in the
linked diagnosis rather than replacing these historical failures.

Pilot 05 passes the initial synchronization/reset route; pilot 06 passes the
expanded Chromium route in baseline and text-spacing states. These pilots are
not added to the final matrix totals.

## Theme calibration and visual findings

The first complete runs changed an HTML-root theme class but did not assert its
computed scheme. Their Dark states still rendered light colors. All five early
matrix/layout directories remain diagnostic evidence, not final theme acceptance.
The prototype now follows existing demos with a `data-theme` page container.
A separate 12-case Chromium/Firefox CSS calibration records that root Dark stays
`color-scheme: normal` while the body boundary correctly resolves Dark. Root
installation was a canonical-theme follow-up at this checkpoint; the subsequent
[root repair](selection-chooser-repair.md) is now implemented.

The first calibrated runs also retain two fixture assertion errors: Contrast
light was incorrectly expected to use `Canvas` (that belongs to Native), and
forced colors was incorrectly expected to retain an authored `color-scheme`.
The final probe checks contrast's outline token and the actual forced-colors
media state, while retaining computed browser values. The corrected layout-04
runs provide clean-exit layout evidence. Chromium-04/Firefox-03 provide the
calibrated interaction assertion evidence, with process outcomes kept separate.

Screenshot review additionally found obscured selected-option labels in the
Chromium narrow forced-colors/text-spacing image. At that checkpoint the visual
finding remained open:
passing interaction/rectangle/text-overflow checks is not readable-paint or
contrast acceptance. The screenshot and `visual-review.json` retain the finding;
diagnose canonical selected-option painting separately without changing native
selection or hiding the original evidence. The dark page's surrounding document
canvas also stays light; include that in the root-theme follow-up.

The subsequent [visual diagnosis](selection-chooser-visual-diagnosis.md) reproduces
both findings, verifies an isolated root-selector candidate and compares paint
alternatives. It retains these original screenshots. The subsequent
[root/timepicker repair](selection-chooser-repair.md) and
[bounded rich-label compiler/select repair](forced-rich-label-implementation.md)
are implemented; the original raw evidence remains unchanged.

## Remaining acceptance and next work

The current scope does not establish a general equivalent-control exception.
The [state/form extension](selection-chooser-state-verification.md) now records
readonly/disabled routes, invalid drafts, custom options and native constraints.
The approved [form boundary](selection-chooser-form-boundary.md) now makes the
dense editor the sole form-validation owner, with the alternate outside that
form and explicit reset/submit association. Original validation warnings remain
in their historical evidence. The [multiple-selection assessment](selection-chooser-multiple-assessment.md)
confirms a missing shared capture/write-back contract. The subsequent
[typed contract proposal](../../../docs/cem-typed-multi-value-contract.md) is complete;
adoption before native implementation is the next step. Stop before a new shared capability or state/commit policy. Keep
historical exit-143 capture conditional on recurrence, using the process observer
in the linked diagnosis.

Also retain future application ownership and discoverability review, all-theme
and broader typography/OS text-scale/native-zoom coverage, physical touch/pen,
IME, spoken accessibility,
and native undo semantics after an actual cross-control value replacement.
Unchanged-dialog undo evidence does not establish the latter. No completed
component-family matrix is reopened merely because these acceptance items remain.

## Reproduction

```sh
node tools/cem-components/selection-chooser-probe.mjs dist/reports/selection-chooser-chromium-04 chromium --matrix
node tools/cem-components/selection-chooser-probe.mjs dist/reports/selection-chooser-firefox-03 firefox --matrix
node tools/cem-components/selection-chooser-probe.mjs dist/reports/selection-chooser-layout-chromium-04 chromium --layout-only
node tools/cem-components/selection-chooser-probe.mjs dist/reports/selection-chooser-layout-firefox-04 firefox --layout-only
yarn nx run @epa-wg/cem-components:verify-declarative
```

Use fresh directories when rerunning. The probe refuses existing output paths.
Each completed state is retained before the next begins; a failure writes its
original assertion, diagnostics, HTML and screenshot and exits nonzero.
Modern Web Guidance's forms guide informs explicit labels, button types, native
validation/submission and keyboard checks. CEM's REM/density contracts govern
sizing instead of the guide's blanket touch-target/padding recipes.
