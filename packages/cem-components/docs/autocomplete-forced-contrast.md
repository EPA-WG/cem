# Autocomplete option contrast in forced colors

Investigated 2026-12-15 on the [autocomplete gallery](../playgrounds/cem-autocomplete-gallery.html).
**The Firefox contrast failure and a separate Chromium text visibility failure
both reproduce without CEM.** The [Reviewer pilot](reviewer-chooser-pilot.md#follow-up)
repaired group headings. The [autocomplete declaration](../src/components/cem-autocomplete/cem-autocomplete.xhtml)
uses a different rule for active and hovered options.

## What the browsers painted

The gallery and a standalone page with a plain div both used `HighlightText`
on `Highlight`. In Firefox 150.0.2 both requested schemes produced white
lettering on RGB(51, 153, 255). The same 2.94:1 pair appeared when navigating
with the keyboard and when hovering another option while keyboard focus
remained in the input. Turning off automatic color adjustment on the plain
sample left this ratio unchanged.

Chromium 148.0.7778.96 painted a solid rectangle the color of the lettering
over each text run. A sample taken further along the row suggested high
contrast even though the letters disappeared. All 40 sampled text interiors
in the shipped forced-color profiles were uniformly white in light mode or
black in dark mode. The plain sample reproduced this. Setting
`forced-color-adjust: none` on the second plain sample restored glyphs.
This isolates the observed behavior to browser color adjustment in these
emulations. It does not identify an internal browser defect or establish
how a physical Windows high-contrast palette will behave.

| Browser and requested scheme | Shipped foreground against row fill | Shipped lettering | Isolated candidate |
| --- | ---: | --- | ---: |
| Firefox light and dark | 2.94:1 | Visible, below 4.5:1 | 5.48:1 |
| Chromium light | 11.31:1 | Solid white block | 14.53:1 |
| Chromium dark | 8.73:1 | Solid black block | 4.54:1 |

The first numeric column describes the foreground against the open area
of the row. It cannot establish legibility by itself. The candidate showed
glyph and background pixels in every sampled text run. Its Chromium dark
result was 4.5367:1 before rounding, close to the 4.5:1 check.

## Decision needed

I recommend reusing the [select forced-active treatment](forced-rich-label-implementation.md#canonical-select)
for **enabled active and hovered autocomplete options**. Hover can be on
a different row from the keyboard's active descendant. Keep both states
independent. The isolated candidate used the existing
`--cem-select-option-forced-active-background` and
`--cem-select-option-forced-active-text` tokens with color adjustment
disabled only on those rows. The existing guarded descendant reset keeps
formatted labels on that pair. It clears authored decorative backgrounds
and replaces ordinary descendant text colors while those rows are highlighted.

This is a shared styling decision. It trades automatic browser adjustment
on these rows for a consistent text treatment. Chromium dark lost some
row contrast. Before adoption, verify authored rich colors and backgrounds,
explicit overrides, selected-only outlines and disabled rows against the
compiled declaration. Keep native input behavior and sizing unchanged.
No production declaration, theme token, compiler policy or runtime changed
during this investigation.

## Verification and reproduction

The [diagnostic probe](../../../tools/cem-components/autocomplete-forced-contrast.mjs)
loads the committed gallery and built local dependencies. A separate page
intercepts only the autocomplete declaration and compiles a modified copy
in memory. The original declaration stays on disk. After building the
packages, run from the repository root with fresh output directories.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  node tools/cem-components/autocomplete-forced-contrast.mjs "$out/$engine" "$engine"
done
```

The two browsers ran 32 profiles across shipped and candidate declarations,
forced and ordinary colors, light and dark schemes, and normal and
super-compact density. Each profile covered six states in Native option
adapter and Declarative value binding. The checks included active and
selected together, hover on a different row, disabled hover, keyboard
movement away from the selected row, bold text and hover over bold text.
The capture checked the active descendant, keyboard focus, a backward
selection, Enter and pointer commits, native input identity and Escape.

All 288 paired option observations matched in geometry, state and outline.
Ordinary paint and disabled rows matched. The candidate passed 64 enabled
forced-color active or hover observations, including 80 text runs.
The probe records the shipped failures as evidence. A successful process
exit means the comparison ran and the candidate assertions passed.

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
