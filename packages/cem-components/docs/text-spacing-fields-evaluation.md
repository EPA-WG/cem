# Text-spacing interaction checks: fields and choices

Date: 2026-12-06. All **1,344 field/choice spacing-interaction conditions pass**.
All four final processes exit successfully. No production markup, styles, runtime
behavior, tooltip policy or density tokens have changed.

## Scope and method

The shared text/reflow runner now accepts `--spacing-interactions` with
`fields-choices` (or a comma-separated subset of the following 16 pages): property
and gallery routes for field, text-field, textarea, checkbox, radio, switch,
select and autocomplete. This mode runs at 1280 × 900 with ordinary font sizes;
it does not combine spacing with zoom or 320px reflow.

The shared override applies unitless line height 1.5, paragraph-end spacing 2em,
letter spacing .12em and word spacing .16em. Calibration requires the original
underspaced fixture and an empty sample to fail, verifies the four computed
values after installation, and requires exact markup and computed-value
restoration when the stylesheet is removed. The normal geometric runner reuses
the same override helper; its default fixtures and four stress modes remain.

Before and after interactions, the new mode verifies computed spacing on visible
paragraphs and native/choice controls. It calls the existing family probes while
the stylesheet remains installed: text replacement and multiline editing,
blur/reverse-Tab persistence, checkable Space activation and form reset, radio
arrows/disabled skipping/native peers, select opening/cancellation/commit and
restoration, and autocomplete typing/keyboard commit/blur/reset. This is the
existing representative family interaction scope, not every authored variation
or exhaustive document traversal. Focus must remain active, focus-visible and
fully contained in the viewport.

All conditions assert document reflow and zero non-source/code clipping and
text-edge candidates. The helper removes only its added stylesheet in `finally`;
it does not modify author inline styles. Successful cases require every original
visible control to remain connected and retain its inline style, computed
spacing values, width and height after restoration (0.1px geometry tolerance).
Super-compact retains a zero canonical coupling floor while stressed text may
naturally grow. New popup nodes inherit the active override stylesheet; the
computed sample is checked before and after the interaction sequence, not at
every intermediate popup state.

The matrix uses Chromium/Firefox, emulated fine/coarse primary pointers, six
themes with Native in both system schemes, and three densities: **1,344 spacing
interaction conditions** (336 per browser/pointer process). It verifies actual
pointer media. Keyboard interaction under coarse media does not establish touch
activation, hit-area spacing or physical-device behavior. Fixed authored theme
examples retain their themes; matrix theme/density applies at the content boundary.

## Reproduction

```sh
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/spacing-fields-final-chromium-fine fields-choices \
  --spacing-interactions --browser=chromium --pointer=fine
```

Repeat for Chromium/coarse, Firefox/fine and Firefox/coarse with distinct output
directories. `--representative` restricts themes to Light; an explicit `--pointer`
selects that profile, otherwise representative mode uses fine. The preliminary
pilots use `spacing-fields-pilot` (Chromium/fine) and
`spacing-fields-firefox-coarse-pilot`.

## Verification status

The Chromium/fine and Firefox/coarse Light pilots each pass 48 conditions.
Chromium 148.0.7778.96 and Firefox 150.0.2 each pass 336 fine and 336 coarse
conditions, for **1,344 distinct configurations** across the 16 pages. All **2,352
focus checks** pass. All **75,348 control restoration observations** retain their
original styles, computed spacing and geometry. There are zero document-width,
non-code clipping or non-code text-edge failures in this interaction batch.
All **448 super-compact conditions** retain zero floors and restore baseline
geometry. Calibration and the declarative architecture gate pass.

Final evidence is in `dist/reports/spacing-fields-final-<browser>-<pointer>/`.
The four final processes use the calibrated helper with finite computed-value
checks; the preliminary Chromium pilot predates that defensive assertion and
structured failure reporting. No production repair or policy decision was needed.

## Original sample refreshed with current measurements

The existing four-page/five-state geometric matrix was also rerun using the
shared override and current text-edge scanner. All four browser/pointer processes
exit successfully: **1,680 distinct observations**, including **420 spacing rows**,
now all with explicit text-edge fields. These are geometric measurements; this
refresh does not add interaction-under-spacing acceptance to those original pages.

| Stress | Conditions | Document overflow | Non-code clipping candidates present | Non-code text-edge candidates present |
| --- | ---: | ---: | ---: | ---: |
| Baseline | 420 | 0 | 84 | 0 |
| Spacing | 420 | 0 | 84 | 0 |
| Synthetic text 200% | 420 | 0 | 84 | 0 |
| Reflow 320px | 420 | 0 | 168 | 84 |

Clipping candidates in all modes are the already documented top-layer menu text
“New,” “More” and “Deep command”: the scanner follows DOM clipping ancestors.
The additional narrow candidates are the action gallery’s “Intent and bend”
comparison in its intentional horizontal scroller. They match the scopes retained
in the [text/reflow evaluation](text-reflow-evaluation.md) and
[action-matrix evaluation](action-matrix-evaluation.md). This refresh records
those candidates rather than asserting a universal zero count or claiming
new popup/scrolling interaction acceptance. The 16-page interaction batch has
its own strict zero non-code clipping/text-edge assertions.

```sh
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/text-reflow-refresh-chromium-fine \
  cem-bundle,cem-action-gallery,cem-icon-button-gallery,cem-menu-item-gallery,cem-menu-item-gallery-open \
  --browser=chromium --pointer=fine
```

Repeat for the other three browser/pointer combinations with corresponding
`text-reflow-refresh-<browser>-<pointer>` output directories. This refresh uses
blocked external fonts; previously accepted loaded-font evidence remains separate.

## Remaining boundaries

The text scanner does not inspect native input internals, guarantee caret or
placeholder readability, resolve top-layer/occlusion candidates automatically,
or establish spoken assistive-technology output. Source/code candidates remain
separate from the strict documentation/example checks. Supplemental tooltips are
preserved; this batch does not repeat the tooltip-specific acceptance suite.

Next: extend target-spacing and emulated-touch checks to these 16 pages at
1280px/320px, including property controls, labels and open states. Continue the
explicit-spacing interaction matrix by component family. Keep MW-10 open until
its coverage ledger is reconciled; physical touch, hybrid/unknown device media,
WebKit and NVDA/VoiceOver acceptance remain separately tracked.
