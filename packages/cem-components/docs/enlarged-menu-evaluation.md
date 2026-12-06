# Enlarged menu and navigation checks

Date: 2026-12-06. Both previously failing Firefox batches now pass all **96
conditions** after the approved offscreen return-focus repair. The initial
matrix covered 420 conditions; the other 324 passing rows are retained from
that earlier run, not claimed as rerun against the changed runtime.

## Scope and ownership

`cem-menu-keynav-rtl.html` is a redirect to `cem-menu-keynav.html#rtl`, not a
separate RTL document. The runner verifies that route and exercises the shared
page's RTL section; the normal entry exercises its LTR section. The four routes
therefore render three distinct documents. The navigation page keeps its native
body layout, while property/gallery pages keep their gallery wrapper.

The runner now selects the actual page root for theme/density changes and reflow
measurements. On the standalone page it removes the authored Light class before
applying the requested theme, so that class cannot mask theme variation. It
waits for the RTL redirect before setting the native-window probe title.
Standalone startup also waits for a rendered control in each top-level menu
and each dropdown trigger. Raw search fields can appear before those independent
declarations finish: two initial Firefox page-zoom batches captured an empty
baseline, then found 26 controls after interactions. Those incomplete runs are
excluded; baseline control counts and super-compact geometry remain strict.

## Added checks

- Property page: edit and restore the accessible label; arrow through and restore
  direction, alignment, keyboard mode, writing direction and hidden state;
  enter a submenu when keyboard mode is enabled.
- Gallery: exercise nested LTR and RTL menus, trusted Enter leaf activation,
  two-level Escape focus restoration, Tab dismissal and reverse-Tab return;
  traverse the ordinary link menu with Tab.
- Navigation routes: exercise both horizontal and vertical nested menus in the
  selected writing direction, verify one logged command per leaf activation,
  edit/select/delete search text with native keys, submit and verify its command
  payload, restore the field/log, and open/dismiss the standalone menu.

All focus checks require active focus, `:focus-visible`, and full viewport
containment. There are no synthetic UI events, fixed focus delays or weakened
visibility assertions. Existing example labels, public parts and semantic
containers identify controls. Authored gallery theme wrappers retain their own
themes; the tested nested examples inherit the matrix theme.

## Failure and repair

The standalone page did not declare the page-owned scroll clearance used by
shared demos. In Firefox's 200% text-only Light pilot, the LTR Options trigger
remained about 5px below the viewport after focus restoration. An RTL compact
menu control also sat about 15px above it. Both controls were active and
`:focus-visible`; strict full visibility correctly rejected them.

The page now declares `html { scroll-padding-block: 4em; }`, matching the current
shared demo stylesheet and the existing standalone bundle policy. The page owns
its CSS rather than importing the shared demo stylesheet's unrelated layout
rules. This adjusts native scroll clearance without changing component sizes,
density tokens or supplemental tooltip behavior.
All six corrected Firefox text-resize pilot conditions pass.

Probe-development corrections were separate: selectors now traverse the public
`composite` part, native text selection uses Home/Shift+End without assuming a
physical horizontal caret direction in bidi text, and empty-field cleanup uses
Backspace rather than triggering the Firefox driver's empty `insertText` failure.

## Verification

The full matrix records 420 conditions: 168 Chromium page-zoom, 168
Firefox page-zoom and 84 Firefox text-only resize. It covers six themes, Native
under both system color schemes, and three densities; page zoom uses 200%/400%
and text-only resize uses 200%.

All 48 focused surface-reference/native-invoker/native-surface and
menu/menu-item/dropdown/tooltip stories, the runtime build and declarative
verification pass. The existing menu keyboard suite also passes in Chromium
148.0.7778.96 and Firefox 150.0.2 for both LTR and RTL, including disabled
commands, branch navigation, native activation, search and inherited form keys.

## Approved return-focus repair

The original Firefox page-zoom batches each recorded one failure at 400%:

- LTR route, Dark, super-compact: the Options trigger is focused at y=237.95px,
  height 19.2px, below the 229px viewport.
- RTL route, Contrast Dark, normal: the trigger is focused at y=229.53px,
  height 40px, below the 229px viewport.

Both positions persist another 500ms after dismissal. The native popup has
closed and the correct trigger is active and `:focus-visible`, but it is not
visible. Page-owned clearance resolves the text-resize failures above; it does
not resolve every native dismissal case.

The shared native-invoker policy delegates authorized restoration to
`restoreSurfaceFocus`. Previously, that helper skipped already-focused targets,
preserving native restoration without ensuring an offscreen target was revealed.
The approved repair keeps the existing eligibility and `return-focus="none"`
guards, restores focus when necessary, then checks that the target still owns
focus. If its bounds extend outside the visual viewport, it uses
`scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })`.
Visible already-focused targets stay put. Focus redirected by a handler does not
authorize scrolling the old target. No asynchronous focus work or animation is
introduced, and caller-owned outside-focus protection is unchanged.

A new real-browser `OffscreenReturnFocus` story failed before the repair and
passes afterward. It checks below/above/partially visible/horizontal targets,
no repeated focus events, no scrolling for an already-visible target, and
`none`/disabled/detached refusals. It also enables authored smooth scrolling to
verify that the repair remains immediate. The focused regression and guard checks pass alongside the broader verification
listed above.

The initial 420 rows passed document reflow, with no non-code clipping/text-edge
candidates. Chromium's 168 rows, Firefox text resize's 84 rows, and Firefox
Projector/Native page zoom's 72 rows passed completely. The original Light/Dark
and contrast page-zoom batches each recorded 48 rows with one interaction
failure; those failure artifacts remain archived.

After rebuilding the runtime, both affected batches were rerun in full, including
property/gallery and both navigation routes at 200%/400% zoom. All **96 rows**,
**2,160 focus checks** and **144 nested-menu checks** pass; both processes exit
successfully. All **32 super-compact conditions** retain zero target floors and
all 16 super-compact configurations restore baseline geometry. Native zoom
calibration, page-error and reflow assertions pass with no non-code clipping or
text-edge candidates. These 96 rows replace the two previously failing batches;
the repair did not rerun the other 324 baseline rows.

## Reproduction

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-menu-chromium-page-2026-12-06 chromium-page \
  cem-menu,cem-menu-gallery,cem-menu-keynav,cem-menu-keynav-rtl \
  --interactions --assert-reflow

node tools/scripts/verify-cem-menu-keyboard-poc.mjs --component
```

Repeat the native runner with `firefox-text`. Firefox page zoom is split into
three disjoint `--themes` batches: `light,dark`, `contrast-light,contrast-dark`,
and `projector,native`. `--representative` selects a Light-only pilot.

Measurements under `dist/reports/` use the prefix `enlarged-menu-` and suffix
`-2026-12-06`. Retained prior passing baselines: `chromium-page` (168 rows),
`firefox-text` (84), and `firefox-page-projector-native` (72). New passing repair
runs: `return-focus-light-dark` (48) and `return-focus-contrast` (48).
The older `firefox-page-light-dark-ready` and `firefox-page-contrast-ready`
artifacts each contain one failure and are superseded. Earlier pilots and
incomplete startup runs are excluded from acceptance counts.

Next: source-editor/workspace property/gallery pages and the playground index.
WebKit, physical touch and assistive-technology checks remain separately tracked.
