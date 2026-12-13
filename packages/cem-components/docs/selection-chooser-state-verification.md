# Chooser states and native form constraints

Historical pre-adoption checkpoint, reviewed 2026-12-13. The approved boundary
is now adopted; see [current verification](selection-chooser-form-boundary.md).
The original findings and candidate results below remain unchanged.

This extends the
[separate chooser prototype](selection-chooser-prototype.md) through test-only
variants. The shipped prototype, original dense demos, canonical dimensions,
native selection behavior and supplemental tooltips remain unchanged.

## State coverage

`tools/cem-components/selection-chooser-state-probe.mjs` serves the original
prototype with bounded declarative attribute/payload variants. Each report saves
the served markup and original source hash; final runs also retain their probe
source. It does not add application JavaScript behavior or alter the original
probe and its assertions.

The five cases cover:

- Readonly native inputs in both routes: typing and picker activation do not
  change the value; the named dense input remains a successful form control.
- Disabled timepicker owners in both routes: native inputs/toggles are disabled,
  pointer attempts do not edit/open them, and submission omits the disabled value.
- Required drafts: incomplete/malformed, out-of-bounds and empty strings remain
  unchanged across both routes. Native submission is blocked, the visible dense
  input receives focus, reset restores the initial value, and alternate editing
  can recover a valid value.
- Native pattern constraints: an in-range time can fail the authored pattern
  without becoming a time-parser custom error. Recovery clears the constraint.
- Authored options: labels retain separate values; explicitly disabled and
  out-of-bounds rows reject pointer commits, keyboard navigation skips them, and
  valid free-typed/unlisted values and optional empty values remain accepted.

The existing contract uses interval for generated choices, not typed-value
validation. Disabling an option blocks choosing that row; it does not prohibit
typing its otherwise valid value. These tests preserve those distinctions.

Checks retain native input identity/value/selection through an unchanged dialog,
exact dense control dimensions after reset, inherited `0px`/`3rem` density zones,
one named form entry, native reset and actual GET submissions to local receipts.
Pointer checks use native mouse/touch input, verify the disabled row under the
pointer and retain trusted events. A disabled-row click can dismiss the popup
through native focus loss; no input/change/submit event or value mutation follows.

## Reproduced runtime failure and repair

Both browsers failed when a user typed a value matching a disabled option while
the time popup was open. The active index could refer to that disabled option,
so `activeOptionId()` returned an empty string. The scroll helper nevertheless
called `querySelector('#')`, rejecting rendering settlement.

The new canonical `TypedDisabledChoice` story fails on that exact error before
the repair (seven existing stories pass). The shared time-input helper now
queries/scrolls only when it has an actual active option ID. It does not change
validity, option availability, focus, input value, caret, or commit semantics.
All 14 focused timepicker/time-range stories pass afterward, including identity,
selection, native form value and continued keyboard navigation. The runtime build
and the native-browser custom-choice repeats pass.

## Form-ownership finding

The original composition keeps the alternate native input inside the submitting
form even when its dialog is closed. Its missing name prevents duplicate data,
but does not remove it from constraint validation. Both browsers report that the
invalid hidden input is not focusable. The visible dense input is correctly
focused and submission is rejected; the console finding remains open.

The runner records both controls' names, validity, visibility and form-owned
invalid events. Results with this warning are labelled
`assertions-passed-with-validation-finding`, separately from clean passes.
No production form-ownership change is included.

A separate `--ownership-candidate` fixture places the alternate outside the
submitting form and explicitly associates reset/submit actions with the dense
form. It requires original-profile evidence and compares visible layout and
dense dimensions before interaction. Candidate results are separate from the
original composition and do not authorize adoption.

## Evidence and limits

Evidence lives in `dist/reports/selection-chooser-states-01/`; aggregate counts
and independent process exits are retained in `verification.json`.

| Evidence | Chromium | Firefox | Interpretation |
| --- | --- | --- | --- |
| Original state/form matrix | 35 cases | 35 cases | 21 clean + 14 with the validation finding per browser |
| Actual GET submissions | 49 | 49 | Exactly the expected named values; disabled inputs omitted |
| Blocked invalid submissions | 63 | 63 | Visible dense control focused; 63 hidden-alternate warnings per browser |
| Disabled-row pointer hits | 28 | 28 | No commit/input/change/submit; keyboard skip checked separately |
| Separate form-ownership candidate | 5 clean cases | 5 clean cases | Wide Light/fine only; identical measured initial layout and dense dimensions |

Each full matrix covers five cases in seven profiles: 1280px Light/fine,
320px text-spacing Light/Dark/Contrast-light, 320px text-spacing Light/coarse,
and 320px text-spacing forced Light/Dark. The candidate covers all five cases
at 1280px Light/fine; its 14 total GET submissions and 18 blocked invalid
submissions have no hidden-input validation warnings. Candidate narrow/theme
coverage is still required before acceptance. All four observed processes exit 0.

The focused story regression goes from 1 failure/7 passes to 14 passes across
the timepicker and time-range files. Runtime build and declarative verification
pass. All 1,581 earlier chooser/forced-label artifacts and the separate 543-path
historical manifest retain their hashes. The shipped prototype and original
chooser probe are unchanged. Existing style-gate failures were not rerun or
reclassified; no styles changed in this work.

Retained failures include the manually terminated first pilots (their actions
had no explicit deadline), bounded Done-button interception by an open time
popup, the unsupported assumption that a disabled-row click must leave the popup
open, both native typed-disabled-value errors, and the failing story before the
runtime repair. The probe now bounds actions at ten seconds and dismisses an
open child popup with native Escape before using the dialog's Done button.
Historical runner exit-143 causes and raw native-input failures are not rewritten.

Emulated touch/forced colors are not physical-device or spoken accessibility
acceptance. These checks do not establish native undo after cross-control value
replacement, general equivalent-control acceptance, or closure of canonical
target findings. CEM REM/density tokens govern sizing; no invisible hit extension,
new pixel floor or alternate validation timing is introduced.

## Next decision

The owner approved the demo-only form boundary after this checkpoint. Follow
the [adoption verification](selection-chooser-form-boundary.md), then assess
multiple-selection synchronization through existing declarative contracts. Stop
before a new shared capability or state/commit policy. Keep the five independent
existing style-gate findings and device acceptance separate.

## Reproduction

These historical commands refer to the runner at commit `61ab575d`; the old
candidate mode is no longer used by the adopted-source runner. Current commands
are in the [adoption report](selection-chooser-form-boundary.md#reproduction).
Use fresh output directories; existing paths are refused. Run each browser
independently through the process observer:

```sh
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <evidence-dir> chromium --matrix
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <evidence-dir> firefox --matrix
node tools/cem-components/observe-process.mjs <candidate-process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <candidate-dir> chromium --ownership-candidate --baseline=<chromium-evidence-dir>
node tools/cem-components/observe-process.mjs <candidate-process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <candidate-dir> firefox --ownership-candidate --baseline=<firefox-evidence-dir>
yarn nx run cem-elements:test packages/cem-components/src/components/cem-timepicker/cem-timepicker.stories.ts packages/cem-elements/src/lib/time-range-input.stories.ts
yarn nx run cem-elements:build
yarn nx run @epa-wg/cem-components:verify-declarative
```

Modern Web Guidance's `forms` guide informed native constraints, explicit button
ownership and real submission checks ("use native constraints"). CEM REM/density
contracts retain sizing precedence; existing validation timing is preserved.
