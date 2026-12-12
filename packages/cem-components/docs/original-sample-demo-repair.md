# Original-sample demo spacing repair

Date: 2026-12-12. This implements the demo-owned repairs identified in the
[ownership review](original-sample-ownership-review.md). Canonical components,
native selection, supplemental tooltips and explicit super-compact sizing rules
are unchanged.

## Composition changes

The bundle, icon-button gallery and menu-item gallery now use the existing
`.demo-link-group` for their standalone utility rows. It wraps with the inherited
`--cem-gap-group`. All six link labels, destinations and their order are preserved;
the decorative middle-dot separators are removed. Explanatory sentence links
remain prose. The bundle imports only `demo-links.css`.

The action gallery's Native forms example uses a demo-owned grid and a wrapping
action group. `demo-forms.css` contains the new `.demo-form-layout` and the existing
`.demo-form-actions` rule moved unchanged out of `demo.css`. Existing consumers
receive it through an import; the action gallery imports the narrow stylesheet
directly. No global page layout rule is added to that gallery.

Both layouts consume CEM group gaps: `0.75rem` normally, `0.5rem` for eligible
fine/hover compact input and explicit super-compact. Compact coarse input retains
the normal gap. The [D1 relationship contract](../../cem-theme/src/lib/tokens/cem-dimension.md#61-relationship-gaps-between-items)
and [D2 density contract](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
remain authoritative. No new literal pixel spacing, component minimum, invisible
hit extension or copied theme default is introduced.

The form keeps its field name/default value, required constraint, form ID,
GET method, new-tab target, submit/reset/button types and external submitter
association and overrides. Moving its label into a grid changes the label's
layout/clickable area; the native input rectangle remains independently checked.

The new stylesheet is included in the package file list and verified by the
package gate. That gate now includes root CSS files in its Nx inputs, so a change
to these shipped demo assets invalidates its cache.

## Verification scope

The first repaired narrow geometry pilot passes all 24 Light conditions in
Chromium. After correcting fixture-only assertions, both narrow/coarse spacing
pilots pass all 12 conditions each. Corrected native-form pilots pass three
fine-pointer conditions per browser, each exercising baseline and text-spacing
states. Pilots are not added to the final matrix totals.

All complete matrices and the combined preservation audit pass:

| Scope | Result |
| --- | --- |
| Text-spacing interactions | 672 conditions; 7,896 fully visible focus checks; 63,000 exact control restorations |
| Native click / emulated tap | 672 conditions; 3,360 trusted activations; 1,848 changed states |
| Separate native-form route | 168 configurations; 336 baseline/text-spacing sequences; 672 native submissions |
| CEM layout and sizing | 1,680 demo group-gap samples; 55,944 canonical floor/guard checks; 224 explicit super-compact conditions in each main matrix |
| Source and preservation | Six utility links preserved; 516 historical report hashes and eight retained pilot files unchanged |
| Package / declarative gates | Both pass; the package includes the new stylesheet |

Chromium 148.0.7778.96 and Firefox 150.0.2 cover seven theme/system configurations,
three densities, fine/coarse emulation and 320px/1280px widths. All repaired utility
and form candidates are clear in closed and measured changed states. The 210
sentence-link observations retain their original peer sets and contextual status.
The reconciled ledger checks 563 inputs, including 528 failure-report files
(some are empty arrays, not 528 failures).

The user approved one wide-layout difference on 2026-12-12: the external submitter
stretches to its demo container, whose intrinsic width decreases when the form
is split into rows. In Chromium at 1280px, normal width changes from 620.05px
to 348.17px; super-compact changes from 524.05px to 295.88px. Heights are unchanged.
This is a demo container effect, not a change to canonical sizing tokens. The
preservation audit records this width change separately, while continuing to
require unchanged height and unchanged dimensions for all other native controls.
Across 38,136 native target comparisons, only the 84 approved wide external-button
widths differ. The 168 associated form-label areas also change with the grid;
the input rectangles do not.

The existing representative pointer sequences remain separate from the new
native-form route. The latter checks pointer focus/editing, forward/reverse Tab
order, non-submitting command behavior, native reset, required validation and
two real GET submissions into new tabs. One valid submission encodes punctuation
and Unicode with the submitter's name/value; the external submitter bypasses the
required constraint and retains its destination fragment and submission overrides.
The browser constructs the request and opens the tab; the test server response
is replaced with a minimal receipt to avoid initializing a second gallery.
No submit event is cancelled and no native selection or control value is forced.
Each sequence runs both normally and with text-spacing overrides, then restores
the original field value and removes its temporary observation listeners/styles.

## Retained pilot failures

Earlier pilot attempts are preserved with their original logs and JSON reports.
They are not product regressions or acceptance passes:

- The first native-form expectation omitted Playwright's explicitly retained
  `submitter: undefined` field on reset events. All six conditions failed that
  new fixture assertion. The expectation now includes the field.
- Subsequent partial form pilots tried to clear selected text by typing an empty
  string, which emits no deletion. The fixture now sends native Backspace after
  Select All. Original failed/partial runs remain separate.
- The new gap assertion initially expected compact spacing under coarse input.
  The corrected assertion follows the existing CEM fine/hover/no-coarse gate;
  it does not change CSS or relax that policy. Both first narrow spacing failures
  and interrupted form pilots are retained.

Timeouts, original pointer cadence and product selection behavior are unchanged.
Successful keyboard or form evidence does not clear historical rapid-tap or
Firefox paginator failures. The 210 sentence-link observations remain contextual;
they are not a blanket target-size exception. Existing canonical findings and
physical-device/spoken accessibility acceptance remain open.

## Reproduction

```sh
yarn nx run @epa-wg/cem-components:verify-package
yarn nx run @epa-wg/cem-components:verify-declarative
node tools/cem-components/target-spacing-probes.mjs dist/reports/pointer-original-repair-chromium-01 --original-samples --browser=chromium --collect-failures
node tools/cem-components/target-spacing-probes.mjs dist/reports/original-native-form-chromium-01 --original-samples --original-native-form --pages=cem-action-gallery --browser=chromium --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/spacing-original-repair-chromium-fine-320-01 cem-bundle,cem-action-gallery,cem-icon-button-gallery,cem-menu-item-gallery --spacing-interactions --width=320 --browser=chromium --pointer=fine
node tools/cem-components/verify-original-interactions.mjs 01 --demo-repair
node tools/cem-components/verify-original-demo-repair.mjs
```

Run the pointer and native-form commands for each browser; run spacing for both
browsers, both input profiles and both 320px/1280px widths. Always use fresh report
paths. The audits require retained local reports, process exit files and pre-run
historical/pilot hash manifests under `dist/reports/original-repair-01/`.
They do not create browser evidence or silently substitute a pilot for missing
conditions. Remote icon fonts remain blocked. These runs do not verify loaded
fonts, forced colors, OS text scaling, physical touch or every gallery variation.
Unrelated OS text-scale edits in the working tree remain outside this change.

## Next checkpoint

Prepare a decision brief for canonical select and time-option row spacing using
the retained field/choice and collection/picker evidence. Keep these scopes
separate, describe CEM density/token ownership and stop before changing shared
sizing or claiming target exceptions. Do not rerun completed families without a
relevant change or failure. Native editing, physical-device and spoken accessibility
acceptance remain independent open work.
