# Navigation-family text-spacing and pointer evaluation

This 2026-12-07 MW-10 batch adds dedicated text-spacing and native pointer routes
for nav, tabs, stepper and tree property/gallery pages. The completed full matrix
passes 1,344 conditions per runner: eight pages, Chromium and Firefox, 1280px and
320px widths, fine and coarse profiles, seven theme/system-scheme combinations
and three outer densities. Emulated input is not physical-device or spoken AT
acceptance.

## Routes and restored state

Nav checks disclosure toggling, hidden links, native link activation and current-page
semantics. Tabs and stepper check selection, retained native-editor drafts and
restoration; tabs keep disabled headers unavailable. Tree checks branch
collapse/expansion, a single leaf activation event and application-owned selection.
Pointer routes use native clicks/taps. Text-spacing reuses the existing keyboard
routes, including Tab/reverse Tab, orientation arrows, Home/End, manual activation,
tree typeahead and horizontal header-wheel access when the row overflows.

Each family now measures its expanded or changed panel state under text spacing.
These are **whole-page in-flow states**, not popup-only measurements or a requirement
that the entire expanded page fit the viewport vertically. Pointer state inventories
also cover the whole page after expansion/selection. Starting disclosure, panel,
selection and field values are restored by the fixture routes.

## Repairs and measurement calibration

The gallery public-attribute tables now opt into shared `.demo-table` emergency
cell wrapping. The nav gallery previously reached 371px document width at 320px
with text spacing. Table elements, captions and headers remain native.

At 320px, the tabs gallery's vertical theme examples leave about 46px of usable
panel content width after the tab column and padding. Five Chromium examples
clipped the word “Retained” in the authored label. The owner approved demo-owned
label wrapping, preserving application layout defaults. Shared `.demo-wrap-text`
now applies to those retained-note labels. The tree gallery's attribute-summary
paragraph uses the same class for its unbroken attribute/value tokens; it previously
expanded the document to 344px. No canonical component, runtime, tooltip or theme
token is changed.

Modern Web Guidance: `responsive-table` calls for “standard `<table>` elements”;
this repair preserves native semantics instead of changing the inventory into
cards. `form-factor-adaptation` says “Make the element that is too wide fit
instead.” Existing cell wrapping and approved demo text wrapping preserve complete
content without hiding page overflow. The explicit super-compact owner policy
continues to take precedence over generic minimum-target recommendations.

The pointer floor assertion now respects each target's nearest declared density
boundary. The tree property page explicitly selects normal density while its
gallery includes explicit super-compact examples. These boundaries are retained,
not overwritten to force every target to match the outer page's density.
The assertion still checks the canonical floor for every measured target and
rejects unknown boundaries.

The text-edge measurement now uses scrollport-intersected visible text boxes,
matching its existing clipping calculation. Text outside a contained horizontal
step/tab scrollport is reachable by scrolling, not page-edge overflow. A separate
`scrollReachableText` record preserves this evidence. Calibration explicitly keeps
overwide scrollports and permanently clipped text detectable; top-layer escape,
visually hidden text and actual document overflow checks remain intact. The earlier
owner-approved horizontally scrollable step row is unchanged.

## Pilot and reproduction

The repaired Light/coarse pointer pilot passes **96 conditions** across both
browsers, widths and all three outer densities. Original pilot failures are retained
as diagnostic evidence: the blanket density assertion and table/label overflow
must not be presented as accepted runs. The tabs-gallery repair passes six focused
Light/fine/320px text-spacing conditions across both browsers and densities.
Together, the calibrated six-page replay and focused tabs/tree gallery runs
cover all 48 Light/fine/320px pilot conditions. Full matrices supersede these
split pilots. Remote font services are blocked consistently with prior batches;
this evidence does not replace the separate successfully loaded-font acceptance.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/navigation-pointer --navigation
node tools/cem-components/text-reflow-probes.mjs dist/reports/navigation-spacing-1280 cem-nav,cem-nav-gallery,cem-tabs,cem-tabs-gallery,cem-stepper,cem-stepper-gallery,cem-tree,cem-tree-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/navigation-spacing-320 cem-nav,cem-nav-gallery,cem-tabs,cem-tabs-gallery,cem-stepper,cem-stepper-gallery,cem-tree,cem-tree-gallery --spacing-interactions --width=320
```

Final reports are split by browser and width at
`dist/reports/navigation-{pointer,spacing}-{chromium,firefox}-{1280,320}`.
Spacing candidates are contextual observations, not unique controls or automatic
WCAG failures. Link classifications, canonical rows, physical gestures and the
prior field/choice native-editing failure remain separate acceptance work.

## Completed pointer evidence

All **1,344** exact planned pointer conditions pass, including **448** outer
super-compact configurations. The inventory records **48,888** closed targets
and **48,552** targets across **1,344** expanded/changed whole-page states.
All **900** compared super-compact native-control heights match the repaired
pointer pilot. Native input emulation and zero canonical coupling floors are
preserved; explicit nested normal/condensed tree boundaries remain visible.

Remaining candidates below are repeated observations across configurations, not
unique controls. The changed-state inventory has the same candidate counts and
must not be added as if it represented new independent targets.

| Ownership/category | Closed candidate observations |
| --- | ---: |
| Nav property fields | 168 |
| Tabs property fields | 224 |
| Stepper property fields | 224 |
| Tree property fields/radios | 252 |
| Tabs gallery component rows | 392 |
| Tree gallery component rows | 3,192 |
| Links across all eight pages | 2,520 |

Review the **868 demo property-control** candidates first using shared demo
spacing classes. Keep **3,584 component-row** candidates and **2,520 link**
candidates separate: the explicit condensed policy is preserved, but rectangular
geometry alone neither establishes a spacing exemption nor proves conformance.

## Completed text-spacing evidence and next work

All **1,344** exact planned text-spacing conditions pass, including **448** outer
super-compact configurations. All **70,896** baseline control observations restore
exactly after removing the overrides. All **1,344** expanded/changed states and
all restored-state measurements have no document overflow or non-source text
clipping/edge overflow. Intentional scroll regions and source-code text remain
separately recorded. Declarative verification and changed-tool syntax checks pass.

The pointer audit verifies canonical floors on every closed and changed-state
target, including **37,296** super-compact target observations and **6,496**
observations whose explicit nested density differs from the page profile.
These counts describe sampled states, not unique controls.

Dedicated spacing/target coverage now reaches **46 of 122 page compositions**;
**76 remain** outside the dedicated matrices. Next review the 868 demo-owned
property-control candidates, preserving supplemental tooltips and super-compact
sizing. Classify the tabs/tree rows and links separately before proposing any
canonical change. Then extend the matrices to accordion, expansion and dropdown
property/gallery pages. The earlier field/choice native-editing failure and
physical-device/AT acceptance remain open.

Clear context after this batch is committed and pushed. Resume from this report,
the active TODO and `CLAUDE.md`.

The subsequent [demo-gap review](navigation-demo-gap-review.md) clears all 868
property-control candidates across both 672-condition changed-page matrices,
with native control heights preserved. The galleries' canonical rows and all
link classifications remain separate. Use that report and the active TODO as
the current handoff; accordion/expansion/dropdown is the next matrix batch.
