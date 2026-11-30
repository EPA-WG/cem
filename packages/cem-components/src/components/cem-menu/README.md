# cem-menu: nested menu POC and requirements

## Required interaction and accessibility contract

The [WAI Menu and Menubar Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)
is a requirement for `cem-menu`, including its keyboard interactions, roles,
states, properties, and orientation-specific behavior. Optional APG behaviors
remain optional; document the choices when implementing them. The POC is evidence
for implementation experiments, not an exception to this requirement or a claim
of accessibility conformance.

Required outcomes include:

- One composite focus model: Tab/Shift+Tab enter or leave the widget rather than
  visiting separate controls for each logical item; leaving closes open menus.
- Enter opens a submenu and focuses its first item, or activates a command and
  closes the menu. Retain Space activation as a supported project choice.
- Arrow behavior follows the APG for the actual menubar/menu orientation,
  including movement between levels.
- Escape closes the current menu and restores its invoking item. Whole-branch
  dismissal must not focus hidden descendants or overwrite newer outside focus.
- Expose named menu containers, correctly focused items, popup/expanded state,
  orientation, and applicable checked/disabled states. Implement the APG rules
  for disabled items and separators when those features are present.
- Support Home/End when arrow wrapping is absent. Typeahead remains optional.

The prototype uses roving tabindex on one native button per item. Its visible
label also supplies its accessible name.

## Keyboard navigation in the component

Enable `keynav` on a menu, its enclosing component or a template node. Menus
inherit the setting through their owners. `keynav="off"` opts a subtree out.
Open the [combined English and Hebrew menu demo](../../../playgrounds/cem-menu-keynav.html) with the
built CEM runtime and theme available. Both samples use the production declarations for
`cem-menu`, `cem-menu-item` and `cem-dropdown`. Arrow navigation, native button
activation and Tab exit follow the [design](../../../../../docs/cem-keyboard-navigation-design.md).

Each vertical menubar includes an inline search command. The form declares the CEM
host command, and the input's native `name` declares its parameter.

```html
<form host-command-submit="menu.search" aria-label="Search">
    <input type="search" name="query" part="control" aria-label="Search">
    <button type="submit" part="control" aria-label="Submit search">🔎</button>
</form>
```

Up and Down visit the field and button in menu order. Left and Right edit the
text. Enter in the field, Space or Enter on the button, and a pointer click all
submit the same form. CEM delivers the current text in `request.fields.query[0]`
when the form submits. The shared log displays the command ID and submitted
value alongside the other menu commands.

## Arrow-key prototype

Open the [LTR sample](./css-menu-poc.html) or the [RTL sample](./css-menu-poc-rtl.html).
Each is a separate document with a horizontal menubar, a vertical menubar and
a standalone menu button. File contains a nested Export menu. Edit opens a
vertical panel from the horizontal bar and a horizontal panel from the vertical
bar. The RTL document uses Hebrew labels.

| Focused level | Next / previous sibling | Enter child | Opposite cross-axis key |
| --- | --- | --- | --- |
| Horizontal LTR | Right / Left | Down | Up |
| Horizontal RTL | Left / Right | Down | Up |
| Vertical LTR | Down / Up | Right | Left |
| Vertical RTL | Down / Up | Left | Right |

In the horizontal LTR sample, press Down on Help. Focus moves to Edit with
its panel closed. A second Down opens Edit. In the vertical RTL sample the
same sequence uses Left. A cross-axis key on a disabled launcher keeps focus
there. In a popup, the forward key on a leaf moves to the next menubar branch.
In the standalone popup it keeps focus on the leaf. The reverse key in a
nested popup returns to its launcher. At the first level below a bar it
switches to the previous root branch.

The shared adapter handles all four arrows using the focused level’s orientation
and direction. Arrow entry opens a native popover with the launcher as its
source. Enter, Space and pointer input use native button activation. An enabled leaf writes its visible label to the output. Tab or Shift+Tab exits from the
root launcher and dismisses the open panels. Each bar remembers its last
focused button. [Keyboard adapter](../../../../../examples/web/menu-keyboard/menu.js)

## Verification

From the workspace root run `node tools/scripts/verify-cem-menu-keyboard-poc.mjs` for the prototype. After building `cem-elements`, add `--component` to run the same cases against rendered CEM components and exercise form and fieldset inheritance.
The Playwright check exercises both writing directions. It checks physical item order,
the focused button, open panel chain, roving Tab stop and key default handling.
It also counts trusted clicks from native button activation, checks that arrows
deliver zero clicks and exercises a disabled launcher with keyboard and pointer.
The verified engines were Chromium 148.0.7778.96 and Firefox 150.0.2.

## Remaining gaps

Spoken focus and state announcements still need screen-reader verification.
The production acceptance work also covers Home/End, optional typeahead,
zoom/reflow, visible focus, contrast and forced colors.
