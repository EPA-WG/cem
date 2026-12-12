# Two-row wide demo-header adoption

The owner approved adoption on 2026-12-11. `cem-gallery-page` now uses two rows
above `40rem`: a full-width heading, then Playground and Theme controls. The
approved three-row layout at or below `40rem` is unchanged. Both rules live in
the shared demo declaration; application components and runtime are unchanged.

The implementation exactly matches the [reviewed candidate](wide-toolbar-rem-review.md).
It consumes CEM REM tokens for spacing and control-row reservation, including
the canonical half/quarter/eighth-rem values. It introduces no pixel-sized
controls, local token defaults or arbitrary fractional dimensions. Intrinsic
text geometry and super-compact `em`/`lh` sizing remain content-driven.

## Resolved mechanism

The old flex row let initialized controls take width away from the heading,
causing an extra line at 641px. Tokens and heading font did not change. Giving
the heading its own row removes that width competition. This accepts the extra
heading row on wide demos without changing native control sizes, native
selection, tooltip policy, keyboard order or event timing.

The old Chromium 40px and Firefox 41px captures remain raw failures. New passing
observations are separate evidence for the repaired mechanism; they do not erase
historical navigation misses, native rapid-tap failures or Firefox storage
publication problems.

## Verification

The final batches pass **108 conditions**: 48 delayed-resource, 24 boundary-repeat,
24 text-spacing and 12 REM-scaling cases. All 216 native control comparisons are
unchanged. The all-theme matrix passes **168 configurations / 336 states**, with
20,160 unchanged baseline content targets and 672 unchanged header-control
measurements. All **183 retained evidence hashes** match. These results are
separate from the two initial pre-render timeouts described below.

The shipped runner uses `--verify-wide-toolbar`; neither candidate transform is
enabled. It checks stable heading width/line count and content position while
declarations are delayed, then native theme selection, closed popup, focus
return, Tab/reverse-Tab and link navigation. It temporarily restores the former
wide flex layout on the same nodes to compare native control dimensions.

Coverage is bounded and partitioned into fresh reports:

- Four delayed resources at 641px: icon-button, theme-switch, icon and dropdown;
  both browsers/input profiles and all three densities.
- Icon-button delays at 640/1280px, plus text spacing at 641/1280px.
- REM scaling with a 20px root at 1280px; the normal native control remains
  3.5rem high. The root override is a test input, not authored demo geometry.
- All-theme settled geometry in Chromium/Firefox, 320/1280px, both input profiles
  and all densities, baseline and text spacing. Native-menu theme input remains
  distinct from external-storage publication.

The 22 gallery, tooltip and theme-switch stories pass, including the native
selection regression. Four source/package previews pass for the index and
theme-switch gallery. No native-selection workaround or tooltip change is
introduced. Production changes are confined to the demo declaration's wide CSS.

Two initial boundary attempts timed out before the first content link existed:
Chromium at 640px/fine/super-compact and Firefox at 640px/fine/compact. Neither
reached pending/settled geometry. The package-preview build was concurrent, but
the original records cannot establish a cause. Preserve those reports separately;
the bounded boundary batch was repeated after preview completion and all 24
cases passed, without increasing timeouts or changing assertions. Failure capture now records local failed
requests, response errors, page errors and early document state for recurrence.
Passing repeats do not turn the initial load failures into passes.

The retained manifest `wide-adopted-retained-sha256.json` records 181 existing
evidence files, including the previous 161-file inventory, wide-review reports,
narrow-adoption boundary failures and the interrupted Firefox startup report.
Historical audits now read their declarations at the relevant Git revisions;
their earlier failures remain assertions about the original evidence.
The two new failed boundary reports have a separate checksum manifest,
`wide-adopted-boundary-failures-sha256.json` (183 retained files total).

## Reproduction

Use fresh output directories. Repeat these commands for Firefox. Partitioning
keeps each resource report bounded; do not overwrite or merge old raw reports.

```sh
for component in cem-icon-button cem-theme-switch cem-icon cem-dropdown; do
  node tools/cem-components/index-header-composition-probes.mjs \
    dist/reports/wide-adopted-startup-chromium-$component --browser=chromium \
    --resource=$component.xhtml --widths=641 --assert-inert-popup --verify-wide-toolbar
done
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-adopted-boundary-repeat-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --widths=640,1280 --assert-inert-popup --verify-wide-toolbar
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-adopted-spacing-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --widths=641,1280 --text-spacing \
  --assert-inert-popup --verify-wide-toolbar
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/wide-adopted-rem-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --widths=1280 --root-font-size=20 \
  --assert-inert-popup --verify-wide-toolbar
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-wide-chromium --mode=fragments \
  --browser=chromium --header-themes --native-header-theme
node tools/cem-components/verify-wide-toolbar-adoption.mjs
node tools/cem-components/verify-wide-toolbar-review.mjs
node tools/cem-components/verify-toolbar-adoption.mjs
```

The adoption audit verifies the approved source transformation, unique condition
coverage, control/target-size comparisons and retained hashes. It writes
`dist/reports/wide-toolbar-adoption-verification.json`, reporting final batches
separately from `initialLoadTimeouts`. Results do not establish
universal loading-order, physical-device, arbitrary root-size or AT acceptance.

## Next

Isolate Firefox external-storage publication against the prior composition:
stored theme becomes dark while page/switch remain light. Passing native menu
input does not close that issue. Then reconcile MW-10 exceptions. Reopen a
completed component-family matrix only for a relevant change or attributed
failure; retain native-input and physical-device/AT follow-ups separately.
On recurrence of a pre-render timeout, use the new resource/document diagnostics
to attribute it before changing readiness/runtime policy. This is conditional
diagnostic work, not a request to repeat all completed matrices.
