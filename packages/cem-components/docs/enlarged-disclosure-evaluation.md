# Enlarged-text batch: accordion, expansion and dropdown

Date: 2026-12-05. Follow-up to the
[navigation/workflow batch](enlarged-navigation-evaluation.md).

## Scope

Native enlarged-text probes now cover the six property/gallery pages for
`cem-accordion`, `cem-expansion` and `cem-dropdown`. They use existing public
parts, labels and gallery legends without adding fixture attributes or behavior.
Gallery interaction examples inherit the tested theme rather than selecting
fixed-theme matrix examples.

- Accordion: independent Enter/Space disclosure, sequential Tab/Shift+Tab,
  retained edits through collapse/reopen, and restoration of authored state.
- Expansion: Enter/Space, panel visibility, native editing, retained content,
  focus visibility and local body containment.
- Dropdown: Enter/Space opening, End navigation, nested submenu entry/return,
  Escape dismissal, leaf activation and popup viewport containment.

Firefox can include a scrolling disclosure body in its native Tab order. The
probe checks that stop before proceeding to its input, and checks it again on
reverse navigation. Retained-input assertions use the native input locator
because a collapsed field is correctly absent from the accessibility tree.

Dropdown gallery anchors have `menuitem` roles under the shared menu controller.
Before collecting the zoom-reset baseline, the runner dismisses authored auto
popovers with native Escape. Otherwise opening the tested menu dismisses an
unrelated initially open example and changes the visible-control inventory.
The property dropdown's authored open state is restored after each condition.

## Findings and accepted repair

The initial Chromium and Firefox pilots reproduced a zero-height expanded body in
normal density at 400% page zoom. The property example's 50vb wrapper is about
114.5 CSS pixels high. Its three headers each need 48px (plus section borders).
The original fill contract gave an open section a minimum sized only for its
header; its body could shrink to **0px**, even with `expanded` and
`aria-expanded="true"`. Outer scrolling reveals headers but cannot reveal a
zero-height inner scrollport. The gallery's 40vb example had the same failure.
Even when a body had nonzero
height, it could be too short for a focused input: the Chromium 200% normal-density
gallery has an 18.30px body around a 21.5px input. The input fits the page viewport
but is clipped by the inner scrollport. Local containment checks retain this
failure rather than treating viewport containment as sufficient.

A separate 320×229 CSS-pixel geometry diagnostic confirms the mechanism:
114.5px accordion root, 146px scroll height, two 48px headers with 0px bodies
whose retained content each needs 51px. This diagnostic explains the native
400% failures; it is not counted as another native zoom condition.

The user accepted a minimum usable body area plus outer scrolling on 2026-12-05.
The accordion now preserves each expanded section's intrinsic minimum rather
than imposing a minimum sized only for its header. A private bridge gives the
expansion's body grid track a minimum of one inherited line plus canonical
control padding and focus clearance, or the canonical coupling floor if larger.
Header wrapping still contributes its full intrinsic height. The outer group
scrolls when those minima exceed the bounded height; each body remains an
independent scrollport when its content overflows.

Each expansion resets inherited bridge state so nested disclosures do not
accidentally acquire their ancestor's body allowance. The allowance is applied
only to direct expanded children of a fill accordion. Collapsed/content-height
layouts retain their previous behavior. Super-compact keeps its zero control
floors and padding; body space follows text and focus geometry instead of adding
an arbitrary control size.

The outer accordion scrollport also derives block scroll clearance from the
canonical focus stroke and indicator offset. A forced-color Firefox check found
an editor 2.8px outside the outer group even though it fit the body and page;
this clearance resolves the native focus-scroll edge case. The probes require
containment in both the inner body and outer group, not just the page viewport.

A new short-pane story reproduced a 0px body around a 54px enlarged native input
before the repair. It now checks wrapped headers, inherited enlarged typography,
normal/super-compact densities, body containment and native focus scrolling.
Existing long-body and all-closed stories verify that independent scrolling and
bounded group height are preserved. The dropdown story now settles and checks
focus on the parent item between dependent submenu navigation gestures; its
previous combined key sequence failed intermittently under concurrent load.
The subsequent [rapid-menu investigation](rapid-menu-focus-evaluation.md) identified
and repaired a deferred-entry focus race in the shared controller and restored
the uninterrupted key sequence. The matrix below records this batch's settled
navigation; the follow-up has separate rapid-key and delayed-item evidence.

## Verification

The corrected initial Light-only pilot measured 90 conditions: 80 passed and
10 exposed accordion body sizing/clipping (five each in Chromium and Firefox
page zoom). All 18 Firefox text-only conditions passed. These pilot failures
remain recorded; they are not final acceptance results.

After the body repair, Chromium and Firefox accordion pilots each passed all
12 page-zoom conditions. The final Firefox clearance pilot also passed all
12 with both body and group containment required. All 25 focused component
stories pass, including the new regression and supplemental-tooltip checks.
Eight forced-color checks pass across Chromium/Firefox, LTR/RTL and normal/
super-compact densities. The declarative verification gate passes.

The final matrix passes all **630 conditions** on Chromium 148.0.7778.96 and
Firefox 150.0.2:

| Native mode | Conditions |
| --- | ---: |
| Chromium 200%/400% page zoom | 252 |
| Firefox 200%/400% page zoom | 252 |
| Firefox 200% text-only resize | 126 |

All 4,032 focus observations, 630 editor body/group containment checks and
210 popup containment checks pass. Document reflow passes throughout. All
210 super-compact conditions retain zero target floors; 126 super-compact
configurations return to their original control geometry after zoom reset.
Native zoom calibration, reset checks and page-error checks also pass.

The static text detector retains label-clipping candidates in 28 accordion-gallery
conditions. Those labels are inside nested scrollports; the interaction probes
separately verify native scrolling, editor containment and retained editing.
Raw clipping observations remain in the evidence rather than being discarded.

There are 70 HTML pages remaining in the broader stressed-interaction inventory.
The rapid nested-dropdown focus follow-up is recorded separately. Next, extend
coverage to table, sort-header and paginator property/gallery pages.

Supplemental-tooltip policy, runtime behavior and density token definitions are
unchanged. MW-10/MW-11 remain open for the broader inventory and physical
keyboard/touch, assistive-technology and WebKit acceptance.

## Reproduction and evidence

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-disclosure-verified-firefox-page-2026-12-05 firefox-page \
  cem-accordion,cem-accordion-gallery,cem-expansion,cem-expansion-gallery,cem-dropdown,cem-dropdown-gallery \
  --interactions --assert-reflow
```

Repeat with `chromium-page` and `firefox-text`. Add `--representative` for a
Light-only pilot. Full coverage uses all six themes (Native in both system
schemes), three densities,
200%/400% native page zoom and 200% Firefox text-only resize.

Evidence under `dist/reports/`:

- `enlarged-disclosure-reviewed-{mode}`: corrected initial pilot and ten failures.
- `enlarged-disclosure-fixed-pilot-{chromium-page,firefox-page}`: body repair pilots.
- `enlarged-disclosure-clearance-firefox-page`: strengthened containment pilot.
- `enlarged-disclosure-forced-colors-2026-12-05`: eight forced-color checks.
- `enlarged-disclosure-verified-{mode}-2026-12-05`: final complete matrix.

Earlier `pilot`, `other`, `corrected` and `gallery` directories contain
intermediate probe findings. The preliminary `enlarged-disclosure-630-*` runs
were stopped to add outer-group containment and clearance; those partial results
are not counted as acceptance coverage.
