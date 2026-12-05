# Enlarged-text keyboard and editing evaluation

Date: 2026-12-05. Follow-up to [native resize and zoom](native-zoom-evaluation.md).

The subsequent [focus-clearance follow-up](firefox-focus-evaluation.md) strengthens
control containment and covers the standalone bundle. Initial observations below
are retained as historical evidence.

## Method

The native zoom runner now accepts `--interactions`. It keeps the calibrated,
isolated headed-browser setup, real browser zoom shortcuts, loaded gallery fonts,
and unchanged component markup. Playwright's keyboard driver supplies browser
input; the probe does not dispatch synthetic DOM keyboard/click events or patch
component behavior. Test-only click listeners record trusted keyboard activation.

Reproduce from the repository root (Node 24, Playwright browsers and the X11
prerequisites documented in the native evaluation):

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-interactions-chromium-page-2026-12-05 \
  chromium-page cem-bundle,cem-action-gallery,cem-icon-button-gallery,cem-menu-item-gallery --interactions
```

Repeat with `firefox-page` and `firefox-text`, using separate output directories.
The first two modes exercise 200% and 400% page zoom; Firefox text-only exercises
200%. Each uses all six themes (Native with both system color schemes) and normal,
compact and super-compact densities. Browser pointer media remain desktop/fine.
The runner records failures, continues other configurations, and exits nonzero
when any interaction condition fails. `--representative` limits to Light and
retains all densities for diagnosis.

## Assertions and scope

- Bundle: native field, textarea and text-field replacement, caret movement,
  deletion, textarea newline, value persistence after Tab/blur and runtime
  rendering, reverse Tab, and restoration of original values. Checkbox Space
  toggles and restores state. The action accepts Enter and Space.
- Action gallery: Enter/Space updates the example's container-owned Compact /
  Comfortable selection, with correct `aria-pressed` states and restoration.
- Icon-button gallery: Enter/Space emits exactly one trusted keyboard click per
  activation and updates the example's rendered status.
- Menu gallery: File → New → More → Deep command uses arrow keys; successive
  Escapes must restore focus to More then File, and Tab must exit closed menus.

The probe seeds each local sequence with focus, then checks Tab/Shift+Tab where
applicable. It verifies actual active element, `:focus-visible`, horizontal
containment and, following the focus-clearance repair, full vertical containment
within one CSS pixel of rounding tolerance. The initial audit accepted vertical
intersection. This is local operation evidence, not a complete document tab-order
or focus-ring contrast audit. In the initial audit, partially visible textarea
positions were recorded separately and editing continued. The current containment
assertion rejects those positions.

The unchanged native runner also verifies the super-compact zero coupling floor
and compares control dimensions after zoom reset with the original baseline.
No component, theme token, or production runtime changes are part of this work.

## Initial results (before popup repair)

The Light/compact Chromium reproduction at 400% focuses **Deep command** at
`y=350.47..378.47` in a `320 × 228` CSS-pixel viewport. It remains there after
another 500 ms. The nested panel has an inline `top:178.25px`, but its rendered
top is `341.47px`; its parent panel remains visible. This points to the shared
popup positioning transition from CSS anchoring to pixel fallback as the next
diagnostic target, not a reason to increase compact or super-compact sizing.
The root cause and repair are not established by this verification.

The isolated reproduction is retained in
`dist/reports/enlarged-menu-repro/interaction-failures.json` and the adjacent
native-window screenshot. The Chromium matrix completes all 168 conditions with seven failures: this
same nested-menu case in compact density at 400%, across all seven theme/system
color combinations. The other 161 conditions pass. Both Firefox matrices pass: 168 page-zoom and 84 text-only conditions.
Overall, **413 of 420 conditions pass; seven fail**. All three runs complete
without startup timeouts or uncaught page errors. Chromium exits 1 as intended
for the recorded failures; both Firefox runs exit 0.

All 140 super-compact conditions retain the zero coupling floor, and all 84
super-compact reset configurations restore baseline control dimensions within
0.1 CSS pixel. There is no document horizontal overflow in the 420 observations.
This does not clear the offscreen top-layer menu failure.

Chromium also records seven partially visible textarea focus observations (normal
density, 400%, all theme/system combinations), each with the top 9.15 CSS pixels
above the viewport. Their editing and blur-persistence sequences pass. These are
not counted as fully visible controls, and no focus-ring conformance is claimed.
Firefox page zoom records another 16 partially visible focus observations at
400%: 14 textarea observations with 2.02–6.02 pixels above the viewport, plus two
text-field observations (Projector/super-compact and Native light/normal) with
1.05 and 17.13 pixels above it. Their edit/blur sequences pass. Across successful
conditions there are 1,855 recorded focus observations, 23 partially visible.
These bounds are observed browser scrolling outcomes, not a guarantee that the
entire label, outline or caret is visible in every condition.

Evidence (ignored local reports):

- `dist/reports/enlarged-interactions-chromium-page-2026-12-05/observations.json`
- `dist/reports/enlarged-interactions-firefox-page-2026-12-05/observations.json`
- `dist/reports/enlarged-interactions-firefox-text-2026-12-05/observations.json`
- `dist/reports/enlarged-interactions-summary-2026-12-05.json`

The Chromium report directory also contains the seven failures and first native
window failure capture. The separate Light reproduction adds the delayed popup
bounds and inline styles. Pilots are excluded from the 420-condition total.

## Shared popup repair

Two shared fallback issues combined in the nested menu. Releasing a failed
CSS-anchor attempt restored the native popover's original margin/insets. It also
removed the child's private anchor-area variables, allowing its parent menu's
`--_cem-surface-area` and `--_cem-surface-tries` values to inherit. The child then
combined pixel coordinates with an inherited CSS anchor layout. Reapplying only
margin/inset normalization did not clear the seven Chromium failures.

The shared pixel-geometry preparation now sets the private area/tries to `none`
and claims `margin: 0`, `right: auto` and `bottom: auto` before pixel positioning.
It is used by popup fallback, surface-lease fallback and frozen CSS-anchor
surfaces. CSS anchoring remains preferred where it fits. Component styles,
tokens and super-compact sizing are unchanged; release restores authored styles.

`PopupFallbackRestoresPixelGeometryAfterAnchorRelease` reproduces the coordinate
mismatch before the repair and passes afterward. It uses an inherited parent
anchor policy without authored popover margin/inset resets, then checks repeated
pixel fits, switching back to CSS anchoring and back to pixels, original-style
restoration, and preservation of an author margin mutation. All ten geometry
stories pass. The package build and focused lint of all three changed TypeScript
files pass (one existing non-null-assertion warning).

At the popup-repair boundary, the six-file surface/menu selection had 39 passing
stories and one pre-existing lifecycle failure (repaired in the follow-up below):
`Nested Native Exit Before Ancestor Disposal` calls `NativeSurface.disconnect`
before `focusChanges` is initialized. Running the surface-body stories against
the original popup implementation reproduces the same failure (six pass, one
fails). Package lint also reports 26 errors in unchanged files (932 warnings),
including demo module boundaries, application-resource issues and test stubs.
These unrelated checks are not presented as green.

The final rebuilt-runtime rerun passes **105/105 native enlarged-menu
conditions**: Chromium page zoom 42, Firefox page zoom 42, Firefox text-only 21.
It covers all six themes (Native light/dark) and all three densities at 200% and
400% page zoom or 200% text-only zoom. All seven formerly failing Chromium
compact/400% configurations pass. All 525 menu focus observations are fully inside
the viewport, all 35 super-compact conditions retain the zero floor, and all 21
super-compact reset comparisons match baseline dimensions. No document horizontal
overflow or page error was recorded; all three runners exit 0.

Evidence:

- `dist/reports/popup-repair-final-chromium-page-2026-12-05/observations.json`
- `dist/reports/popup-repair-final-firefox-page-2026-12-05/observations.json`
- `dist/reports/popup-repair-final-firefox-text-2026-12-05/observations.json`
- `dist/reports/popup-repair-summary-2026-12-05.json`

This rerun covers menus; it does not repeat the initial field/button matrix or
remove its recorded partial native scrolling observations.

## Native-surface lifecycle follow-up

The removed child in `NestedNativeExitBeforeAncestorDisposal` is intentionally
reconnected while detached. Constructor-time synchronization detected removal
and called `disconnect()` before the focus observer was initialized. Simply
moving observer setup earlier would still leave the factory caching a controller
that disposed itself during startup, and initial `cem-open` callbacks could
reenter registration before the controller was cached.

The constructor now completes resource/observer setup; the factory registers the
controller before running initial body/tooltip/visibility reconciliation. Startup
can therefore dispose the complete controller and remove its registration, or
reenter and find the same live controller. Failed initialization releases the
controller before rethrowing. This is internal ordering, with no public API,
component CSS, theme-token, popup-positioning or super-compact sizing changes.

Two regression stories cover repeated detached registration, reattachment and
opening, stale-disconnect isolation, focus and close behavior, and registration
from an initial `cem-open` callback. Both new stories and the original lifecycle
case fail before the fix and pass afterward.

Verification on 2026-12-05:

- All 42 shared surface/menu stories pass: 21 native-surface/body cases and 21
  geometry, controls, references and menu-task-relay cases.
- The runtime package build and focused ESLint for both changed files pass.
- At this lifecycle-fix stage, the additional tooltip-interest suite had three
  passes and one baseline failure: `SlottedInterestAndDescription` expects a tooltip ID appended to an
  authored `aria-describedby`, while the current implementation preserves the
  author's exclusive description. The same assertion fails with the original
  runtime. Its reconciliation is recorded below.
- The earlier package-wide lint failures remain outside this repair. No native
  zoom matrix was repeated for this lifecycle-only change; the 105-condition
  popup repair evidence above remains the sizing/positioning record.

Reproduce with `yarn nx run cem-elements:test --args='src/lib/native-surface.stories.ts src/lib/surface-body.stories.ts'`,
then the remaining surface/geometry/menu-task/tooltip-interest story files using
the same target. Local before/after, baseline tooltip, build and lint logs are in
`dist/reports/native-surface-lifecycle-2026-12-05/`.

## Tooltip-description fixture reconciliation

The accepted MW-08 policy preserves authored descriptions exclusively while
retaining supplemental/manual tooltip display. `SlottedInterestAndDescription`
still expected the tooltip ID to be appended to an authored `aria-describedby`.
Its two stale assertions now require the exact authored value. The test also
checks the supplemental content and unchanged ARIA while open; its hover/focus
persistence, Escape dismissal, disabled suppression and disconnect checks remain.
No runtime, component markup, CSS, token or super-compact sizing change was needed.

All **46 stories across seven shared surface/menu/tooltip files pass** after this
reconciliation. Focused ESLint reports zero errors and 12 existing non-null
assertion warnings. Package-wide lint remains outside this test correction.
Logs: `dist/reports/tooltip-description-reconciliation-2026-12-05/`.

## Remaining acceptance

Expand beyond these four fixtures to
the remaining component playgrounds, including validation and additional input
and composite patterns. IME, screen readers, physical keyboards/touch, OS text
scaling and WebKit on a supported host remain outside this run. Geometry and
keyboard automation do not establish full WCAG conformance or close MW-10/MW-11.
