# Menu text-spacing and pointer interaction evaluation

This batch registers `cem-menu`, `cem-menu-gallery`, `cem-menu-keynav` and the
redirecting `cem-menu-keynav-rtl` alias for separate keyboard/text-spacing and
native pointer checks. It extends dedicated registration from 113 to 117 of
122 page compositions; source-editor, workspace and index remain.

The standalone navigation page uses its authored body theme/density boundary,
matching the existing native-zoom fixture. The harness waits for each top-level
menu and dropdown to render, follows the RTL redirect, and removes the body's
fixed Light class before applying the requested theme. Gallery pages retain
their existing content boundary. No production markup, styles, tooltip behavior
or super-compact sizing changes are part of this fixture work.

## Interaction coverage

Keyboard checks reuse the enlarged-menu scenarios: property label editing and
radio restoration, native Tab/reverse-Tab visibility, LTR/RTL nested arrow
navigation, trusted Enter activation, Escape return focus, Tab dismissal,
search caret editing/submission and standalone dropdown return focus. Open-state
observations now check text spacing, clipping and document overflow throughout
those sequences. Removing the override must exactly restore authored control
styles, dimensions and typography.

Pointer checks use native click or emulated tap, trusted command events, disabled
command rejection with hit-tested coordinates, nested activation/return focus,
outside dismissal, property edits and radio restoration, host-command log counts,
search-button submission and standalone commands. Tests restore authored search
values and remove only log entries produced by the probe. Open states retain
rectangular target-spacing candidates and popup bounds. Candidates remain
separate from native-input acceptance; they require ownership review and do not
by themselves establish WCAG conformance. Physical touch and AT checks remain
separate from emulated browser input.

## Commands and evidence

For `BROWSER` use Chromium and Firefox; for `WIDTH` use 1280 and 320:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/menu-pointer-full-BROWSER-WIDTH --menus --collect-failures --browser=BROWSER --widths=WIDTH
node tools/cem-components/text-reflow-probes.mjs dist/reports/menu-spacing-full-BROWSER-WIDTH cem-menu,cem-menu-gallery,cem-menu-keynav,cem-menu-keynav-rtl --spacing-interactions --browser=BROWSER --width=WIDTH
```

Each full matrix plans 672 unique conditions: four pages × two engines × two
widths × two pointer profiles × seven theme/system combinations × three densities.
Each contains 224 super-compact conditions. Remote fonts are blocked consistently
with prior matrices. Pointer failures retain raw assertions/events and do not
retry the failed condition. Keyboard evidence remains independent.

The initial narrow fine-pointer pilot exposed a fixture cleanup error: activation
closed the menu correctly, then cleanup used a visible-role locator to find the
now-hidden Run button. The repaired observer retains the original element
reference for cleanup. The native activation assertion is unchanged. Initial
pilot failures remain under `menu-pointer-pilot-BROWSER-320`; corrected property
pilots use `menu-pointer-fixed-pilot-BROWSER-fine`. Coarse pilots cover all four
pages under `menu-pointer-fixed-pilot-BROWSER-coarse`. Batch logs and actual exits
are in `menu-spacing-pointer-logs`; earlier command-property/native failures stay
in their original directories.

## Results and next work

Both matrices complete **672 unique conditions**, with **224 super-compact
conditions each**. All eight full batches exit 0. The full pointer matrix has
zero interaction failures, 6,552 changed-state observations and 3,528 passing
popup-bound checks. Keyboard/text spacing has 15,960 open-state observations and
**23,016 exact control restorations**, with zero restoration differences.

The retained geometry inventory contains **448 initial-state and 7,252
changed-state spacing candidates**. Counts are target observations, not unique
pairs or automatic conformance failures:

| Page | Initial controls / links | Changed controls / links |
| --- | ---: | ---: |
| Menu property | 112 / 252 | 1,792 / 4,032 |
| Menu gallery | 0 / 84 | 0 / 588 |
| LTR navigation | 0 / 0 | 420 / 0 |
| RTL navigation | 0 / 0 | 420 / 0 |

These candidates remain open for ownership review. In particular, full-page
measurements of open menus can include background targets; do not infer that
all changed-state candidates require larger controls or gaps. Canonical rows,
inline links, utility links, demo property controls and popup/background overlap
must be classified separately before proposing repairs.

Evidence: `dist/reports/menu-spacing-pointer-verification.json` validates the
complete configuration sets and records these counts; `menu-spacing-pointer-exits.json`
records all 16 pilot/full batch exits. The initial six cleanup failures remain
in their original reports. Corrected fine-property pilots pass six conditions,
coarse pilots pass 24, and narrow keyboard pilots pass 24. Earlier command-property
native failures and separate keyboard evidence remain unchanged; see
[the preceding verification](command-property-settled-verification.md).

The declarative architecture gate passes (cached), changed modules pass syntax
checks, incompatible family flags are rejected before browser startup, and
`git diff --check` passes. No component, demo CSS, tooltip or density rule changed.
Registration is 113 family pages plus four retained representative compositions:
**117/122 pages**, five remaining.

The [completed ownership review](menu-spacing-ownership-review.md) classifies all
candidates without filtering the raw reports. Next apply the demo field-group
and utility-link wrappers, retaining popup/background targets separately. Then add source-editor, workspace and index checks,
preserving supplemental tooltips, zero super-compact floors, raw native failures
and independent keyboard evidence.
