# Custom Select Contract

**Status:** Implemented Phase 4 contract. The canonical author vocabulary is
`cem-option` with optional `cem-option-group`; an all-native `option`/`optgroup`
payload is a migration adapter.

**Capability caveat:** fragment imports inherit the source's `choice-select`
capability. Preserve that metadata when copying the template; an explicit
importer override or `capability=""` can remove selection, keyboard, popup and
host form behavior. Use `choice-select` for this component, including its
multi-value mode; `form-control` only supports a single string-valued native
input or textarea. See the
[metadata ownership rules](./conventions.md#41-intrinsic-capability-metadata).

## Why the control is custom

Native `select` owns excellent platform behavior but does not consistently
render arbitrary HTML inside its choices. `cem-select` therefore keeps the
native form and interaction contract while rendering its popup/listbox through
CEM-ML and CEM-QL. It does not claim the complete `HTMLSelectElement` IDL.

Rich descendants are carried as serialized payload nodes and materialized by
the generic `cem:project-payload @select="…"` instruction. The browser behavior
adapter owns only focus, keyboard/pointer interaction, selection state, popup
lifecycle, and `ElementInternals`; it does not create option DOM or put live DOM
identity/functions into the data snapshot.
Plain choices project their label; rich choices retain their projected descendants.
The canonical authored payload retains the original nodes in both cases. Only
state needed by the active presentation is duplicated into rendered slices, so
radio presentation does not carry unused popup metadata into recovery islands.

## Author vocabulary

```html
<cem-select name="person" required>
  <span slot="label">Person</span>
  <cem-option value="">Choose a person</cem-option>
  <cem-option-group label="Engineering">
    <cem-option value="ada" selected><strong>Ada</strong> Lovelace</cem-option>
    <cem-option value="grace"><strong>Grace</strong> Hopper</cem-option>
  </cem-option-group>
</cem-select>
```

- `cem-option` is the canonical direct option. `value` is required, including
  when its value is the empty string. `label` optionally supplies the collapsed
  text label; otherwise descendant text is normalized.
- `selected` establishes default selectedness; `disabled` prevents selection.
- `cem-option-group` requires `label`; group `disabled` cascades to its options.
- Static phrasing/formatting HTML is retained. Interactive descendants,
  `tabindex`, and `contenteditable` are invalid inside an option and cause that
  option to be omitted.
- Duplicate values are invalid because values are public option identities; the
  first value wins. Canonical and native vocabularies must not be mixed.

For migration, an all-native `option`/`optgroup` payload is normalized with
native value fallback: a missing `value` derives from collapsed text. Rich
content should use `cem-option` because native option parsing remains
browser-constrained.

## Field labels

The label is a non-interactive field caption. It uses the theme's `tag`
typography role (family, smaller size, firm weight, line height and letter
spacing), while the selected value and help text retain the UI role. The label
and control stay grouped by `--cem-gap-related` in every density; neither the
control's hit target nor compact-mode dimensions change. Its ID remains the
combobox/listbox's `aria-labelledby`, including slotted labels. Theme and
forced-color text inheritance supplies contrast without reduced opacity or
component-specific color defaults.

## Modes and interaction

| Host shape | Rendered role | Selection behavior |
| --- | --- | --- |
| no `multiple`, `size` absent/`1` | select-only `combobox` plus transient `listbox` | opening previews; Enter, Space, click, Tab, or outside blur commits; Escape restores the pre-open value |
| no `multiple`, `size > 1` | persistent single-select `listbox` | arrows, Home/End, PageUp/PageDown, typeahead, and pointer commit immediately |
| `multiple` | persistent `aria-multiselectable` listbox | arrows move active descendant; Space/click toggles; Shift extends a range; Ctrl/Cmd+A selects all enabled options |
| single dropdown shape with positive `radio-threshold`, choice count at/below that limit | `radiogroup` containing production `cem-radio` controls | native radio arrows and Space commit immediately; disabled choices are skipped |

`radio-threshold="7"` opts into radio presentation for up to seven choices and
keeps a dropdown for eight or more. Absent, zero or invalid thresholds retain the
dropdown. Explicit `size > 1` and `multiple` listboxes retain their modes. Load
the `cem-radio` declaration alongside `cem-select` when enabling this option.
Mark an empty prompt option with `data-placeholder`: it remains available to the
dropdown and reset/required contracts, but is excluded from the radio list and
threshold count. Other empty-value choices, such as “Project root”, remain real
choices. Disabled choices count toward the threshold. Empty sets display “No
options available.” without an invented selection.

Radio presentation keeps the select's public value, form name, required state,
reset and restore APIs. Internal radio names/form ownership are isolated: only
the form-associated select submits the public name/value. Each user commit emits
one host `input`/`change` pair. Group labels, rich content, help and disabled states
are retained; the native radio owns focus. Presentation changes preserve the
current choice; changing `value` or `value-request` remains an explicit request.
Radio styling belongs to `cem-radio`, including inherited tokens and forced colors.

In dropdown/listbox presentation, focus remains on the combobox/listbox and options use
`aria-activedescendant`. Disabled options are skipped. Open dropdowns expose a
truthful `aria-expanded="true"`, `aria-controls`, and active-descendant target;
closed dropdowns omit references to the absent popup.

A queued select render respects a later focus transfer to a connected
element outside the select, including a dialog's return to its launcher.
It discards the pending focus request without changing the selected value.
Focus inside the select, missing focus, or focus on the document body or
root still permits restoration after a control replacement. When native
radios mount later, restoration still requires the same group, connection
and unchanged focus. See the [focus regressions](priority-refocus.md#shared-runtime).

The active option is revealed within its popup or persistent listbox. Initial
selection and keyboard navigation scroll that option container; mounting an
offscreen select preserves the document and ancestor scroll positions.

User commits dispatch bubbling `input`, then `change`. Programmatic setters,
reset, and state restoration dispatch neither event.

For declarative controlled selection, changing a nonempty `value-request` token
reapplies the authored `value`, including the same value after a rejected user
selection. Reusing the token or unrelated updates preserves the current choice.
An explicit replay closes a pending popup preview, retains the control and focus,
and dispatches no input/change events. Omitting the token preserves the normal
form-control behavior; the token is not a selected value or a portable identity.

## Typed multiple-selection input

In multiple mode, a constructed native `selected-values` attribute requests a
string sequence through the shared `choice-select` receiver. Use
`dom:reference(datadom.slices.people.targets)` to consume the opt-in
`slice-value="$target.selectedValues"` capture. A raw HTML attribute string is
not a sequence codec. Scalar `value` plus typed input, non-string members and
typed input in single mode refuse before publication. Remove the binding in the
same publication when leaving multiple mode.

A new sequence applies once; semantic equality compares ordered expanded strings
before filtering, independently of artifact allocation. Unknown/disabled members
and duplicates use the existing option-order normalization. Empty clears; removal
keeps live selection; reattachment applies once. Changing a nonempty
`value-request` explicitly replays an equal input. Invalid requests leave the
committed state and replay token intact. Normalized equal echoes preserve active
option and range state, while explicit replay may reset them. Applications remain
silent and preserve the existing control and document focus/text selection.

See the [shared contract](../../../docs/cem-typed-multi-value-contract.md) and
[MV-04 evidence](../../cem-elements/docs/typed-selection-input-verification.md).
During explicit [checkpoint and resume](../../cem-elements/docs/typed-selection-checkpoint-verification.md),
the original control retains its current selection, defaults, focus and range
anchor. The fresh runtime validates the consumed native request and replay
token independently of the current selection. An equal request preserves an
edit, including when the original request was empty. Bounded Chromium
interaction and guarded reset checks pass in the
[MV-06 record](../../cem-elements/docs/typed-selection-reset-verification.md).
The [MV-08 chooser](selection-chooser-paired-verification.md) gives the dense
control sole form ownership. It replays each change on the peer only, keeping
the editor's ordinary echo behavior. The last complete selection wins. Switching
before the peer updates can lose a toggle. Local reset remains silent, and
explicit shared-state reset bindings honor late cancellation before publication.

## Public form surface

`cem-select` is a form-associated custom element. It exposes the focused
behavioral subset needed by forms and application code:

- `value`, `selectedIndex`, `selectedValues`, and `setSelectedValues(values)`;
- reflected `name`, `disabled`, `required`, `multiple`, `size`, and
  `autocomplete`;
- `type`, `form`, `labels`, `validity`, `validationMessage`, `willValidate`,
  `checkValidity()`, and `reportValidity()`.

Single selection contributes one string. Multiple selection contributes one
`FormData` entry per selected value under the host name. Required validity uses
the browser's localized select validation message. Disabled and nameless
controls contribute no value. Form reset restores authored `selected` defaults;
browser restore/autocomplete state is accepted through the FACE callback.

## Styling and theme ownership

The control reuses the input-indicator appearance contract: underline by
default, outline through `indicator="outline"`, focus in the focus stripe, and
open dropdown state in the selection stripe. Invalidity recolors the anchor and
does not add a fourth geometry role.

Popup and option fills consume generated `--cem-select-*` D0 state tokens. Rows
consume `--cem-list-row-height`; the transient row limit consumes
`--cem-list-popup-rows`; remaining geometry consumes existing CEM families.
Forced colors maps surface/active/selected/disabled states to system colors. No
visual theme exception is open. Physical popup draw order is separately bounded
by `CEM-CSS-002`; D4 overlay tokens remain semantic shadow recipes and are not
used as z-index values.

## Deliberate boundaries

- This is behavioral parity, not a complete `HTMLSelectElement`,
  `HTMLOptionElement`, or live `HTMLOptionsCollection` implementation.
- Option event listeners and JavaScript properties are not serialized or
  cloned. Application interaction belongs on the select, not inside an option.
- Authored option elements are an initialization payload, not a live
  `HTMLOptionsCollection`. The authoritative render consumes that payload;
  post-upgrade DOM insertion/removal is not an option-management API. Use the
  value APIs for selection changes. A declarative parent can update choices
  through the runtime's authored-payload reconciliation, preserving
  the controlled selected value across the threshold. Otherwise recreate the
  control when its option source changes. Both declarations must be registered
  with the parent runtime so it can reconcile their owned payload containers.
- Mixed vocabularies, nested groups, interactive option descendants, and
  duplicate values do not receive ambiguous best-effort behavior.

## Public popup stacking

The positioned popup consumes the theme-owned `--cem-select-popup-z-index`
(default `1`). Set this property on a container or select host to adjust local
stacking. Removing an override restores the inherited theme value. It is an
integer stacking value, separate from elevation/shadow tokens, and cannot escape
ancestor clipping or stacking contexts. The canonical component no longer owns
the private `--_cem-choice-popup-z-index` default.

## Narrow containers

The internal grid uses a zero-minimum flexible column; controls may shrink to
their assigned inline size. Long selected resource labels retain their full text
and accessible name while the existing value ellipsis contains visual overflow.
The `NarrowContainer` fixture verifies 240px containment, option access and focus
return without changing theme-owned geometry or adding consumer CSS.
