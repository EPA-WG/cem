# Field/choice and dialog/tooltip demo link repair

This applies the [ownership review](field-surface-link-ownership-review.md) to
22 property/gallery pages. Twenty-three utility rows and six Related choices
lists now use the existing `demo-link-group` flex/wrap class and inherited
`--cem-gap-group`. No new CSS, token, target floor or runtime behavior is added.

The checkbox, radio and switch descriptions are split around their Related
choices lists. The preceding explanation and following “Use … for text input”
sentence remain intact, in their original order. Every one of the 87 reviewed
authored anchors retains its label, destination and order, including `#examples`.
Only navigation separators and paragraph grouping change. The native controls,
selection, supplemental tooltip behavior and explicit super-compact contract
are preserved.

Modern Web Guidance's `form-factor-adaptation` guide recommends letting navigation
rows wrap. This uses CEM's existing demo class and REM-based theme gap instead of
introducing generic touch minimums or overriding the canonical density policy.

## Verification scope

The pointer runner now asserts grouped-link spacing in closed field/choice and
surface pages. After each successful native interaction sequence, a separate
`postInteraction` measurement checks the restored page. This measurement happens
after the original click/tap/edit/dismissal sequence; it does not delay individual
inputs, substitute keyboard input or retry failed conditions. It adds observation
between conditions, so outcome counts are not a timing-controlled before/after
experiment. Existing popup
geometry remains separately recorded. Failed native routes retain their failure
outcome and do not acquire a successful restored-state measurement.

The verification plan separates three scopes:

| Scope | Conditions | Coverage |
| --- | ---: | --- |
| Closed target geometry | 3,696 | All 22 pages, Chromium/Firefox, 1280px/320px, fine/coarse, seven theme/system combinations, three densities |
| Native pointer interactions | 528 | Same pages, engines, widths, pointer profiles and densities; Light theme only |
| Text-spacing interactions | 336 | Light theme: all 22 pages at 1280px; six dialog/tooltip pages also at 320px; both engines, pointer profiles and all densities |

The missing 320px field/choice spacing-interaction matrix remains a separate
follow-up. Native pointer checks at 320px are not that coverage. Neither the
representative interaction batch nor historical all-theme passes are described
as a fresh all-theme interaction acceptance run.

## Results

All **3,696 closed-geometry conditions pass**. The comparison clears all **3,276
classified demo-owned candidate observations** and preserves **158,256 native
target geometry comparisons**, including their density/coupling values. The
**2,744 canonical closed select-row observations remain unchanged**.

Prose candidates decrease from 1,008 to 504: the six choice pages' field links no
longer sit next to the separated related-choice lists. The 504 textarea sentence
observations remain. Historical prose flags stay in their original reports;
none is silently rewritten or removed under a blanket exception.

The first comparison audit rejected regenerated anonymous declaration tags in
autocomplete's property controls. The corrected comparison normalizes only the
UUID-shaped anonymous owner tags, while retaining exact public component tags,
native element/name/label/part/order, root sizing and coupling checks. It records
5,712 owner-tag changes. The initial failed comparison log remains beside the
passing audit; it was not a native-control or browser failure.

The Light-theme pointer matrix records **527 passes and one retained failure**
across 528 conditions. Firefox passes 264/264; Chromium passes 263/264. The failed
case is the textarea property page at 320px, coarse input, Light/compact: typing
`x` expected `field-examplex` but left `field-example`. The original assertion,
five-second deadline and event trace remain in the new report. This occurrence
is separate from the seven historical all-theme field/choice failures; passing
other conditions does not establish a selection repair.

All **527 successful routes** retain clear grouped links after interaction.
The **192 recorded open states** preserve **456 native-target geometry comparisons**
and **32 Light-theme canonical select-row findings**. The original 224 all-theme
open-row observations remain retained, not freshly reverified in this subset.

All **336 text-spacing conditions pass**: 264 at 1280px and 72 dialog/tooltip
conditions at 320px. All **15,780 control restorations** retain their original
styles, computed spacing and dimensions. There are no asserted document-width,
documentation/example clipping or text-edge failures in this scoped batch.

The two narrow pilots passed 96 Chromium field/choice geometry conditions and
36 Firefox surface pointer conditions. The declarative architecture gate,
modified-module syntax, source-anchor checks, evidence audit and diff checks
pass. The overwrite guard rejects the existing ownership output as expected.
All **493 historical report hashes** remain unchanged. Native pointer acceptance
and canonical target findings remain open; this completes the demo link repair
and its stated verification scope.

## Reproduction

Run each command with `BROWSER` set to `chromium` and `firefox`, preserving
distinct report paths. Existing source/runtime/theme builds are required.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/field-links-geometry-BROWSER-01 --fields --geometry-only --browser=BROWSER
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-links-geometry-BROWSER-01 --surfaces --geometry-only --browser=BROWSER
node tools/cem-components/target-spacing-probes.mjs dist/reports/field-links-pointer-BROWSER-01 --fields --themes=light --collect-failures --browser=BROWSER
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-links-pointer-BROWSER-01 --surfaces --themes=light --collect-failures --browser=BROWSER
```

The spacing runner uses `--spacing-interactions --representative`, explicit
`--browser=BROWSER --pointer=POINTER --width=WIDTH`, and the corresponding
comma-separated page list. Use fine and coarse separately because representative
mode otherwise defaults to fine. At 1280px the list is all 22 reviewed pages;
at 320px it is dialog, dialog-shell and tooltip property/gallery pages only.
Outputs are `field-surface-links-spacing-BROWSER-WIDTH-POINTER-01`.

Logs and actual exits are retained in `dist/reports/field-surface-links-01/`.
The [verification audit](../../../tools/cem-components/verify-field-surface-links.mjs)
checks complete configuration sets, process exits, raw outcomes, link grouping,
canonical dimensions/findings, restoration and historical hashes:

```sh
node tools/cem-components/verify-field-surface-links.mjs
```

The ownership classifier accepts both the original mixed descriptions and the
repaired grouping. A separate `field-surface-links-review-after-01` output preserves
the original review rather than replacing its source snapshots or measurements.
The audit requires existing local ignored reports; it is not a standalone
clean-checkout test.

## Remaining acceptance

Keep canonical select/time rows, tabs/tree, paginator actions, workspace rows
and slider-thumb limits open in the [MW-10 ledger](mw10-coverage-review.md).
Preserve the seven historical field/choice native-editing failures and other
families' raw failures; separate keyboard, geometry and deliberately paced touch
passes do not explain them. Browser emulation does not establish physical-device,
hybrid-input, WebKit or spoken-AT acceptance. Existing OS text-scale work remains
separate; these checks do not add OS scaling coverage.
