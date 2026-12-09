# Theme-switch focus and checked-state follow-up

This follows the [choice/theme spacing and pointer evaluation](choice-theme-spacing-pointer-evaluation.md).
The original Firefox focus failure, checked-state failures, truncated pointer
reports and independent keyboard evidence remain retained in their original
report directories. This follow-up uses fresh evidence paths.

## Approved demo-owned focus reveal

The user approved demo-owned focus reveal. A local `cem-demo-focus-region`
declaration opts the retained-input gallery specimen into the existing shared
`focus-reveal` capability. Its block wrapper adds no target floors, padding or
focusable element. Canonical theme-switch behavior and application defaults are
unchanged; supplemental tooltips and density tokens remain intact.

The original 1280px Firefox failure now passes in all three densities. The full
representative follow-up passes **24 text-spacing conditions**: Chromium/Firefox,
1280px/320px, fine/coarse profiles and three densities in Light page theme. The
gallery's authored theme scopes remain present. It records **1,056 exact control
restorations** and **624 open/selected/restored observations**. The 12-condition
320px geometry comparison against the original pointer pilot finds all **468
non-link control widths/heights** unchanged: 156 each in normal, compact and
super-compact density. This is focused follow-up evidence, not a replacement for
the incomplete all-theme family matrices.

Evidence: `dist/reports/theme-focus-approved-pilot`,
`theme-focus-approved-{browser}-{width}-{pointer}`,
`theme-focus-approved-geometry` and `theme-focus-approved-verification.json`.
Modern Web Guidance's `form-factor-adaptation` supports keeping focused controls
visible without clipping or enlarging them; the existing shared capability owns
guarded nearest scrolling rather than demo-local event handlers.

## Checked-state diagnosis

The original native assertions remain unchanged. Optional
`--theme-selection-diagnostics` records the selection state before the assertion.
If it fails, a separate diagnostic samples the host, saved value, action selected
attribute, checked button and mutation trace, then awaits explicit owner-to-child
settlement. Diagnostic waiting/intervention never converts that original failure
into a pass. Diagnostic snapshots are published through temporary-file rename.

The first isolated Firefox repeat passes all six Light/fine-pointer conditions
(two widths, three densities). A second instrumented repeat also passes all six,
but **78 of 84 choices** reach the checked assertion with the action's `selected`
attribute absent and `aria-checked=false`, although the host theme is already
correct. The subsequent checked assertion takes up to **1,471ms**. This confirms
that the probe's two concurrent render-settlement rounds are not a sufficient
completion boundary for nested theme projection. It does not alone prove the
cause of every earlier five-second timeout.

A guarded `--fixture-html` diagnostic serves the original gallery HTML at its
normal URL, leaving all current runtime and component resources intact. This
separates wrapper effects from the projection timing. The source path is recorded
on each report row; ordinary probes do not override markup.

The original-markup comparison passes all six cases but also reaches **78 of 84
choices** before selected/checked state is ready (up to 1,319ms assertion time).
The wrapper is therefore not responsible for the early boundary. The ordered
comparison passes all six cases with **84 of 84 choices already selected and
checked before assertion**.

The pointer fixture now observes the reflected host theme, awaits that owner's
public `whenRenderSettled`, then visits descendant instance owners in DOM order.
It rescans for newly materialized owners. Parent updates can enqueue descendant
renders after concurrent child waits have returned; the ordered lifecycle wait
covers that work without relying on the matcher to drain it. It does not alter
the selected-state assertion, raise its timeout, retry failed input or modify
component/runtime selection behavior. `--theme-parallel-settlement` retains the
old boundary for diagnostic comparisons and requires diagnostics mode.

This establishes a fixture settlement defect and a tested correction. Earlier
five-second failure traces remain historical failures; the complete all-theme
acceptance rerun was still required at this checkpoint. Corrected-fixture
verification passes **24 conditions** across both engines, widths, input profiles
and three densities in Light page theme. All **336 selections** are already
selected/checked before assertion; no condition fails. All four batches exit 0.
Evidence: `theme-selection-settled-{browser}-{width}` and
`theme-selection-settled-verification.json` under `dist/reports/`.

The Nx declarative architecture gate, modified-module syntax and diff checks pass.
No component/runtime selection behavior, canonical sizing or tooltip policy changes.

## Reproduction

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/theme-selection-diagnosis-repeat --choice-themes --pages=cem-theme-switch-gallery --collect-failures --browser=firefox --themes=light --widths=1280,320 --pointer=fine --theme-selection-diagnostics --theme-parallel-settlement
# Preserve the pre-repair gallery as a diagnostic-only HTTP response:
git show 4cd7cd33:packages/cem-components/playgrounds/cem-theme-switch-gallery.html > /tmp/theme-switch-gallery-baseline.html
node tools/cem-components/target-spacing-probes.mjs dist/reports/theme-selection-diagnosis-baseline --choice-themes --pages=cem-theme-switch-gallery --collect-failures --browser=firefox --themes=light --widths=1280,320 --pointer=fine --theme-selection-diagnostics --fixture-html=/tmp/theme-switch-gallery-baseline.html --theme-parallel-settlement
node tools/cem-components/target-spacing-probes.mjs dist/reports/theme-selection-owner-settlement --choice-themes --pages=cem-theme-switch-gallery --collect-failures --browser=firefox --themes=light --widths=1280,320 --pointer=fine --theme-selection-diagnostics
```

The subsequent [complete family matrices](choice-theme-complete-matrices.md)
pass all 1,008 pointer and 1,008 text-spacing conditions, with 16,632 exact
restorations. Next review demo gaps/links and menu/background intersections.
Keep earlier native-input failures and independent keyboard evidence separate.
