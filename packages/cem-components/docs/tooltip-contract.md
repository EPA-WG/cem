# Native tooltip contract

`cem-tooltip` is a canonical XHTML CEM-ML declaration using the shared
`native-surface` capability. One non-interactive `span[part="surface"]` with
`role="tooltip"` and `popover="manual"` supplies both the persistent accessible
description and transient visual presentation.

```html
<cem-tooltip message="Save the current document" placement="block-start center">
  <button slot="trigger" type="button">Save</button>
</cem-tooltip>
```

Use one native button, link, input, select, textarea or summary in `slot="trigger"`,
or a shared control provider. Alternatively `trigger-for` accepts a typed CEM
node reference, ID reference or nearest-scope `@name`. Native `interestfor`
relationships targeting `surface-id` also work. A slotted and external launcher
cannot both be supplied. Native controls keep their focus, value, form, keyboard,
activation and application-event ownership.

| Input | Contract |
| --- | --- |
| `message`, `slot="label"` | Supplemental description; projected non-interactive label content overrides the fallback message. Empty content suppresses presentation. |
| `show-delay` | Pointer interest delay, 500 ms by default. Keyboard focus presents immediately. |
| `hide-delay` | Interest exit delay, 100 ms by default. Escape and invalid/disabled state cancel immediately. |
| `disabled` | Presence suppresses automatic and command presentation; it does not disable the trigger or remove the persistent description. |
| `surface-id` | Optional native owner ID for native interest or command references. Otherwise the runtime supplies a stable ID. |
| `placement` | Shared logical placement; defaults to `block-start center`. |
| `anchor`, `boundary`, `fallback`, `overflow`, `anchor-lost` | Shared geometry and eligibility rules. |

Viewport attachment uses the shared [CSS anchor geometry](./component-reference.md#css-anchor-geometry)
bridge with `position-area` and ordered `position-try-fallbacks` when supported.
Explicit boundaries and unsupported policies retain shared compatibility fitting.
Anchor names and placement styles belong to the geometry lease and are released
on close/disconnect; the persistent accessible description keeps its identity.

Focus and hover are independent interest reasons. Pointer travel onto the
surface retains presentation. Unrelated DOM updates do not restart interest delays. Escape cancels pending presentation and
suppresses reopening until interest ends. Touch is never intercepted and does
not automatically present the tooltip; subsequent keyboard interaction can.
The native trigger's author-supplied `aria-describedby` or `aria-description`
is exclusive, including an intentionally empty attribute. Without either, the
controller supplies the tooltip ID as `aria-describedby`. Adding an author
reference or `aria-description` later releases that controller-owned ID; removing
the author attribute allows the supplemental relationship again. An author-owned
tooltip ID is never adopted or removed during cleanup. The owned tooltip ID
survives rerender, and rebinding/disconnect removes only that claim. The tooltip supplies no tab stop and never moves focus.

Generated descriptions are omitted when a bounded comparison establishes that
hint text repeats the trigger's accessible name (whitespace is normalized;
case is preserved). Naming precedence is explicit `aria-labelledby`, `aria-label`,
native labels, simple native button/link/summary content including image `alt`,
then `title`. Native labels should still be preferred over title-only naming.
Author descriptions always win, including an author-owned tooltip reference.
Text, reference and attribute changes reconcile the generated relationship.
The tooltip remains visually available when a duplicate description is omitted.

This is not a general accessible-name engine. Missing/duplicate/self references,
complex roles, generated content, shadow/custom content, transformed text,
non-inline descendants and uncertain input defaults retain the description.
Traversal is limited to 256 nodes, 32 levels/references/labels and 8192 characters
per text result. Hidden references under hidden ancestors are conservative.
The controller never synthesizes `aria-label` or `aria-labelledby`; an unnamed
trigger remains an authoring error, not an invitation to use help text as a name.

Interactive contents are rejected by the shared surface profile. Use
[the native dialog](./dialog-contract.md) for interactive task content. Shared
commands and lifecycle events are available when an explicit controller is
needed; there is no component-local open-state machine.

## Migration from the legacy tooltip

Replace `position` with logical `placement`: `above` → `block-start center`,
`below` → `block-end center`, `before` → `inline-start center`, and `after` →
`inline-end center`. The legacy host `open` attribute is retired; use interest
or shared commands. Set explicit delays if the old zero-delay behavior is
required. Replace `.cem-tooltip__surface` styling with supported `part` hooks.
The duplicate hidden-description element and frozen behavior module are removed.

Colocated stories and shared runtime fixtures cover exact description ownership,
rerender, overlapping interest, delayed cancellation, Escape, native editor
triggers, touch, disabled state, scoped references and cleanup. Source, bundle,
isolated-package and forced-colors verification use `verify-surfaces`.
Manual assistive-technology verification remains separate browser/platform work.


## MW-08 interaction decisions

Accepted 2026-12-04: retain supplemental content, manual popover presentation,
independent focus/hover interest and native touch behavior. Equal-name
relationships are deduplicated without synthesizing a trigger name. This is an
intentional exception to the guide's native hint/interest adoption recommendation.

The nested-menu checks cover keyboard entry, focused-tooltip-first dismissal,
remaining-pointer-hint dismissal, subsequent Escape returning to the parent item,
re-entry, outside click, touch-event non-interception and disconnect cleanup. Gallery hover checks
use the default hide delay so pointer travel across the gap retains presentation.

Accepted 2026-12-04: Escape first dismisses the tooltip associated with the
focused native control. Other hovered tooltips yield to that dismissal, regardless
of registration order. A later Escape can dismiss a remaining pointer hint; once
no tooltip consumes Escape, the native menu stack handles it. Pending tooltip
presentation follows the same priority. Disconnect releases the root registration.

Feature probes on 2026-12-04 report `popover="hint"` support in Chromium
148.0.7778.96 and Firefox 150.0.2; `interestForElement` is present only in that
Chromium build. No native hint policy or new polyfill is introduced. Physical
assistive-technology acceptance remains separate from browser automation.

Focused delivery verification uses:

```sh
yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --skipNxCache -- --tooltips-only --browser=chromium
```

Use `--browser=firefox` for the other supported automated browser.
