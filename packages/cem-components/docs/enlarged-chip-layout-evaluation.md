# Enlarged-text batch: chip, app-bar and sheet

Date: 2026-12-05. Follow-up to the
[table/sorting/pagination batch](enlarged-table-evaluation.md).

## Scope

The native enlarged-text runner now covers the six property/gallery pages for
`cem-chip`, `cem-app-bar` and `cem-sheet`. Probes use existing public parts,
accessible names and gallery legends. No fixture-only gallery attributes or
component behavior workarounds were added.

- Chip: native Enter/Space toggling, `aria-pressed`, visible keyboard focus and
  restoration in the property page and inherited-theme RTL gallery example.
- App-bar property: native radio selection projects the title and Account
  action; checks cover title containment, separation from actions, keyboard
  access and Enter/Space, then restore fallback content.
- App-bar gallery: the compact application heading retains its semantic `h1`,
  complete filename text and containment. This authored example explicitly uses
  compact density; the surrounding page still exercises each matrix density.
- Sheet property: native editing, blur persistence, reverse Tab and form reset.
- Sheet gallery: native radio controls open/close the transient sheet while
  retaining focus; an edited field survives close/reopen, then its original
  value and the closed state are restored.

The sheet is an application-controlled region, not a dialog: the probes do not
expect a focus trap, autofocus or synthesized dismissal. App-bar likewise
remains a passive layout wrapper. Its passive gallery readiness check waits for
rendered roots rather than requiring a form control.

## Pilot findings

The initial Light-only pilot passed all 36 Chromium conditions. Firefox passed
all cases except the chip gallery's forward-then-reverse Tab assumption (six
page-zoom conditions and three text-only conditions).

The chip is the last interactive control in that gallery. A diagnostic trace
showed Firefox retaining it as the active DOM element after forward Tab; reverse
Tab then reached the preceding scrollable source preview. The corrected probe
moves backward first and returns with forward Tab, asserting that focus leaves
and returns to the chip with a visible indicator and full viewport containment.
The corrected six-condition Firefox page-zoom pilot passes. An additional
six-condition Chromium app-bar pilot passes the stronger title/action checks.
No component CSS, runtime behavior, tooltip policy or sizing tokens changed.

## Verification

All **630 conditions** pass on Chromium 148.0.7778.96 and Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All 2,520 focus observations and 210 app-bar layout/heading checks pass.
Document reflow, native zoom calibration, page-error checks and reset geometry
checks pass. All 210 super-compact page conditions retain zero target floors;
126 super-compact configurations restore baseline control geometry after reset.
The explicitly compact heading example retains its authored compact sizing.
No example or documentation text-clipping candidates were detected; source/code
regions remain separately recorded in the raw evidence.

All 23 focused chip, app-bar, sheet and tooltip stories pass, together with the
declarative architecture gate. Supplemental tooltips and super-compact sizing
are preserved. No product decision or component repair was required.

There are 58 HTML pages remaining in the broader stressed-interaction inventory.
Next: card, badge and alert property/gallery pages (six), then progress and
progress-spinner feedback controls. WebKit and physical keyboard/touch plus
assistive-technology acceptance remain separate open work.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-chip-layout-firefox-page-2026-12-05 firefox-page \
  cem-chip,cem-chip-gallery,cem-app-bar,cem-app-bar-gallery,cem-sheet,cem-sheet-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Add `--representative` for a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
normal/compact/super-compact densities, 200%/400% native page zoom and Firefox
200% text-only resize. Local evidence is in
`dist/reports/enlarged-chip-layout-{mode}-2026-12-05`.

Coverage applies to the named examples and their existing content, not every
possible projected application layout. The matrix does not establish WebKit,
physical keyboard/touch or screen-reader acceptance. MW-10/MW-11 remain open.
