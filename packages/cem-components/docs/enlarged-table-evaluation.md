# Enlarged-text batch: table, sort-header and paginator

Date: 2026-12-05. Follow-up to the
[disclosure batch](enlarged-disclosure-evaluation.md) and
[rapid-menu investigation](rapid-menu-focus-evaluation.md).

## Scope

The native enlarged-text runner now accepts the six property/gallery pages for
`cem-table`, `cem-sort-header` and `cem-paginator`. Probes use existing public
parts, roles and gallery legends without adding test attributes to examples.
Gallery probes use inherited-theme examples outside the fixed theme matrices.

- Table: passive row/cell semantics on the property page; native caption and
  scoped column/row headers in the RTL gallery example with a long filename.
  The probe checks that content fits the local table scrollport at each size.
- Sort header: native Enter/Space cycling through ascending, descending and
  unsorted state; matching `aria-sort`, visible keyboard focus and restoration.
- Paginator: native Enter/Space next/previous activation, retained boundary
  focus, native page-size keyboard selection and restoration of size/index.

The readiness check now waits for rendered table roots on the passive table
gallery, rather than requiring an interactive form control. The sorting probe
recognizes the existing contract that unsorted state removes `direction` and
`aria-sort`. Neither correction changes component behavior.

The initial Chromium pagination matrix exposed a probe sequence problem: Enter
after Home on a closed native select can open its popup, leaving subsequent
selection/restoration unreliable. The corrected probe uses Home/ArrowDown, checks
settled selection and focus between changes, then leaves with Tab. A 12-condition
Chromium pilot passes with that sequence. The final pagination runs use the
corrected sequence in all three native modes; initial pagination results are
excluded from acceptance counts.

Page-size changes preserve the first visible item, so rounding through a smaller
page size can change the restored page index. The probe restores that index with
native next-page activation before the runner compares reset geometry.

## Verification

All **630 accepted conditions** pass on Chromium 148.0.7778.96 and Firefox
150.0.2:

| Native mode | Table/sort header | Corrected paginator | Total |
| --- | ---: | ---: | ---: |
| Chromium 200%/400% page zoom | 168 | 84 | 252 |
| Firefox 200%/400% page zoom | 168 | 84 | 252 |
| Firefox 200% text-only resize | 84 | 42 | 126 |

All 2,415 keyboard-focus observations and 210 table semantics/containment checks
pass. Document reflow, native zoom calibration, reset geometry and page-error
checks pass. All 210 super-compact conditions retain zero target floors, and
126 super-compact configurations restore their original geometry after reset.
No example or documentation text-clipping candidates remain in this matrix;
source/code regions are recorded separately.

All 26 focused table, sort-header, paginator and tooltip stories pass, as does
the declarative architecture gate. No component CSS, runtime behavior, public
sizing tokens or supplemental-tooltip policy changed.

The initial six-page runs contribute only the 420 table/sort-header conditions.
Their pagination observations are excluded, including ten Chromium failures
from the old select-key sequence. The corrected two-page runs contribute all
210 accepted pagination conditions. The merged local evidence is
`dist/reports/enlarged-table-accepted-2026-12-05.json`.

There are 64 HTML pages remaining in the broader stressed-interaction inventory.
Next: chip, app-bar and sheet property/gallery pages (six), followed by remaining
content/layout and feedback families. MW-10 is not closed by geometry alone.

## Reproduction

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-table-firefox-page-2026-12-05 firefox-page \
  cem-table,cem-table-gallery,cem-sort-header,cem-sort-header-gallery,cem-paginator,cem-paginator-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. `--representative` selects the
Light-only pilot. Full runs cover six themes (Native in both system schemes),
normal/compact/super-compact densities, 200%/400% page zoom and Firefox 200%
text-only resize. Evidence is in `dist/reports/enlarged-table-{mode}-2026-12-05`.
For the accepted pagination reruns, use only `cem-paginator,cem-paginator-gallery`
and output `dist/reports/enlarged-table-pagination-{mode}-2026-12-05`.
The current probe includes the corrected selection sequence, so a new full run
can verify all six pages directly.

These probes do not claim assistive-technology, physical touch/keyboard or WebKit
acceptance. They check the named examples, not every possible authored table or
localized pagination label. Supplemental tooltips and density contracts remain
unchanged; MW-10/MW-11 stay open for the broader inventory and platform checks.
