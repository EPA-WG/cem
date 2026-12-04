# cem-textarea

`cem-textarea` is the multiline counterpart of `cem-field` and `cem-text-field`.
It uses the shared `form-control` capability and renders a native textarea in
light DOM. `cem-action` supplies submit and reset commands.

## Attributes and slots

- `label` defaults to `Textarea` and `slot="label"` replaces the visible label.
  The generated label uses `for` to target the native textarea. The
  [shared field contract](field-controls-contract.md#attributes-and-ownership)
  defines accessible-name forwarding and help/error relationships.
- `value` supplies the initial/reset value. The host `value` property is live;
  `defaultValue` gets/sets the authored value. Input updates the value slice.
- `value-request` supplies a changed nonempty token to reapply that default
  silently, including equal-valued defaults. An omitted `value` is an empty-string
  default and a request reapplies that empty default too. Repeated tokens preserve
  edits; consumed tokens survive fresh runtimes without replay. It follows the shared
  [form-control contract](../../cem-elements/README.md#native-string-form-controls),
  including the unchanged credential recovery policy.
- `name` and `form` belong to the host. It submits one value through its form
  internals; the native control has no submission name or form owner.
- `rows` and `cols` forward to the native textarea. Without dimensions, browser
  defaults apply. The textarea also forwards the shared editing constraints and
  hints, including `autocomplete`, `inputmode`, `enterkeyhint`, `autocorrect`,
  `autocapitalize`, and `spellcheck`.
- `fit="fill"` fills a definite parent width and height. The label and help retain
  their own rows, and the native textarea uses the remaining space without a
  resize grip. Omit it (or use `content`) for browser `rows`/`cols` sizing and
  resizing. Input identity, focus, selection, submission and reset are unchanged.
- `disabled`, `required`, `readonly`, `busy`, and `hidden` use attribute presence,
  including the string `false`. A disabled containing fieldset disables the control.
- `invalid` forwards the ARIA string; it does not impose custom validity.
- `indicator` defaults to `underline`; `outline` selects an outline indicator.
  Both appearances keep the native border removed. `class` stays on the host.
- `selection-request`, `selection-start`, `selection-end`, `selection-direction`
  and `selection-focus` use the shared [form-control text navigation contract](../../cem-elements/README.md#native-string-form-controls).
  Supply a fresh request token for each navigation, UTF-16 offsets and an explicit
  focus flag when navigation should move focus. Unrelated renders retain the
  user's caret; no component-owned script is required.

## Editing and forms

Enter inserts a newline. It does not trigger implicit form submission. Busy
preserves editing, focus, selection, and value; it reports `aria-busy="true"`
and the retained input-family `data-state="loading"` styling hook. It does not
own an async operation or introduce a status announcement.

The form capability supports native validation, `checkValidity`, `reportValidity`,
`setCustomValidity`, external form association, reset, disabled fieldsets, and
state restoration. Readonly text remains focusable and submittable. The named
host owns form submission, so the inner textarea never produces a duplicate entry.

## Styling and demos

The embedded scoped CSS consumes theme input-indicator tokens. Enabled,
unfocused textareas show a boundary-width resting underline for empty and
populated values; `indicator="outline"` uses a resting outline. Hover, focus,
readonly, invalid, busy, and disabled styles follow the canonical text field.
Forced colors replace decorative shadows with system-color outlines. Native
textarea resizing remains available. Stable parts: `root`, `label`, `control`,
`help`, and `required-marker`. Required presence also shows an accessible-name-neutral
star beside the fallback or projected label, independently of indicator geometry.

- [Property playground](../playgrounds/cem-textarea.html)
- [Full examples and variation matrix](../playgrounds/cem-textarea-gallery.html)
- [Colocated stories](../src/components/cem-textarea/cem-textarea.stories.ts)

Load `components/cem-textarea` through the module URL loader, appending
`#cem-textarea` to the resolved URL and declaring `capability="form-control"`.
The release bundle also exposes `components.xhtml#cem-textarea`. The legacy
primitive registry no longer registers this tag.

Required marker text defaults to `*`. Override it with `required-marker` or provide
markup in `slot="required-marker"`; the slot takes precedence. Visibility still
follows `required` attribute presence. These decorative overrides preserve the
accessible label and native required validation.
