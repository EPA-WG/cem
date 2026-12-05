# Action-gallery matrix at 320px

Date: 2026-12-05. Follow-up to the
[focus-clearance evaluation](firefox-focus-evaluation.md) and
[text/reflow review](text-reflow-evaluation.md).

## Finding and repair

The “Intent and bend” example is a two-dimensional native table inside a local
horizontal scroller. At Firefox 400% page zoom in Light/normal, the scroller is
238 CSS pixels wide with a 371-pixel scroll extent. Initially hidden columns
account for the outer demo-boundary clipping candidates. Removing the matrix or
shrinking component targets is unnecessary; keyboard access needs verification.

The new regression check exposes two problems in the original markup/styles:

- The wrapper does not consistently accept focus, preventing a reliable keyboard
  entry point for scrolling and reading headers.
- At 320px, Firefox Tab navigation can leave an action partially outside the local
  scrollport even though its border box fits the document viewport. The delayed
  failure evidence still shows the partial position after 500 ms.

The gallery now gives the wrapper `tabindex="0"`, `role="region"` and the
accessible name “Intent and bend comparison”. These are user-facing accessibility
attributes, not fixture identifiers. `scroll-padding-inline: 2em` reserves local
scroll clearance, complementing the existing document's block clearance.
The table, caption, column and row headers, native action controls and layout
remain intact. Every action already names both its intent and bend, retaining
comparison context when row/column headers scroll away. No runtime, theme/density tokens or supplemental-tooltip policy
changes are involved.

## Native keyboard regression

The existing enlarged-interaction helper finds the matrix through its public demo
legend. It seeds focus on the scroll region, verifies native ArrowRight changes
its scroll offset when horizontal overflow exists, then traverses all 15 actions
with Tab and 14 with Shift+Tab before returning to the region. Each action must
be active, match `:focus-visible`, fit the document viewport and fit the local
scrollport horizontally (one CSS pixel rounding tolerance). No script scrolls
an action into view to make these assertions pass.

The existing controlled-selection Enter/Space checks still run afterward.
The unchanged runner checks document overflow, native zoom calibration, canonical
super-compact zero floors and control geometry after zoom reset.

The original Firefox Light pilot fails all six conditions: three at the wrapper
focus check and three at local action containment. With the repair, the Firefox
and Chromium Light pilots each pass all six conditions.

## Verification

All **105 conditions pass**: 42 each for Chromium and Firefox native 200%/400%
page zoom, plus 21 for Firefox native 200% text-only resize. Each mode covers
all six themes (Native in both color schemes) and all three densities.

All **3,255 focus observations** are fully visible, including 3,045 matrix-action
observations checked against the local scrollport. Native horizontal scrolling
is exercised in all 42 overflowing 320px conditions. There is no document
overflow. All 35 super-compact zero-floor conditions and 21 distinct reset
configurations pass. Syntax and whitespace checks pass.

Evidence directories under `dist/reports/`:

- `action-matrix-before`: original Firefox regression failures.
- `action-matrix-pilot-{firefox-page,chromium-page}`: repaired Light pilots.
- `action-matrix-final-{chromium-page,firefox-page,firefox-text}-2026-12-05`:
  final all-theme verification.

Reproduce a final mode with:

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/action-matrix-final-firefox-page-2026-12-05 \
  firefox-page cem-action-gallery --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Reports retain conservative text
clipping candidates: the geometric scanner compares text with outer hidden
ancestors even when an intervening local scroller makes that text reachable.
Those candidates are not suppressed or equated with lost content. The local
keyboard assertions establish reachability for this matrix's controls; physical
touch/assistive technology, all visual states and complete document tab order
remain outside this check. MW-10/MW-11 remain open.
