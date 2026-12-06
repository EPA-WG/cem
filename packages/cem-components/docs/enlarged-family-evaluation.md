# Enlarged-text family batch: fields, choices and surfaces

Date: 2026-12-05. Follow-up to the [initial keyboard/editing evaluation](enlarged-interaction-evaluation.md).

The [overflow repair](#property-playground-overflow-repair) below resolves the
seven property-page overflow findings and all 105 blocked autocomplete cases.
The initial audit is retained as before/after evidence.

## Scope and reproduction

This batch covers property playgrounds and galleries for eleven components
(22 pages), using the accepted component-family grouping:

- Fields: `cem-field`, `cem-text-field`, `cem-textarea`.
- Choices: `cem-checkbox`, `cem-radio`, `cem-switch`, `cem-select`, `cem-autocomplete`.
- Surfaces: `cem-dialog`, `cem-dialog-shell`, `cem-tooltip`.

The native runner accepts `family` as the fixture argument. That group now also
includes the six pages in the [fieldset/list/suggestions follow-up](enlarged-next-family-evaluation.md)
six in the [date/time/range follow-up](enlarged-date-time-range-evaluation.md),
and eight in the [navigation/workflow follow-up](enlarged-navigation-evaluation.md);
the 22-page results below describe the original batch. Existing default
fixtures remain unchanged; individual family page names can also be supplied.

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-family-chromium-page-2026-12-05 chromium-page family --interactions
```

Repeat with `firefox-page` and `firefox-text` and separate output directories.
Use `--representative` for the Light-only pilot across all three densities.
The native display, keyboard zoom calibration and environment dependencies are
described in [native resize/zoom evaluation](native-zoom-evaluation.md).

Full coverage is six themes (Native with both system color schemes), normal,
compact and super-compact density, 200%/400% page zoom in Chromium and Firefox,
and 200% Firefox text-only zoom. These are desktop/fine-pointer tests. The native
window stays 1280 pixels wide; page zoom reaches approximately 640/320 CSS pixels.

## What is asserted

The test-only helper uses existing labels, demo legends and form/component
structure. It adds no fixture-only gallery markup or production behaviors.
Browser keyboard input drives operations; focus is seeded locally, then local
Tab/Shift+Tab, focus-visible state and full control containment are now checked
(with one CSS pixel of rounding tolerance). The initial audit below permitted
vertical intersection; the [focus follow-up](firefox-focus-evaluation.md) explains
the stronger regression check and accepted page-owned scrolling policy. This
is not a complete document tab-order audit. Tooltip entry uses Tab/Shift+Tab;
ArrowRight on its button would also scroll an overflowing document and therefore
is not used as a keyboard-modality shortcut.

| Family | Operation |
| --- | --- |
| Fields | Replace text, textarea newline, blur/render persistence, reverse Tab and original-value restoration. |
| Checkbox/switch | Space toggles checked state; Enter on the native reset restores it. |
| Radio | Property-page Space selection/reset; gallery arrows skip disabled items, include the native peer and reset the group. |
| Select | Arrow opening, Escape cancellation, End/Enter commit and keyboard restoration of the original selected option. |
| Autocomplete | Type a draft, use two ArrowDown presses to reach Grace, Enter to commit, verify blur persistence and native reset. No filtering is assumed; Home/End remain native editing keys. |
| Dialog/shell | Property-page nonmodal open/edit/close/focus return; gallery modal autofocus, required validation, edit/submit/result, cancellation and return. |
| Tooltip | Focus opens supplemental help; author descriptions remain unchanged; help fits the viewport; Escape closes it while preserving trigger focus. |

Control geometry after native zoom reset is compared with its initial geometry
for every super-compact configuration. The canonical zero coupling floor is
asserted at each enlarged condition. General text clipping observations still
require contextual review, especially code examples and local scrollers. Baseline
restoration is a regression guard; it does not establish that the baseline fits
the viewport. Full control containment does not certify full label/caret/outline
visibility or focus-ring contrast.

## Initial results (before overflow repair)

The reconciled matrix contains **2,310 unique conditions** (105 per page).
Chromium 148.0.7778.96 and Firefox 150.0.2 complete all configurations.

| Mode | Conditions | Interaction passes | Interaction failures | Document overflow |
| --- | ---: | ---: | ---: | ---: |
| Chromium page zoom | 924 | 882 | 42 | 294 |
| Firefox page zoom | 924 | 882 | 42 | 294 |
| Firefox text-only zoom | 462 | 441 | 21 | 147 |
| Total | 2,310 | 2,205 | 105 | 735 |

All 105 interaction failures are the autocomplete property-page editor exceeding
horizontal viewport bounds. The other 21 pages pass their selected interaction
sequences. Seven property pages have document horizontal overflow in every
condition: checkbox, radio, switch, autocomplete, dialog, dialog-shell and tooltip.
The six operable overflowing pages still fail the reflow expectation; an
interaction pass does not establish page-level accessibility conformance.
Detected clipped text belongs to source/code views, whose local scrolling still
requires contextual review. No non-source clipped-text candidates were recorded.

All 770 super-compact conditions retain the zero coupling floor. All 462 distinct
super-compact reset configurations restore baseline control dimensions within
0.1 CSS pixel. The 210 tooltip conditions preserve descriptions and dismissal
behavior and keep the supplemental content inside the viewport.

Successful sequences record 5,565 focus observations, **13 partially visible**,
all in Firefox at 400% page zoom. These are three field observations (Projector,
normal/compact), two text-field gallery observations (Native dark, super-compact),
one textarea observation (Projector, compact), and seven radio-gallery observations
(normal density, all theme/system combinations). The radio is at
`y=-12.57..1.43` in a `320 × 229` viewport: only about 1.43 CSS pixels intersect
vertically. Other partial controls start 1.08–17.20 pixels above the viewport.
Their keyboard operations pass the documented intersection-based assertion;
full focus/caret/outline visibility remains unresolved and is a follow-up item.
Chromium and Firefox text-only sequences record no partial focus observations.

JavaScript syntax checks and `git diff --check` pass. The evaluated components,
runtime, CSS and theme tokens are unchanged. **MW-10 remains open.**

The autocomplete property-page editor exceeds the viewport before its editing
sequence can run. A separate Chromium Light-theme baseline probe confirms that
this is already present at 100% page zoom: document widths are 10,224 / 10,208 /
10,192 CSS pixels for normal / compact / super-compact density, against a
1,265-pixel document viewport. Resizing the native window to 640 pixels retains
those widths. This establishes a pre-existing layout failure, without assigning
its cause to a particular component or shared demo rule.

The gallery probe initially assumed typed text filtered autocomplete options.
The declared contract explicitly supplies options upstream and preserves native
Home/End editing. The corrected sequence types a draft, uses two ArrowDown
presses to select Grace and verifies commitment/reset. Tooltip entry was also
corrected to use Tab/Shift+Tab, avoiding the native page scroll caused by
ArrowRight on a button. Complete reruns of these three pages replace their
initial observations; superseded probe failures are not product failures.

Raw evidence is under `dist/reports/enlarged-family-{mode}-2026-12-05`, with
replacement autocomplete-gallery observations under
`enlarged-family-autocomplete-{mode}-2026-12-05` (Firefox page uses
`enlarged-family-autocomplete-firefox-page-retry-2026-12-05`) and replacement
tooltip observations under `enlarged-family-tooltip-{mode}-2026-12-05`.
The baseline-only diagnostic is `dist/reports/family-autocomplete-baseline`.
One concurrent Firefox page-zoom recheck failed before calibration with a private
X-display authentication error; its fresh isolated retry completed. No results
from that failed startup are counted.

## Property-playground overflow repair

The main grid's automatic minimum track sizing honored the intrinsic width of
long canonical-source lines inside its direct `cem-element` wrappers. The nested
`cem-demo-element` already allowed shrinking, but its declaration wrapper still
had `min-inline-size: auto`. In the autocomplete reproduction the main content
was 592 pixels wide while its grid track and editor exceeded 10,200 pixels.

The shared `demo.css` now sets `min-inline-size: 0` on `main > cem-element`.
This corrects the layout boundary without changing component rules, theme tokens,
target floors or tooltip behavior. At a 320px Chromium viewport, all seven pages'
source panels remain locally scrollable to their full horizontal extent; no
page-level clipping or fixed-width workaround was added.

The native runner's opt-in `--assert-reflow` fails if document width exceeds the
document viewport by more than one CSS pixel. It reproduced the original
checkbox failure (`6216 > 632`) before the CSS change. Reproduce the repaired
matrix with:

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/property-overflow-fixed-chromium-page-2026-12-05 \
  chromium-page cem-checkbox,cem-radio,cem-switch,cem-autocomplete,cem-dialog,cem-dialog-shell,cem-tooltip \
  --interactions --assert-reflow
```

Repeat with `firefox-page` and `firefox-text`, using distinct output directories.
The other 15 previously audited family pages receive Light-theme checks in all
three modes/densities with `--representative --interactions --assert-reflow`.
Their reports are `dist/reports/property-overflow-neighbors-{mode}-2026-12-05`.

All **960 unique interaction conditions pass**, with zero document overflow:

| Mode | Seven repaired pages, all themes | Other 15 pages, Light | Failures / overflow |
| --- | ---: | ---: | ---: |
| Chromium page zoom | 294 | 90 | 0 / 0 |
| Firefox page zoom | 294 | 90 | 0 / 0 |
| Firefox text-only zoom | 147 | 45 | 0 / 0 |
| Total | 735 | 225 | 0 / 0 |

All 105 formerly blocked autocomplete conditions now complete editing, keyboard
commitment, blur persistence and reset. Its editor height exactly matches the
original measurement in every condition, while its width now fits the page.
All 320 super-compact zero-floor checks and all 192 distinct super-compact reset
configurations pass. Supplemental tooltip descriptions, viewport fit and Escape
behavior remain covered. No component declarations, runtime or theme tokens change.

The runs record 2,340 focus observations, with two partial observations in Firefox
at 400% page zoom: Light/super-compact text-field gallery (`y=-1.08..16.92`) and
Light/normal radio gallery (`y=-12.57..1.43`). These used the earlier
intersection-based test scope. The subsequent [focus investigation and repair](firefox-focus-evaluation.md)
addresses control containment with stronger checks. No non-source
clipped-text candidates were recorded. Syntax and whitespace checks pass.

An additional 18-condition Chromium baseline/resize run passes with
`--representative --assert-reflow` (without `--interactions`). At 100% zoom,
autocomplete's document width is now 1,265 pixels in all three densities, equal
to its viewport. At a 640px native window it is 625 pixels, also equal to its
viewport. Evidence: `dist/reports/property-overflow-baseline-fixed`.

## Remaining coverage

This does not cover all states/attributes or all native input types. Combined
text-spacing overrides are outside this native-zoom batch. Next families
include fieldsets and list/suggestion composites; date/time/range controls;
navigation, tabs, steppers and trees; then remaining content/layout and feedback
playgrounds. Of the 122 HTML entry pages, four were covered previously and 22
are covered here, leaving 96 outside these batches. The index and dedicated
menu-keyboard fixtures also remain separate.
IME, OS-level text scaling, WebKit, physical devices and assistive-technology
acceptance remain open. Supplemental/manual tooltip policy and super-compact
tokens remain unchanged.
