# Chooser form-boundary adoption

Reviewed 2026-12-13. The owner approved the demo-owned boundary after the
[separate wide candidate](selection-chooser-state-verification.md). The time
section of `prototypes/selection-chooser.html` now uses that composition.

## Ownership and preserved behavior

Only the dense time input belongs to the submitting form. The alternate dialog
sits beside the form, inside the same section and shared declarative slice.
The reset and submit actions use the existing `form` attribute to associate their
native buttons with `chooser-time-form`. This ID has a real form-association
purpose. Reset still bubbles to the section's existing slice binding and restores
both routes. Alternate edits still synchronize immediately; Done/Escape close
without reverting them.

No runtime, canonical component, tooltip, selection handling or CSS changes are
needed. Both dense control declarations and the person section are unchanged.
Existing CEM group-gap/container-inset tokens and inherited density boundaries
remain: super-compact has a zero coupling minimum; the larger route restores
normal density. Form ownership does not add hit extensions or pixel floors.

## Verification

The state probe now tests the adopted composition, without a candidate rewrite.
Its only markup variants are the five existing state/constraint/option cases.
Every case checks the native form's sole input, the alternate's absent form owner,
and both external buttons' native form association. The original pre-repair
matrix remains the baseline for exact initial visible control rectangles and
dense geometry. Final dense geometry is also compared with each case's start.

The seven profiles per browser are:

- 1280px Light with fine pointer.
- 320px with text spacing in Light, Dark and Contrast-light, fine pointer.
- 320px Light with text spacing and emulated coarse/touch input.
- 320px with text spacing and forced colors in Light and Dark.

All **70 state cases pass**, 35 per browser, including the 60 narrow cases.
There are **zero hidden-input validation-focus warnings**, 98 actual GET receipts,
126 blocked invalid submissions and 56 disabled-row pointer hits. All initial
visible control rectangles and dense dimensions match the pre-repair baseline;
post-reset dense dimensions also match. Both processes exit 0.

The unchanged base probe passes four additional wide cases (each browser with
and without text spacing), including person/time interaction, reset and native
submission. Its two processes also exit 0. The declarative gate passes (Nx cache).
No shared-runtime or compiler changes require a rebuild in this scope.

Evidence is written only to new paths under
`dist/reports/selection-chooser-boundary-01/`; `verification.json` records counts
and process exits. All 1,851 retained chooser/paint artifacts and the separate
543-file historical manifest match their hashes. The person section, dense time
declaration and original base probe are unchanged. Screenshot spot review of
narrow Light invalid, Dark readonly and forced-Dark invalid states confirms the
expected visible layout; this is not a new contrast or device-acceptance audit.

The independent process observer records exits separately from assertions.
Native constraints, visible invalid focus, exact draft strings, readonly/disabled
routes, disabled-row hits, keyboard skipping, input identity/selection, native
reset, one named form value and actual GET receipts remain asserted. The adopted
boundary additionally requires zero hidden-input validation-focus warnings.

## Retained evidence and limits

The previous 70-case matrix remains unchanged: 42 clean cases and 28 cases with
126 hidden-alternate warnings. Its ten wide candidate cases also remain separate.
New passing results establish the approved repair; they do not relabel those
original observations, previous runner failures or raw editing/device failures.

The unchanged base chooser probe checks the shipped page's person and time
selection routes separately from the state variants. These bounded browser
checks do not establish physical touch/pen/IME, spoken accessibility, broader
OS text scaling or native undo after cross-control value replacement. Canonical
target findings and the five independent style-gate findings remain open.

## Next work

The [multiple-selection assessment](selection-chooser-multiple-assessment.md)
now confirms capture/write-back gaps in the existing declarative contracts.
The [typed contract design](../../../docs/cem-typed-multi-value-contract.md) is now
complete and awaits adoption before native implementation or chooser extension.
Stop before an unapproved capability or selection/commit policy. Completed matrices are
repeated only for a relevant change or failure.

## Reproduction

Use fresh output/process directories. The old `--ownership-candidate` flag now
fails explicitly: the adopted source is the subject of verification.

```sh
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <evidence-dir> chromium --matrix --baseline=dist/reports/selection-chooser-states-01/matrix-chromium
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-state-probe.mjs <evidence-dir> firefox --matrix --baseline=dist/reports/selection-chooser-states-01/matrix-firefox
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-probe.mjs <evidence-dir> chromium
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-probe.mjs <evidence-dir> firefox
yarn nx run @epa-wg/cem-components:verify-declarative
```

Modern Web Guidance's `forms` guide informed native constraint/submission checks
("use native constraints") and explicit button semantics. CEM REM/density
contracts govern sizing; existing validation timing is preserved.
