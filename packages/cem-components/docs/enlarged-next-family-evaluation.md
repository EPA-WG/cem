# Enlarged-text batch: fieldsets, lists and suggestions

Date: 2026-12-05. Follow-up to the [first family batch](enlarged-family-evaluation.md)
and [full focus-containment checks](firefox-focus-evaluation.md).

## Scope

Six entry pages: property playgrounds and galleries for `cem-fieldset`, `cem-list`
and `cem-suggestions`. The native zoom runner's `family` fixture group now includes
these pages. Original default fixtures remain unchanged.

Tests use existing public labels and demo legends. They add no fixture-only
markup and do not synthesize control events. Focus is seeded locally; native
Tab/Shift+Tab, arrow keys, typing and Enter perform the checked operations.
Each observed focus must be active, match `:focus-visible` and fit the entire
viewport with one CSS pixel of rounding tolerance.

- Fieldsets: nested Email editing, blur persistence and restore; nested Channel
  choice commit/restore; gallery native form reset and disabled-group ownership.
- Lists: Home/ArrowDown/End selection, skipping the disabled Archive option,
  backward/forward Tab and restoring the original selection. The gallery uses the unthemed
  RTL “Direction and hidden” example so it inherits the tested theme.
- Suggestions: both gallery field providers and the property-page field;
  native typing/filtering, editor focus retained during active-descendant
  navigation, popup containment, Escape without commit, Enter commit, field-owned
  form value, blur persistence and native form reset.

The runner applies all six themes (Native in both system color schemes), all
three densities, Chromium/Firefox native 200% and 400% page zoom, and Firefox
native 200% text-only resize. It checks document overflow, super-compact zero
floors and reset geometry. Fixed-theme gallery examples are not used as evidence
for inherited theme changes. Native datalist picker UI, all component states,
physical devices and spoken assistive-technology behavior remain separate work.

## Repairs and harness corrections

Both suggestions pages authored Reset as `cem-action` without loading its
canonical declaration. The new native-reset check exposed the unavailable
button. Both pages now load the existing action-command declaration; no new
reset handler or component behavior is introduced.

Runner startup previously required a visible button. List pages can contain
only native inputs/selects, so readiness now accepts any visible native button,
input, select or textarea before the existing runtime-settle checks.

The list gallery's RTL select is its final control. In Firefox, forward Tab at
the document boundary does not create the in-document return path assumed by
the earlier generic helper. Its probe now uses Shift+Tab away and Tab back,
asserting actual focus departure and full containment on return. The observed
preceding source-code scroll region remains keyboard-accessible. No production
Tab handling was changed or focus assertion relaxed.

## Results

All **630 unique conditions pass** in Chromium 148.0.7778.96 and Firefox
150.0.2. There are **2,415 fully visible focus observations**, **315 contained
suggestions popups**, no document overflow and no non-source text-clipping
candidates.

| Mode | Fieldset pages | List/suggestions pages | Total |
| --- | ---: | ---: | ---: |
| Chromium native 200%/400% page zoom | 84 | 168 | 252 |
| Firefox native 200%/400% page zoom | 84 | 168 | 252 |
| Firefox native 200% text-only resize | 42 | 84 | 126 |

All **210 super-compact zero-floor conditions** and **126 distinct reset
configurations** pass. The runtime, component styles, theme definitions and
supplemental-tooltip policy are unchanged. Both modified probe modules pass
`node --check`; `git diff --check` passes.

The six-page batch is complete. Ninety HTML entry pages remain outside the
expanded interaction coverage; date/time/range controls are the next family.
Device, WebKit and assistive-technology acceptance remains open.

## Reproduction

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-next-combined-firefox-page-2026-12-05 \
  firefox-page cem-fieldset,cem-fieldset-gallery,cem-list,cem-list-gallery,cem-suggestions,cem-suggestions-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Use `--representative` for the
Light-only pilots. Final raw evidence is split into
`dist/reports/enlarged-fieldset-final-{mode}-2026-12-05` (two fieldset pages)
and `dist/reports/enlarged-list-suggestions-final-{mode}-2026-12-05` (four pages).

Pilot evidence is retained in `enlarged-next-pilot-{mode}` (fieldset results and
button-only startup timeout), `enlarged-next-pilot-rest-{mode}` and
`enlarged-next-pilot-retry-{mode}` (harness diagnosis and missing Reset), and
`enlarged-next-pilot-fixed-{mode}` (corrected list-gallery and suggestions pilots).
The interrupted diagnostic runs are not counted as final coverage.

These are local interaction and geometry checks, not a complete document tab-order,
all-state, text-spacing-combination or focus-ring contrast audit. Supplemental
tooltip behavior and the canonical super-compact policy must be preserved.
MW-10/MW-11 remain open.
