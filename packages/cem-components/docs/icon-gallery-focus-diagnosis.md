# Firefox icon-gallery focus diagnosis

Update: the user-approved demo-only opt-in is implemented and verified. The
[final verification](#approved-demo-opt-in-and-final-verification) completes the
family spacing matrix. The original diagnosis and raw failures remain below.

The two icon-gallery failures have different causes. The wide-screen failure is
a fixture assumption about leaving and re-entering the document's tab order.
The narrow-screen failure reproduces native partial focus scrolling without the
CEM runtime. Existing raw failures remain unchanged; direct keyboard activation
and scroll access are separate evidence, not substitutes for full visibility.

## Final-link boundary

At 1280px, Details is the last of 12 explicitly tabbable visible elements.
In the tested headless Firefox, focusing Details then pressing Tab leaves
Details active. Shift+Tab then selects the preceding Font Awesome Search all
link. This occurs with and without text-spacing overrides and in both live and
inert rendered DOM. A forward Tab from Search all reaches Details, and direct
focus followed by Enter activates the expected fragment.

A minimal two-link page reproduces the behavior, without CEM or gallery styles:

| Engine | Trailing button | After Tab from Last | After Shift+Tab |
| --- | --- | --- | --- |
| Firefox | No | Last | Previous |
| Firefox | Yes | After button | Last |
| Chromium | No | Body/document loses focus | Last |
| Chromium | Yes | After button | Last |

This establishes a boundary behavior in the tested headless browser; it does not
claim the same behavior for all headed Firefox versions or operating systems.
The icon-link fixture now uses Shift+Tab then Tab to return to Details while
remaining inside the document. The focus-visible, full-containment and Enter
activation assertions remain. No sentinel or fixture-only markup was added to
the gallery, and the generic helper for other controls is unchanged.

The repaired 1280px Firefox icon-gallery matrix passes **42/42 conditions**,
covering both pointer profiles, seven theme/system-scheme combinations and all
three densities. It restores **378 controls** exactly and records 42 changed
states. Evidence: `dist/reports/identity-spacing-firefox-icon-boundary-1280/`.
The original wide-screen failure is retained as historical diagnostic evidence.

## Native partial scrolling at 320px

The specimen region receives focus and is fully revealed on direct focus, but
Firefox only partly reveals it after Tab/reverse-Tab. The same geometry occurs
in live DOM and a fresh-page copy with scripts/templates removed and no CEM
runtime or registered custom elements. Snapshot dimensions are checked against
the live page. Chromium fully reveals the same region.

| Firefox normal density, Light theme | Region height | Top after reverse-Tab | Horizontal keyboard scrolling |
| --- | ---: | ---: | --- |
| Default text | 582px | −293.4px | 4px range accessible |
| Text-spacing override | 688px | −440.2px | 53px range accessible |

The region remains active and focus-visible, and ArrowRight moves its content.
That is separate keyboard evidence. It does not satisfy the retained assertion
that a focused control fitting the viewport is fully visible. Earlier 100ms and
500ms samples already ruled out a short delayed-scroll completion in this case.

## Isolated reveal experiment and decision

The diagnostic optionally imports the existing built `revealFocusedControl`
helper into the inert copy and invokes it on the specimen region's focus event,
after an animation frame. It does not install this listener in the live demo.
On Firefox/320px, the default-text and spacing cases then place the region at
approximately 64px from the viewport top, fully visible with focus retained.
No dimensions, styles, text or selection are changed by this intervention.

Recommendation: opt the specimen demo wrapper into the existing generic
`focus-reveal` capability, keeping ownership local to this demo. This needs an
explicit scope decision before changing demo focus behavior. No new shared
runtime behavior or application-wide focus policy is proposed or implemented.
After that decision, verify all 42 narrow Firefox icon-gallery conditions and
rerun affected Chromium controls. Do not relax the full-visibility assertion.

## Reproduction and handoff

```sh
node tools/cem-components/icon-gallery-focus-diagnostic.mjs dist/reports/icon-gallery-focus-verified --reveal-probe
node tools/cem-components/text-reflow-probes.mjs dist/reports/identity-spacing-firefox-icon-boundary-1280 cem-icon-gallery --spacing-interactions --width=1280 --browser=firefox
```

The diagnostic emits 16 raw live/inert observations, eight separately labelled
`inert+focus-reveal` interventions and four minimal boundary controls. It records
focus events, active elements, rectangles, tab-order neighbours, document focus,
fragment activation and native ArrowRight scroll displacement. Diagnostic
completion is not acceptance: unsuccessful focus outcomes are observations.
Remote fonts remain blocked, matching the family spacing matrix. The verified
run used Firefox 150.0.2 and Chromium 148.0.7778.96. All 24 direct Enter
activations succeed; all eight reveal interventions retain focus and full
visibility. Node syntax and diff checks pass.

The family now has **966 passing spacing conditions**, **12,558 exact control
restorations** and **4,662 changed-state observations**. The 320px Firefox gallery
still has one original failed condition and 41 conditions not yet run. The
1,008-condition pointer matrix remains unchanged. Supplemental tooltips,
super-compact dimensions, the raw Chromium editing failure and earlier Firefox
native-select failure with separate keyboard evidence are preserved.

Next decide the demo-only reveal scope, finish the narrow gallery matrix, then
review the 616 field/radio and 1,260 link spacing candidates. The next family is
surface, media-preview and data-view. Context may be cleared after commit/push;
resume from this report, `docs/todo.md` and the current working tree.

## Approved demo opt-in and final verification

The icon gallery now declares a local `cem-demo-focus-region` owner with the
existing `focus-reveal` capability and wraps only the Material icon specimen
region. Its template projects the existing content in a block container with
`min-inline-size: 0`. The wrapper adds no tab stop, role, keyboard handler or
application-wide policy. The existing named, focusable scroll region remains
the target; the capability reveals it after native focus settles. Shared runtime
code, canonical icon declarations, glyph sizes and supplemental tooltips are
unchanged. No new JavaScript behavior was introduced.

All four affected spacing batches pass **42 conditions each**: Firefox and
Chromium, 320px and 1280px, both pointer profiles, seven theme/system-scheme
combinations and three densities. Reports are under
`dist/reports/identity-reveal-spacing-{browser}-{width}/`. The affected pointer
rerun passes **168/168 conditions** at `dist/reports/identity-reveal-pointer/`.

Replacing the earlier gallery rows with these results completes **1,008/1,008
family spacing conditions**, **12,936 exact control restorations** and **4,704
changed-state observations**. The family pointer matrix remains **1,008/1,008**
with 2,352 changed-state observations. All **504 target widths/heights** and
**3,472 icon-content-root widths/heights** compared across **56 super-compact
conditions** match the pre-opt-in pointer evidence. The comparison summary is
`dist/reports/identity-reveal-verification.json`.

The live/inert diagnostic at `dist/reports/icon-gallery-focus-opt-in/` verifies
all eight live specimen focus paths are fully visible. Both narrow Firefox
inert copies retain the original partial visibility, confirming the local
capability supplies the correction. All 16 direct Enter activations still pass;
these remain separate from the historical document-boundary failure. The
original raw failures were not overwritten. The Nx declarative architecture
gate and diff checks pass.

Spacing candidates remain unchanged: 616 closed field/radio observations and
1,260 closed link observations (5,320 total changed-state candidates). Next
review demo-owned gaps and utility links, keeping inline/prose links distinct.
Then extend checks to surface, media-preview and data-view. The earlier raw
Chromium editing and Firefox native-select failures remain open independently;
these passing gallery results do not close them or physical-device/AT acceptance.
