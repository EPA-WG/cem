# Enlarged-text batch: card, badge and alert

Date: 2026-12-05. Follow-up to the
[chip/app-bar/sheet batch](enlarged-chip-layout-evaluation.md).

## Scope

Native enlarged-text checks now cover the six property/gallery pages for
`cem-card`, `cem-badge` and `cem-alert`, using existing public parts, labels and
gallery legends. No fixture-only attributes, focus stops or behavior workarounds
were added to the examples.

- Card: keyboard edit, blur persistence, reverse Tab, restoration, and editor
  containment within the card. The property example also retains an edited
  draft while native radio controls toggle busy state; the probe checks
  `aria-busy`, focus and restoration. The gallery example inherits theme and
  density and uses RTL with a present busy attribute.
- Badge: native property controls switch between fallback/projected text and
  change tone, with state restoration. The gallery checks all supported tones
  plus unsupported-tone fallback to info. Text stays passive and contained.
- Alert: the same content/tone controls plus an independent status/alert role
  switch. The gallery verifies all five tone inputs paired with both urgency
  roles, keeping visual tone independent from live-region semantics.

Text containment uses rendered text rectangles inside each passive root and
checks local overflow. Card editor bounds must fit within the card, in addition
to the shared viewport/focus checks. Badge and alert gallery readiness waits for
rendered component roots because these pages contain passive examples.

The probes check DOM semantics and keyboard behavior; they do not claim that a
screen reader announced a live-region update. Supplemental tooltip policy,
component styles, runtime behavior and density token definitions are unchanged.

## Verification

The Light-only pilots pass all 90 conditions without probe corrections or
component repairs. The complete matrix passes all **630 conditions** on
Chromium 148.0.7778.96 and Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All 2,520 keyboard-focus observations, 210 card-editor containment checks and
2,205 passive-text observations pass. The latter include repeated property
states and each individual gallery tone/urgency example, not distinct matrix
conditions. Document reflow, native zoom calibration, reset geometry and
page-error checks pass. All 210 super-compact conditions retain zero target
floors; 126 super-compact configurations restore baseline geometry after reset.
No example or documentation text-clipping candidates were detected; source/code
regions remain separately recorded in the raw evidence.

All 26 focused card, badge, alert and tooltip stories pass, together with the
declarative architecture gate. Supplemental tooltips and super-compact sizing
are preserved. No product decision was required.

There are 52 HTML pages remaining in the broader stressed-interaction inventory.
Next: progress and progress-spinner property/gallery pages (four), followed by
remaining layout/media examples and platform acceptance work.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-card-feedback-firefox-page-2026-12-05 firefox-page \
  cem-card,cem-card-gallery,cem-badge,cem-badge-gallery,cem-alert,cem-alert-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Add `--representative` for a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
normal/compact/super-compact densities, 200%/400% native page zoom and Firefox
200% text-only resize. Local evidence is in
`dist/reports/enlarged-card-feedback-{mode}-2026-12-05`.

Coverage applies to these existing examples, not every possible authored card,
localized badge or alert message. WebKit, physical keyboard/touch and
assistive-technology acceptance remain open under MW-10/MW-11.
