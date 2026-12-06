# Enlarged-text batch: surface, media-preview and data-view

Started 2026-12-05; completed 2026-12-06. Follow-up to the
[text/icon/avatar batch](enlarged-identity-evaluation.md).

## Scope

The native enlarged-text runner accepts all six property/gallery pages. Probes
use existing accessible names, public parts and demo legends; no test-only
attributes or component behavior workarounds are added to examples.

- Surface: edit the projected Filter input, transition through empty, busy+empty,
  empty and ordinary states, and verify that the edited value survives. Check
  named sections, busy precedence and gallery tone/RTL/presence examples.
- Media preview: edit literal text, traverse media/text/document modes, verify
  preview names, truncation naming, iframe bounds and sandbox attributes. Check
  keyboard entry into the text region and activation of the live frame's Try it
  button. The frame action changes its own transient message.
- Data view: edit valid JSON, inspect the rendered value, introduce a native
  parse error, and restore the original two-row document. Check named scroll
  regions, typed/CSV gallery examples, visible diagnostics and the depth limit.

Property edits and mode/state selections are restored. Ordinary controls retain
full focus visibility checks. Scroll regions are intentionally allowed to be
larger than the viewport; their checks require active, visible keyboard focus
and an accessible name. The live preview's button must fit inside its frame,
and the frame must fit within the outer viewport when that button is reached.

Explicit gallery themes and data-view density profiles remain authored values;
unthemed content and property controls inherit the runner's selected theme and
density. The data-view property preview explicitly uses super-compact density,
while its gallery includes ordinary, compact and super-compact examples.

## Probe corrections

An initial runner edit accidentally applied the icon-font requirement to the new
galleries. That startup check was corrected to remain exclusive to icon pages;
these previews do not require icon fonts.

Firefox reverse Tab visits the live frame document before its last control.
The original one-pair Tab/Shift+Tab probe therefore stopped on the document body,
not the button. A standalone traversal check confirmed that the next Shift+Tab
reaches the button, scrolls it into view and exposes its focus indicator. The
probe now permits at most two reverse steps, while keeping the button's focus,
containment and activation assertions. It does not change component behavior or
remove Firefox's native document traversal stop.

## Verification

All **630 accepted native conditions** pass on Chromium 148.0.7778.96 and
Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

The accepted matrix combines 525 non-media-gallery conditions from the full
runs with 105 final media-gallery conditions after the traversal correction.
The initial Firefox runs retain their 42 page-zoom and 21 text-resize probe
failures in the raw evidence; those media-gallery rows are superseded, not
counted as passes. All three modes reran the media gallery with the final probe,
including its outer-frame visibility assertion. There are no duplicate matrix
conditions and no unresolved failures among the accepted rows.

All 2,520 ordinary-control focus checks, 15,750 preview/state observations,
525 scroll-region focus checks and 105 live-frame button checks pass. Counts
include repeated property states and individual gallery examples, not extra
matrix conditions. Document reflow, native calibration, reset geometry and
page-error checks pass. All 210 super-compact conditions retain zero target
floors, and 126 super-compact configurations restore baseline geometry after
reset. No example or documentation text-clipping candidates were detected.

There are 24 HTML pages remaining in the broader stressed-interaction inventory.
Next: tab, step and tree-item property/gallery pages (six).

All 31 focused surface, media-preview, data-view and tooltip stories and the
declarative architecture gate pass. No component styling, runtime behavior,
supplemental tooltip policy or super-compact sizing has changed.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-preview-firefox-page-2026-12-05 firefox-page \
  cem-surface,cem-surface-gallery,cem-media-preview,cem-media-preview-gallery,cem-data-view,cem-data-view-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`; `--representative` selects a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
three densities, 200%/400% native page zoom and Firefox 200% text-only resize.
The final isolated media-gallery runs use `enlarged-preview-frame-<mode>-2026-12-05`
and the `cem-media-preview-gallery` fixture argument.

These checks cover the authored examples, including live-frame button activation;
they do not establish every embedded document's reflow or artifact navigation
behavior. Isolated previews retain their own document presentation rather than
inheriting the outer page theme. WebKit, physical keyboard/touch and
assistive-technology acceptance remain open under MW-10/MW-11.
