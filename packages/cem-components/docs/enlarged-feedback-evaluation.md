# Enlarged-text batch: skeleton, recovery-status and toast

Date: 2026-12-05. Follow-up to the
[progress/spinner batch](enlarged-progress-evaluation.md).

## Scope

The native enlarged-text runner now covers the six property/gallery pages for
`cem-skeleton`, `cem-recovery-status` and `cem-toast`. Probes use existing public
parts, labels and gallery legends, without adding test-only attributes or
component behavior workarounds.

- Skeleton: nonzero placeholder geometry, passive contained content, `inert`
  and `aria-hidden`. Native property radios switch between fallback/projected
  content without moving focus into the placeholder, then restore the fallback.
- Toast: passive contained fallback/projected text with `role=status` and
  `aria-live=polite`. Native property controls retain focus during content changes
  and restore the authored state. No dismissal or overlay behavior is invented.
- Recovery status: native summary Enter/Space opening and closing, visible
  keyboard focus, polite atomic status semantics, and contained descriptions.
  Property state changes retain the open disclosure and update status text;
  original state and closed disclosure are restored. The gallery uses the RTL
  projected-label example with its explicit accessible name.

Gallery examples inherit the tested theme and density, rather than using the
fixed-theme demonstrations. Passive skeleton/toast galleries wait for rendered
roots; readiness also recognizes native summaries on the recovery gallery.
The probes exercise simulated recovery metadata only, without granting recovery
authority or invoking recovery services.

Skeleton text is intentionally hidden visually and from assistive technology.
Its text rectangles are checked for layout containment, not readability or
contrast. Toast/recovery DOM semantics are checked, but this does not establish
screen-reader announcement behavior.

## Verification

All 90 Light-only pilot conditions pass without probe corrections or component
repairs. The complete matrix passes all **630 conditions** on Chromium
148.0.7778.96 and Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All 1,680 focus checks, 1,890 passive-text observations and 1,050 skeleton/toast
semantics observations pass. Observation counts include individual descriptions,
gallery examples and repeated property states; they are not extra matrix
conditions. Document reflow, native zoom calibration, reset geometry and
page-error checks pass. All 210 super-compact conditions retain zero target
floors; 126 super-compact configurations restore baseline geometry after reset.
No example or documentation text-clipping candidates were detected; source/code
regions remain separately recorded in the evidence.

All 23 focused skeleton, recovery-status, toast and tooltip stories pass,
together with the declarative architecture gate. Supplemental tooltips and
super-compact sizing are preserved. No product decision or component repair
was required.

There are 42 HTML pages remaining in the broader stressed-interaction inventory.
Next: stack, grid and divider property/gallery pages (six), followed by remaining
media examples and platform acceptance work.

## Reproduction and limits

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-feedback-firefox-page-2026-12-05 firefox-page \
  cem-skeleton,cem-skeleton-gallery,cem-recovery-status,cem-recovery-status-gallery,cem-toast,cem-toast-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Add `--representative` for a
Light-only pilot. Full runs cover six themes (Native in both system schemes),
normal/compact/super-compact densities, 200%/400% native page zoom and Firefox
200% text-only resize. Local evidence is in
`dist/reports/enlarged-feedback-{mode}-2026-12-05`.

Coverage applies to the named examples, not every possible localized message or
projected payload. Component styles, runtime behavior, supplemental-tooltip
policy and density tokens remain unchanged. WebKit, physical keyboard/touch and
assistive-technology acceptance remain open under MW-10/MW-11.
