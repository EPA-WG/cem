# Enlarged source-editor checks

Date: 2026-12-06. All **210 native conditions pass** after the approved fill-mode
and shared focus-reveal repairs. All three final processes exit successfully;
the earlier diagnostic runs below are excluded from acceptance.

## Scope and repairs

The canonical `fit="fill"` control now has a zero minimum block size, allowing
it to shrink inside its definite-height grid and retain native inner scrolling.
Content mode retains the canonical `--cem-control-height-xx-large` minimum.
The gallery's 40vb wrapper previously had about 91px available at 400% zoom,
but its control alone required 128px. The component fix owns fill sizing;
no demo-only enlargement or density-token override conceals the overflow.

Native contenteditable focus can reveal its caret while leaving part of the
control above or below the viewport. Chromium left about 3.3px below the viewport
at 400%; Firefox page zoom left controls about 22–37px above it. The normal
shared demo clearance is 4em. A temporary 6em page override and four control
scroll-margin variants did not change Chromium's geometry; those experiments
were removed. The 6em Firefox text pilot passed, but the regular 4em full text
run exposed focus failures. Neither experimental clearance nor caret visibility
was accepted as a substitute for the strict full-control assertion.

The owner approved whole-control reveal in the shared `plaintext-editor`
capability. After native focus settles, a requestAnimationFrame callback checks
that the same control is still connected, focused and enabled. If its whole box
fits the visual viewport and is offscreen, it uses immediate nearest scrolling.
Already-visible and oversized controls retain native scrolling. It does not
change focus, source, selection, undo or the control's inner scroll position.
Aborted/disconnected owners and redirected focus discard queued work. The
policy also applies to programmatic focus; `preventScroll` suppresses native
focus scrolling, not the subsequent capability reveal. This is documented in
the [source-editor contract](source-editor-contract.md).

Supplemental tooltip behavior and super-compact sizing remain unchanged.
Component styling stays in canonical XHTML; the generic browser behavior stays
in `cem-elements`, without a component-tag branch or page behavior workaround.

## Probe coverage

Both source-editor routes participate in the native zoom runner. Contenteditable
surfaces are included in startup, control geometry and zoom-reset measurements.
Trusted keyboard checks exercise multiline literal input, retained surface
identity, horizontal and vertical caret visibility, deletion, undo/redo, blur
persistence and source restoration. Property checks assert both directions of
value binding and readonly/disabled/hidden recovery. Gallery checks exercise
authored light/dark/native examples, readonly/disabled semantics, nested HTML/CSS,
incomplete CSS, CSS selector queries, uncolored and unsupported-language source,
and editing inside the bounded fill example.

The final gallery editor is the document's last editing stop. Forward Tab can
wrap to the first page link; reverse Tab from there enters browser chrome.
Diagnostics recorded loss of document focus, so that editor now exercises its
preceding in-document boundary with Shift+Tab followed by Tab. Other editors
retain forward-then-reverse traversal. This corrects probe navigation without
changing production Tab order, adding stops or forcing focus back after failure.

All focus checks require active focus, `:focus-visible` and full viewport
containment. Long-line caret checks independently require the caret inside the
control and viewport in both axes. Generic source/code clipping exclusions do
not establish editing usability. Existing public parts and meaningful demo
legends identify examples; no test-only gallery IDs were added. Authored gallery
theme wrappers retain their own themes, while other examples inherit the matrix.

## Verification

A new generic runtime focus/lifecycle story fails before the reveal repair and
passes afterward in worker and fallback modes. It verifies offscreen and partial
focus, visible-target stability, selection/inner-scroll retention, redirected
focus, disconnect/reconnect and oversized-surface refusal, including authored
smooth document scrolling. A colocated component regression verifies bounded
fill scrolling and restoration of the content-mode minimum.

All **22 focused stories**, the runtime build and declarative architecture gate
pass. Chromium 148.0.7778.96 passes all **84 page-zoom conditions**; Firefox
150.0.2 passes all **84 page-zoom** and **42 text-resize conditions**. Page zoom
uses 200%/400%; Firefox text-only resize uses 200%. These 210 conditions cover
two pages, six themes with Native in both system color schemes, and three
densities. This is a complete rerun against the rebuilt runtime.

The reports contain **3,255 focus checks**, **1,050 caret checks** and **105 bounded
editor checks**, all passing. All **70 super-compact conditions** retain zero
floors, and all **42 super-compact configurations** restore baseline control
geometry. Native zoom calibration, page-error and document-reflow assertions
pass. There are zero non-code clipping or text-edge candidates; source/code
regions are assessed separately through the explicit editing assertions above.

## Reproduction and retained diagnostics

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-editor-reveal-chromium chromium-page \
  cem-source-editor,cem-source-editor-gallery --interactions --assert-reflow
```

Repeat with `firefox-page` and `firefox-text`, using output directories
`enlarged-editor-reveal-firefox-page` and `enlarged-editor-reveal-firefox-text`.
These runs use the rebuilt runtime. Local evidence is under `dist/reports/`.

Earlier diagnostic directories are retained and excluded from final acceptance:

- `enlarged-editor-pilot`: initial Chromium Light 12 conditions, six failures.
- `enlarged-editor-fill-pilot`: approved sizing only, 12 conditions, five failures.
- `enlarged-editor-clearance-pilot`: corrected boundary traversal and experimental
  6em page clearance, 12 Chromium conditions, two partial-focus failures.
- `enlarged-editor-focus-css`: four scroll-margin experiments on the property
  page, six Chromium conditions, one unchanged partial-focus failure.
- `enlarged-editor-firefox-pilot`: six text-resize conditions passed with the
  experimental 6em clearance; this is not the retained page CSS.
- `enlarged-editor-firefox-page-pilot`: 12 conditions with regular 4em clearance,
  eight focus failures before the runtime repair.
- `enlarged-editor-final-firefox-text`: despite its early filename, this is a
  pre-repair diagnostic run: all 42 conditions failed focus assertions with
  regular 4em clearance and the expanded probes. It is not final acceptance.

After source-editor closure: clear session context at the documented handoff,
then verify workspace property/gallery and the playground index. Physical input,
assistive technology and WebKit remain separately tracked under MW-11.
