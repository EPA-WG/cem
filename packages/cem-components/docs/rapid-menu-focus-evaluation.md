# Rapid nested-menu focus recovery

Date: 2026-12-05. Follow-up to the timing-sensitive failure recorded in the
[disclosure evaluation](enlarged-disclosure-evaluation.md).

## Cause and repair

The uninterrupted dropdown story reproduced focus falling to `document.body`
after ArrowDown/ArrowRight. A native event trace showed the deepest submenu
opening before its first projected control had rendered. The menu correctly
focused its empty composite container and retained a pending first-item entry.
When the control arrived, synchronization removed the container's `tabindex`
before transferring focus. Chromium blurred that container; the existing
focusout handler correctly canceled pending entry, leaving no request to focus
the newly available item. This is a runtime ordering race, not a keyboard-driver
artifact or a need for callers to wait between keys.

The shared composite-menu controller now transfers pending focus before removing
the empty-container tab stop. Empty menus still get a focusable fallback; menus
with controls still remove that fallback from the tab order. Explicit blur and
focus moved outside still cancel deferred entry. Native popup opening, Escape
return, supplemental-tooltip policy and density styling are unchanged.

The dropdown story again sends ArrowDown/ArrowRight together, without the
intermediate settling workaround. A runtime regression controls item arrival
through observed DOM insertion, making the previously intermittent handoff
failure deterministic. Both first-item and last-item cases failed before the
repair; outside focus already passed. The final regression also checks explicit
blur cancellation, Escape return and removal of the temporary tab stop.

## Verification

- All **48 focused browser stories** pass across deferred menu focus, dropdown,
  menu, menu-item, supplemental tooltips, menu/task relay, native surfaces and
  surface references. The uninterrupted dropdown key sequence is restored.
- Chromium 148.0.7778.96 and Firefox 150.0.2 each pass 230 rapid cycles:
  **460 cycles across 92 configurations**. Coverage includes six themes (Native
  in both system schemes), three densities and LTR/RTL, plus eight forced-color
  configurations in normal/super-compact density.
- All 32 super-compact configurations retain zero coupling floors. No page
  errors occur in the repeated native probe.
- The existing production-menu keyboard suite passes in both browsers and both
  directions: horizontal/vertical/standalone menus, search, native activation,
  Tab exit and inherited form navigation.
- `cem-elements:build` and `@epa-wg/cem-components:verify-declarative` pass.

The repeated native probe uses the existing Nested menus gallery example and
public labels/parts. Each cycle opens the root, sends submenu-entry/sibling/
deep-entry keys without render waits between them, verifies deep focus and three
open surfaces, then verifies each of three Escape returns. Root entry and final
focus are awaited as outcomes; there is no delay inserted between the rapid keys.

These checks cover the identified deferred-entry race and repeated navigation.
They do not close the remaining enlarged-text playground inventory, WebKit,
physical touch/keyboard or assistive-technology acceptance.

## Reproduction

```sh
yarn nx run cem-elements:test --args='composite-menu-focus.stories.ts cem-dropdown.stories.ts cem-tooltip.stories.ts cem-menu.stories.ts cem-menu-item.stories.ts menu-task-relay.stories.ts native-surface.stories.ts surface-references.stories.ts'
yarn nx run cem-elements:build
node tools/cem-components/rapid-menu-probes.mjs dist/reports/rapid-menu-2026-12-05
node tools/scripts/verify-cem-menu-keyboard-poc.mjs --component
```

The rapid probe writes per-browser observations under `dist/reports/rapid-menu-2026-12-05/`.
The next component batch is table, sort-header and paginator property/gallery
pages; 70 pages remain in the broader stressed-interaction inventory.
