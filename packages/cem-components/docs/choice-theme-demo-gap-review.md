# Option, option-group and theme-switch demo-spacing review

This follows the [complete family matrices](choice-theme-complete-matrices.md).
Original failures and independent keyboard evidence remain unchanged. This review
repairs demo-owned layout; it does not change canonical controls or tooltips.

## Ownership and repair

The complete baseline has **280 closed field candidates**: option value, label
and class, and option-group label and class, each contributing 56 observations.
The two property pages now use the existing `property-fields-host` grid gaps.
Labels, fieldsets, bindings, values and DOM ordering remain intact.

The **1,764 closed link candidates** split into **1,260 utility-navigation** and
**504 sentence-embedded** observations. All six utility rows now use the existing
`demo-link-group` wrapping/gaps, with whitespace replacing middle-dot separators.
The sentence references retain prose layout; no blanket link exemption is added
to the measurement. Anchor contents, destinations and ordering are unchanged.

The theme-switch pages previously did not load `demo.css`. The first narrow
pointer pilot caught that the class alone had no effect. Importing all of that
stylesheet would also alter main and specimen layout, so the unchanged link-group
rule is extracted into `demo-links.css`. `demo.css` imports it, and both theme
pages load it directly. The package file list and package verifier include the
new stylesheet; `npm pack --dry-run --ignore-scripts --json` confirms both shared
stylesheets are included. No new spacing values, component rules, theme tokens or
runtime behavior are introduced.

Modern Web Guidance's `form-factor-adaptation` supports wrapping utility rows and
separating targets. Canonical super-compact policy takes precedence over generic
minimum-target recommendations; the repair changes surrounding gaps only.

## Menu/background inventory

The original changed-state inventory includes 2,016 field, 16,128 link, 2,352 icon
button and 1,064 theme-switch target observations with geometric conflicts.
Review of the non-link pairs identifies property-field adjacency and theme-menu
items intersecting projected inputs, nearby links or other theme triggers. No
menu-item-to-menu-item pair occurs in this baseline inventory.

Raw geometry includes background targets even when a popup is painted above them.
Keep those observations; do not expand controls or change canonical menu layout
on the basis of the rectangular count alone. Closed-page and dismissed-popup
assertions now enforce clear non-link and grouped-utility spacing. Open theme
menus retain viewport checks, six-choice checks and raw cross-layer candidates.

A separate fine-pointer diagnostic opens the property specimen and both gallery
specimens at 320px/1280px in Chromium and Firefox under Light/super-compact.
All **12 popups** are in `:popover-open` state; all **72 menu-item center points**
hit the owning button or its descendant. Evidence:
`dist/reports/choice-theme-gap-menu-hit-review.json`. This supports classifying
these observations as cross-layer geometry, without asserting that every edge,
background target or physical-touch scenario is accepted.

## Verification

Focused verification passes all **144 pointer and 144 text-spacing conditions**.
It covers Light page theme, both engines, 1280px/320px, fine/coarse profiles
and all three densities. Theme-switch interactions still exercise all six selected modes.
This is a focused repair check, not a new complete all-page-theme matrix.
Chromium 148.0.7778.96 and Firefox 150.0.2 pass all batches (exit 0).
Cardinality checks confirm 144 unique configurations per matrix, including
48 super-compact conditions, with no missing or duplicate combinations.

All **2,376 control restorations** are exact. All **592 closed and 12,400
changed-state super-compact native-control widths/heights** match the same
configurations in the complete pre-repair baseline; positions and link wrapping
are deliberately not compared as invariant dimensions.

All **40 field and 180 utility-link candidates** in the matched Light-theme
closed inventory clear. The remaining **72 closed sentence-link observations**
retain their separate classification. Pointer checks record **1,704 changed
states**; text-spacing checks record **1,536 changed states**. Dismissed theme
menus have no recorded candidates. The focused changed-state raw inventory retains
648 other-link, 56 grouped-link, 336 icon-button and 140 theme-switch candidates;
non-prose intersections occur while the menu is open. These are not silently
removed from evidence or asserted to be conformance failures.

Aggregate evidence: `dist/reports/choice-theme-gap-verification.json` and
`choice-theme-gap-cardinality.json`. Anchor identity/order, module syntax, diff,
package dry-run and the Nx declarative architecture gate (cached) pass.

Reproduce each browser/width/profile batch (replace the placeholders):

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-theme-gap-verified-pointer-BROWSER-WIDTH --choice-themes --collect-failures --browser=BROWSER --widths=WIDTH --themes=light
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-gap-verified-spacing-BROWSER-WIDTH-PROFILE cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=WIDTH --browser=BROWSER --representative --pointer=PROFILE
```

Fresh reports use `choice-theme-gap-verified-pointer-{browser}-{width}` and
`choice-theme-gap-verified-spacing-{browser}-{width}-{profile}` under
`dist/reports/`. The initial missing-stylesheet failure and interrupted pilot
snapshots remain in `choice-theme-gap-*` without the `verified` prefix. They are
not combined with final acceptance evidence. The full original reports are
untouched. Keyboard/text-spacing evidence remains independent of pointer input.

## Next

The subsequent [complete repair matrices](choice-theme-gap-complete-matrices.md)
pass all 1,008 pointer and 1,008 text-spacing conditions, with 16,632 exact
restorations and all 4,144 closed/86,800 changed-state super-compact dimensions
preserved. All 280 field and 1,260 utility-link closed candidates clear; sentence
links and raw menu/background candidates remain separate. Next add action,
icon-button and menu-item property-page spacing and pointer checks. Dedicated
registration remains 110/122 pages; 12 remain unregistered. Earlier native-select
and rapid-tap failures, canonical-row findings and physical-device/AT acceptance
remain open. Clear context after commit/push and resume from this report and
`docs/todo.md`.
