# Action, icon-button and menu-item property-page verification

This adds the three property pages to the dedicated text-spacing and target/
pointer fixtures, bringing registration to **113/122 pages** (nine remain).
Registration is separate from acceptance. Earlier native-input failures and
independent keyboard evidence remain retained.

## Checks

`--command-properties` selects the three property pages in the pointer runner.
Native click/tap edits the preview label, verifies blur persistence and reflected
label state, records one trusted activation, changes and restores each authored
radio group, hit-tests and attempts native coordinate activation of a disabled
button, then restores the label. No synthetic events, forced locator actions,
input retries or longer assertion timeouts are used. Changed-state geometry is
retained for ownership review rather than silently excluding spacing candidates.

Text-spacing checks reuse the existing enlarged-text keyboard interactions:
label editing, Tab/reverse-Tab focus visibility, trusted Enter/Space activation,
radio-arrow changes, disabled/hidden projection and restoration. New observation
callbacks measure clipping and overflow after label and radio changes. The
callback defaults to a no-op for existing enlargement callers. Keyboard evidence
remains independent of pointer activation and editing acceptance.

## Missing-font specimen repair

Both initial narrow spacing pilots stop at the icon-button page in Light/normal:
seven clipped fallback glyph observations across Icon links, Navigation links
and Disabled links (`shopping_cart` and `arrow_downward`). Remote icon fonts are
intentionally blocked, as in earlier batches. Original failure files remain in
`command-properties-pilot-spacing-{browser}-320` under `dist/reports/`.

The existing demo-owned scrolling policy is applied to these three specimens.
Named, keyboard-focusable `demo-scroll-region` wrappers use the existing shared
focus-reveal capability through a demo-only owner. Inner `demo-control-group`
rows preserve the previous centered flex layout. Canonical glyphs, controls,
sizing, ligatures and supplemental tooltips remain unchanged. No new shared CSS,
component behavior or theme tokens are introduced.

The first wrapper diagnosis changed the normal-density Upload control's stretched
height. Restoring the flex layout fixes that difference. Final geometry compares
**906 target widths/heights**, including **302 super-compact targets**, across
both engines and all densities at 320px: **zero differences**. Evidence:
`command-properties-scroll-flex-geometry-{browser}` and
`command-properties-scroll-flex-preservation.json`. The earlier diagnostic files
remain separate. Spacing checks also use native ArrowRight input to verify that
an overflowing named specimen region scrolls, then restore its scroll position.

Modern Web Guidance's `form-factor-adaptation` supports named keyboard-scrollable
regions instead of hiding overflowing content. The established project policy
preserves unbroken icon ligatures and canonical super-compact dimensions.

## Raw pilot evidence

The initial Chromium pointer pilot completes 18 conditions: 14 pass and four
coarse-input label edits fail. All three icon-button densities append the original
label while restoring it; menu-item compact appends the edited label on entry.
This matches the retained rapid-tap selection-loss symptom. These failures are
not retried or replaced by keyboard evidence. The Firefox pilot retains nine
passing fine-input conditions and was stopped before modifying the wrappers;
its interruption record explicitly excludes a complete-pilot claim.

The first repaired spacing pilots use the intermediate wrapper before flex-layout
preservation and are diagnostic only. Final acceptance uses fresh reports with
the final layout below. All original failures and interrupted snapshots remain.

## Complete matrix

Each matrix completes **504 unique conditions**: three pages, Chromium/Firefox,
1280px/320px, fine/coarse input, seven theme/system combinations and three
densities. Full reports use `command-properties-{pointer,spacing}-{browser}-{width}`
under `dist/reports/`.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-properties-pointer-BROWSER-WIDTH --command-properties --collect-failures --browser=BROWSER --widths=WIDTH
node tools/cem-components/text-reflow-probes.mjs dist/reports/command-properties-spacing-BROWSER-WIDTH cem-action,cem-icon-button,cem-menu-item --spacing-interactions --width=WIDTH --browser=BROWSER
```

Pointer verification completes **504 conditions: 483 pass and 21 fail**. Both
Firefox batches and Chromium/1280px exit 0. Chromium/320px exits 1, retaining
all 21 icon-button coarse-input label-restoration failures (all seven theme/system
combinations and all three densities): expected `Run command`, received
`Pointer commandRun command`. Every other pointer condition passes. The earlier
menu-item pilot failure remains retained despite passing the full matrix. No
failed condition is retried or replaced by keyboard evidence.

Pointer reports retain **8,190 changed-state observations** from successful
conditions. Failed conditions retain their raw assertion and event evidence;
this is not a complete changed-state inventory for those failures. The closed
inventories include all 504 conditions.

| Target category | Closed candidates | Changed-state candidates |
| --- | ---: | ---: |
| `cem-action` | 112 | 2,016 |
| `cem-icon-button` | 280 | 6,370 |
| Links | 336 | 4,620 |
| Total | 728 | 13,006 |

These are repeated target observations with spacing conflicts, not unique defects
or conformance verdicts. Ownership classification remains the next task; none
are filtered from the raw inventory.

Text-spacing verification passes **504/504 conditions**, with **37,800 exact
control restorations**, zero restoration differences and **8,736 changed-state
observations**. All four batches exit 0. The 504 specimen-region observations
verify accessible names, roles and keyboard focusability; overflowing specimens
also pass native ArrowRight scrolling checks. This is independent keyboard
acceptance, not a replacement for the 21 raw pointer failures.

`command-properties-verification.json` records the aggregate evidence.
`command-properties-cardinality.json` confirms exactly 504 unique configurations
per matrix, with no missing or duplicated combinations and **168 super-compact
conditions per matrix**. The declarative architecture Nx gate passes (cached);
changed JavaScript syntax checks and `git diff --check` pass.

The only demo repair is the three scrollable icon-button specimens. Canonical
components, tokens and supplemental tooltip behavior are unchanged. The geometry
comparison above preserves all measured target dimensions. Remote icon fonts are
blocked intentionally; these results do not establish loaded-font, physical-device
or assistive-technology acceptance. Standalone specimen links are inventoried but
not all activated: the property preview and its authored controls are the native
pointer/keyboard interaction scope.

## Next

The [ownership review](command-property-spacing-ownership-review.md) classifies
all candidates into five demo-owned groups. The [approved gap repair](command-property-gap-repair.md)
clears the closed inventory with focused interaction evidence and separate raw
failure/height-difference records. Next add separate settled preview geometry,
complete all-theme interaction verification, then menu property/gallery and
LTR/RTL navigation-page checks, followed by source-editor, workspace and index.
Keep raw browser failures separate from keyboard acceptance before closing MW-10.
