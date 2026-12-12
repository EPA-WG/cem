# Theme-switch inert popup verification

The canonical theme switch now passes its six menu choices to `cem-dropdown`
inside a direct inert template. Before the dropdown declaration loads, the
choices stay outside the live DOM. Once initialized, the dropdown owns their
projection into its closed popup. This uses the existing declarative payload
contract; it changes no shared runtime, native input handling, tooltip policy,
CSS, tokens or density sizes.

The owner approved this investigation on 2026-12-11. The captured 190px shift
had a closed, uninitialized dropdown with a live 186px-high menu. The template
addresses that specific publication mechanism. Earlier 53px/190px raw failures
remain unchanged; passing this regression does not close unrelated startup or
native-input failures.

## Verification

- Ten theme-switch stories pass, including the new late-registration case in
  worker and fallback modes. A real text input retains its node, value, focus
  and native three-character selection while the dropdown registers. Choosing
  Dark preserves the draft/range, closes the popup and returns focus to the
  trigger. Existing stories cover theme projection, keyboard activation and
  super-compact sizing.
- Twelve gallery/tooltip stories pass. The trigger's existing title remains;
  supplemental tooltip behavior is unchanged.
- All 40 delayed-startup cases pass in Chromium and Firefox, 320/1280px,
  fine/coarse input, and five delayed resources with super-compact chrome.
  It holds a requested resource for 12 animation frames, requires six inert
  choices and zero live menus while dropdown registration is blocked, then
  checks native theme selection, closed-popup state, trigger focus and link
  navigation. The eager-payload negative control fails the live-menu assertion.
- All 168 settled configurations (336 states) pass using native menu input in both engines across all themes
  and densities, baseline and text spacing. Comparisons use the previous
  composition reports: 20,160 baseline target sizes and 672 header-control
  measurements are unchanged. Direct external-storage publication is not substituted
  with this passing native-input evidence.
- Property/gallery source and package previews pass. The declarative gate is
  included in their build dependencies. Historical evidence audits retain all
  161 hashed files, including startup failures and the Firefox storage mismatch.

## Reproduction and artifacts

Use fresh output directories; the runners refuse overwrite.

```sh
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/theme-inert-payload-final-chromium \
  --browser=chromium --density=super-compact --assert-inert-popup
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/theme-inert-payload-final-firefox \
  --browser=firefox --density=super-compact --assert-inert-popup
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/theme-inert-payload-negative --browser=chromium \
  --density=super-compact --resource=cem-dropdown.xhtml \
  --assert-inert-popup --eager-popup
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-inert-chromium --mode=fragments \
  --browser=chromium --header-themes --native-header-theme
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-inert-firefox --mode=fragments \
  --browser=firefox --header-themes --native-header-theme
node tools/cem-components/verify-theme-inert-popup.mjs
node tools/cem-components/verify-index-header-composition.mjs
```

The negative control intentionally exits unsuccessfully. It removes the new
wrapper only from the diagnostic HTTP response, leaving canonical source intact.
The audit writes `dist/reports/theme-inert-popup-verification.json` and compares
current dimensions against the previous composition evidence. Raw reports stay
local under `dist/reports`; tracked fixtures and this document preserve the
reproduction and interpretation.

## Next, without repeating completed batches

1. The owner subsequently approved and adopted the three-row narrow toolbar;
   see its [verification and separate wide-layout finding](narrow-toolbar-adoption.md).
   Preserve the original 64px failure and content-sized super-compact controls.
2. Isolate Firefox external-storage publication against the prior composition.
   Native menu passes do not close the stored-dark/page-light mismatch.
3. Reconcile remaining MW-10 exceptions and coverage. Keep native rapid-tap,
   physical-device and assistive-technology acceptance separate. Reopen completed
   family matrices only for a relevant implementation change or attributed failure.
