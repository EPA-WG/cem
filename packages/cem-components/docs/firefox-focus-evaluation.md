# Enlarged Firefox focus visibility and page-owned clearance

Date: 2026-12-05. Follow-up to the [family evaluation](enlarged-family-evaluation.md)
and [initial keyboard/editing evaluation](enlarged-interaction-evaluation.md).

## Findings

The partial observations are stable scroll positions. In a fresh Firefox
150.0.2 run, 168 conditions across the radio gallery, text-field gallery, field
playground and textarea playground produce 378 focus observations, 42 partially
visible. All 42 retain exactly the same bounds and document scroll position after
500 ms. The controls are active and match `:focus-visible`, but their border boxes
are partly above the viewport. Keyboard editing, selection and reset still work.

The recurring radio is **Basic**, on return with Shift+Tab, before arrow navigation
to Pro and the native peer. Its bounds are `y=-12.57..1.43` in a `320 × 229`
viewport. This is not a claim that 1.43 pixels of visibility is acceptable.
The original probe only required vertical intersection, allowing this result.

These are native focus-scrolling outcomes observed in the supplied layouts;
the investigation does not identify a specific Gecko implementation defect.
Counts vary with the preceding focus/viewport sequence, so the tables below
refer to the saved runs rather than a guaranteed count on every repetition.

## Controlled comparisons

The full matrix uses all six themes (Native in both system color schemes), all
three densities and native 200%/400% Firefox page zoom. Comparisons temporarily
injected the listed CSS; production verification below loads repository styles.

| Trial | Conditions | Focus observations | Partially visible |
| --- | ---: | ---: | ---: |
| Existing page styles | 168 | 378 | 42 |
| `input, textarea { scroll-margin-block: 1em }` | 168 | 378 | 18 |
| `input, textarea { scroll-margin-block: 2em }` | 168 | 378 | 66 |
| `html { scroll-padding-block: 2em }` | 168 | 378 | 0 |

The one-em control margin leaves text-field and field cases unresolved. The
two-em control margin leaves textarea cases unresolved. Increasing control
margins is therefore not a reliable general repair for these native paths.

Light-only comparisons on the radio and text-field galleries each cover 12
conditions / 30 focus observations. Changing the demo ancestor to `overflow: clip`
leaves three partial observations; `overflow: visible` leaves one. Waiting 300 ms
between focus/navigation steps also leaves the radio partial. Clipping and rapid
test input are not sufficient explanations for the failure.

The document-padding trial keeps every measured control width and height exactly
equal to the baseline, including super-compact controls. All 56 super-compact
zero-floor checks and 28 reset configurations pass in that trial.

Evidence directories under `dist/reports/` are
`firefox-focus-baseline-2026-12-05`, `firefox-focus-margin-all-2026-12-05`,
`firefox-focus-trial-margin2`, `firefox-focus-trial-padding`,
`firefox-focus-trial-clip`, `firefox-focus-trial-visible` and
`firefox-focus-trial-slow`. Delayed observations are stored as `focusDiagnostics`.

## Accepted ownership and repair

The accepted policy is **page-owned clearance in shared demos**. `demo.css` now gives
the document scrollport `scroll-padding-block: 2em`. The standalone bundle and
action gallery own their styles without importing that stylesheet, so their
existing page styles declare their clearance directly. The action gallery uses
`2em`; the bundle uses `4em` for its larger action control.

This reserves an optimal viewing region for native scrolling. It does not add
layout padding, change target sizes, alter density tokens or introduce focus
handlers. Component declarations, native selection behavior and supplemental
manual tooltip policy remain unchanged.

Applications own clearance on their actual scrollports, including space needed
for sticky headers or nested scrolling layouts. The component library does not
install a document-wide scrolling policy. The demonstrated document rule is:

```css
html {
    scroll-padding-block: 2em;
}
```

The broader matrix exposed 14 bundle failures at Firefox 400% with two-em
clearance (compact and super-compact across all theme/color-scheme settings).
The 64-pixel-high action remained partly above the viewport on reverse Tab.
Four-em page clearance passes the six-condition Firefox pilot; the final bundle
verification below uses that page-local adjustment. The initial two-em bundle
results remain in the original evidence directory.

Nested application scrollports can apply appropriate clearance on their own
scroll containers. The validated two-em value is evidence for these demo layouts,
not a universal guarantee for every application, oversized editor or mobile
visual viewport.

## Regression and verification

Both interaction helpers now require the focused control's entire border box to
fit the viewport, with the existing one-CSS-pixel rounding tolerance. Active-element
identity, `:focus-visible`, editing, selection and overlay assertions remain.
A control merely intersecting the viewport no longer passes. This does not certify
full label/caret/outline visibility or focus-ring contrast.

Before the CSS repair, the stronger assertion fails the Light/normal radio case
at 400% zoom (one failure in six pilot conditions). Evidence is
`dist/reports/focus-containment-before`. `--focus-diagnostics` optionally records
family controls, labels, scroll positions and ancestor geometry immediately and after
100/500 ms. It observes geometry without scrolling or refocusing the control.

Final production verification completes **1,020 unique interaction conditions**
across 26 pages, with **3,240 fully visible focus observations**, no interaction
failures and no document overflow.

| Mode | Seven full-theme pages | Nineteen Light-only neighbors | Total |
| --- | ---: | ---: | ---: |
| Chromium native 200%/400% page zoom | 294 | 114 | 408 |
| Firefox native 200%/400% page zoom | 294 | 114 | 408 |
| Firefox native 200% text-only resize | 147 | 57 | 204 |

All 340 super-compact zero-floor conditions and 204 distinct reset configurations
pass. The 378 field/radio control width/height comparisons against the baseline
are exactly unchanged. Supplemental tooltip checks pass in all 210 full-theme
conditions. Syntax checks and `git diff --check` pass.

The clipping scanner still reports action-gallery “Intent and bend” matrix text
in six Light-theme 400% conditions (both page-zoom browsers, all densities).
The subsequent [action-matrix review](action-matrix-evaluation.md) adds a named
keyboard scroll region, local inline clearance and checks every matrix action.
The original results above did not certify every matrix cell's visibility.

Reproduce the full-theme verification using the native runner:

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/focus-clearance-fixed-firefox-page-2026-12-05 \
  firefox-page cem-radio-gallery,cem-text-field-gallery,cem-field,cem-textarea,cem-tooltip,cem-tooltip-gallery,cem-bundle \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. The other nineteen previously
audited pages use `--representative` in all three modes/densities; their evidence
is under `dist/reports/focus-clearance-neighbors-{mode}-2026-12-05`.
The Chromium neighboring-page run timed out waiting for `networkidle` before
checkbox-gallery startup; its first 24 completed conditions are retained in
`observations.partial.json`. The remaining 90 conditions completed in
`focus-clearance-neighbors-chromium-page-retry-2026-12-05`, without duplicates.
Final bundle results are in `focus-bundle-final-{mode}-2026-12-05`, replacing
the original bundle conditions in the final totals.

Remaining work includes the other 96 HTML entry pages, full state coverage,
text-spacing combinations, OS-level scaling, physical devices, WebKit and
assistive-technology acceptance. MW-10/MW-11 remain open.

## Navigation follow-up

The [navigation/workflow evaluation](enlarged-navigation-evaluation.md) increases
shared demo clearance to 4em for a wrapped navigation disclosure. The 2em results
above remain historical evidence for the original field/choice batch; the policy
remains page-owned and does not alter component dimensions.
