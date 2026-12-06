# Enlarged source-editor checks

Date: 2026-12-06. Initial Light Chromium pilot only: **12 conditions measured,
6 passed and 6 failed**. This is diagnostic coverage, not MW-10 acceptance.
The full 210-condition theme/density/browser matrix remains open.

## Added probes

The property and gallery routes now participate in the native zoom runner.
Contenteditable surfaces are included in startup, control geometry and reset
measurements. Trusted keyboard checks exercise multiline literal source input,
retained editing-surface identity, long-line caret access, deletion, undo/redo,
blur persistence and restoration. Property checks cover value binding and
readonly/disabled/hidden recovery. Gallery checks cover authored light/dark/native
examples, readonly/disabled semantics, nested HTML/CSS, incomplete CSS, uncolored
and unsupported-language source, and the bounded fill example.

The probe retains strict active-focus, focus-visible and full viewport assertions.
Generic source/code clipping exclusions do not establish editor usability: the
probe separately checks horizontal caret access and bounded surface containment.
Gallery theme wrappers retain their authored themes. No production component,
shared runtime, tooltip behavior or density styling was changed.

## Pilot findings and pending decision

- Property page, super-compact, 400%: the focused 128px surface extends to
  y=231.27px in a 228px viewport. It remains partially below the viewport after
  the runner's delayed diagnostic observation.
- Gallery, normal, 400%: the bounded wrapper is 91.30px tall; its editing surface
  retains a 128px minimum and extends below the wrapper. The canonical fill root
  uses `auto minmax(0, 1fr)`, but its control still consumes the content-mode
  minimum. A layout decision is pending: recommended shrinkable fill control,
  preserving the existing content-mode minimum, versus growing the demo wrapper.
  No proposed layout change has been applied.
- Gallery, compact at 200%/400% and super-compact at 200%: expected editor focus
  is absent, with body active in delayed diagnostics. Investigate traversal at
  the last editor/browser-chrome boundary before attributing these to a component
  defect. This is a hypothesis, not a confirmed diagnosis.
- Gallery, super-compact, 400%: the focused editable surface extends to
  y=231.31px in the 228px viewport, resembling the property-page partial visibility.

The six failing conditions are retained as failures. No visibility assertions
were relaxed and no probe-side scrolling was inserted to make them pass.

## Verification and reproduction

All 20 focused source-editor and supplemental-tooltip stories and the declarative
architecture gate pass. The
Chromium pilot completes measurements and exits unsuccessfully because of the
six interaction failures. It does not establish Firefox or full-theme coverage.

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-editor-pilot chromium-page \
  cem-source-editor,cem-source-editor-gallery \
  --interactions --assert-reflow --representative
```

Local evidence: `dist/reports/enlarged-editor-pilot/`, including
`interaction-failures.json` and final observations. The next run must diagnose
focus traversal and partial visibility, implement the chosen fill policy, then
complete Chromium page zoom, Firefox page zoom and Firefox text resize across
all themes/densities. Keep super-compact reset geometry and zero floors strict.

After source-editor closure: workspace property/gallery, then playground index.
Physical input, assistive technology and WebKit remain separately tracked.
