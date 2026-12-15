# Autocomplete option contrast in forced colors

Investigated and repaired 2026-12-15 on the [autocomplete gallery](../playgrounds/cem-autocomplete-gallery.html).
**The Firefox contrast failure and a separate Chromium text visibility failure
both reproduce without CEM.** The [Reviewer pilot](reviewer-chooser-pilot.md#follow-up)
repaired group headings. The [autocomplete declaration](../src/components/cem-autocomplete/cem-autocomplete.xhtml)
now uses the select forced-active pair for enabled active and hovered rows.

## What the browsers painted before the repair

The gallery and a standalone page with a plain div both used `HighlightText`
on `Highlight`. In Firefox 150.0.2 both requested schemes produced white
lettering on RGB(51, 153, 255). The same 2.94:1 pair appeared when navigating
with the keyboard and when hovering another option while keyboard focus
remained in the input. Turning off automatic color adjustment on the plain
sample left this ratio unchanged.

Chromium 148.0.7778.96 painted a solid rectangle the color of the lettering
over each text run. A sample taken further along the row suggested high
contrast even though the letters disappeared. All 40 sampled text interiors
in the original forced-color profiles were uniformly white in light mode or
black in dark mode. The plain sample reproduced this. Setting
`forced-color-adjust: none` on the second plain sample restored glyphs.
This isolates the observed behavior to browser color adjustment in these
emulations. It does not identify an internal browser defect or establish
how a physical Windows high-contrast palette will behave.

| Browser and requested scheme | Original foreground against row fill | Original lettering | Compiled repair |
| --- | ---: | --- | ---: |
| Firefox light and dark | 2.94:1 | Visible, below 4.5:1 | 5.48:1 |
| Chromium light | 11.31:1 | Solid white block | 14.53:1 |
| Chromium dark | 8.73:1 | Solid black block | 4.54:1 |

The first numeric column describes the foreground against the open area
of the row. It cannot establish legibility by itself. The compiled repair showed
glyph and background pixels in every sampled text run. Its Chromium dark
result was 4.5367:1 before rounding, close to the 4.5:1 check.

## Adopted treatment

The [select treatment](forced-rich-label-implementation.md#canonical-select)
uses the shared [D0 choice tokens](../../cem-theme/src/lib/tokens/cem-colors.md#78-choice-popup-and-option-state-colors)
`--cem-select-option-forced-active-background` and
`--cem-select-option-forced-active-text`. Autocomplete now consumes both
under `@media (forced-colors: active)`. Only enabled rows with
`data-active="true"` or `:hover` receive `forced-color-adjust: none`.
Keyboard activity and hover can highlight different rows simultaneously.
Selected-only rows keep automatic adjustment and their inset `SelectedItem`
outline. Disabled rows keep `GrayText` even with a stale active flag.

Within a highlighted row the existing compiler exception makes formatted
text inherit the foreground and clears decorative fills and images. Explicit
inline-important overrides still win. This leaves the compiler policy,
theme formulas, input behavior, tooltips and sizing unchanged.

## Compiled verification

The [browser probe](../../../tools/cem-components/autocomplete-forced-contrast.mjs)
loads the committed gallery and built dependencies. The production page
loads the working declaration directly. An optional third argument supplies
the original declaration from Git on a separate comparison page. Omit it
for a production-only check. Use fresh output directories.

```sh
yarn nx run @epa-wg/cem-components:verify-autocomplete
yarn nx run @epa-wg/cem-components:verify-autocomplete-forced-colors
out=$(mktemp -d)
for engine in chromium firefox
do
  node tools/cem-components/autocomplete-forced-contrast.mjs "$out/$engine" "$engine" c6da9bcd
done
```

The two browsers ran 32 profiles across original and repaired declarations,
forced and ordinary colors, light and dark schemes, and normal and
super-compact density. Each profile covered six states in Native option
adapter and Declarative value binding. The checks included active and
selected together, hover on a different row, disabled hover, keyboard
movement away from the selected row, bold text and hover over bold text.
The capture checked the active descendant, keyboard focus, a backward
selection, Enter and pointer commits, native input identity and Escape.

All 288 paired option observations matched in geometry, state and outline.
Ordinary paint and disabled rows matched. The repair passed 64 enabled
forced-color active or hover observations, including 80 text runs.
Each browser installed all three guarded declarations.
Across the 16 production profiles, both active and hovered bold labels
were tested with authored red text, yellow fill and a gradient. The reset
won only in forced colors. Explicit inline-important paint survived.
The focused Chromium fixture also verified inherited token overrides and
disabled precedence. Source and isolated-package checks and all 48 focused
autocomplete, select, editable-choice and native-selection tests passed.

The compiled and original state captures in
`dist/reports/autocomplete-forced-adoption-01/compiled-*` matched the
isolated candidate and pre-repair captures respectively. The original
failures remain recorded separately. The comparison asserts visibility and
minimum contrast on the repaired rows, allowing the original failures to
remain reproducible.

The local reports in `dist/reports/autocomplete-forced-01/ink-*` retain the
standalone samples, screenshots, per-run pixel counts and process records.
The probe samples the actual row fill to include alpha compositing and
checks individual text interiors separately using DOM ranges. This is a
visibility check for these labels, not a general readability test.
The earlier `pilot-*` and `visible-*` attempts encountered offscreen and
clipped samples. The final probe scrolls the popup into view, moves the
pointer within it and verifies hit ownership before sampling. The
`pointer-*` run predates text-interior checks. Earlier raw failures and
separate keyboard evidence remain intact.
