# Text, icon and avatar text-spacing/pointer evaluation

Follow-up: the [approved focus-reveal opt-in](icon-gallery-focus-diagnosis.md#approved-demo-opt-in-and-final-verification)
completes all 1,008 spacing conditions with 12,936 exact restorations. Both family
matrices now pass; the raw failures and original batch evidence below are retained.
The [demo-gap follow-up](identity-demo-gap-review.md) records the subsequent
spacing repair and fresh matrices. Earlier native-input failures remain separate.

This batch adds dedicated fixtures for six text/icon/avatar property and gallery
pages. Native property editing, radio choices, projected icon links, accessible
image names, decorative glyph hiding, passive text and authored-state restoration
are checked. Component declarations, canonical dimensions and supplemental
tooltips are unchanged.

## Scope and reproduction

Each full matrix plans 1,008 conditions: six pages × Chromium/Firefox ×
1280px/320px × fine/coarse pointer × seven theme/system-scheme combinations ×
three densities. Native theme includes both system color schemes. Super-compact
retains its zero coupling floor. Native emulated tap is not physical-touch proof.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/identity-pointer --identities --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/identity-spacing-1280 cem-text,cem-text-gallery,cem-icon,cem-icon-gallery,cem-avatar,cem-avatar-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/identity-spacing-320 cem-text,cem-text-gallery,cem-icon,cem-icon-gallery,cem-avatar,cem-avatar-gallery --spacing-interactions --width=320
```

Runs here are split by browser and width under
`dist/reports/identity-{pointer,spacing}-{browser}-{width}`. Preserve failed
runs before rerunning; do not add retries or relax readiness assertions.

Text spacing verifies applied overrides, text clipping and edges, document width,
changed-state geometry and exact native-control/style restoration. Keyboard
editing and link activation are separate from pointer evidence. Pointer paths
use native click/tap followed by keyboard text entry; property states and
restoration are asserted. Passive text/avatar galleries do not claim activation.
Spacing candidates are inventoried rather than treated as automatic conformance
failures or silently repaired.

## Font mode and approved demo repair

The first spacing pilot reused a loaded-font assertion from native zoom while
remote fonts were blocked. The raw failure is retained in
`dist/reports/identity-spacing-pilot/interaction-failure.json`. The helper now
accepts an explicit fallback font mode for spacing, asserting no Material Icons
or Font Awesome face is loaded and recording the fallback observations. Native
zoom retains its default loaded-font shaping assertion.

The corrected pilot revealed real clipping of `shopping_cart` at 320px with
spacing overrides. The raw result remains in
`dist/reports/identity-spacing-pilot-fallback/interaction-failure.json`.
The user approved demo-owned horizontal scrolling. A named, focusable region
now contains the Material icon specimens using shared `.demo-scroll-region`
CSS. Text and ligatures remain intact; canonical glyph sizing is unchanged.
The semantics helper verifies containment either in the viewport or within this
bounded scroll region. Keyboard checks verify ArrowRight access when overflow
exists and restore the scroll position. The Chromium narrow pilot passes all
three densities at `dist/reports/identity-spacing-scroll-verified/`.

## Raw native editing failure

The initial pointer pilot failed on Chromium Light/coarse/normal at 320px while
restoring the icon property's label. Expected `Settings`, observed
`Retained pointer draftSettings`. The native Ctrl+A/input sequence and raw
failure remain in `dist/reports/identity-pointer-pilot/failure.json`. This is an
observed selection/replacement failure; it does not establish a runtime cause.
No caret or focus workaround is applied. Collected pointer outcomes must remain
separate from passing keyboard-spacing evidence.

## Initial verification and handoff

The complete pointer matrix passes **1,008/1,008 conditions**, with **2,352
changed-state observations**, **12,936 closed targets** and **39,816 changed-state
targets**. The Chromium 1280px icon-gallery subset was rerun (42 conditions) after
the wrapper change and replaces those rows in the final inventory. All 336
text/avatar gallery conditions are explicitly passive inspections. Canonical
coupling floors pass; all 55 super-compact native-control widths/heights available
in the original Light/320px pilot match the completed Chromium matrix.

| Spacing candidate observations | Closed | Changed states |
| --- | ---: | ---: |
| Demo fields | 504 | 1,848 |
| Demo radios | 112 | 448 |
| Links | 1,260 | 3,024 |
| Total | 1,876 | 5,320 |

These are repeated configuration observations, not unique controls or automatic
conformance failures. Review demo-owned field/radio gaps and utility link rows
next; preserve canonical sizing and classify links separately.

All **504 Chromium text-spacing conditions pass**. Firefox completed 126
conditions before two icon-gallery focus failures, retained under
`dist/reports/identity-spacing-firefox-{1280,320}/interaction-failure.json`.
The remaining unaffected Firefox runs pass 294 conditions under
`identity-spacing-firefox-rest-{fine,coarse}-{1280,320}`, bringing Firefox to
420 passes. Together, **924 unique text-spacing conditions pass**, with **12,180
exact control restorations**, **4,620 changed-state observations** and **308
super-compact conditions**. The two failed Firefox gallery conditions and 82
unrun gallery conditions keep the planned 1,008-condition spacing matrix open.
Chromium verifies actual specimen keyboard scrolling/restoration in 14 narrow
conditions; the other 70 Chromium gallery conditions need no horizontal scroll.

At 1280px, the Tab/reverse-Tab sequence from the projected Details link leaves
focus on the Font Awesome Search all link. At 320px the specimen region is active
and focus-visible but lies partly above the viewport (top −440px, height 688px).
Diagnostic captures retain the same states after 100ms and 500ms; extra waits
are not a fix. Evidence remains under `identity-spacing-firefox-icon-diagnostic-*`
and `identity-spacing-firefox-icon-active-1280`. Do not weaken full-focus
assertions or introduce a shared focus workaround to declare these passes.

Modified-module syntax, diff checks and the Nx declarative architecture gate
pass. No network-change startup interruption occurred in these completed runs.
Retain the earlier raw Firefox native-select failure and separate keyboard
success, earlier Chromium editing failures and canonical paginator findings.
Automated geometry and emulated input do not close physical-device or spoken-AT
acceptance. Next diagnose the two Firefox focus failures before choosing any
focus-policy change, then review the demo-owned gaps and utility links. The next
unregistered family is surface, media-preview and data-view. Coverage registration
is 92/122 pages; registration is not full acceptance. Context may be cleared after
commit/push; resume from this report, `docs/todo.md` and the working tree.
