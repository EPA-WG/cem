# Enlarged-text batch: option, option-group and theme-switch

Date: 2026-12-06. Follow-up to the
[tab/step/tree-item batch](enlarged-payload-evaluation.md).

## Scope

The native enlarged-text runner accepts the six property/gallery pages for
`cem-option`, `cem-option-group` and `cem-theme-switch`.

- Passive choice payloads: verify projected text containment, inherited direction
  and absence of independent roles or focus stops. Property controls edit labels,
  project content, toggle disabled/selected metadata, exercise RTL and restore
  the original state. Empty payloads remain valid.
- Consuming selects: all five authored theme samples receive keyboard Home/End
  checks. Disabled options are skipped, the enabled option remains selectable,
  and option-group labels belong to the consuming select's group. The original
  probe also pressed Space afterward; the follow-up below corrects that step.
- Theme switches: Enter and Space select all six themes; checked state, stored
  values, trigger focus return and Escape dismissal are checked. Projected inputs
  retain their node identity and edited value throughout the theme changes.
  The original theme and input value are restored through keyboard interaction.
  All 38 visible gallery scopes receive menu semantics, selected-state and
  trigger-containment checks; selection/editing exercises the two demo scopes.

The five choice-gallery theme wrappers retain their authored themes. Standalone
payloads and property controls inherit the runner's theme. Theme-switch scopes
use their own authored/saved selection; every condition explicitly cycles all
six choices. These checks complement the existing select and menu coverage.

## Probe corrections

Inline payload spans have no client-width box comparable to a block's scroll
width. Firefox can report nonzero scroll width for such a span. The passive
probe now uses text-range containment for inline roots and retains the additional
scroll/client-width assertion for block roots. No content assertion is removed.
The runner also recognizes the passive choice-gallery startup roots; these
pages expose custom listboxes rather than native form controls.

The initial investigation attributed partial focus visibility to rapid traversal
and added 300ms pauses. The [rapid-scroll follow-up](rapid-choice-scroll-evaluation.md)
traced the scrolling to the probe's unsupported Space press on the preceding
single-select listbox. Single-select navigation already commits selection;
Space toggles only multi-select choices. The corrected probe removes that Space
press and all three fixed pauses while retaining the full-visibility assertion.
The results below describe the original batch; the follow-up records the new
rapid traversal matrix.

Theme selection updates the nested action's checked state after the owning
scope. The probe waits for that observable checked state. Cleanup now restores
selection through the keyboard and keeps local storage aligned with the live
binding, rather than directly deleting a key behind that binding. The browser
profile is isolated; no user storage is changed. Whole-gallery startup settlement
remains required. During theme interaction, settlement follows the edited scope
and its descendants; the independent examples use distinct storage keys. This
avoids repeatedly waiting on hundreds of unrelated controls.

## Runtime repair

The theme-switch gallery exposed a reference-observer feedback loop. While an
external popup trigger was unresolved, popup synchronization repeatedly wrote
`hidden=true` to an already hidden panel. The reference observer watches
`hidden`, so those redundant mutations scheduled further reconciliation and
prevented the nested menu from settling. A diagnostic captured over 130,000
same-value writes in a short startup window.

The shared popup capability now writes `hidden` only when its value differs.
Visibility policy, trigger resolution, native activation and component styling
are unchanged. A colocated dropdown regression breaks a runaway loop after ten
redundant writes so the browser can report failure. It fails before the repair
(12 writes), and checks missing-trigger settlement, late-trigger activation and
settlement after trigger removal.

The theme-switch property page exposes the same installed runtime handle as
its gallery and the other instrumented playgrounds. Canonical component
declarations, public tokens, supplemental tooltips and density sizing are unchanged.

## Verification

All **630 final native conditions** pass on Chromium 148.0.7778.96 and Firefox
150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All six final runner processes exit successfully. The accepted evidence combines
420 option/option-group conditions with 210 theme-switch conditions from the
rebuilt runtime. Earlier failed, stalled and superseded theme runs are excluded.

All 11,655 focus checks, 4,515 passive payload/text observations, 1,050 consuming
select observations, 4,095 theme-scope observations and 1,890 keyboard theme
selections pass. These are repeated observations within the matrix, not extra
conditions. Document reflow, native zoom calibration, page-error checks and
reset geometry pass. All 210 super-compact conditions retain zero target floors;
126 super-compact configurations restore baseline geometry after reset.

No example or documentation text-edge or clipping candidates remain. Source/code
regions retain their deliberate scrolling policy. Canonical component styling
and public theme tokens require no changes.

Twelve HTML pages remain in the broader stressed-interaction inventory. Next:
cover action, icon-button and menu-item property pages, followed by menu/navigation
and editor/workspace pages. The rapid-scroll follow-up closes the intervening
investigation without changing component scrolling behavior.

All 34 focused option, option-group, theme-switch, dropdown and tooltip stories
pass, together with the declarative architecture gate.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-choice-firefox-page-2026-12-06 firefox-page \
  cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery \
  --interactions --assert-reflow

node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-choice-theme-scoped-firefox-page-2026-12-06 firefox-page \
  cem-theme-switch,cem-theme-switch-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`; `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.
Pilot failures and interrupted runs are diagnostic evidence, not accepted
matrix conditions.

Coverage applies to the authored payloads and consumers. It does not replace
arbitrary application composition tests. WebKit, physical keyboard/touch and
assistive-technology acceptance remain open under MW-10/MW-11.
