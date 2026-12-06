# Enlarged command-property checks

Date: 2026-12-06. All **315 native conditions** pass for `cem-action.html`,
`cem-icon-button.html` and `cem-menu-item.html`. The action preview now uses
normal document flow, as approved by the user, matching its sibling pages.
Supplemental tooltips and super-compact sizing are unchanged.

## Finding and fix

Firefox 150.0.2 at native 200% text-only resize exposed an action-page failure:
a focused 96px-high preview button sat at y=-28.33px, with its upper portion
outside the viewport. Its position was unchanged after another 500ms. This was
observed in normal density under Light, Dark, Contrast Light and Contrast Dark
before the initial full run was stopped for the layout decision. The initial
Light failure occurred before radio changes, so radio testing was not its cause.

The action page uniquely made the entire preview section sticky, including its
long explanation paragraphs. A temporary diagnostic changing only that section
to `position: static` passed all three Light densities at Firefox 200% text
resize, including 90 focus observations and reflow/reset checks. The user then
chose normal flow, matching the icon-button and menu-item property pages.

The final change removes the sticky positioning rule and its redundant
narrow-viewport reset. The document remains the scrolling owner; no extra
scrollport, focus handler, canonical control style or density change is needed.
The temporary override is not part of the acceptance runs.

## Probe coverage

The native runner now accepts these three property pages. The interaction probe
edits the label through trusted keyboard input, verifies persistence after blur
and projection to the preview, traverses Tab/reverse-Tab, and verifies native
Enter/Space clicks. It changes and restores each authored property radio group
with arrow keys, checks disabled/hidden preview state, and verifies activation
again after recovery. Every focus observation requires active focus,
`:focus-visible` and full viewport containment. No fixed focus delays or
visibility-assertion exceptions were added.

The icon-button page must successfully load both Material Icons and Font Awesome
before measurements. Initial first/second radio selection is asserted rather
than silently assuming an arbitrary starting selection.

## Completed verification

| Mode | Conditions |
| --- | ---: |
| Chromium 148.0.7778.96, native 200%/400% page zoom | 126 |
| Firefox 150.0.2, native 200%/400% page zoom | 126 |
| Firefox 150.0.2, native 200% text-only resize | 63 |
| Total | 315 |

The matrix covers six themes, with Native under both system color schemes,
and normal, compact and super-compact densities. All **9,135 focus checks**,
**2,415 property-change/restore checks** and **945 native activation checks**
pass. The page-zoom runs reach a 320px CSS viewport at 400%.

Native shortcut calibration, page-error assertions and zoom reset geometry pass.
All **105 super-compact conditions** retain zero target floors; all 63
super-compact configurations restore their baseline control geometry. There are
no non-code clipping or text-edge candidates. All five final runner processes
exit successfully; their condition keys are unique and their combined matrix
contains exactly 315 rows.

All **60 focused action/icon-button/menu-item/tooltip stories** pass, together
with declarative verification. The Chromium Light pilot passed 18 conditions
and 522 focus checks before the layout fix; the separate normal-flow diagnostic
passed three conditions. Those runs, and the deliberately interrupted exploratory
runs, are excluded from the final 315-condition count.

## Reproduction and remaining work

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-command-properties-chromium-page-fixed-2026-12-06 chromium-page \
  cem-action,cem-icon-button,cem-menu-item --interactions --assert-reflow
```

Repeat with `firefox-text`. Firefox page zoom uses three disjoint theme batches:
`--themes=light,dark`, `--themes=contrast-light,contrast-dark`, and
`--themes=projector,native`. The runner rejects unknown/duplicate theme names
and combining `--themes` with the Light-only `--representative` option.
Native still tests both system schemes. All assertions are identical in batched
and unbatched execution.

Final artifacts under `dist/reports/`:

- `enlarged-command-properties-chromium-page-fixed-2026-12-06` (126 rows)
- `enlarged-command-properties-firefox-page-light-dark-2026-12-06` (36 rows)
- `enlarged-command-properties-firefox-page-contrast-2026-12-06` (36 rows)
- `enlarged-command-properties-firefox-page-projector-native-2026-12-06` (54 rows)
- `enlarged-command-properties-firefox-text-fixed-2026-12-06` (63 rows)

Nine HTML pages remain: menu property/gallery and LTR/RTL navigation pages;
then source-editor/workspace property/gallery pages and the playground index.
This batch does not establish WebKit, physical touch or assistive-technology
coverage, which remain separately tracked work.
