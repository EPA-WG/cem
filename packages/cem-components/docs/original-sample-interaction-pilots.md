# Original sample interaction routes and pilot findings

Historical pilot checkpoint. The user subsequently approved ancestor-scrollport
handling only for opt-in focus reveal; see the [repair and final matrix
verification](original-sample-interaction-verification.md). The failures and
decision context below remain retained evidence, not a new approval request.

Date: 2026-12-12. Dedicated routes now cover bundle, action gallery, icon-button
gallery and menu-item gallery. **Acceptance remains open.** Narrow text-spacing
pilots found two demo issues. The user approved demo-owned scroll regions and
focus reveal; the icon repair passes its focused pilots, while the action matrix
exposes a shared-runtime limitation requiring a further decision. Canonical CEM
tokens, tooltip behavior and native-selection handling are unchanged.

## Interaction scope

Text-spacing mode reuses the existing keyboard routes under the calibrated
1.5 line-height, 2em paragraph spacing, .12em letter spacing and .16em word spacing
override. It now measures intermediate edited, selected and open-menu states as
well as the final state. Strict clipping, document-width, text-edge, fully visible
focus and control-restoration assertions remain in place.

| Page | Keyboard under text spacing | Separate native pointer route |
| --- | --- | --- |
| Bundle | Three text editors, multiline/caret editing, blur/reverse Tab, checkbox toggle, Enter/Space action activation | Click/tap focus and keyboard editing/restoration of the three editors; checkbox toggle/restore; trusted action activation; native three-step table sort cycle |
| Action gallery | Arrow scrolling, forward/reverse Tab through all 15 matrix controls; controlled selection and restoration | All 15 matrix actions emit one trusted click; two controlled choices change and restore selection |
| Icon-button gallery | Enter/Space command activation and rendered status | One trusted click/tap command activation and rendered status |
| Menu-item gallery | Nested arrow navigation, open-state measurements, Escape focus restoration and Tab exit | Open two submenu levels, activate the leaf, restore owner focus, reopen and dismiss outside |

Other bundle controls and gallery variations remain geometric samples, not
exhaustive interaction coverage. The icon-button status records activation; the
fixture does not rewrite that application-owned status back to its initial text.
Original visible controls retain the existing strict restoration check.

The nested-menu state belongs to its gallery. The historical `-open` geometric
sample remains available and does not add another page to the 122-page inventory.
The pointer runner adds `--original-samples`; its legacy no-family geometric
mode remains separate. The old standalone target-floor calibration and end-of-page
mixed-input sort check stay in legacy mode; the new bundle route tests sorting
inside every pointer condition and does not rerun the accepted floor suite.

## Narrow findings and decision

Both Chromium and Firefox fail the initial Light/normal/coarse action-gallery
condition at 320px: the third focused matrix button is not fully visible inside
the local horizontal scroller. Chromium's measured button is 67.16px wide inside
a 238px scrollport, so it fits; its right edge is 285.34px while the scrollport
ends at 279px. The same 6.34px clipping persists after 500ms. A separate diagnostic
nearest scroll changes `scrollLeft` from 161 to 184, reveals the control and
preserves focus and dimensions. The diagnostic still fails the original assertion;
it is not counted as an acceptance pass.

Both browsers also report seven clipped fallback-name text observations in
the icon-button gallery's **Icon links**, **Navigation links** and **Disabled
links** examples. These are `shopping_cart` and `arrow_downward` with remote
icon fonts blocked. No glyph resizing, arbitrary pixel minimum or ligature
breaking was introduced to suppress them.

The approved demo repair reuses the existing scroll-region and opt-in
`focus-reveal` pattern. The action matrix is wrapped in a demo declaration;
the three icon specimen groups now have named, keyboard-scrollable regions.
They reuse shared demo CSS and inherited `--cem-gap-group`, preserving icon
shaping and explicit super-compact geometry. No new pixel floors or component
defaults are added.

The icon gallery passes six narrow Light/coarse conditions across both browsers.
The action wrapper still fails in both browsers: `revealFocusedControl` checks
the visual viewport only. The button lies inside that viewport but outside an
ancestor scrollport, so the capability does nothing. The new decision is whether
to extend **only the opt-in capability** to inspect ancestor scrollports while
keeping the plaintext editor's existing behavior unchanged, or investigate demo
CSS instead. This would affect applications that explicitly opt into the
capability. No shared-runtime change has been made without that decision.

## Recorded evidence

Pilot aggregation is recorded in `dist/reports/original-interactions-01/`.
These Light-only pilots are not the complete all-theme matrices. Initial failures
and diagnostic reruns remain distinct:

- Initial spacing: 36 passing conditions, 366 focus checks, 2,850 control
  restorations and 120 intermediate observations. This is 24 wide/fine
  conditions plus 12 narrow/coarse bundle/menu conditions. Four initial
  action/icon failure configurations remain separate.
- Repaired icon spacing: six passing narrow/coarse conditions, 1,332 control
  restorations and keyboard scrolling of all three named specimen regions.
- Original pointer pilot: 96 outcomes, 93 passes and three Chromium failures
  caused by an over-specific new fixture assertion, retained below.
- All 498 pre-existing failure-report file hashes match. Counts describe files,
  not numbers of failures; some files contain empty arrays.

Relevant report directories:

- `spacing-original-pilot-<browser>-320-01`: bundle passes followed by the first
  action-matrix failure, retaining partial observations.
- `spacing-original-remaining-<browser>-320-01`: icon fallback clipping failure.
- `spacing-original-matrix-diagnostic-01`: local bounds from the original failure.
- `spacing-original-matrix-nearest-01`: separate 500ms/nearest-scroll diagnosis.
- `spacing-original-menu-pilot-01` and `spacing-original-menu-firefox-pilot-01`:
  narrow Chromium/Firefox coarse keyboard checks of nested menus.
- `spacing-original-wide-<browser>-01`: wide fine-pointer keyboard spacing pilots.
- `pointer-original-pilot-<browser>-01`: both widths and both native input profiles.
- `spacing-original-repair-<browser>-320-01`: retained action failures after the
  approved wrapper was installed.
- `spacing-original-icon-repair-<browser>-320-01`: successful icon repair pilots.

The initial pointer helper incorrectly required `click.detail === 1`. All three
failures delivered exactly one trusted click with `detail: 2`; `detail` describes
the current click count, not the number of dispatched events, as documented by
[MDN](https://developer.mozilla.org/en-US/docs/Web/API/UIEvent/detail). The new
helper requires exactly one trusted event with a positive integer count and
records the count. No input delay, click retry or native selection rule changed.

The corrected pre-repair Chromium `-02` pilot stopped during action-gallery
startup after loopback module requests failed with `net::ERR_NETWORK_CHANGED`;
its startup diagnostic is retained, without attributing the network change to
a specific device. The Firefox `-02` pilot was deliberately stopped after the
layout approval, retaining partial observations; neither is a completed matrix.
`pointer-original-corrected-chromium-01` separately verifies the corrected
action/icon routes with coarse input at both widths after the demo repair:
all 12 conditions pass, with 108 trusted activations (103 count-1, four count-2
and one count-3 clicks). The three original failures remain unchanged.

The declarative architecture gate and JavaScript syntax checks pass. The ledger
audit accounts for 122 dedicated registrations; this is not 122-page acceptance.
The accessibility guidance's keyboard-navigation checks are applied to the named
scroll regions. CEM's explicit super-compact and compact input-gating policies
override generic target-size recommendations; no target floor was changed.

The runs use ordinary root text size and blocked remote fonts. Pre-existing
page OS text-scale opt-ins remain outside this change. Native coarse emulation
does not establish physical touch, hybrid input, native undo or spoken AT output.
Pointer success does not resolve the text-spacing failures. Raw historical
failures and canonical target findings remain open.

## Reproduction and next step

Use fresh output directories; runners retain failures within their own run.

```sh
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/spacing-original-next cem-bundle,cem-action-gallery,cem-icon-button-gallery,cem-menu-item-gallery \
  --spacing-interactions --width=320 --browser=chromium --pointer=coarse --representative

node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/pointer-original-next --original-samples \
  --themes=light --browser=chromium --collect-failures
```

For the focused action diagnostic, select only `cem-action-gallery` and add
`--matrix-focus-diagnostics`. Its delayed/nearest measurements are evidence only;
the original local-visibility failure must remain a failure.

After the pending ancestor-scrollport decision and repair, rerun affected pilots and complete
both all-theme matrices: 672 configurations each, using four pages, two widths,
two browsers, two pointer profiles, seven theme/system combinations and three
densities. Preserve the historical sample geometry and every raw failure; do not
restart unrelated completed component-family batches.
