# Enlarged workspace checks

Date: 2026-12-06. All **210 native conditions pass** after the approved shared
focus-reveal capability and demo-owned responsive wrapper repairs. All three
final browser processes exit successfully. Earlier diagnostic pilots are
excluded from acceptance.

## Added probes

The property and gallery routes now participate in the native zoom runner.
Property checks use the actual custom combobox keyboard contract (Enter,
Home/ArrowDown, Enter) to change and restore layout, appearance, direction and
fit. They verify expected region visibility and retained projected textarea
identity, native multiline input/deletion, undo/redo, blur persistence and source
restoration. Label bindings and hidden-state recovery are exercised and restored.

Gallery checks cover the five authored theme wrappers, bounded desktop and
independent project examples, browser/flush region visibility, and focus/Enter
on the projected preview action. The preview button has no application command
in this demo; the probe does not claim that it opens a new window. Authored theme
wrappers retain their own themes. The property preview also retains its authored
`cem-theme-native` class; its surrounding property controls inherit the matrix.

The final editing stops use reverse-then-forward traversal to stay inside the
document. Focus assertions require active focus, `:focus-visible` and full
viewport containment. There is no probe-side scrolling, simulated DOM input,
weakened visibility assertion or test-only gallery markup. The canonical workspace now opts into the shared focus-reveal capability.
Tooltip behavior, density tokens and canonical workspace sizing are unchanged.
Demo layout changes live in shared demo CSS. Geometry assertions require nonzero
full-width workspaces and visible regions contained within their demo wrapper;
non-source/code clipping and text-edge candidates fail the interaction probe.

## Focus failure and approved repair

Before the repair, Chromium's 320 by 228 CSS-pixel viewport at 400% zoom left
all three densities' property textareas about 7px below the viewport (132px tall,
bottom 235.13–235.23px). The Bounded desktop workspace textarea was about 23px
below it (195px tall, bottom 250.99px). These are projected native controls;
the earlier plaintext-editor capability did not own them.

The owner approved an opt-in shared `focus-reveal` capability. The canonical
workspace declaration requests it; the behavior contains no workspace-tag
branch and preserves the native textarea examples. Delegated focus capture
schedules reveal after native focus settles. The nearest opted-in owner handles
nested focus. Aborted/disconnected owners, redirected focus, moved-out targets,
disabled/invisible controls and oversized surfaces do nothing. The helper never
moves focus or changes value, selection or inner scroll. Unrelated declarations
remain unaffected.

`plaintext-editor` reuses the same reveal helper. Native `scrollIntoView` with
nearest alignment is tried first. A tall control can span both edges of the
scroll-padding inset while fitting the actual viewport; native nearest may then
leave it clipped. The helper corrects only the remaining viewport delta using
immediate document scrolling, without rewriting author CSS. The first focus-only
pilot cleared property failures but retained three tall-gallery failures; the
padding correction clears those too.

The capability has no serializable state. Its explicit checkpoint admission
retains native control state and declaration identity; it does not create a new
serialized capability payload. A focused regression verifies capture and resume
ticket admission with retained projected draft/selection in worker and fallback
modes. Frame work remains transient and is guarded by owner lifetime.

## Approved gallery layout repair

A 320px diagnostic measured every gallery workspace at **0px wide** inside its
centered flex demo. Inline-size containment removes the workspace's intrinsic
width contribution. The bounded wrappers also retained 70vb while narrow layouts
stacked into taller content.

The owner approved demo-owned responsive wrappers. Shared demo CSS gives
`.workspace-demo` full width and inline-size containment. The property example
and all ten gallery examples use that wrapper. The three formerly fixed-height
examples use `.workspace-demo-bounded`: natural height below a 1200px container
width and 70vb on wider containers. Canonical workspace sizing defaults are
unchanged; the component still owns its region layout and independent scrolling.

The actual-gallery regression loads its source and shared demo CSS through the
Storybook setup. It checks all ten examples at 320, 640, 900 and 1280px, requiring
nonzero full width, contained visible regions and the retained wide bounded
height. The repaired 12-condition Light Chromium pilot has zero non-code clipping
or text-edge candidates; the earlier focus-only pilot had 6–19 example and
0–4 documentation clipping candidates per gallery condition. Document-width
checks alone would not have caught that unusable nested content.

## Verification and reproduction

The focused runs cover **35 distinct passing stories**: workspace/tooltip (21),
new and existing focus lifecycle (2), source-editor editing (11), and stateless
checkpoint admission (1). The runtime build and declarative gate pass. The new
capability regression checks opt-in boundaries, retained selection/inner scroll,
redirected focus, disconnect/reconnect, oversized controls and scroll-padding.

Chromium 148.0.7778.96 passes all **84 page-zoom conditions**; Firefox 150.0.2
passes all **84 page-zoom** and **42 text-resize conditions**. Page zoom uses
200%/400%; Firefox text-only resize uses 200%. The matrix covers two pages, six
themes with Native in both system color schemes, and three densities.

All **6,090 focus checks**, **1,050 native editing checks** and **1,260 region-layout
checks** pass. Each of the 210 conditions explicitly requires zero non-code
clipping and text-edge candidates. All **70 super-compact conditions** retain
zero target floors, and all **42 super-compact configurations** restore baseline
control geometry. Native zoom calibration, page-error and document-reflow
assertions pass. Source/code regions are excluded from generic clipping counts;
projected editable surfaces are assessed independently through native editing
and full-control focus assertions.

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-workspace-final-chromium chromium-page \
  cem-workspace,cem-workspace-gallery --interactions --assert-reflow
```

Repeat with `firefox-page` and `firefox-text`, using output directories
`enlarged-workspace-final-firefox-page` and `enlarged-workspace-final-firefox-text`.
These final runs use the rebuilt runtime. Local evidence is under `dist/reports/`.
The repaired 12-condition Light Chromium pilot is retained in
`enlarged-workspace-layout-pilot/`.

Earlier diagnostic runs remain excluded from acceptance:

- `enlarged-workspace-keyboard-pilot`: 12 rows, six 400% focus failures; final
  measurements were written before the execution session reported exit 143.
- `enlarged-workspace-focus-pilot`: 12 rows, three tall-gallery focus failures.
- `enlarged-workspace-focus-padding-pilot`: all 12 focus conditions pass, but
  gallery clipping remains before the approved wrapper repair.
- `enlarged-workspace-pilot`: initial probe errors treated custom comboboxes as
  native selects and looked up a button by its title rather than accessible name.
  Those probe errors were corrected without changing production behavior.

Next: clear session context after this work is committed and pushed, then add
playground-index activation/navigation probes. The index is the remaining HTML
page; no workspace decision remains open. Preserve supplemental tooltips,
super-compact sizing and strict native focus/reflow assertions. MW-11 WebKit,
physical input and assistive-technology checks remain separate.
