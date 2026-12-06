# Rapid listbox focus-scroll investigation

Date: 2026-12-06. Follow-up to the
[option/option-group/theme-switch enlarged-text batch](enlarged-choice-evaluation.md).

## Finding

The original choice-gallery probe pressed Space after Home/End on each persistent
single-select listbox. The [select contract](select-contract.md#modes-and-interaction)
commits single selection immediately on navigation; Space is a toggle only in
multi-select mode. The prior assertion that the first option was selected did
not establish that Space selected it: Home/End had already done so.

The single-select handler leaves Space unhandled. In Chromium its native default
can scroll the document, with the scroll animation continuing while the probe moves
focus to the next listbox. The focused control could then finish partly above
the viewport. The original attribution to rapid Tab/reverse-Tab was incomplete:
the preceding Space press contaminated that sequence.

Replaying the original probe without its three 300ms pauses reproduced five
failing Chromium conditions in the 12-condition Light pilot. Removing only the
unsupported Space step made all 12 Chromium and all 12 Firefox page-zoom pilot
conditions pass, without restoring the fixed pauses.

## Browser-default comparison

`tools/cem-components/choice-scroll-diagnostic.mjs` checks four cases in each
browser at a 640×456 CSS viewport. The runtime-free cases use a new document,
without CEM registration or component handlers. Setup scrolls the control into
view instantly, then focuses with `preventScroll: true` so setup does not create
a competing scroll. The diagnostic records immediate and 600ms observations
after the trusted keyboard Space press; the latter is a measurement window,
not an inserted pause in the rapid traversal acceptance test.

| Case | Space prevented by script | Selection after Space | Chromium page scroll | Firefox page scroll |
| --- | --- | --- | --- | --- |
| CEM single-select listbox | No | One remains selected | Yes | No in the settled fixture |
| CEM multi-select listbox | Yes | One becomes unselected | No | No |
| Runtime-free ARIA listbox | No | One remains selected | Yes | Yes |
| Native `select size="3"` | No | One remains selected | No | No |

All eight comparisons pass in Chromium 148.0.7778.96 and Firefox 150.0.2.
No-scroll assertions allow 1px for browser rounding. The diagnostic requires
observable scrolling, not a particular distance, for the Chromium single-select
and the runtime-free listboxes. It records Firefox's styled single-select
geometry without imposing a CEM document-scrolling contract on an unhandled key.
Initial exploratory Firefox measurements varied before full gallery/font
settlement; those measurements are excluded from the final comparison.

The native select comparison shows a different built-in default for Space.
Adding that key to CEM single-select would be a separate keyboard-contract
change. It is unnecessary for the current navigation contract or to verify
rapid Tab traversal, so this investigation does not introduce a handler or
change document scrolling policy.

## Probe correction and verification

The choice-family probe now uses the normal `tabTo` path with render/frame
settlement and no fixed delays between focus, Tab and reverse-Tab. Home/End
still verify disabled-option skipping and immediate selection, and the strict
active, `:focus-visible`, full-viewport assertion remains in place. The probe no
longer presses Space on these single-select fixtures.

All **210 native conditions** pass: 84 Chromium page-zoom conditions, 84 Firefox
page-zoom conditions and 42 Firefox text-only resize conditions. The runs cover
the two galleries, six themes (Native under both system schemes), all three
densities, 200%/400% page zoom and Firefox 200% text-only resize. As in the prior
batch, the five gallery theme wrappers retain their authored themes.

All 2,100 focus checks and 1,050 consuming-choice observations pass. Native zoom
calibration, page-error checks and reset geometry pass. All 70 super-compact
conditions retain zero target floors; 42 super-compact configurations restore
baseline geometry. No example/documentation clipping or text-edge candidates
remain. All three native runner processes exit successfully.

All 30 focused select/tooltip stories pass, together with declarative
verification. The old Chromium sequence's five failures and the corrected
24-condition pilots are diagnostic evidence, not additional full-matrix rows.

No canonical component, runtime, demo stylesheet, supplemental-tooltip or
density policy changes are required. Super-compact sizing remains unchanged.

## Reproduction and remaining work

```sh
node tools/cem-components/choice-scroll-diagnostic.mjs \
  dist/reports/choice-scroll-diagnostic-final-2026-12-06

node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/rapid-choice-firefox-page-2026-12-06 firefox-page \
  cem-option-gallery,cem-option-group-gallery --interactions --assert-reflow
```

Repeat the native run with `chromium-page` and `firefox-text`.
`--representative` selects a Light-only pilot. These runs use native browser
zoom/resize calibration; the separate key-default comparison is a CSS-viewport
diagnostic and makes no native-zoom claim.

Next: action, icon-button and menu-item property pages, then menu/navigation
and source-editor/workspace pages. Twelve HTML pages remain in the broader
stressed-interaction inventory. WebKit and physical/assistive-technology
acceptance remain open under MW-10/MW-11.
