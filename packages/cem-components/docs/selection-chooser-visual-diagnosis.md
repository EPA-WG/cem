# Chooser theme and forced-colors diagnosis

Reviewed 2026-12-12. This is a diagnosis with isolated CSS candidates, not a
production repair or accessibility acceptance claim. Canonical declarations,
theme sources, dense originals, native selection and tooltips remained unchanged
in this diagnostic stage. The subsequent [root/timepicker repair](selection-chooser-repair.md)
records adoption and the separate rich-label compiler-policy boundary.

## Document-root activation

Five rules inside the color generator's `:root` block match descendant theme
boundaries but omit equivalent self-matching branches: common theme endpoints,
light and dark schemes, Native overrides and Contrast overrides. Projector
already includes the root. A root class or `data-theme` therefore does not behave
like the same theme on a container. This is separate from the expected behavior
of a body-only theme: it cannot change its ancestor's canvas/scheme.

The candidate adds `&:is(...)` branches to those five existing selector lists;
it changes no palette recipe or token value. The
[root probe](../../../tools/cem-components/theme-root-activation-probe.mjs)
derives candidate CSS and a reviewable generator file without editing either
canonical source or built CSS. It covers six themes, class/data attributes,
root/body placement and nested opposite-theme overrides in both browsers.

All 96 baseline/candidate states complete. Twenty baseline root/container
comparisons differ (five themes × two attribute forms × two browsers); Projector
already matches. The candidate matches all working container endpoints, preserves
container/canvas behavior and retains nested overrides. Actual source adoption
still needs the normal theme build and generated-artifact checks. Root installation
is already allowed by CEM; no automatic propagation from an embedded theme or
mandatory document-wide scheme policy is proposed.

Evidence: `dist/reports/selection-chooser-visual-01/roots-{browser}-02/`, including
`observations.json`, `candidate.css`, `candidate-generator.html` and dark screenshots.

## Hidden option labels

Chromium 148 reproduces the missing labels in a plain `div[role=option]` with
`Highlight`/`HighlightText`, without CEM or generated content. Removing the selection outline separately
also leaves the failure intact. Its text
backplate is Canvas-colored while the glyph retains HighlightText: white on white
in the light profile, black on black in the dark profile. DOM geometry and the
computed foreground/background pair alone do not detect this paint failure.

The [CSS color-adjust specification](https://www.w3.org/TR/css-color-adjust-1/#forced)
permits text backplates. The current
[Chromium painter](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/core/paint/box_fragment_painter.cc)
paints them with the forced background color when adjustment is `auto`. This
supports the observed explanation; the linked main-branch implementation is not
an exact source-version audit of the installed Chromium binary.

The [paint probe](../../../tools/cem-components/selection-chooser-visual-probe.mjs)
retains seven variants in each Chromium/Firefox light/dark forced-color profile:

| Candidate | Finding |
| --- | --- |
| Current paint | Chromium labels disappear; Firefox labels render |
| Explicit Highlight/HighlightText again | Does not remove Chromium's backplate |
| No selection outline | Does not restore the labels |
| SelectedItem/SelectedItemText | Chromium's backplate still hides the labels |
| Narrow `forced-color-adjust: none`, existing colors | Restores glyphs, but Firefox's emulated pair is only 2.94:1 |
| Narrow exception with the existing CEM Native trust pair | Restores glyphs and improves sampled pair contrast; decision pending |
| Canvas/CanvasText | Readable with automatic adjustment, but active-state fill is lost; needs a different active marker |

The Native candidate reads the canonical `--cem-palette-trust` and its text row
from `cem-colors.md`: `color-mix(in srgb, Highlight 70%, black)` with
`HighlightText`. It does not invent a component default or change interpolation.
Its computed text/background contrast over Canvas is 14.59:1 in Chromium light,
4.52:1 in Chromium dark, and 5.49:1 in both Firefox profiles. These measurements
cover the sampled emulated palettes, not arbitrary OS palettes. Calibration records
actual media queries and root paint: Chromium uses white/black Canvas respectively;
Firefox keeps white Canvas in both requested profiles even when `prefersDark` is
true. This is not Firefox dark forced-palette acceptance. The original
computed pair can show good contrast while its actual text backplate hides the
label; retain screenshots alongside numbers.

All 28 paint variants preserve measured option rectangles, selected/active state,
input values and native input selection. The candidate exception is limited to
enabled active select options and enabled active/hovered time options; it does
not opt out the whole component, popup, page or disabled rows. Only active plain
labels were exercised here; hovered-only and rich descendants need explicit
checks before production adoption. Adjustment inherits, so rich content must not
silently lose its user's forced-color treatment.

Final paint evidence is in `calibrated-{browser}-{light|dark}/`, with independent clean
child exits in the sibling `-process/` directories. Raw HTML auto/none screenshots
remain separate. No full interaction matrix is rerun for this diagnosis.

## Decision and next work

Recommended direction: promote the existing Native trust pair into canonical
forced-color option endpoints and evaluate the narrow adjustment exception for
these two controls. Keep committed-selection outlines, disabled automatic
adjustment and native editing intact. Before adopting it, cover hovered-only,
rich and disabled options and real forced-color palettes. If approved, token
mapping belongs in the theme tables; components consume it through embedded CSS.

The alternative keeps `forced-color-adjust: auto` with Canvas/CanvasText and
redesigns active-state markers so active and committed selection remain distinct.
That is a different state presentation decision. Simply disabling adjustment
while retaining the current colors is not sufficient because of the Firefox
contrast measurement.

The owner asked to stop for decisions. No production paint exception or new
forced-color mapping is applied. The root-selector repair is independently ready
for implementation under the existing root/container contract. After these
repairs, continue the prototype's readonly/disabled and custom-option checks.

## Verification and retained evidence

Both root probes and all four final paint probes exit 0. The 226 earlier chooser
artifacts and 543 historical inputs retain their hashes. Root candidate setup
initially matched an already-correct Projector rule; those two setup failures are
retained. Two paint fixture failures compared transient serialized markup rather
than stable option IDs; their evidence is also retained. Corrections affect the
fixture only and do not rewrite earlier results.

```sh
node tools/cem-components/theme-root-activation-probe.mjs dist/reports/root-new chromium
node tools/cem-components/observe-process.mjs dist/reports/paint-process-new node tools/cem-components/selection-chooser-visual-probe.mjs dist/reports/paint-new chromium --dark
```

Use Firefox separately and omit `--dark` for the light forced-color profile.
Fresh output directories are required. Modern Web Guidance informed root/canvas
checks and forced-color comparisons; CEM retains optional root/container
installation, its canonical sRGB recipe and explicit super-compact geometry.
