# Narrow demo-toolbar layout review

Reviewed 2026-12-11 after the canonical inert-popup repair (`a5cdd876`).
**Historical review; adoption approved 2026-12-11.** See the
[shipped-layout verification](narrow-toolbar-adoption.md) for the follow-up.
At this review revision (`5afd7285`), the candidate was an HTTP-response
transform in the diagnostic tools only. It cannot alter application components,
native selection, tooltip behavior or density tokens.

## Finding and recommended choice

The current page still moves the first index link by **64px** when
`cem-icon-button.xhtml` is held back at 320px with normal-density chrome. The
theme-switch host initially contributes little width; initialized controls then
change flex-row membership. The previously repaired inert popup is independent.
The new reproduction retains the original failure assertion and raw report.

Recommend three explicit rows below the demo's existing **40rem breakpoint**:

1. The heading spans the available width.
2. The Playground link occupies its own row, aligned to the inline start.
3. Theme label and trigger share the final row, aligned to the inline end.

The review candidate uses grid tracks and reserves the two control rows from
the same canonical metrics already used by the demo label. It does not apply a
minimum size to native controls. The interactive order remains Playground then
Theme, with no markup, event, focus, selection or tooltip changes. Wide layouts
retain their current flex arrangement.

**Tradeoff:** compact and super-compact demos gain a separate Theme row even
where both controls would fit together. The controls themselves remain
content-sized. If that extra vertical space is undesirable, choose a separate
investigation of a compact grouped toolbar; no such alternative is claimed
verified here. No timers, visibility gates, clipped labels or smaller hit areas
are proposed.

## Bounded verification

All **48 cases pass**: 24 narrow conditions, 16 super-compact conditions and
96 unchanged native control-size comparisons. Prior inert-popup and header
evidence audits also pass, retaining all 161 historical file hashes.

The comparison covers Chromium and Firefox, 320/1280px, normal/compact/
super-compact density, fine/coarse pointer profiles, baseline and text-spacing
overrides. Icon-button registration is blocked for 12 animation frames, then
released. Assertions require stable content position, visible heading, native
controls inside the viewport and owning their centers, successful native Dark
selection, closed popup, trigger focus return and native index-link navigation.

Each candidate's two initialized native controls are measured again with the
original flex layout temporarily restored on the same nodes. Width and height
must agree within 0.15px. This restoration is diagnostic CSS only; it does not
recreate nodes or move focus/selection. Screenshots are captured before it.

This is a layout-decision pilot, not full startup acceptance. It uses the Light
theme initially and selects Dark, blocks one resource, and samples two widths.
After approval, implement the candidate in the demo declaration, then check
the other delayed resources, the breakpoint boundary and all-theme settled
geometry. Do not restart unrelated component-family matrices.

## Reproduction

Use revision `5afd7285` to reproduce this historical candidate and its original
failure. Use fresh report directories (existing outputs are never overwritten).

```sh
# Expected failure with the shipped layout, retained separately.
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/narrow-toolbar-current-chromium --browser=chromium \
  --density=normal --resource=cem-icon-button.xhtml --assert-inert-popup

# Repeat these two runs with firefox and the corresponding output suffix.
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/narrow-toolbar-rows-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --toolbar-rows
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/narrow-toolbar-spacing-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --toolbar-rows --text-spacing
node tools/cem-components/verify-narrow-toolbar-review.mjs
node tools/cem-components/verify-theme-inert-popup.mjs
node tools/cem-components/verify-index-header-composition.mjs
```

Local evidence lives under `dist/reports/narrow-toolbar-*`; the audit writes
`narrow-toolbar-review.json`. It explicitly reports `candidateAdopted: false`.
The screenshots include `cem-icon-button.xhtml-320-false-super-compact.png`
and the equivalent normal-density/text-spacing view. Retained historical
startup, storage and native-input failures keep their original reports and
interpretation.

## Next decision and remaining work

The owner subsequently chose the three-row narrow layout, accepting the
additional row in compact demos. See the adoption report linked above. After its implementation
and bounded verification, isolate Firefox external-storage publication and
reconcile MW-10 exceptions. Native-menu passes do not close external-write or
native rapid-tap failures; physical-device and AT acceptance stay separate.
